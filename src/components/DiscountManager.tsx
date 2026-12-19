import React, { useState, useEffect, useMemo } from 'react';
import {
  PreparedPackage,
  CustomBoxOption,
  GiftCategory,
  checkDiscountSchemaStatus,
  DiscountSchemaStatus,
  getPriceAdjustments,
  savePriceAdjustment,
  markPriceAdjustmentReverted,
  deletePriceAdjustment,
  applyBulkPriceUpdatesToDb,
} from '../data/giftsData';
import {
  AdjustmentType,
  AdjustmentValueType,
  AdjustmentTargetScope,
  PriceAdjustmentRecord,
  PriceSnapshotEntry,
  matchesAnyCategory,
  matchesCategory,
  computeAdjustedPrices,
  formatAdjustmentAmount,
} from '../utils/pricing';
import { formatPrice } from '../utils/currency';
import {
  Percent,
  TrendingDown,
  TrendingUp,
  Tag,
  Check,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  Trash2,
  History,
  Package,
  Gift,
  Sparkles,
  Loader2,
  DollarSign,
  FolderTree,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';

interface DiscountManagerProps {
  packages: PreparedPackage[];
  customItems: CustomBoxOption[];
  categories: GiftCategory[];
  onApplyProductChanges: (
    updatedPackages: PreparedPackage[],
    updatedCustomItems: CustomBoxOption[]
  ) => void;
  adminEmail?: string;
}

interface PreviewRow {
  id: string;
  kind: 'package' | 'custom_item';
  name: string;
  image: string;
  category: string;
  currentPrice: number;
  currentOriginalPrice: number | null;
  currentPriceUsd: number | null;
  currentOriginalPriceUsd: number | null;
  currentDiscountLabel: string | null;
  hasExistingDiscount: boolean;
  newPrice: number;
  newOriginalPrice: number | null;
  newPriceUsd: number | null;
  newOriginalPriceUsd: number | null;
  newDiscountLabel: string | null;
  deltaEtb: number;
  percentChange: number;
  clampedToZero: boolean;
}

export const DiscountManager: React.FC<DiscountManagerProps> = ({
  packages,
  customItems,
  categories,
  onApplyProductChanges,
  adminEmail,
}) => {
  // Adjustment builder state
  const [adjustmentType, setAdjustmentType] = useState<AdjustmentType>('discount');
  const [valueType, setValueType] = useState<AdjustmentValueType>('percent');
  const [amountInput, setAmountInput] = useState<string>('10');
  const [labelInput, setLabelInput] = useState<string>('');
  const [targetScope, setTargetScope] = useState<AdjustmentTargetScope>('both');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [useOriginalBase, setUseOriginalBase] = useState<boolean>(true);
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [expandedCatSubs, setExpandedCatSubs] = useState<Set<string>>(new Set());

  // Sub-view & feedback state
  const [schemaStatus, setSchemaStatus] = useState<DiscountSchemaStatus | null>(null);
  const [history, setHistory] = useState<PriceAdjustmentRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isRevertingId, setIsRevertingId] = useState<string | null>(null);
  const [isRestoringAll, setIsRestoringAll] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'warning' | 'error'; message: string } | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'builder' | 'active' | 'history'>('builder');

  const parsedAmount = Math.max(0, parseFloat(amountInput) || 0);

  // Load schema status & campaign history on mount
  const loadMeta = async () => {
    setLoadingHistory(true);
    try {
      const status = await checkDiscountSchemaStatus();
      setSchemaStatus(status);
      if (status.historyTableExists) {
        const records = await getPriceAdjustments();
        setHistory(records);
      }
    } catch {
      // Non-blocking
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadMeta();
  }, []);

  // Reset excluded items when selection/scope changes
  useEffect(() => {
    setExcludedIds(new Set());
  }, [selectedCategories, targetScope]);

  // Gather all available categories (master DB categories + any extra found on products)
  const availableCategories = useMemo(() => {
    const map = new Map<string, { name: string; subcategories: string[]; type?: string }>();

    categories.forEach((c) => {
      if (!c.name) return;
      map.set(c.name.toLowerCase().trim(), {
        name: c.name,
        subcategories: Array.isArray(c.subcategories) ? c.subcategories : [],
        type: c.type || 'both',
      });
    });

    const addExtra = (catStr?: string) => {
      if (!catStr) return;
      catStr.split(',').forEach((raw) => {
        const trimmed = raw.trim();
        if (!trimmed) return;
        const parent = trimmed.includes(' > ') ? trimmed.split(' > ')[0].trim() : trimmed;
        const key = parent.toLowerCase();
        if (!map.has(key)) {
          map.set(key, { name: parent, subcategories: [] });
        }
        if (trimmed.includes(' > ')) {
          const sub = trimmed.split(' > ').slice(1).join(' > ').trim();
          const entry = map.get(key)!;
          if (sub && !entry.subcategories.some((s) => s.toLowerCase() === sub.toLowerCase())) {
            entry.subcategories.push(sub);
          }
        }
      });
    };

    packages.forEach((p) => addExtra(p.category));
    customItems.forEach((i) => addExtra(i.category));

    return Array.from(map.values());
  }, [categories, packages, customItems]);

  // Helper to count products matching a given category under the current targetScope
  const countMatchesForCategory = (catName: string): number => {
    let count = 0;
    if (targetScope === 'both' || targetScope === 'packages') {
      count += packages.filter((p) => matchesCategory(p.category, catName, categories)).length;
    }
    if (targetScope === 'both' || targetScope === 'custom_items') {
      count += customItems.filter((i) => matchesCategory(i.category, catName, categories)).length;
    }
    return count;
  };

  // Toggle category selection
  const toggleCategory = (catName: string) => {
    setSelectedCategories((prev) =>
      prev.includes(catName) ? prev.filter((c) => c !== catName) : [...prev, catName]
    );
  };

  const handleSelectAllCategories = () => {
    const allNames = availableCategories
      .filter((c) => countMatchesForCategory(c.name) > 0)
      .map((c) => c.name);
    setSelectedCategories(allNames);
  };

  const handleClearCategories = () => {
    setSelectedCategories([]);
  };

  // Compute live preview rows
  const previewRows = useMemo<PreviewRow[]>(() => {
    if (selectedCategories.length === 0) return [];
    const rows: PreviewRow[] = [];

    const pushRow = (item: PreparedPackage | CustomBoxOption, kind: 'package' | 'custom_item') => {
      if (!matchesAnyCategory(item.category, selectedCategories, categories)) return;

      const calc = computeAdjustedPrices(item, {
        adjustmentType,
        valueType,
        amount: parsedAmount,
        label: labelInput,
        useOriginalBase,
      });

      const hasExistingDiscount =
        item.originalPrice != null && Number(item.originalPrice) > Number(item.price);

      const percentChange =
        item.price > 0 ? Math.round(((calc.newPrice - item.price) / item.price) * 100) : 0;

      rows.push({
        id: `${kind}:${item.id}`,
        kind,
        name: item.name,
        image: item.image,
        category: item.category,
        currentPrice: Number(item.price) || 0,
        currentOriginalPrice: item.originalPrice ?? null,
        currentPriceUsd: item.price_usd ?? null,
        currentOriginalPriceUsd: item.originalPriceUsd ?? null,
        currentDiscountLabel: item.discountLabel ?? null,
        hasExistingDiscount,
        newPrice: calc.newPrice,
        newOriginalPrice: calc.newOriginalPrice,
        newPriceUsd: calc.newPriceUsd,
        newOriginalPriceUsd: calc.newOriginalPriceUsd,
        newDiscountLabel: calc.newDiscountLabel,
        deltaEtb: calc.deltaEtb,
        percentChange,
        clampedToZero: calc.clampedToZero,
      });
    };

    if (targetScope === 'both' || targetScope === 'packages') {
      packages.forEach((p) => pushRow(p, 'package'));
    }
    if (targetScope === 'both' || targetScope === 'custom_items') {
      customItems.forEach((i) => pushRow(i, 'custom_item'));
    }

    return rows;
  }, [
    selectedCategories,
    targetScope,
    packages,
    customItems,
    categories,
    adjustmentType,
    valueType,
    parsedAmount,
    labelInput,
    useOriginalBase,
  ]);

  const activePreviewRows = useMemo(
    () => previewRows.filter((r) => !excludedIds.has(r.id)),
    [previewRows, excludedIds]
  );

  const anySelectedHasDiscount = useMemo(
    () => activePreviewRows.some((r) => r.hasExistingDiscount),
    [activePreviewRows]
  );

  const anyClampedToZero = useMemo(
    () => activePreviewRows.some((r) => r.clampedToZero),
    [activePreviewRows]
  );

  // All currently discounted products across the store
  const discountedProducts = useMemo(() => {
    const list: Array<{
      id: string;
      kind: 'package' | 'custom_item';
      name: string;
      image: string;
      category: string;
      price: number;
      originalPrice: number;
      discountLabel?: string;
      percentOff: number;
    }> = [];

    packages.forEach((p) => {
      if (p.originalPrice != null && p.originalPrice > p.price) {
        const pct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
        list.push({
          id: p.id,
          kind: 'package',
          name: p.name,
          image: p.image,
          category: p.category,
          price: p.price,
          originalPrice: p.originalPrice,
          discountLabel: p.discountLabel,
          percentOff: pct,
        });
      }
    });

    customItems.forEach((i) => {
      if (i.originalPrice != null && i.originalPrice > i.price) {
        const pct = Math.round(((i.originalPrice - i.price) / i.originalPrice) * 100);
        list.push({
          id: i.id,
          kind: 'custom_item',
          name: i.name,
          image: i.image,
          category: i.category,
          price: i.price,
          originalPrice: i.originalPrice,
          discountLabel: i.discountLabel,
          percentOff: pct,
        });
      }
    });

    return list;
  }, [packages, customItems]);

  const toggleExcluded = (rowKey: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  // Apply the discount or price increase
  const handleApplyAdjustment = async () => {
    setFeedback(null);

    if (selectedCategories.length === 0) {
      setFeedback({ type: 'error', message: 'Please select at least one category.' });
      return;
    }
    if (parsedAmount <= 0) {
      setFeedback({ type: 'error', message: 'Please enter an amount greater than 0.' });
      return;
    }
    if (adjustmentType === 'discount' && valueType === 'percent' && parsedAmount > 95) {
      setFeedback({ type: 'error', message: 'Percentage discount cannot exceed 95%.' });
      return;
    }
    if (activePreviewRows.length === 0) {
      setFeedback({ type: 'error', message: 'No products selected to update.' });
      return;
    }

    const summary = formatAdjustmentAmount(adjustmentType, valueType, parsedAmount);
    const actionWord = adjustmentType === 'discount' ? 'discount' : 'price increase';
    const confirmMsg = `Apply ${summary} ${actionWord} to ${activePreviewRows.length} product(s) in: ${selectedCategories.join(', ')}?`;
    if (!confirm(confirmMsg)) return;

    setIsApplying(true);

    try {
      const pkgUpdates: Array<{
        id: string;
        price: number;
        price_usd?: number | null;
        originalPrice?: number | null;
        originalPriceUsd?: number | null;
        discountLabel?: string | null;
      }> = [];
      const itemUpdates: typeof pkgUpdates = [];
      const snapshot: PriceSnapshotEntry[] = [];

      const pkgMap = new Map<string, PreviewRow>();
      const itemMap = new Map<string, PreviewRow>();

      activePreviewRows.forEach((row) => {
        const rawId = row.id.split(':').slice(1).join(':');
        const payload = {
          id: rawId,
          price: row.newPrice,
          price_usd: row.newPriceUsd,
          originalPrice: row.newOriginalPrice,
          originalPriceUsd: row.newOriginalPriceUsd,
          discountLabel: row.newDiscountLabel,
        };
        if (row.kind === 'package') {
          pkgUpdates.push(payload);
          pkgMap.set(rawId, row);
        } else {
          itemUpdates.push(payload);
          itemMap.set(rawId, row);
        }

        snapshot.push({
          id: rawId,
          kind: row.kind,
          name: row.name,
          previousPrice: row.currentPrice,
          previousOriginalPrice: row.currentOriginalPrice,
          previousPriceUsd: row.currentPriceUsd,
          previousOriginalPriceUsd: row.currentOriginalPriceUsd,
          previousDiscountLabel: row.currentDiscountLabel,
          newPrice: row.newPrice,
          newOriginalPrice: row.newOriginalPrice,
          newPriceUsd: row.newPriceUsd,
          newOriginalPriceUsd: row.newOriginalPriceUsd,
          newDiscountLabel: row.newDiscountLabel,
        });
      });

      let usedFallback = false;

      if (pkgUpdates.length > 0) {
        const res = await applyBulkPriceUpdatesToDb('prepared_packages', pkgUpdates);
        if (!res.ok) throw new Error(res.error || 'Failed to update package prices');
        if (res.usedFallback) usedFallback = true;
      }

      if (itemUpdates.length > 0) {
        const res = await applyBulkPriceUpdatesToDb('custom_box_options', itemUpdates);
        if (!res.ok) throw new Error(res.error || 'Failed to update single item prices');
        if (res.usedFallback) usedFallback = true;
      }

      // Update app state immediately
      const nextPackages = packages.map((p) => {
        const upd = pkgMap.get(p.id);
        if (!upd) return p;
        return {
          ...p,
          price: upd.newPrice,
          price_usd: upd.newPriceUsd ?? p.price_usd,
          originalPrice: upd.newOriginalPrice ?? undefined,
          originalPriceUsd: upd.newOriginalPriceUsd ?? undefined,
          discountLabel: upd.newDiscountLabel ?? undefined,
        };
      });

      const nextItems = customItems.map((i) => {
        const upd = itemMap.get(i.id);
        if (!upd) return i;
        return {
          ...i,
          price: upd.newPrice,
          price_usd: upd.newPriceUsd ?? i.price_usd,
          originalPrice: upd.newOriginalPrice ?? undefined,
          originalPriceUsd: upd.newOriginalPriceUsd ?? undefined,
          discountLabel: upd.newDiscountLabel ?? undefined,
        };
      });

      onApplyProductChanges(nextPackages, nextItems);

      // Save history record if table exists
      const record: PriceAdjustmentRecord = {
        id: `adj-${Date.now()}`,
        label: labelInput.trim() || `${selectedCategories[0]} ${summary}`,
        adjustmentType,
        valueType,
        amount: parsedAmount,
        targetScope,
        categories: selectedCategories,
        affectedCount: activePreviewRows.length,
        reverted: false,
        snapshot,
        createdBy: adminEmail || 'Admin',
        createdAt: new Date().toISOString(),
        revertedAt: null,
      };

      const savedLog = await savePriceAdjustment(record);
      if (savedLog) {
        setHistory((prev) => [record, ...prev]);
      }

      if (usedFallback) {
        setFeedback({
          type: 'warning',
          message: `Updated ${activePreviewRows.length} product price(s) in the database! Run DISCOUNTS_MIGRATION.sql in Supabase so crossed-out old prices and discount badges persist across reloads.`,
        });
      } else {
        setFeedback({
          type: 'success',
          message: `Successfully applied ${summary} ${actionWord} to ${activePreviewRows.length} product(s).${
            adjustmentType === 'discount' ? ' The old price is now crossed out and the new price is live on the storefront!' : ''
          }`,
        });
      }

      setExcludedIds(new Set());
      setLabelInput('');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: 'Failed to apply price adjustment: ' + (err?.message || 'Database error'),
      });
    } finally {
      setIsApplying(false);
    }
  };

  // Remove discount from a single product (restoring originalPrice)
  const handleRemoveSingleDiscount = async (prod: {
    id: string;
    kind: 'package' | 'custom_item';
    name: string;
    originalPrice: number;
  }) => {
    setFeedback(null);
    const table = prod.kind === 'package' ? 'prepared_packages' : 'custom_box_options';

    const existing =
      prod.kind === 'package'
        ? packages.find((p) => p.id === prod.id)
        : customItems.find((i) => i.id === prod.id);
    if (!existing) return;

    const restoredUsd = existing.originalPriceUsd ?? existing.price_usd ?? null;

    try {
      const res = await applyBulkPriceUpdatesToDb(table, [
        {
          id: prod.id,
          price: prod.originalPrice,
          price_usd: restoredUsd,
          originalPrice: null,
          originalPriceUsd: null,
          discountLabel: null,
        },
      ]);
      if (!res.ok) throw new Error(res.error || 'Update failed');

      if (prod.kind === 'package') {
        onApplyProductChanges(
          packages.map((p) =>
            p.id === prod.id
              ? {
                  ...p,
                  price: prod.originalPrice,
                  price_usd: restoredUsd ?? p.price_usd,
                  originalPrice: undefined,
                  originalPriceUsd: undefined,
                  discountLabel: undefined,
                }
              : p
          ),
          customItems
        );
      } else {
        onApplyProductChanges(
          packages,
          customItems.map((i) =>
            i.id === prod.id
              ? {
                  ...i,
                  price: prod.originalPrice,
                  price_usd: restoredUsd ?? i.price_usd,
                  originalPrice: undefined,
                  originalPriceUsd: undefined,
                  discountLabel: undefined,
                }
              : i
          )
        );
      }

      setFeedback({
        type: 'success',
        message: `Removed discount from "${prod.name}". Restored original price of ${formatPrice(prod.originalPrice, 'ETB')}.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Failed to remove discount: ' + (err?.message || 'Unknown error') });
    }
  };

  // Restore ALL currently discounted products back to their original prices
  const handleRestoreAllDiscounts = async () => {
    if (discountedProducts.length === 0) return;
    if (!confirm(`Restore all ${discountedProducts.length} discounted product(s) back to their original prices?`)) {
      return;
    }

    setIsRestoringAll(true);
    setFeedback(null);

    try {
      const pkgUpdates = packages
        .filter((p) => p.originalPrice != null && p.originalPrice > p.price)
        .map((p) => ({
          id: p.id,
          price: p.originalPrice!,
          price_usd: p.originalPriceUsd ?? p.price_usd ?? null,
          originalPrice: null,
          originalPriceUsd: null,
          discountLabel: null,
        }));

      const itemUpdates = customItems
        .filter((i) => i.originalPrice != null && i.originalPrice > i.price)
        .map((i) => ({
          id: i.id,
          price: i.originalPrice!,
          price_usd: i.originalPriceUsd ?? i.price_usd ?? null,
          originalPrice: null,
          originalPriceUsd: null,
          discountLabel: null,
        }));

      if (pkgUpdates.length > 0) {
        const res = await applyBulkPriceUpdatesToDb('prepared_packages', pkgUpdates);
        if (!res.ok) throw new Error(res.error || 'Failed to restore package prices');
      }
      if (itemUpdates.length > 0) {
        const res = await applyBulkPriceUpdatesToDb('custom_box_options', itemUpdates);
        if (!res.ok) throw new Error(res.error || 'Failed to restore single item prices');
      }

      const nextPackages = packages.map((p) =>
        p.originalPrice != null && p.originalPrice > p.price
          ? {
              ...p,
              price: p.originalPrice,
              price_usd: p.originalPriceUsd ?? p.price_usd,
              originalPrice: undefined,
              originalPriceUsd: undefined,
              discountLabel: undefined,
            }
          : p
      );

      const nextItems = customItems.map((i) =>
        i.originalPrice != null && i.originalPrice > i.price
          ? {
              ...i,
              price: i.originalPrice,
              price_usd: i.originalPriceUsd ?? i.price_usd,
              originalPrice: undefined,
              originalPriceUsd: undefined,
              discountLabel: undefined,
            }
          : i
      );

      onApplyProductChanges(nextPackages, nextItems);
      setFeedback({
        type: 'success',
        message: `Restored all ${discountedProducts.length} product(s) to their original prices.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Failed to restore prices: ' + (err?.message || 'Database error') });
    } finally {
      setIsRestoringAll(false);
    }
  };

  // Revert a saved campaign from history using its exact snapshot
  const handleRevertCampaign = async (record: PriceAdjustmentRecord) => {
    if (!record.snapshot || record.snapshot.length === 0) {
      setFeedback({ type: 'error', message: 'No snapshot found for this campaign.' });
      return;
    }
    if (!confirm(`Revert "${record.label || 'Price Adjustment'}" and restore previous prices for ${record.snapshot.length} product(s)?`)) {
      return;
    }

    setIsRevertingId(record.id);
    setFeedback(null);

    try {
      const pkgMap = new Map<string, PriceSnapshotEntry>();
      const itemMap = new Map<string, PriceSnapshotEntry>();

      const pkgUpdates: Array<{
        id: string;
        price: number;
        price_usd?: number | null;
        originalPrice?: number | null;
        originalPriceUsd?: number | null;
        discountLabel?: string | null;
      }> = [];
      const itemUpdates: typeof pkgUpdates = [];

      record.snapshot.forEach((s) => {
        const payload = {
          id: s.id,
          price: s.previousPrice,
          price_usd: s.previousPriceUsd,
          originalPrice: s.previousOriginalPrice,
          originalPriceUsd: s.previousOriginalPriceUsd,
          discountLabel: s.previousDiscountLabel,
        };
        if (s.kind === 'package') {
          pkgUpdates.push(payload);
          pkgMap.set(s.id, s);
        } else {
          itemUpdates.push(payload);
          itemMap.set(s.id, s);
        }
      });

      if (pkgUpdates.length > 0) {
        const res = await applyBulkPriceUpdatesToDb('prepared_packages', pkgUpdates);
        if (!res.ok) throw new Error(res.error || 'Failed to revert package prices');
      }
      if (itemUpdates.length > 0) {
        const res = await applyBulkPriceUpdatesToDb('custom_box_options', itemUpdates);
        if (!res.ok) throw new Error(res.error || 'Failed to revert single item prices');
      }

      const nextPackages = packages.map((p) => {
        const s = pkgMap.get(p.id);
        if (!s) return p;
        return {
          ...p,
          price: s.previousPrice,
          price_usd: s.previousPriceUsd ?? p.price_usd,
          originalPrice: s.previousOriginalPrice ?? undefined,
          originalPriceUsd: s.previousOriginalPriceUsd ?? undefined,
          discountLabel: s.previousDiscountLabel ?? undefined,
        };
      });

      const nextItems = customItems.map((i) => {
        const s = itemMap.get(i.id);
        if (!s) return i;
        return {
          ...i,
          price: s.previousPrice,
          price_usd: s.previousPriceUsd ?? i.price_usd,
          originalPrice: s.previousOriginalPrice ?? undefined,
          originalPriceUsd: s.previousOriginalPriceUsd ?? undefined,
          discountLabel: s.previousDiscountLabel ?? undefined,
        };
      });

      onApplyProductChanges(nextPackages, nextItems);

      await markPriceAdjustmentReverted(record.id);
      setHistory((prev) =>
        prev.map((h) =>
          h.id === record.id ? { ...h, reverted: true, revertedAt: new Date().toISOString() } : h
        )
      );

      setFeedback({
        type: 'success',
        message: `Reverted "${record.label || 'campaign'}" and restored previous prices for ${record.snapshot.length} product(s).`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: 'Failed to revert campaign: ' + (err?.message || 'Database error') });
    } finally {
      setIsRevertingId(null);
    }
  };

  const handleDeleteHistoryRow = async (id: string) => {
    if (!confirm('Delete this history log entry? (This will not change any product prices.)')) return;
    const ok = await deletePriceAdjustment(id);
    if (ok) {
      setHistory((prev) => prev.filter((h) => h.id !== id));
    }
  };

  const schemaIncomplete =
    schemaStatus &&
    (!schemaStatus.packagesHasColumns ||
      !schemaStatus.customItemsHasColumns ||
      !schemaStatus.historyTableExists);

  const percentPresets = [5, 10, 15, 20, 25, 30, 50];
  const fixedPresets = [100, 200, 500, 1000, 2000];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-podium text-2xl sm:text-3xl uppercase font-bold text-[#241A15] tracking-wide flex items-center gap-2.5">
            <Percent className="w-7 h-7 text-[#B8944A]" />
            <span>Discounts &amp; Price Adjustments</span>
          </h2>
          <p className="text-[#241A15]/60 text-xs font-inter mt-1">
            Apply category discounts (with crossed-out old prices on the landing page) or add a price increase to selected categories.
          </p>
        </div>

        {/* Summary pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-xl px-3.5 py-2 flex items-center gap-2 shadow-sm">
            <Tag className="w-4 h-4 text-emerald-600" />
            <div className="text-xs">
              <span className="font-extrabold text-[#241A15]">{discountedProducts.length}</span>{' '}
              <span className="text-[#241A15]/60">Active Discounts</span>
            </div>
          </div>
          <div className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-xl px-3.5 py-2 flex items-center gap-2 shadow-sm">
            <History className="w-4 h-4 text-[#B8944A]" />
            <div className="text-xs">
              <span className="font-extrabold text-[#241A15]">{history.length}</span>{' '}
              <span className="text-[#241A15]/60">Campaigns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Schema migration notice */}
      {schemaIncomplete && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <div className="font-bold">Database Migration Required for Full Discount Features</div>
            <p className="text-amber-800 leading-relaxed">
              Please run <code className="bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded font-mono font-bold">DISCOUNTS_MIGRATION.sql</code> in your Supabase SQL Editor to enable persistent crossed-out old prices, discount badges, and campaign history revert.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-semibold">
              <span className={schemaStatus.packagesHasColumns ? 'text-emerald-700' : 'text-red-700'}>
                {schemaStatus.packagesHasColumns ? '✓ Packages columns ready' : '✗ prepared_packages columns missing'}
              </span>
              <span className={schemaStatus.customItemsHasColumns ? 'text-emerald-700' : 'text-red-700'}>
                {schemaStatus.customItemsHasColumns ? '✓ Single items columns ready' : '✗ custom_box_options columns missing'}
              </span>
              <span className={schemaStatus.historyTableExists ? 'text-emerald-700' : 'text-red-700'}>
                {schemaStatus.historyTableExists ? '✓ History table ready' : '✗ price_adjustments table missing'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-2xl p-4 flex items-start justify-between gap-3 border shadow-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : feedback.type === 'warning'
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs font-semibold">
            {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />}
            {feedback.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />}
            {feedback.type === 'error' && <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="opacity-60 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Sub-navigation bar */}
      <div className="bg-[#FBF8F2] border border-[#D8C6A8]/40 rounded-2xl p-3 flex items-center gap-2 overflow-x-auto shadow-lg">
        {[
          { id: 'builder', label: 'Create Discount / Adjustment', icon: Sparkles, count: null },
          { id: 'active', label: 'Active Discounted Items', icon: Tag, count: discountedProducts.length },
          { id: 'history', label: 'History & Revert', icon: History, count: history.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold font-inter whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-[#B8944A] text-white shadow-md font-extrabold'
                  : 'bg-[#F7F1E7] hover:bg-[#D8C6A8]/40 text-[#241A15]/80 border border-[#D8C6A8]/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] ${
                    isActive
                      ? 'bg-[#241A15] text-[#E6D5B8]'
                      : 'bg-white text-[#241A15]/70 border border-[#D8C6A8]/40'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================== */}
      {/* SUB-TAB 1: BUILDER & LIVE PREVIEW                                  */}
      {/* ================================================================== */}
      {activeSubTab === 'builder' && (
        <div className="space-y-6">
          {/* Step 1: Adjustment Type & Amount */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white border border-[#D8C6A8]/40 rounded-2xl p-5 shadow-xl space-y-5">
              <div className="flex items-center gap-2 border-b border-[#D8C6A8]/40 pb-3">
                <span className="w-6 h-6 rounded-full bg-[#241A15] text-[#E6D5B8] text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h3 className="font-podium text-lg uppercase font-bold text-[#241A15]">
                  Choose Adjustment
                </h3>
              </div>

              {/* Action Type Toggle: Discount vs Price Increase */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#756457]">
                  Action Type
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAdjustmentType('discount')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      adjustmentType === 'discount'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm ring-1 ring-emerald-400'
                        : 'bg-[#FBF8F2] border-[#D8C6A8]/60 text-[#241A15]/70 hover:border-[#B8944A]'
                    }`}
                  >
                    <TrendingDown className={`w-5 h-5 flex-shrink-0 ${adjustmentType === 'discount' ? 'text-emerald-600' : 'text-[#756457]'}`} />
                    <div>
                      <div className="text-xs font-extrabold">Discount</div>
                      <div className="text-[10px] opacity-75">Reduce price</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustmentType('increase')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      adjustmentType === 'increase'
                        ? 'bg-amber-50 border-amber-500 text-amber-900 shadow-sm ring-1 ring-amber-400'
                        : 'bg-[#FBF8F2] border-[#D8C6A8]/60 text-[#241A15]/70 hover:border-[#B8944A]'
                    }`}
                  >
                    <TrendingUp className={`w-5 h-5 flex-shrink-0 ${adjustmentType === 'increase' ? 'text-amber-600' : 'text-[#756457]'}`} />
                    <div>
                      <div className="text-xs font-extrabold">Add Money</div>
                      <div className="text-[10px] opacity-75">Increase price</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Value Type: Percentage vs Fixed ETB */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#756457]">
                  Calculation Method
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setValueType('percent')}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      valueType === 'percent'
                        ? 'bg-[#241A15] text-[#E6D5B8] border-[#241A15]'
                        : 'bg-[#FBF8F2] text-[#241A15]/75 border-[#D8C6A8]/60 hover:border-[#B8944A]'
                    }`}
                  >
                    <Percent className="w-3.5 h-3.5" />
                    <span>Percentage (%)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setValueType('fixed')}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      valueType === 'fixed'
                        ? 'bg-[#241A15] text-[#E6D5B8] border-[#241A15]'
                        : 'bg-[#FBF8F2] text-[#241A15]/75 border-[#D8C6A8]/60 hover:border-[#B8944A]'
                    }`}
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Fixed Amount (ብር)</span>
                  </button>
                </div>
              </div>

              {/* Amount Input + Presets */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#756457]">
                  {adjustmentType === 'discount'
                    ? valueType === 'percent'
                      ? 'Discount Percentage (%)'
                      : 'Discount Amount (ETB / ብር)'
                    : valueType === 'percent'
                    ? 'Increase Percentage (%)'
                    : 'Amount to Add (ETB / ብር)'}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step={valueType === 'percent' ? '1' : '50'}
                    max={adjustmentType === 'discount' && valueType === 'percent' ? '95' : undefined}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder={valueType === 'percent' ? 'e.g. 10' : 'e.g. 500'}
                    className="w-full bg-[#FBF8F2] border border-[#D8C6A8] rounded-xl px-4 py-3 pr-14 text-lg font-extrabold text-[#241A15] focus:outline-none focus:border-[#B8944A]"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-extrabold text-[#8E6E2F]">
                    {valueType === 'percent' ? '%' : 'ብር'}
                  </span>
                </div>

                {/* Preset quick buttons */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(valueType === 'percent' ? percentPresets : fixedPresets).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountInput(String(preset))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        Number(amountInput) === preset
                          ? 'bg-[#B8944A] text-white border-[#B8944A]'
                          : 'bg-[#F7F1E7] text-[#241A15]/75 border-[#D8C6A8]/60 hover:border-[#B8944A]'
                      }`}
                    >
                      {adjustmentType === 'discount' ? '-' : '+'}
                      {preset.toLocaleString('en-US')}
                      {valueType === 'percent' ? '%' : ' ብር'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Badge / Campaign Label */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#756457]">
                  Campaign / Badge Label <span className="font-normal normal-case opacity-60">(optional)</span>
                </label>
                <input
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder={
                    adjustmentType === 'discount'
                      ? 'e.g. Holiday Sale -10% (auto if empty)'
                      : 'e.g. Seasonal Price Update'
                  }
                  className="w-full bg-[#FBF8F2] border border-[#D8C6A8] rounded-xl px-3.5 py-2.5 text-xs text-[#241A15] placeholder:text-[#241A15]/40 focus:outline-none focus:border-[#B8944A]"
                />
                {adjustmentType === 'discount' && (
                  <p className="text-[10px] text-[#756457]">
                    Shown as a badge next to the crossed-out old price on the landing page.
                  </p>
                )}
              </div>

              {/* Target Scope */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[#756457]">
                  Apply To
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'both', label: 'Both' },
                    { id: 'packages', label: 'Packages' },
                    { id: 'custom_items', label: 'Single Items' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTargetScope(opt.id as AdjustmentTargetScope)}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                        targetScope === opt.id
                          ? 'bg-[#E6D5B8] border-[#B8944A] text-[#241A15]'
                          : 'bg-[#FBF8F2] border-[#D8C6A8]/60 text-[#241A15]/70 hover:border-[#B8944A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Calculation basis if items already discounted */}
              {adjustmentType === 'discount' && anySelectedHasDiscount && (
                <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 space-y-2">
                  <div className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    Some selected products already have a discount
                  </div>
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 text-[11px] text-amber-900 cursor-pointer">
                      <input
                        type="radio"
                        checked={useOriginalBase}
                        onChange={() => setUseOriginalBase(true)}
                        className="accent-[#B8944A]"
                      />
                      <span>Calculate from <strong>original price</strong> (replace old discount)</span>
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-amber-900 cursor-pointer">
                      <input
                        type="radio"
                        checked={!useOriginalBase}
                        onChange={() => setUseOriginalBase(false)}
                        className="accent-[#B8944A]"
                      />
                      <span>Calculate from <strong>current price</strong> (stack discount)</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Select Categories */}
            <div className="lg:col-span-7 bg-white border border-[#D8C6A8]/40 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#D8C6A8]/40 pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#241A15] text-[#E6D5B8] text-xs font-bold flex items-center justify-center">
                      2
                    </span>
                    <h3 className="font-podium text-lg uppercase font-bold text-[#241A15]">
                      Select Categories ({selectedCategories.length})
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllCategories}
                      className="px-3 py-1.5 rounded-lg bg-[#F7F1E7] hover:bg-[#E6D5B8] border border-[#D8C6A8]/60 text-[11px] font-bold text-[#241A15] cursor-pointer"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={handleClearCategories}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-red-50 border border-[#D8C6A8]/60 text-[11px] font-bold text-[#756457] hover:text-red-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {availableCategories.length === 0 ? (
                  <div className="text-center py-10 text-xs text-[#756457]">
                    No categories found yet. Create categories in the Categories tab first.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {availableCategories.map((cat) => {
                      const isSelected = selectedCategories.includes(cat.name);
                      const count = countMatchesForCategory(cat.name);
                      const hasSubs = cat.subcategories && cat.subcategories.length > 0;
                      const isExpanded = expandedCatSubs.has(cat.name);

                      return (
                        <div
                          key={cat.name}
                          className={`rounded-xl border transition-all overflow-hidden ${
                            isSelected
                              ? 'bg-[#FAF3E3] border-[#B8944A] shadow-sm'
                              : 'bg-[#FBF8F2] border-[#D8C6A8]/50 hover:border-[#B8944A]/60'
                          }`}
                        >
                          <div className="p-3 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => toggleCategory(cat.name)}
                              className="flex-1 flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                            >
                              <div
                                className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all ${
                                  isSelected
                                    ? 'bg-[#B8944A] border-[#B8944A] text-white'
                                    : 'bg-white border-[#D8C6A8]'
                                }`}
                              >
                                {isSelected && <Check className="w-3.5 h-3.5" />}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-[#241A15] truncate">
                                  {cat.name}
                                </div>
                                <div className="text-[10px] text-[#756457]">
                                  {count} {count === 1 ? 'item' : 'items'}
                                </div>
                              </div>
                            </button>

                            {hasSubs && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCatSubs((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(cat.name)) next.delete(cat.name);
                                    else next.add(cat.name);
                                    return next;
                                  })
                                }
                                className="p-1 rounded-lg hover:bg-[#E6D5B8]/60 text-[#756457] cursor-pointer"
                                title="Toggle subcategories"
                              >
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </div>

                          {hasSubs && isExpanded && (
                            <div className="px-3 pb-3 pt-1 border-t border-[#D8C6A8]/40 flex flex-wrap gap-1.5">
                              {cat.subcategories.map((sub) => {
                                const compoundKey = `${cat.name} > ${sub}`;
                                const subSelected = selectedCategories.includes(compoundKey);
                                const subCount = countMatchesForCategory(compoundKey);
                                return (
                                  <button
                                    key={compoundKey}
                                    type="button"
                                    onClick={() => toggleCategory(compoundKey)}
                                    className={`px-2 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer ${
                                      subSelected
                                        ? 'bg-[#241A15] text-[#E6D5B8] border-[#241A15]'
                                        : 'bg-white text-[#241A15]/75 border-[#D8C6A8]/60 hover:border-[#B8944A]'
                                    }`}
                                  >
                                    {sub} ({subCount})
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Selected summary strip */}
              <div className="pt-3 border-t border-[#D8C6A8]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <FolderTree className="w-3.5 h-3.5 text-[#B8944A]" />
                  {selectedCategories.length === 0 ? (
                    <span className="text-[#756457]">Select one or more categories to preview prices.</span>
                  ) : (
                    selectedCategories.map((c) => (
                      <span
                        key={c}
                        onClick={() => toggleCategory(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6D5B8] text-[#241A15] text-[10px] font-bold cursor-pointer hover:bg-[#D8C6A8]"
                      >
                        {c}
                        <X className="w-3 h-3" />
                      </span>
                    ))
                  )}
                </div>
                <span className="font-extrabold text-[#241A15]">
                  {activePreviewRows.length} product{activePreviewRows.length === 1 ? '' : 's'} matched
                </span>
              </div>
            </div>
          </div>

          {/* Step 3: Live Price Preview & Apply */}
          <div className="bg-white border border-[#D8C6A8]/40 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D8C6A8]/40 pb-4">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#241A15] text-[#E6D5B8] text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <div>
                  <h3 className="font-podium text-lg uppercase font-bold text-[#241A15]">
                    Live Price Preview
                  </h3>
                  <p className="text-[11px] text-[#756457]">
                    Review the exact old and new prices before applying. Uncheck any product you want to skip.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isApplying || activePreviewRows.length === 0 || parsedAmount <= 0}
                onClick={handleApplyAdjustment}
                className={`px-5 py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  adjustmentType === 'discount'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-[#B8944A] hover:bg-[#9C7A35] text-white'
                }`}
              >
                {isApplying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Applying...</span>
                  </>
                ) : (
                  <>
                    {adjustmentType === 'discount' ? (
                      <TrendingDown className="w-4 h-4" />
                    ) : (
                      <TrendingUp className="w-4 h-4" />
                    )}
                    <span>
                      Apply {parsedAmount > 0 ? formatAdjustmentAmount(adjustmentType, valueType, parsedAmount) : ''}{' '}
                      to {activePreviewRows.length} Product{activePreviewRows.length === 1 ? '' : 's'}
                    </span>
                  </>
                )}
              </button>
            </div>

            {anyClampedToZero && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span>
                  Warning: Your fixed discount exceeds the price of one or more products. Those prices will be clamped to 0 ብር unless you uncheck them or lower the discount amount.
                </span>
              </div>
            )}

            {previewRows.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-[#F7F1E7] border border-[#D8C6A8]/60 flex items-center justify-center mx-auto text-[#B8944A]">
                  <Tag className="w-6 h-6" />
                </div>
                <div className="text-sm font-bold text-[#241A15]">No products selected yet</div>
                <p className="text-xs text-[#756457]">
                  Select one or more categories above to see the live price calculation.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#D8C6A8]/50 text-[10px] font-bold uppercase tracking-wider text-[#756457]">
                      <th className="py-2.5 pr-3 w-8">Apply</th>
                      <th className="py-2.5 pr-3">Product</th>
                      <th className="py-2.5 pr-3">Type</th>
                      <th className="py-2.5 pr-3">Category</th>
                      <th className="py-2.5 pr-3 text-right">Current Price</th>
                      <th className="py-2.5 pr-3 text-right">New Price</th>
                      <th className="py-2.5 text-right">Difference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8C6A8]/30 text-xs">
                    {previewRows.map((row) => {
                      const isIncluded = !excludedIds.has(row.id);
                      return (
                        <tr
                          key={row.id}
                          className={`transition-colors ${
                            isIncluded ? 'hover:bg-[#FBF8F2]' : 'opacity-45 bg-gray-50'
                          }`}
                        >
                          <td className="py-3 pr-3">
                            <input
                              type="checkbox"
                              checked={isIncluded}
                              onChange={() => toggleExcluded(row.id)}
                              className="w-4 h-4 accent-[#B8944A] cursor-pointer"
                            />
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              {row.image && (
                                <img
                                  src={row.image}
                                  alt={row.name}
                                  className="w-9 h-9 rounded-lg object-cover border border-[#D8C6A8]/50 flex-shrink-0"
                                />
                              )}
                              <div className="font-bold text-[#241A15] line-clamp-1">{row.name}</div>
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                row.kind === 'package'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {row.kind === 'package' ? (
                                <>
                                  <Package className="w-3 h-3" /> Package
                                </>
                              ) : (
                                <>
                                  <Gift className="w-3 h-3" /> Single
                                </>
                              )}
                            </span>
                          </td>
                          <td className="py-3 pr-3 text-[#756457] max-w-[180px] truncate">
                            {row.category}
                          </td>
                          <td className="py-3 pr-3 text-right whitespace-nowrap">
                            {adjustmentType === 'discount' && parsedAmount > 0 && row.newOriginalPrice ? (
                              <span className="text-[#756457] line-through">
                                {formatPrice(row.newOriginalPrice, 'ETB')}
                              </span>
                            ) : (
                              <span className="font-semibold text-[#241A15]">
                                {formatPrice(row.currentPrice, 'ETB')}
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-3 text-right whitespace-nowrap">
                            <span
                              className={`font-extrabold ${
                                adjustmentType === 'discount' ? 'text-emerald-700' : 'text-[#8E6E2F]'
                              }`}
                            >
                              {formatPrice(row.newPrice, 'ETB')}
                            </span>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            {parsedAmount === 0 ? (
                              <span className="text-[#756457]">—</span>
                            ) : row.deltaEtb < 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                {row.deltaEtb.toLocaleString('en-US')} ብር ({row.percentChange}%)
                              </span>
                            ) : row.deltaEtb > 0 ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                                +{row.deltaEtb.toLocaleString('en-US')} ብር (+{row.percentChange}%)
                              </span>
                            ) : (
                              <span className="text-[#756457] text-[10px]">No change</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB 2: ACTIVE DISCOUNTED ITEMS                                 */}
      {/* ================================================================== */}
      {activeSubTab === 'active' && (
        <div className="bg-white border border-[#D8C6A8]/40 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D8C6A8]/40 pb-4">
            <div>
              <h3 className="font-podium text-lg uppercase font-bold text-[#241A15]">
                Currently Discounted Products ({discountedProducts.length})
              </h3>
              <p className="text-xs text-[#756457]">
                These products show a crossed-out old price and sale badge on the storefront.
              </p>
            </div>
            {discountedProducts.length > 0 && (
              <button
                type="button"
                disabled={isRestoringAll}
                onClick={handleRestoreAllDiscounts}
                className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {isRestoringAll ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
                <span>Restore All Original Prices</span>
              </button>
            )}
          </div>

          {discountedProducts.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#F7F1E7] border border-[#D8C6A8]/60 flex items-center justify-center mx-auto text-[#B8944A]">
                <Percent className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-[#241A15]">No active discounts right now</div>
              <p className="text-xs text-[#756457]">
                Use the Create Discount tab to apply a percentage or fixed discount to any category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {discountedProducts.map((prod) => (
                <div
                  key={`${prod.kind}-${prod.id}`}
                  className="bg-[#FBF8F2] border border-[#D8C6A8]/50 rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {prod.image && (
                      <img
                        src={prod.image}
                        alt={prod.name}
                        className="w-14 h-14 rounded-xl object-cover border border-[#D8C6A8]/60 flex-shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-extrabold uppercase">
                          {prod.discountLabel || `-${prod.percentOff}%`}
                        </span>
                        <span className="text-[9px] font-bold uppercase text-[#756457]">
                          {prod.kind === 'package' ? 'Package' : 'Single Item'}
                        </span>
                      </div>
                      <h4 className="font-podium text-sm font-bold uppercase text-[#241A15] line-clamp-1">
                        {prod.name}
                      </h4>
                      <div className="text-[10px] text-[#756457] truncate">{prod.category}</div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#D8C6A8]/40 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#756457] line-through">
                        {formatPrice(prod.originalPrice, 'ETB')}
                      </div>
                      <div className="text-base font-extrabold text-emerald-700">
                        {formatPrice(prod.price, 'ETB')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveSingleDiscount(prod)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-red-50 border border-[#D8C6A8]/70 hover:border-red-300 text-[11px] font-bold text-[#241A15] hover:text-red-700 flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB 3: HISTORY & REVERT                                        */}
      {/* ================================================================== */}
      {activeSubTab === 'history' && (
        <div className="bg-white border border-[#D8C6A8]/40 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-[#D8C6A8]/40 pb-4">
            <div>
              <h3 className="font-podium text-lg uppercase font-bold text-[#241A15]">
                Price Adjustment History
              </h3>
              <p className="text-xs text-[#756457]">
                Track previous discounts and price increases, and revert any campaign back to its exact prior prices.
              </p>
            </div>
            <button
              type="button"
              onClick={loadMeta}
              className="px-3 py-1.5 rounded-xl bg-[#F7F1E7] hover:bg-[#E6D5B8] border border-[#D8C6A8]/60 text-xs font-bold text-[#241A15] cursor-pointer"
            >
              Refresh
            </button>
          </div>

          {loadingHistory ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#756457]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading history...</span>
            </div>
          ) : !schemaStatus?.historyTableExists ? (
            <div className="py-10 text-center text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-4">
              Run <strong>DISCOUNTS_MIGRATION.sql</strong> in Supabase SQL Editor to enable campaign history tracking and one-click revert.
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#F7F1E7] border border-[#D8C6A8]/60 flex items-center justify-center mx-auto text-[#B8944A]">
                <History className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-[#241A15]">No price adjustments recorded yet</div>
              <p className="text-xs text-[#756457]">
                Every discount or price increase you apply will appear here so you can revert it later.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((rec) => {
                const badgeText = formatAdjustmentAmount(rec.adjustmentType, rec.valueType, rec.amount);
                return (
                  <div
                    key={rec.id}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      rec.reverted
                        ? 'bg-gray-50 border-gray-200 opacity-75'
                        : 'bg-[#FBF8F2] border-[#D8C6A8]/60'
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            rec.adjustmentType === 'discount'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {rec.adjustmentType === 'discount' ? `Discount ${badgeText}` : `Increase ${badgeText}`}
                        </span>
                        {rec.reverted && (
                          <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 text-[10px] font-bold uppercase">
                            Reverted
                          </span>
                        )}
                        <span className="text-xs font-extrabold text-[#241A15]">
                          {rec.label || 'Price Adjustment'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#756457]">
                        <span>
                          <strong>{rec.affectedCount}</strong> product{rec.affectedCount === 1 ? '' : 's'}
                        </span>
                        <span>•</span>
                        <span>
                          Scope:{' '}
                          <strong className="capitalize">
                            {rec.targetScope === 'both'
                              ? 'Packages & Single Items'
                              : rec.targetScope === 'packages'
                              ? 'Packages'
                              : 'Single Items'}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>{new Date(rec.createdAt).toLocaleString()}</span>
                      </div>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {rec.categories.map((c) => (
                          <span
                            key={c}
                            className="px-2 py-0.5 rounded-full bg-white border border-[#D8C6A8]/50 text-[10px] font-semibold text-[#241A15]/80"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {!rec.reverted && rec.snapshot && rec.snapshot.length > 0 && (
                        <button
                          type="button"
                          disabled={isRevertingId === rec.id}
                          onClick={() => handleRevertCampaign(rec)}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 border border-[#D8C6A8] hover:border-amber-400 text-xs font-bold text-[#241A15] flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
                        >
                          {isRevertingId === rec.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                          )}
                          <span>Revert</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteHistoryRow(rec.id)}
                        className="p-2 rounded-xl bg-white hover:bg-red-50 border border-[#D8C6A8]/60 hover:border-red-300 text-[#756457] hover:text-red-700 cursor-pointer transition-all"
                        title="Delete log entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
