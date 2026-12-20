import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Tag, ArrowRight, X, Sparkles, ChevronUp, Package, Gift } from 'lucide-react';
import type { PreparedPackage, CustomBoxOption, GiftCategory } from '../data/giftsData';
import { getDiscountDisplayInfo } from '../utils/pricing';
import { useMarket } from '../context/MarketContext';

export interface DiscountedCategorySummary {
  name: string;
  itemCount: number;
  pkgCount: number;
  customItemCount: number;
  maxPercentOff: number;
  minPercentOff: number;
  preferredMode: 'pkg' | 'build';
  sampleLabel?: string;
}

interface FloatingDiscountButtonProps {
  packages: PreparedPackage[];
  customItems: CustomBoxOption[];
  categories: GiftCategory[];
  onSelectCategory: (categoryName: string, mode: 'pkg' | 'build') => void;
}

const DISMISS_STORAGE_KEY = 'mbm_discount_fab_dismissed';

export const FloatingDiscountButton: React.FC<FloatingDiscountButtonProps> = ({
  packages,
  customItems,
  categories,
  onSelectCategory,
}) => {
  const { currency } = useMarket();
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Subtle delayed entrance so it feels polished on initial load
  useEffect(() => {
    const timer = window.setTimeout(() => setIsVisible(true), 450);
    return () => window.clearTimeout(timer);
  }, []);

  // Close multi-category popover when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Compute discounted categories dynamically from live packages & custom items
  const { categorySummaries, totalDiscountedItems, overallMaxPercent, overallMinPercent } = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        pkgIds: Set<string>;
        itemIds: Set<string>;
        maxPercent: number;
        minPercent: number;
        sampleLabel?: string;
      }
    >();

    const seenPkgIds = new Set<string>();
    const seenItemIds = new Set<string>();
    let maxPct = 0;
    let minPct = Infinity;

    const resolveParentCategory = (rawCat: string): string => {
      const trimmed = rawCat.trim();
      const parentRaw = trimmed.includes(' > ') ? trimmed.split(' > ')[0].trim() : trimmed;
      const lower = parentRaw.toLowerCase();
      const matched = categories.find(
        (c) =>
          c.name.toLowerCase().trim() === lower ||
          (c.slug && c.slug.toLowerCase().trim() === lower)
      );
      return matched ? matched.name : parentRaw;
    };

    const record = (
      item: PreparedPackage | CustomBoxOption,
      kind: 'pkg' | 'item'
    ) => {
      const info = getDiscountDisplayInfo(item, currency);
      if (!info.isDiscounted) return;

      if (kind === 'pkg') seenPkgIds.add(item.id);
      else seenItemIds.add(item.id);

      const pct = info.percentOff > 0 ? info.percentOff : 0;
      if (pct > maxPct) maxPct = pct;
      if (pct > 0 && pct < minPct) minPct = pct;

      const rawCats = (item.category || 'Gifts')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const uniqueParents = Array.from(new Set(rawCats.map(resolveParentCategory)));

      if (uniqueParents.length === 0) uniqueParents.push('All');

      uniqueParents.forEach((catName) => {
        const key = catName.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            name: catName,
            pkgIds: new Set(),
            itemIds: new Set(),
            maxPercent: 0,
            minPercent: Infinity,
            sampleLabel: info.badgeText || undefined,
          });
        }
        const entry = map.get(key)!;
        if (kind === 'pkg') entry.pkgIds.add(item.id);
        else entry.itemIds.add(item.id);
        if (pct > entry.maxPercent) entry.maxPercent = pct;
        if (pct > 0 && pct < entry.minPercent) entry.minPercent = pct;
        if (!entry.sampleLabel && info.badgeText) entry.sampleLabel = info.badgeText;
      });
    };

    packages.forEach((p) => record(p, 'pkg'));
    customItems.forEach((i) => record(i, 'item'));

    const summaries: DiscountedCategorySummary[] = Array.from(map.values())
      .map((entry) => {
        const pkgCount = entry.pkgIds.size;
        const customItemCount = entry.itemIds.size;
        return {
          name: entry.name,
          itemCount: pkgCount + customItemCount,
          pkgCount,
          customItemCount,
          maxPercentOff: entry.maxPercent,
          minPercentOff: entry.minPercent === Infinity ? entry.maxPercent : entry.minPercent,
          preferredMode: (pkgCount > 0 ? 'pkg' : 'build') as 'pkg' | 'build',
          sampleLabel: entry.sampleLabel,
        };
      })
      .sort((a, b) => {
        // Put higher discounts and larger item counts first
        if (b.maxPercentOff !== a.maxPercentOff) return b.maxPercentOff - a.maxPercentOff;
        return b.itemCount - a.itemCount;
      });

    return {
      categorySummaries: summaries,
      totalDiscountedItems: seenPkgIds.size + seenItemIds.size,
      overallMaxPercent: maxPct,
      overallMinPercent: minPct === Infinity ? maxPct : minPct,
    };
  }, [packages, customItems, categories, currency]);

  // Nothing discounted or dismissed for this session → don't render
  if (isDismissed || totalDiscountedItems === 0 || categorySummaries.length === 0) {
    return null;
  }

  const singleCat = categorySummaries.length === 1 ? categorySummaries[0] : null;

  const formatPercentText = (min: number, max: number, label?: string) => {
    if (max <= 0) return label || 'Special Offer';
    if (min > 0 && min < max) return `Up to ${max}% OFF`;
    return `${max}% OFF`;
  };

  const handleMainClick = () => {
    if (singleCat) {
      onSelectCategory(singleCat.name, singleCat.preferredMode);
    } else {
      setIsOpen((prev) => !prev);
    }
  };

  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDismissed(true);
    setIsOpen(false);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const primaryTitle = singleCat ? `${singleCat.name} Sale` : 'Special Discounts';
  const primarySubtitle = singleCat
    ? `${formatPercentText(singleCat.minPercentOff, singleCat.maxPercentOff, singleCat.sampleLabel)} · ${singleCat.itemCount} ${singleCat.itemCount === 1 ? 'item' : 'items'}`
    : `${formatPercentText(overallMinPercent, overallMaxPercent)} · ${categorySummaries.length} categories`;

  return (
    <div
      ref={containerRef}
      className={`fixed bottom-4 left-3 sm:bottom-6 sm:left-6 z-40 transition-all duration-500 ease-out ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0 pointer-events-none'
      }`}
    >
      {/* Multi-category selector popover (only shown when 2+ categories have discounts) */}
      {!singleCat && isOpen && (
        <div className="mb-2.5 w-72 sm:w-80 bg-[#FBF8F2]/98 backdrop-blur-md border border-[#B8944A]/60 rounded-2xl shadow-[0_18px_45px_-12px_rgba(36,26,21,0.4)] overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-[#241A15] to-[#3A2A20] text-[#FAF6EE] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E6D5B8]" />
              <span className="font-podium text-sm uppercase tracking-wider font-bold">
                Active Sale Categories
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-[#E6D5B8]/80 hover:text-white transition-colors cursor-pointer"
              aria-label="Close discount categories"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-2 max-h-64 overflow-y-auto divide-y divide-[#D8C6A8]/35">
            {categorySummaries.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onSelectCategory(cat.name, cat.preferredMode);
                }}
                className="w-full px-3 py-2.5 rounded-xl hover:bg-[#F3EAD8] transition-colors flex items-center justify-between gap-2 text-left cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#241A15] group-hover:text-[#8E6E2F] truncate">
                    {cat.name}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-[#756457] mt-0.5">
                    {cat.pkgCount > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Package className="w-3 h-3 text-[#B8944A]" />
                        {cat.pkgCount} pkg
                      </span>
                    )}
                    {cat.customItemCount > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Gift className="w-3 h-3 text-[#B8944A]" />
                        {cat.customItemCount} item{cat.customItemCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold tracking-wide">
                    {formatPercentText(cat.minPercentOff, cat.maxPercentOff, cat.sampleLabel)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8E6E2F] group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Floating Pill Button */}
      <div className="relative inline-flex items-center">
        {/* Dismiss X chip */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss discount notification"
          title="Hide"
          className="absolute -top-2 -right-2 z-20 w-5 h-5 rounded-full bg-[#241A15] hover:bg-[#3A2A20] text-[#E6D5B8] border border-[#D8C6A8]/80 shadow-md flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={handleMainClick}
          className="group relative flex items-center gap-2.5 sm:gap-3 pl-2 pr-3.5 sm:pr-4 py-2 rounded-full bg-gradient-to-r from-[#241A15] via-[#2F2119] to-[#241A15] hover:from-[#33231B] hover:to-[#241A15] border border-[#B8944A]/85 shadow-[0_12px_32px_-6px_rgba(36,26,21,0.55),0_0_0_1px_rgba(230,213,184,0.18)] hover:shadow-[0_16px_38px_-6px_rgba(184,148,74,0.45)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
        >
          {/* Left glowing icon badge */}
          <div className="relative flex-shrink-0">
            <span className="absolute inset-0 rounded-full bg-red-400/50 animate-ping" />
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-red-600 to-red-700 text-white flex items-center justify-center shadow-inner border border-red-300/60">
              <Tag className="w-4 h-4 sm:w-[18px] sm:h-[18px] -rotate-12 group-hover:rotate-0 transition-transform duration-300" />
            </div>
          </div>

          {/* Copy */}
          <div className="text-left leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-podium text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#FAF6EE]">
                {primaryTitle}
              </span>
              <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            </div>
            <div className="text-[10px] sm:text-[11px] font-inter font-bold text-[#E6D5B8] mt-0.5 whitespace-nowrap">
              {primarySubtitle}
            </div>
          </div>

          {/* Right directional icon */}
          <div className="w-6 h-6 rounded-full bg-[#B8944A]/20 border border-[#B8944A]/50 flex items-center justify-center text-[#E6D5B8] group-hover:bg-[#B8944A] group-hover:text-[#241A15] transition-all flex-shrink-0">
            {singleCat ? (
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            ) : (
              <ChevronUp
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            )}
          </div>
        </button>
      </div>
    </div>
  );
};
