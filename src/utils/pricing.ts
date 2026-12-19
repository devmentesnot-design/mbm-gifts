import type { GiftCategory } from '../data/giftsData';

export type AdjustmentType = 'discount' | 'increase';
export type AdjustmentValueType = 'percent' | 'fixed';
export type AdjustmentTargetScope = 'both' | 'packages' | 'custom_items';

export interface PriceSnapshotEntry {
  id: string;
  kind: 'package' | 'custom_item';
  name: string;
  previousPrice: number;
  previousOriginalPrice: number | null;
  previousPriceUsd: number | null;
  previousOriginalPriceUsd: number | null;
  previousDiscountLabel: string | null;
  newPrice: number;
  newOriginalPrice: number | null;
  newPriceUsd: number | null;
  newOriginalPriceUsd: number | null;
  newDiscountLabel: string | null;
}

export interface PriceAdjustmentRecord {
  id: string;
  label?: string;
  adjustmentType: AdjustmentType;
  valueType: AdjustmentValueType;
  amount: number;
  targetScope: AdjustmentTargetScope;
  categories: string[];
  affectedCount: number;
  reverted: boolean;
  snapshot: PriceSnapshotEntry[];
  createdBy?: string;
  createdAt: string;
  revertedAt?: string | null;
}

export interface PriceableItem {
  price: number;
  price_usd?: number;
  originalPrice?: number;
  originalPriceUsd?: number;
  discountLabel?: string;
  category?: string;
  hasCustomUnit?: boolean;
  customUnitMin?: number;
}

export interface DiscountDisplayInfo {
  isDiscounted: boolean;
  currentPrice: number;
  originalPrice: number | null;
  savingsAmount: number;
  percentOff: number;
  badgeText: string;
}

/**
 * Checks whether an item's category string matches a single target category
 * (exact match, compound "Parent > Sub" match, or slug match).
 */
export function matchesCategory(
  itemCat: string | undefined,
  targetCat: string,
  masterCategories?: GiftCategory[]
): boolean {
  if (!targetCat || !itemCat) return false;
  if (targetCat === 'All') return true;

  const targetLower = targetCat.toLowerCase().trim();
  const isCompoundTarget = targetLower.includes(' > ');
  const itemCats = itemCat
    .split(',')
    .map((c) => c.toLowerCase().trim())
    .filter(Boolean);

  for (const singleItemCat of itemCats) {
    if (isCompoundTarget) {
      if (singleItemCat === targetLower) return true;
    } else {
      if (singleItemCat === targetLower) return true;
      if (singleItemCat.startsWith(targetLower + ' > ')) return true;

      if (masterCategories && masterCategories.length > 0) {
        const catObj = masterCategories.find(
          (c) =>
            c.name.toLowerCase().trim() === targetLower ||
            (c.slug && c.slug.toLowerCase().trim() === targetLower)
        );
        if (catObj) {
          const slugLower = (catObj.slug || '').toLowerCase().trim();
          const nameLower = catObj.name.toLowerCase().trim();
          if (singleItemCat === nameLower || (slugLower && singleItemCat === slugLower)) return true;
          if (
            singleItemCat.startsWith(nameLower + ' > ') ||
            (slugLower && singleItemCat.startsWith(slugLower + ' > '))
          ) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

/**
 * Returns true if an item belongs to any of the selected categories.
 */
export function matchesAnyCategory(
  itemCat: string | undefined,
  selectedCategories: string[],
  masterCategories?: GiftCategory[]
): boolean {
  if (!selectedCategories || selectedCategories.length === 0) return false;
  return selectedCategories.some((cat) => matchesCategory(itemCat, cat, masterCategories));
}

/**
 * Calculates the new price, originalPrice, USD equivalents, and discount label
 * when applying a discount or price increase to an item.
 */
export function computeAdjustedPrices(
  item: PriceableItem,
  options: {
    adjustmentType: AdjustmentType;
    valueType: AdjustmentValueType;
    amount: number;
    label?: string;
    useOriginalBase?: boolean;
  }
): {
  newPrice: number;
  newOriginalPrice: number | null;
  newPriceUsd: number | null;
  newOriginalPriceUsd: number | null;
  newDiscountLabel: string | null;
  basePriceUsed: number;
  deltaEtb: number;
  clampedToZero: boolean;
} {
  const { adjustmentType, valueType, amount, label, useOriginalBase = true } = options;
  const safeAmount = Math.max(0, Number(amount) || 0);
  const currentPrice = Number(item.price) || 0;
  const hasExistingDiscount =
    item.originalPrice != null && Number(item.originalPrice) > currentPrice;

  // For discounts, default to calculating from originalPrice (if already discounted) to avoid double-discounting.
  // For increases, calculate from the current price (unless user explicitly toggles otherwise).
  const basePrice =
    adjustmentType === 'discount' && useOriginalBase && hasExistingDiscount
      ? Number(item.originalPrice)
      : currentPrice;

  const currentUsd = item.price_usd != null && item.price_usd > 0 ? Number(item.price_usd) : null;
  const hasExistingUsdDiscount =
    item.originalPriceUsd != null && currentUsd != null && Number(item.originalPriceUsd) > currentUsd;
  const baseUsd =
    currentUsd == null
      ? null
      : adjustmentType === 'discount' && useOriginalBase && hasExistingUsdDiscount
      ? Number(item.originalPriceUsd)
      : currentUsd;

  let rawNewPrice = basePrice;
  if (adjustmentType === 'discount') {
    rawNewPrice = valueType === 'percent'
      ? basePrice * (1 - safeAmount / 100)
      : basePrice - safeAmount;
  } else {
    rawNewPrice = valueType === 'percent'
      ? basePrice * (1 + safeAmount / 100)
      : basePrice + safeAmount;
  }

  const clampedToZero = rawNewPrice < 0;
  const newPrice = Math.max(0, Math.round(rawNewPrice));

  // Keep USD price synchronized proportionally (for %) or via approximate ETB/120 ratio (for fixed ETB)
  let newPriceUsd: number | null = currentUsd;
  if (baseUsd != null) {
    let rawNewUsd = baseUsd;
    if (valueType === 'percent') {
      rawNewUsd = adjustmentType === 'discount'
        ? baseUsd * (1 - safeAmount / 100)
        : baseUsd * (1 + safeAmount / 100);
    } else {
      const approxUsdDelta = safeAmount / 120;
      rawNewUsd = adjustmentType === 'discount'
        ? baseUsd - approxUsdDelta
        : baseUsd + approxUsdDelta;
    }
    newPriceUsd = Math.max(0, Math.round(rawNewUsd * 100) / 100);
  }

  let newOriginalPrice: number | null = null;
  let newOriginalPriceUsd: number | null = null;
  let newDiscountLabel: string | null = null;

  if (adjustmentType === 'discount' && newPrice < basePrice) {
    newOriginalPrice = Math.round(basePrice);
    newOriginalPriceUsd = baseUsd != null ? Math.round(baseUsd * 100) / 100 : null;
    const computedPercent = basePrice > 0
      ? Math.round(((basePrice - newPrice) / basePrice) * 100)
      : 0;
    const trimmedLabel = label?.trim();
    if (trimmedLabel) {
      newDiscountLabel = trimmedLabel;
    } else if (valueType === 'percent') {
      newDiscountLabel = `-${Number(safeAmount)}%`;
    } else {
      newDiscountLabel = computedPercent > 0 ? `-${computedPercent}%` : `-${Math.round(basePrice - newPrice)} ብር`;
    }
  } else if (adjustmentType === 'increase') {
    // When increasing price, clear old strikethrough if no longer discounted
    // (or if adding money directly to a category's normal price)
    newOriginalPrice = null;
    newOriginalPriceUsd = null;
    newDiscountLabel = null;
  }

  return {
    newPrice,
    newOriginalPrice,
    newPriceUsd,
    newOriginalPriceUsd,
    newDiscountLabel,
    basePriceUsed: basePrice,
    deltaEtb: newPrice - currentPrice,
    clampedToZero,
  };
}

/**
 * Computes discount display info for a product card, modal, or detail page.
 * Supports scalable unit pricing (e.g. cakes by KG) by scaling original price proportionally.
 */
export function getDiscountDisplayInfo(
  item: PriceableItem,
  currency: string = 'ETB',
  unitValue?: number
): DiscountDisplayInfo {
  const isUsd = currency === 'USD' || currency === 'INTERNATIONAL';
  const minUnit = item.hasCustomUnit && item.customUnitMin && item.customUnitMin > 0
    ? item.customUnitMin
    : 1;
  const effectiveUnit = item.hasCustomUnit && unitValue != null
    ? Math.max(minUnit, unitValue)
    : minUnit;
  const scale = item.hasCustomUnit ? effectiveUnit / minUnit : 1;

  const baseCurrent = isUsd
    ? (item.price_usd != null && item.price_usd > 0 ? item.price_usd : Math.round((item.price / 120) * 100) / 100)
    : Number(item.price) || 0;

  const currentPrice = isUsd
    ? Math.round(baseCurrent * scale * 100) / 100
    : Math.round(baseCurrent * scale);

  const hasEtbDiscount = item.originalPrice != null && Number(item.originalPrice) > Number(item.price);
  const hasUsdDiscount =
    item.originalPriceUsd != null &&
    item.price_usd != null &&
    Number(item.originalPriceUsd) > Number(item.price_usd);

  const isDiscounted = isUsd ? (hasUsdDiscount || hasEtbDiscount) : hasEtbDiscount;

  if (!isDiscounted) {
    return {
      isDiscounted: false,
      currentPrice,
      originalPrice: null,
      savingsAmount: 0,
      percentOff: 0,
      badgeText: '',
    };
  }

  const baseOriginal = isUsd
    ? (hasUsdDiscount
        ? Number(item.originalPriceUsd)
        : Math.round((Number(item.originalPrice) / 120) * 100) / 100)
    : Number(item.originalPrice);

  const originalPrice = isUsd
    ? Math.round(baseOriginal * scale * 100) / 100
    : Math.round(baseOriginal * scale);

  if (originalPrice <= currentPrice) {
    return {
      isDiscounted: false,
      currentPrice,
      originalPrice: null,
      savingsAmount: 0,
      percentOff: 0,
      badgeText: '',
    };
  }

  const savingsAmount = isUsd
    ? Math.round((originalPrice - currentPrice) * 100) / 100
    : Math.round(originalPrice - currentPrice);

  const percentOff = originalPrice > 0
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  const badgeText = item.discountLabel?.trim() || (percentOff > 0 ? `-${percentOff}%` : 'SALE');

  return {
    isDiscounted: true,
    currentPrice,
    originalPrice,
    savingsAmount,
    percentOff,
    badgeText,
  };
}

/**
 * Formats an adjustment summary string, e.g. "-10%", "+500 ብር", "+15%", "-200 ብር".
 */
export function formatAdjustmentAmount(
  adjustmentType: AdjustmentType,
  valueType: AdjustmentValueType,
  amount: number
): string {
  const sign = adjustmentType === 'discount' ? '-' : '+';
  if (valueType === 'percent') {
    return `${sign}${amount}%`;
  }
  return `${sign}${Number(amount).toLocaleString('en-US')} ብር`;
}
