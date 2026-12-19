import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { CORE_CATEGORY_SEO, createSlug, resolveCategorySEO, resolveProductSEO, FAQItem } from '../utils/seoData';
import type { PriceAdjustmentRecord } from '../utils/pricing';

export interface GiftCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  type?: 'package' | 'custom_item' | 'both';
  subcategories?: string[]; // Optional list of subcategory names (e.g. ['Muslim', 'Christian'])
  // Dedicated SEO Architecture Fields
  seoTitle?: string;
  metaDescription?: string;
  primaryKeyword?: string;
  relatedKeywords?: string[];
  h1Heading?: string;
  seoDescription?: string;
  bannerImage?: string;
  imageAlt?: string;
  faqs?: FAQItem[];
  isIndexed?: boolean;
}

export interface GiftBoxStyle {
  id: string;
  name: string;
  dimensions: string;
  price: number;      // ETB price (for LOCAL buyers)
  price_usd?: number; // USD price (for INTERNATIONAL buyers)
  color: string;
  image: string;
  description: string;
}

export const DEFAULT_CATEGORIES: GiftCategory[] = [
  {
    ...CORE_CATEGORY_SEO['birthday'],
    id: 'cat-birthday',
    description: 'Curated luxury birthday packages, celebration boxes, and surprises for him and her in Ethiopia.',
    type: 'both',
    subcategories: ['For Him', 'For Her', 'Luxury Sets'],
  },
  {
    ...CORE_CATEGORY_SEO['fathers-day'],
    id: 'cat-fathers-day',
    description: "Honor dad with executive leather hampers, personalized accessories, and luxury gift boxes in Addis Ababa.",
    type: 'package',
    subcategories: ['Executive', 'Watches & Wallets', 'Grooming'],
  },
  {
    ...CORE_CATEGORY_SEO['spiritual'],
    id: 'cat-spiritual',
    description: 'Sacred keepsakes, prayer sets, and faith-inspired gift boxes for Christian and Muslim traditions.',
    type: 'both',
    subcategories: ['Christian', 'Muslim'],
  },
  {
    ...CORE_CATEGORY_SEO['holiday'],
    id: 'cat-holiday',
    description: 'Festive seasonal gift hampers for Enkutatash, Genna Christmas, Fasika Easter, and Eid celebrations.',
    type: 'both',
    subcategories: ['Enkutatash', 'Genna Christmas', 'Fasika Easter', 'Eid'],
  },
  {
    ...CORE_CATEGORY_SEO['graduation'],
    id: 'cat-graduation',
    description: 'Commemorate university and high school graduation milestones with celebratory keepsake packages.',
    type: 'package',
    subcategories: ['Career Starter', 'Celebration Box'],
  },
  {
    ...CORE_CATEGORY_SEO['new-baby'],
    id: 'cat-new-baby',
    description: 'Sweet newborn welcome hampers, soft organic baby textiles, and new mother pampering boxes.',
    type: 'both',
    subcategories: ['Baby Boy', 'Baby Girl', 'New Mom Care'],
  },
  {
    ...CORE_CATEGORY_SEO['mothers-day'],
    id: 'cat-mothers-day',
    description: 'Show heartfelt gratitude to mothers with artisan chocolates, scented candles, and spa baskets.',
    type: 'package',
    subcategories: ['Spa & Relax', 'Chocolates & Scents'],
  },
  {
    ...CORE_CATEGORY_SEO['gifts-for-women'],
    id: 'cat-womens-package',
    description: 'Enchanting pamper boxes, delicate accessories, fragrances, and romantic gift hampers for her.',
    type: 'both',
    subcategories: ['Perfumes & Body', 'Jewelry & Watches', 'Romantic Box'],
  },
  {
    ...CORE_CATEGORY_SEO['gifts-for-men'],
    id: 'cat-mens-package',
    description: 'Executive men accessories, fine leather goods, wristwatches, and luxury gift hampers for him.',
    type: 'both',
    subcategories: ['Leather Wallets', 'Watches', 'Executive Desk'],
  }
];

export const DEFAULT_GIFT_BOXES: GiftBoxStyle[] = [];

export interface PackageItemDetail {
  id?: string;
  customItemId?: string;
  name: string;
  image: string;
  description: string;
  price?: number;
  price_usd?: number;
  // Per-item customization flags (mirrors CustomBoxOption fields)
  requiresCustomInput?: boolean;
  customInputType?: 'text' | 'image' | 'both';
  customInputLabel?: string;
  customizationSides?: 'single' | 'front_back';
  frontCustomType?: 'text' | 'image' | 'both';
  frontCustomLabel?: string;
  backCustomType?: 'text' | 'image' | 'both';
  backCustomLabel?: string;
  backCustomOptional?: boolean;
  backCustomPrice?: number;
  backCustomPriceUsd?: number;
}

// Size option for clothing / items with multiple sizes (S, M, L, XL...)
export interface SizeOption {
  label: string;           // e.g. 'S', 'M', 'L', 'XL', 'XXL'
  priceAdjustment?: number;    // Extra ETB cost for this size (0 = same price)
  priceAdjustmentUsd?: number; // Extra USD cost for this size
}

export interface PreparedPackage {
  id: string;
  name: string;
  category: 'Birthday' | 'Luxury' | 'Romance' | 'Corporate' | 'Anniversary' | string;
  price: number;      // ETB price (for LOCAL buyers)
  price_usd?: number; // USD price (for INTERNATIONAL buyers) — set independently by admin
  originalPrice?: number;    // Depreciated / pre-discount ETB price (shown struck through when > price)
  originalPriceUsd?: number; // Depreciated / pre-discount USD price
  discountLabel?: string;    // Optional badge label e.g. "-10%" or "Holiday Sale"
  rating: number;
  reviewsCount: number;
  badge?: string;
  shortDesc: string;
  image: string;
  itemsIncluded: string[];
  itemsIncludedDetailed?: PackageItemDetail[];
  popularFor: string;
  // Customer input requirement fields
  requiresCustomInput?: boolean;            // If true, customer must provide input when ordering
  customInputType?: 'text' | 'image' | 'both'; // What kind of input is needed (single-side or default)
  customInputLabel?: string;                // Prompt shown to customer (e.g. "Enter name to print")
  // Multi-Side Customization (Front & Back)
  customizationSides?: 'single' | 'front_back'; // 'single' (default) or 'front_back'
  frontCustomType?: 'text' | 'image' | 'both';
  frontCustomLabel?: string;
  backCustomType?: 'text' | 'image' | 'both';
  backCustomLabel?: string;
  backCustomOptional?: boolean;             // If true, buyer can choose Front Only or Front & Back
  backCustomPrice?: number;                 // Optional extra print cost for back in ETB
  backCustomPriceUsd?: number;              // Optional extra print cost for back in USD
  // Scalable unit / measurement fields (e.g. Cake by KG, Flowers by Stems, Chocolates by Pcs)
  hasCustomUnit?: boolean;
  customUnitName?: string;                  // e.g. 'kg', 'stems', 'pieces', 'servings', 'g'
  customUnitMin?: number;                   // Minimum value (e.g. 2 for cake)
  customUnitStep?: number;                  // Step increment (e.g. 1 or 0.5)
  customUnitMax?: number;                   // Maximum value (e.g. 10 or 50)
  customUnitPricePerUnit?: number;          // Explicit price per unit in ETB (optional)
  customUnitPricePerUnitUsd?: number;       // Explicit price per unit in USD (optional)
  // Size options (e.g. S, M, L, XL for clothing)
  hasSizeOptions?: boolean;
  sizeOptions?: SizeOption[];               // Available sizes defined by admin
  // SEO Architecture Fields
  slug?: string;
  seoTitle?: string;
  metaDescription?: string;
  h1Heading?: string;
  seoDescription?: string;
  primaryKeyword?: string;
  relatedKeywords?: string[];
  imageAlt?: string;
  isIndexed?: boolean;
}

export interface CustomBoxOption {
  id: string;
  name: string;
  category: 'box' | 'chocolate' | 'candle' | 'drink' | 'accessory' | 'personal' | string;
  price: number;      // ETB price (for LOCAL buyers)
  price_usd?: number; // USD price (for INTERNATIONAL buyers) — set independently by admin
  originalPrice?: number;    // Depreciated / pre-discount ETB price
  originalPriceUsd?: number; // Depreciated / pre-discount USD price
  discountLabel?: string;    // Optional badge label e.g. "-10%" or "Holiday Sale"
  image: string;
  description: string;
  // Customer input requirement fields
  requiresCustomInput?: boolean;
  customInputType?: 'text' | 'image' | 'both';
  customInputLabel?: string;
  // Multi-Side Customization (Front & Back)
  customizationSides?: 'single' | 'front_back';
  frontCustomType?: 'text' | 'image' | 'both';
  frontCustomLabel?: string;
  backCustomType?: 'text' | 'image' | 'both';
  backCustomLabel?: string;
  backCustomOptional?: boolean;
  backCustomPrice?: number;
  backCustomPriceUsd?: number;
  // Scalable unit / measurement fields (e.g. Cake by KG, Flowers by Stems, Chocolates by Pcs)
  hasCustomUnit?: boolean;
  customUnitName?: string;
  customUnitMin?: number;
  customUnitStep?: number;
  customUnitMax?: number;
  customUnitPricePerUnit?: number;
  customUnitPricePerUnitUsd?: number;
  // Size options (e.g. S, M, L, XL for clothing)
  hasSizeOptions?: boolean;
  sizeOptions?: SizeOption[];
}

// Fallback initial data in case DB is empty or fails
export const PREPARED_PACKAGES: PreparedPackage[] = [];

export const CUSTOM_ITEMS: CustomBoxOption[] = [];

// NO LONGER USING LOCALSTORAGE - All data in Supabase only

export const getStoredPackages = async (): Promise<PreparedPackage[]> => {
  if (!isSupabaseConfigured) {
    console.warn('⚠️ Supabase not configured, using defaults');
    return PREPARED_PACKAGES;
  }

  try {
    const { data, error } = await supabase.from('prepared_packages').select('*');
    
    if (error) {
      console.error('❌ Error fetching packages:', error);
      return [];
    }
    
    if (!data || data.length === 0) {
      console.log('📦 No packages in database');
      return [];
    }

    const mapped = data.map(item => {
      const generatedSlug = item.slug || createSlug(item.name);
      return {
        id: item.id,
        name: item.name,
        slug: generatedSlug,
        category: item.category,
        price: item.price,
        price_usd: item.price_usd ?? (item.price ? Math.round((item.price / 120) * 100) / 100 : undefined),
        originalPrice: item.original_price != null ? Number(item.original_price) : undefined,
        originalPriceUsd: item.original_price_usd != null ? Number(item.original_price_usd) : undefined,
        discountLabel: item.discount_label || undefined,
        rating: item.rating || 5.0,
        reviewsCount: item.reviews_count || 100,
        badge: item.badge,
        shortDesc: item.description || '',
        image: item.image,
        itemsIncluded: item.items_included || [],
        itemsIncludedDetailed: item.items_included_detailed || [],
        popularFor: item.popular_for || 'Gifting',
        requiresCustomInput: item.requires_custom_input || false,
        customInputType: item.custom_input_type || 'text',
        customInputLabel: item.custom_input_label || '',
        customizationSides: item.customization_sides || 'single',
        frontCustomType: item.front_custom_type || item.custom_input_type || 'both',
        frontCustomLabel: item.front_custom_label || item.custom_input_label || '',
        backCustomType: item.back_custom_type || 'both',
        backCustomLabel: item.back_custom_label || '',
        backCustomOptional: item.back_custom_optional ?? true,
        backCustomPrice: item.back_custom_price != null ? Number(item.back_custom_price) : undefined,
        backCustomPriceUsd: item.back_custom_price_usd != null ? Number(item.back_custom_price_usd) : undefined,
        hasCustomUnit: item.has_custom_unit || false,
        customUnitName: item.custom_unit_name || 'kg',
        customUnitMin: item.custom_unit_min != null ? Number(item.custom_unit_min) : 1,
        customUnitStep: item.custom_unit_step != null ? Number(item.custom_unit_step) : 1,
        customUnitMax: item.custom_unit_max != null ? Number(item.custom_unit_max) : 50,
        customUnitPricePerUnit: item.custom_unit_price_per_unit != null ? Number(item.custom_unit_price_per_unit) : undefined,
        customUnitPricePerUnitUsd: item.custom_unit_price_per_unit_usd != null ? Number(item.custom_unit_price_per_unit_usd) : undefined,
        hasSizeOptions: item.has_size_options || false,
        sizeOptions: Array.isArray(item.size_options)
          ? item.size_options
          : (typeof item.size_options === 'string' ? JSON.parse(item.size_options) : []),
        // SEO Fields
        seoTitle: item.seo_title || `${item.name} | Luxury Gift Box in Ethiopia | MBM Gifts`,
        metaDescription: item.meta_description || (item.description ? `${item.name}: ${item.description}` : `Order ${item.name} at MBM Gifts with hand delivery in Addis Ababa, Ethiopia.`),
        h1Heading: item.h1_heading || item.name,
        seoDescription: item.seo_description || '',
        primaryKeyword: item.primary_keyword || `${item.name} Ethiopia`,
        relatedKeywords: Array.isArray(item.related_keywords) ? item.related_keywords : [],
        imageAlt: item.image_alt || `${item.name} luxury gift package in Ethiopia`,
        isIndexed: item.is_indexed !== undefined ? item.is_indexed : true
      };
    });
    
    console.log('✅ Loaded', mapped.length, 'packages from Supabase');
    return mapped;
  } catch (err) {
    console.error('❌ Error loading packages:', err);
    return PREPARED_PACKAGES;
  }
};

export const saveStoredPackages = async (packages: PreparedPackage[]) => {
  console.log('💾 Saving', packages.length, 'packages to Supabase...');
  
  if (!isSupabaseConfigured) {
    console.error('❌ Supabase not configured!');
    return;
  }

  const formatPkg = (p: PreparedPackage, includeExtra = true, includeSeo = true) => {
    const slug = p.slug || createSlug(p.name);
    const base: any = {
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      price_usd: p.price_usd ?? null,
      original_price: p.originalPrice ?? null,
      original_price_usd: p.originalPriceUsd ?? null,
      discount_label: p.discountLabel ?? null,
      rating: p.rating,
      reviews_count: p.reviewsCount,
      badge: p.badge || null,
      description: p.shortDesc,
      image: p.image,
      items_included: p.itemsIncluded,
      items_included_detailed: p.itemsIncludedDetailed,
      popular_for: p.popularFor,
      requires_custom_input: p.requiresCustomInput || false,
      custom_input_type: p.customInputType || 'text',
      custom_input_label: p.customInputLabel || '',
      has_custom_unit: p.hasCustomUnit || false,
      custom_unit_name: p.customUnitName || 'kg',
      custom_unit_min: p.customUnitMin ?? 1,
      custom_unit_step: p.customUnitStep ?? 1,
      custom_unit_max: p.customUnitMax ?? 50,
      custom_unit_price_per_unit: p.customUnitPricePerUnit ?? null,
      custom_unit_price_per_unit_usd: p.customUnitPricePerUnitUsd ?? null
    };
    if (includeExtra) {
      base.customization_sides = p.customizationSides || 'single';
      base.front_custom_type = p.frontCustomType || p.customInputType || 'both';
      base.front_custom_label = p.frontCustomLabel || p.customInputLabel || '';
      base.back_custom_type = p.backCustomType || 'both';
      base.back_custom_label = p.backCustomLabel || '';
      base.back_custom_optional = p.backCustomOptional ?? true;
      base.back_custom_price = p.backCustomPrice ?? null;
      base.back_custom_price_usd = p.backCustomPriceUsd ?? null;
      base.has_size_options = p.hasSizeOptions || false;
      base.size_options = p.sizeOptions || [];
      base.original_price = p.originalPrice ?? null;
      base.original_price_usd = p.originalPriceUsd ?? null;
      base.discount_label = p.discountLabel ?? null;
    }
    if (includeSeo) {
      base.slug = slug;
      base.seo_title = p.seoTitle || null;
      base.meta_description = p.metaDescription || null;
      base.h1_heading = p.h1Heading || null;
      base.seo_description = p.seoDescription || null;
      base.primary_keyword = p.primaryKeyword || null;
      base.related_keywords = p.relatedKeywords || [];
      base.image_alt = p.imageAlt || null;
      base.is_indexed = p.isIndexed !== false;
    }
    return base;
  };

  try {
    const formatted = packages.map(p => formatPkg(p, true, true));
    const { error } = await supabase.from('prepared_packages').upsert(formatted, { onConflict: 'id' });
    
    if (error) {
      // If table doesn't have the new SEO or multi-side columns yet, retry with base columns
      if (error.message?.includes('column') || (error as any).code === '42703' || (error as any).code === 'PGRST204') {
        console.warn('⚠️ Some custom or SEO columns not found in database. Retrying with basic columns.');
        const fallbackFormatted = packages.map(p => formatPkg(p, false, false));
        const { error: fallbackError } = await supabase.from('prepared_packages').upsert(fallbackFormatted, { onConflict: 'id' });
        if (fallbackError) throw fallbackError;
      } else {
        throw error;
      }
    }
    
    console.log('✅ Saved', packages.length, 'packages to Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to save to Supabase:', err);
    throw err;
  }
};

export const saveSinglePackage = async (p: PreparedPackage) => {
  console.log('💾 Saving single package to Supabase:', p.id);
  if (!isSupabaseConfigured) return;
  try {
    const formatted: any = {
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      price_usd: p.price_usd ?? null,
      original_price: p.originalPrice ?? null,
      original_price_usd: p.originalPriceUsd ?? null,
      discount_label: p.discountLabel ?? null,
      rating: p.rating,
      reviews_count: p.reviewsCount,
      badge: p.badge || null,
      description: p.shortDesc,
      image: p.image,
      items_included: p.itemsIncluded,
      items_included_detailed: p.itemsIncludedDetailed,
      popular_for: p.popularFor,
      requires_custom_input: p.requiresCustomInput || false,
      custom_input_type: p.customInputType || 'text',
      custom_input_label: p.customInputLabel || '',
      customization_sides: p.customizationSides || 'single',
      front_custom_type: p.frontCustomType || p.customInputType || 'both',
      front_custom_label: p.frontCustomLabel || p.customInputLabel || '',
      back_custom_type: p.backCustomType || 'both',
      back_custom_label: p.backCustomLabel || '',
      back_custom_optional: p.backCustomOptional ?? true,
      back_custom_price: p.backCustomPrice ?? null,
      back_custom_price_usd: p.backCustomPriceUsd ?? null,
      has_custom_unit: p.hasCustomUnit || false,
      custom_unit_name: p.customUnitName || 'kg',
      custom_unit_min: p.customUnitMin ?? 1,
      custom_unit_step: p.customUnitStep ?? 1,
      custom_unit_max: p.customUnitMax ?? 50,
      custom_unit_price_per_unit: p.customUnitPricePerUnit ?? null,
      custom_unit_price_per_unit_usd: p.customUnitPricePerUnitUsd ?? null
    };

    const { error } = await supabase.from('prepared_packages').upsert([formatted], { onConflict: 'id' });
    if (error) {
      if (error.message?.includes('column') || (error as any).code === '42703' || (error as any).code === 'PGRST204') {
        console.warn('⚠️ Multi-side customization columns missing in Supabase. Saving base package data.');
        const fallback = { ...formatted };
        delete fallback.customization_sides;
        delete fallback.front_custom_type;
        delete fallback.front_custom_label;
        delete fallback.back_custom_type;
        delete fallback.back_custom_label;
        delete fallback.back_custom_optional;
        delete fallback.back_custom_price;
        delete fallback.back_custom_price_usd;
        delete fallback.original_price;
        delete fallback.original_price_usd;
        delete fallback.discount_label;
        const { error: fallbackError } = await supabase.from('prepared_packages').upsert([fallback], { onConflict: 'id' });
        if (fallbackError) throw fallbackError;
      } else {
        throw error;
      }
    }
    console.log('✅ Saved single package to Supabase successfully:', p.name);
  } catch (err) {
    console.error('❌ Failed to save single package to Supabase:', err);
    throw err;
  }
};

export const getStoredCustomItems = async (): Promise<CustomBoxOption[]> => {
  if (!isSupabaseConfigured) {
    console.warn('⚠️ Supabase not configured, using defaults');
    return CUSTOM_ITEMS;
  }

  try {
    const { data, error } = await supabase.from('custom_box_options').select('*');
    
    if (error) {
      console.error('❌ Error fetching custom items:', error);
      return [];
    }
    
    if (!data || data.length === 0) {
      console.log('📦 No custom items in database');
      return [];
    }

    const mapped = data.map(item => ({
      id: item.id,
      name: item.name,
      category: item.category,
      price: item.price,
      price_usd: item.price_usd ?? (item.price ? Math.round((item.price / 120) * 100) / 100 : undefined),
      originalPrice: item.original_price != null ? Number(item.original_price) : undefined,
      originalPriceUsd: item.original_price_usd != null ? Number(item.original_price_usd) : undefined,
      discountLabel: item.discount_label || undefined,
      image: item.image,
      description: item.description || item.name,
      requiresCustomInput: item.requires_custom_input || false,
      customInputType: item.custom_input_type || 'text',
      customInputLabel: item.custom_input_label || '',
      customizationSides: item.customization_sides || 'single',
      frontCustomType: item.front_custom_type || item.custom_input_type || 'both',
      frontCustomLabel: item.front_custom_label || item.custom_input_label || '',
      backCustomType: item.back_custom_type || 'both',
      backCustomLabel: item.back_custom_label || '',
      backCustomOptional: item.back_custom_optional ?? true,
      backCustomPrice: item.back_custom_price != null ? Number(item.back_custom_price) : undefined,
      backCustomPriceUsd: item.back_custom_price_usd != null ? Number(item.back_custom_price_usd) : undefined,
      hasCustomUnit: item.has_custom_unit || false,
      customUnitName: item.custom_unit_name || 'kg',
      customUnitMin: item.custom_unit_min != null ? Number(item.custom_unit_min) : 1,
      customUnitStep: item.custom_unit_step != null ? Number(item.custom_unit_step) : 1,
      customUnitMax: item.custom_unit_max != null ? Number(item.custom_unit_max) : 50,
      customUnitPricePerUnit: item.custom_unit_price_per_unit != null ? Number(item.custom_unit_price_per_unit) : undefined,
      customUnitPricePerUnitUsd: item.custom_unit_price_per_unit_usd != null ? Number(item.custom_unit_price_per_unit_usd) : undefined,
      hasSizeOptions: item.has_size_options || false,
      sizeOptions: Array.isArray(item.size_options)
        ? item.size_options
        : (typeof item.size_options === 'string' ? JSON.parse(item.size_options) : [])
    }));
    
    console.log('✅ Loaded', mapped.length, 'custom items from Supabase');
    return mapped;
  } catch (err) {
    console.error('❌ Error loading custom items:', err);
    return CUSTOM_ITEMS;
  }
};

export const saveStoredCustomItems = async (items: CustomBoxOption[]) => {
  console.log('💾 Saving', items.length, 'custom items to Supabase...');
  
  if (!isSupabaseConfigured) {
    console.error('❌ Supabase not configured!');
    throw new Error('Supabase not configured - cannot save custom items');
  }

  const formatItem = (item: CustomBoxOption, includeExtra = true) => {
    const base: any = {
      id: item.id,
      name: item.name,
      category: item.category,
      price: item.price,
      price_usd: item.price_usd ?? null,
      original_price: item.originalPrice ?? null,
      original_price_usd: item.originalPriceUsd ?? null,
      discount_label: item.discountLabel ?? null,
      image: item.image,
      description: item.description,
      requires_custom_input: item.requiresCustomInput || false,
      custom_input_type: item.customInputType || 'text',
      custom_input_label: item.customInputLabel || '',
      has_custom_unit: item.hasCustomUnit || false,
      custom_unit_name: item.customUnitName || 'kg',
      custom_unit_min: item.customUnitMin ?? 1,
      custom_unit_step: item.customUnitStep ?? 1,
      custom_unit_max: item.customUnitMax ?? 50,
      custom_unit_price_per_unit: item.customUnitPricePerUnit ?? null,
      custom_unit_price_per_unit_usd: item.customUnitPricePerUnitUsd ?? null
    };
    if (includeExtra) {
      base.customization_sides = item.customizationSides || 'single';
      base.front_custom_type = item.frontCustomType || item.customInputType || 'both';
      base.front_custom_label = item.frontCustomLabel || item.customInputLabel || '';
      base.back_custom_type = item.backCustomType || 'both';
      base.back_custom_label = item.backCustomLabel || '';
      base.back_custom_optional = item.backCustomOptional ?? true;
      base.back_custom_price = item.backCustomPrice ?? null;
      base.back_custom_price_usd = item.backCustomPriceUsd ?? null;
      base.has_size_options = item.hasSizeOptions || false;
      base.size_options = item.sizeOptions || [];
      base.original_price = item.originalPrice ?? null;
      base.original_price_usd = item.originalPriceUsd ?? null;
      base.discount_label = item.discountLabel ?? null;
    }
    return base;
  };

  try {
    const formatted = items.map(item => formatItem(item, true));
    const { error } = await supabase.from('custom_box_options').upsert(formatted, { onConflict: 'id' });
    
    if (error) {
      if (error.message?.includes('column') || (error as any).code === '42703' || (error as any).code === 'PGRST204') {
        console.warn('⚠️ Extra customization columns not found in database. Retrying without new columns.');
        const fallbackFormatted = items.map(item => formatItem(item, false));
        const { error: fallbackError } = await supabase.from('custom_box_options').upsert(fallbackFormatted, { onConflict: 'id' });
        if (fallbackError) throw fallbackError;
      } else {
        throw error;
      }
    }
    
    console.log('✅ Saved', items.length, 'custom items to Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to save to Supabase:', err);
    throw err;
  }
};

export const saveSingleCustomItem = async (item: CustomBoxOption) => {
  console.log('💾 Saving single custom item to Supabase:', item.id);
  if (!isSupabaseConfigured) return;
  try {
    const formatted: any = {
      id: item.id,
      name: item.name,
      category: item.category,
      price: item.price,
      price_usd: item.price_usd ?? null,
      original_price: item.originalPrice ?? null,
      original_price_usd: item.originalPriceUsd ?? null,
      discount_label: item.discountLabel ?? null,
      image: item.image,
      description: item.description,
      requires_custom_input: item.requiresCustomInput || false,
      custom_input_type: item.customInputType || 'text',
      custom_input_label: item.customInputLabel || '',
      customization_sides: item.customizationSides || 'single',
      front_custom_type: item.frontCustomType || item.customInputType || 'both',
      front_custom_label: item.frontCustomLabel || item.customInputLabel || '',
      back_custom_type: item.backCustomType || 'both',
      back_custom_label: item.backCustomLabel || '',
      back_custom_optional: item.backCustomOptional ?? true,
      back_custom_price: item.backCustomPrice ?? null,
      back_custom_price_usd: item.backCustomPriceUsd ?? null,
      has_custom_unit: item.hasCustomUnit || false,
      custom_unit_name: item.customUnitName || 'kg',
      custom_unit_min: item.customUnitMin ?? 1,
      custom_unit_step: item.customUnitStep ?? 1,
      custom_unit_max: item.customUnitMax ?? 50,
      custom_unit_price_per_unit: item.customUnitPricePerUnit ?? null,
      custom_unit_price_per_unit_usd: item.customUnitPricePerUnitUsd ?? null
    };

    const { error } = await supabase.from('custom_box_options').upsert([formatted], { onConflict: 'id' });
    if (error) {
      if (error.message?.includes('column') || (error as any).code === '42703' || (error as any).code === 'PGRST204') {
        console.warn('⚠️ Multi-side customization columns missing in Supabase. Saving base custom item data.');
        const fallback = { ...formatted };
        delete fallback.customization_sides;
        delete fallback.front_custom_type;
        delete fallback.front_custom_label;
        delete fallback.back_custom_type;
        delete fallback.back_custom_label;
        delete fallback.back_custom_optional;
        delete fallback.back_custom_price;
        delete fallback.back_custom_price_usd;
        delete fallback.original_price;
        delete fallback.original_price_usd;
        delete fallback.discount_label;
        const { error: fallbackError } = await supabase.from('custom_box_options').upsert([fallback], { onConflict: 'id' });
        if (fallbackError) throw fallbackError;
      } else {
        throw error;
      }
    }
    console.log('✅ Saved single custom item to Supabase successfully:', item.name);
  } catch (err) {
    console.error('❌ Failed to save single custom item to Supabase:', err);
    throw err;
  }
};

/**
 * Helper to calculate the single-item price when a scalable unit is selected.
 * (e.g. 3 kg of a cake with min 2 kg and base price 2400 ETB -> 3600 ETB)
 */
export const calculateCustomUnitPrice = (
  item: PreparedPackage | CustomBoxOption,
  unitValue: number,
  currencyOrMarket: string = 'ETB'
): number => {
  const isUsd = currencyOrMarket === 'USD' || currencyOrMarket === 'INTERNATIONAL';
  const basePrice = isUsd
    ? (item.price_usd != null && item.price_usd > 0 ? item.price_usd : Math.round((item.price / 120) * 100) / 100)
    : item.price;

  if (!item.hasCustomUnit) {
    return basePrice;
  }

  const minUnit = item.customUnitMin && item.customUnitMin > 0 ? item.customUnitMin : 1;
  const effectiveUnit = Math.max(minUnit, unitValue);

  // ── Source-of-truth: `price` is the total at the minimum unit.
  // We derive pricePerUnit from it so the modal ALWAYS matches the card.
  // NOTE: customUnitPricePerUnit is intentionally ignored here because it can
  // be stale/mismatched with the `price` field, which is what the admin sets
  // and what the shop card displays.
  const pricePerUnit = basePrice / minUnit;
  const calculated = pricePerUnit * effectiveUnit;
  return isUsd ? Math.round(calculated * 100) / 100 : Math.round(calculated);
};


export const getStoredOrders = async (): Promise<any[]> => {
  if (!isSupabaseConfigured) {
    console.warn('⚠️ Supabase not configured');
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Error fetching orders:', error);
      return [];
    }

    if (!data || data.length === 0) {
      console.log('📦 No orders in database');
      return [];
    }

    const mapped = data.map(o => {
      const custInfo = o.customer_info || {};
      const deliveryDate = custInfo.deliveryDate || custInfo.delivery_date || o.delivery_date || undefined;
      const deliveryTime = custInfo.deliveryTime || custInfo.delivery_time || o.delivery_time || undefined;
      let deliveryScheduleStatus = custInfo.deliveryScheduleStatus || custInfo.delivery_schedule_status || o.delivery_schedule_status;
      if (!deliveryScheduleStatus) {
        if (deliveryDate) {
          deliveryScheduleStatus = 'Scheduled';
        } else {
          deliveryScheduleStatus = 'Not Recorded';
        }
      }

      return {
        id: o.id,
        createdAt: o.created_at ? new Date(o.created_at).toLocaleString() : new Date().toLocaleString(),
        status: o.status,
        customer: {
          ...custInfo,
          deliveryDate,
          deliveryTime,
          deliveryScheduleStatus,
        },
        deliveryDate,
        deliveryTime,
        deliveryScheduleStatus,
        items: o.items,
        subtotal: o.subtotal,
        shipping: o.shipping,
        total: o.total,
        paymentMethod: o.payment_method,
        paymentReceiptUrl: o.payment_receipt_url,
        giftBoxStyle: o.gift_box_style,
        giftBoxPrice: o.gift_box_price,
        buyerMarket: o.buyer_market || 'ETHIOPIA',
        currency: o.currency || 'ETB',
        deliveryFee: o.delivery_fee || 0,
        chapaTxRef: o.chapa_tx_ref || null,
        paymentStatus: o.payment_status || (o.payment_receipt_url ? (o.payment_method?.includes('Manual') ? 'UNDER_REVIEW' : 'PAID') : 'PENDING_PAYMENT'),
        senderName: o.sender_name || null,
        transactionId: o.transaction_id || null,
        rejectionReason: o.rejection_reason || null,
        paymentSubmittedAt: o.payment_submitted_at || null,
        reviewedAt: o.reviewed_at || null,
        reviewedBy: o.reviewed_by || null,
      };
    });
    
    console.log('✅ Loaded', mapped.length, 'orders from Supabase');
    return mapped;
  } catch (err) {
    console.error('❌ Error loading orders:', err);
    return [];
  }
};

export const saveSingleOrder = async (order: any) => {
  console.log('💾 Saving single order to Supabase:', order.id);
  
  if (!isSupabaseConfigured) {
    console.error('❌ Supabase not configured!');
    throw new Error('Supabase not configured - cannot save order');
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    console.log('👤 Order creator user ID:', session?.user?.id || 'GUEST / ANONYMOUS');
    
    const chosenDate = order.customer?.deliveryDate || order.deliveryDate || null;
    const chosenTime = order.customer?.deliveryTime || order.deliveryTime || null;
    const scheduleStatus = order.customer?.deliveryScheduleStatus || order.deliveryScheduleStatus || (chosenDate ? 'Scheduled' : 'Not Recorded');

    const formattedOrder = {
      id: order.id,
      user_id: session?.user?.id || order.userId || null,
      status: order.status || 'Pending',
      customer_info: {
        ...(order.customer || {}),
        deliveryDate: chosenDate,
        deliveryTime: chosenTime,
        deliveryScheduleStatus: scheduleStatus,
      },
      items: order.items,
      subtotal: order.subtotal,
      shipping: order.shipping || 0,
      total: order.total,
      payment_method: order.paymentMethod,
      payment_receipt_url: order.paymentReceiptUrl || null,
      gift_box_style: order.giftBoxStyle || null,
      gift_box_price: order.giftBoxPrice || 0,
      buyer_market: order.buyerMarket || 'ETHIOPIA',
      currency: order.currency || 'ETB',
      delivery_fee: order.deliveryFee || 0,
      chapa_tx_ref: order.chapaTxRef || null,
      payment_status: order.paymentStatus || 'PENDING_PAYMENT',
      sender_name: order.senderName || null,
      transaction_id: order.transactionId || null,
      rejection_reason: order.rejectionReason || null,
      payment_submitted_at: order.paymentSubmittedAt || (order.paymentStatus === 'UNDER_REVIEW' || order.paymentReceiptUrl ? new Date().toISOString() : null),
      reviewed_at: order.reviewedAt || null,
      reviewed_by: order.reviewedBy || null,
    };
    
    console.log('📝 Formatted order payload for DB:', formattedOrder);
    
    const { data, error } = await supabase.from('orders').upsert([formattedOrder], { onConflict: 'id' });
    
    if (error) {
      console.error('❌ Supabase order save error:', error);
      throw error;
    }
    
    console.log('✅ Order', order.id, 'saved to Supabase successfully');
    return data;
  } catch (err) {
    console.error('❌ Failed to save order to Supabase:', err);
    throw err;
  }
};

export const updateOrderStatusInDb = async (orderId: string, newStatus: string) => {
  console.log('📝 Updating order status in Supabase:', orderId, '→', newStatus);
  
  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured');
  }

  const { data, error } = await supabase
    .from('orders')
    .update({ status: newStatus })
    .eq('id', orderId);

  if (error) {
    console.error('❌ Failed to update order status in Supabase:', error);
    throw error;
  }

  console.log('✅ Order status updated in Supabase');
  return data;
};

export const updatePaymentVerificationInDb = async (
  orderId: string,
  updates: {
    paymentStatus: string;
    orderStatus?: string;
    rejectionReason?: string | null;
    reviewedBy?: string | null;
    reviewedAt?: string | null;
  }
) => {
  console.log('📝 Updating payment verification in Supabase:', orderId, updates);

  if (!isSupabaseConfigured) {
    throw new Error('Supabase not configured');
  }

  const payload: any = {
    payment_status: updates.paymentStatus,
    reviewed_at: updates.reviewedAt || new Date().toISOString(),
    reviewed_by: updates.reviewedBy || 'Admin',
  };

  if (updates.rejectionReason !== undefined) {
    payload.rejection_reason = updates.rejectionReason;
  }

  if (updates.orderStatus) {
    payload.status = updates.orderStatus;
  }

  const { data, error } = await supabase
    .from('orders')
    .update(payload)
    .eq('id', orderId);

  if (error) {
    console.error('❌ Failed to update payment verification in Supabase:', error);
    throw error;
  }

  console.log('✅ Payment verification updated in Supabase for order:', orderId);
  return data;
};

export const saveStoredOrders = async (orders: any[]) => {
  console.log('💾 Saving', orders.length, 'orders to Supabase...');
  
  if (!isSupabaseConfigured) {
    console.error('❌ Supabase not configured!');
    throw new Error('Supabase not configured - cannot save orders');
  }

  if (orders.length === 0) {
    return;
  }

  for (const order of orders) {
    await saveSingleOrder(order);
  }
};

export const getStoredCategories = async (): Promise<GiftCategory[]> => {
  if (!isSupabaseConfigured) {
    console.warn('⚠️ Supabase not configured, using defaults');
    return DEFAULT_CATEGORIES;
  }

  try {
    const { data, error } = await supabase.from('categories').select('*');
    
    if (error) {
      console.error('❌ Error fetching categories:', error);
      return DEFAULT_CATEGORIES;
    }
    
    if (!data || data.length === 0) {
      console.log('📦 No categories in database, using default categories');
      return DEFAULT_CATEGORIES;
    }

    const localOverrides = (() => {
      try {
        const raw = localStorage.getItem('mbm_seo_categories_override');
        return raw ? (JSON.parse(raw) as GiftCategory[]) : [];
      } catch {
        return [];
      }
    })();

    const mapped = data.map(c => {
      const slug = c.slug || createSlug(c.name);
      const fallbackSEO = resolveCategorySEO(slug, DEFAULT_CATEGORIES);
      const localOverride = localOverrides.find(lo => lo.id === c.id || lo.name === c.name || lo.slug === slug);
      const defaultCat = DEFAULT_CATEGORIES.find(
        dc => dc.id === c.id || dc.name.toLowerCase().trim() === c.name.toLowerCase().trim() || dc.slug === slug
      );

      return {
        id: c.id,
        name: c.name,
        slug: slug,
        description: c.description || fallbackSEO.seoDescription || '',
        image: c.image || c.banner_image,
        type: c.type || defaultCat?.type || 'package',
        subcategories: Array.isArray(c.subcategories) ? c.subcategories : [],
        // SEO Fields with local/default fallbacks
        seoTitle: c.seo_title || localOverride?.seoTitle || fallbackSEO.seoTitle,
        metaDescription: c.meta_description || localOverride?.metaDescription || fallbackSEO.metaDescription,
        primaryKeyword: c.primary_keyword || localOverride?.primaryKeyword || fallbackSEO.primaryKeyword,
        relatedKeywords: (Array.isArray(c.related_keywords) && c.related_keywords.length > 0)
          ? c.related_keywords
          : (localOverride?.relatedKeywords || fallbackSEO.relatedKeywords),
        h1Heading: c.h1_heading || localOverride?.h1Heading || fallbackSEO.h1Heading,
        seoDescription: c.seo_description || localOverride?.seoDescription || fallbackSEO.seoDescription,
        bannerImage: c.banner_image || c.image || localOverride?.bannerImage || fallbackSEO.bannerImage,
        imageAlt: c.image_alt || localOverride?.imageAlt || fallbackSEO.imageAlt,
        faqs: (Array.isArray(c.faqs) && c.faqs.length > 0)
          ? c.faqs
          : (localOverride?.faqs || fallbackSEO.faqs),
        isIndexed: c.is_indexed !== undefined
          ? c.is_indexed
          : (localOverride?.isIndexed !== undefined ? localOverride.isIndexed : fallbackSEO.isIndexed)
      };
    });
    
    console.log('✅ Loaded', mapped.length, 'categories from Supabase');
    return mapped;
  } catch (err) {
    console.error('❌ Error loading categories:', err);
    return DEFAULT_CATEGORIES;
  }
};

export const saveStoredCategories = async (categories: GiftCategory[]) => {
  console.log('💾 Saving', categories.length, 'categories to Supabase...');
  
  // Cache in localStorage to ensure changes persist regardless of DB schema state
  try {
    localStorage.setItem('mbm_seo_categories_override', JSON.stringify(categories));
  } catch (e) {
    console.warn('Could not cache categories override in localStorage', e);
  }

  if (!isSupabaseConfigured) {
    console.error('❌ Supabase not configured!');
    return;
  }

  const fullPayload = categories.map(c => ({
    id: c.id,
    name: c.name,
    slug: c.slug || createSlug(c.name),
    description: c.description,
    image: c.image ?? null,
    type: c.type ?? 'both',
    subcategories: c.subcategories ?? [],
    seo_title: c.seoTitle ?? null,
    meta_description: c.metaDescription ?? null,
    primary_keyword: c.primaryKeyword ?? null,
    related_keywords: c.relatedKeywords ?? [],
    h1_heading: c.h1Heading ?? null,
    seo_description: c.seoDescription ?? null,
    banner_image: c.bannerImage ?? null,
    image_alt: c.imageAlt ?? null,
    faqs: c.faqs ?? [],
    is_indexed: c.isIndexed !== false
  }));

  try {
    const { error } = await supabase.from('categories').upsert(fullPayload, { onConflict: 'id' });
    
    if (error) {
      if (error.message?.includes('column') || (error as any).code === '42703' || (error as any).code === 'PGRST204') {
        console.warn('⚠️ Extra SEO columns not found in database categories table. Saving base columns. (Run SEO_COLUMNS_MIGRATION.sql in Supabase)');
        const basePayload = categories.map(c => ({
          id: c.id,
          name: c.name,
          slug: c.slug || createSlug(c.name),
          description: c.description,
          image: c.image ?? null,
          type: c.type ?? 'both',
          subcategories: c.subcategories ?? []
        }));
        const { error: baseError } = await supabase.from('categories').upsert(basePayload, { onConflict: 'id' });
        if (baseError) throw baseError;
      } else {
        throw error;
      }
    }
    
    console.log('✅ Saved', categories.length, 'categories to Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to save categories to Supabase:', err);
    throw err;
  }
};

export const getStoredGiftBoxes = async (): Promise<GiftBoxStyle[]> => {
  if (!isSupabaseConfigured) {
    console.warn('⚠️ Supabase not configured, using defaults');
    return DEFAULT_GIFT_BOXES;
  }

  try {
    const { data, error } = await supabase.from('gift_boxes').select('*');
    
    if (error) {
      console.error('❌ Error fetching gift boxes:', error);
      return [];
    }
    
    if (!data || data.length === 0) {
      console.log('📦 No gift boxes in database');
      return [];
    }

    const mapped = data.map(b => ({
      id: b.id,
      name: b.name,
      dimensions: b.dimensions,
      price: b.price,
      price_usd: b.price_usd ?? (b.price ? Math.round((b.price / 120) * 100) / 100 : undefined),
      color: b.color,
      image: b.image,
      description: b.description
    }));
    
    console.log('✅ Loaded', mapped.length, 'gift boxes from Supabase');
    return mapped;
  } catch (err) {
    console.error('❌ Error loading gift boxes:', err);
    return DEFAULT_GIFT_BOXES;
  }
};

export const saveStoredGiftBoxes = async (boxes: GiftBoxStyle[]) => {
  console.log('💾 Saving', boxes.length, 'gift boxes...');
  
  if (!isSupabaseConfigured) {
    localStorage.setItem('mbm_stored_gift_boxes_v2', JSON.stringify(boxes));
    return;
  }

  try {
    const { error } = await supabase.from('gift_boxes').upsert(boxes, { onConflict: 'id' });
    
    if (error) {
      console.error('❌ Supabase save error:', error);
      throw error;
    }
    
    console.log('✅ Saved', boxes.length, 'gift boxes to Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to save to Supabase:', err);
    throw err;
  }
};

export const deleteStoredCategory = async (id: string) => {
  console.log('🗑️ Deleting category from Supabase:', id);
  if (!isSupabaseConfigured) return;
  try {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) {
      console.error('❌ Supabase delete category error:', error);
      throw error;
    }
    console.log('✅ Deleted category', id, 'from Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to delete category from Supabase:', err);
    throw err;
  }
};

export const deleteStoredPackage = async (id: string) => {
  console.log('🗑️ Deleting package from Supabase:', id);
  if (!isSupabaseConfigured) return;
  try {
    const { error } = await supabase.from('prepared_packages').delete().eq('id', id);
    if (error) {
      console.error('❌ Supabase delete package error:', error);
      throw error;
    }
    console.log('✅ Deleted package', id, 'from Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to delete package from Supabase:', err);
    throw err;
  }
};

export const deleteStoredCustomItem = async (id: string) => {
  console.log('🗑️ Deleting custom item from Supabase:', id);
  if (!isSupabaseConfigured) return;
  try {
    const { error } = await supabase.from('custom_box_options').delete().eq('id', id);
    if (error) {
      console.error('❌ Supabase delete custom item error:', error);
      throw error;
    }
    console.log('✅ Deleted custom item', id, 'from Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to delete custom item from Supabase:', err);
    throw err;
  }
};

export const deleteStoredGiftBox = async (id: string) => {
  console.log('🗑️ Deleting gift box from Supabase:', id);
  if (!isSupabaseConfigured) return;
  try {
    const { error } = await supabase.from('gift_boxes').delete().eq('id', id);
    if (error) {
      console.error('❌ Supabase delete gift box error:', error);
      throw error;
    }
    console.log('✅ Deleted gift box', id, 'from Supabase successfully');
  } catch (err) {
    console.error('❌ Failed to delete gift box from Supabase:', err);
    throw err;
  }
};

// Seed initial data into Supabase (run once on first load)
export const seedInitialData = async () => {
  if (!isSupabaseConfigured) {
    console.log('⚠️ Supabase not configured, skipping seed');
    return;
  }

  try {
    console.log('🌱 Checking if database needs seeding...');

    // Check if we already have data
    const { data: existingPackages } = await supabase.from('prepared_packages').select('id').limit(1);
    const { data: existingItems } = await supabase.from('custom_box_options').select('id').limit(1);
    const { data: existingCategories } = await supabase.from('categories').select('id').limit(1);
    const { data: existingBoxes } = await supabase.from('gift_boxes').select('id').limit(1);

    let seeded = false;

    console.log('🌱 Seeding initial data into database...');

    // Seed packages
    // Removed to prevent auto-seeding if user intentionally deletes all packages
    // if (!existingPackages || existingPackages.length === 0) {
    //   await saveStoredPackages(PREPARED_PACKAGES);
    //   console.log('✅ Seeded', PREPARED_PACKAGES.length, 'packages');
    //   seeded = true;
    // }

    // Seed custom items
    // Removed to prevent auto-seeding if user intentionally deletes all custom items
    // if (!existingItems || existingItems.length === 0) {
    //   await saveStoredCustomItems(CUSTOM_ITEMS);
    //   console.log('✅ Seeded', CUSTOM_ITEMS.length, 'custom items');
    //   seeded = true;
    // }

    // Seed categories
    // Removed to prevent auto-seeding if user intentionally deletes all categories
    // if (!existingCategories || existingCategories.length === 0) {
    //   await saveStoredCategories(DEFAULT_CATEGORIES);
    //   console.log('✅ Seeded', DEFAULT_CATEGORIES.length, 'categories');
    //   seeded = true;
    // }

    // Seed gift boxes
    // Removed to prevent auto-seeding if user intentionally deletes all gift boxes
    // if (!existingBoxes || existingBoxes.length === 0) {
    //   await saveStoredGiftBoxes(DEFAULT_GIFT_BOXES);
    //   console.log('✅ Seeded', DEFAULT_GIFT_BOXES.length, 'gift box styles');
    //   seeded = true;
    // }

    if (seeded) {
      console.log('🎉 Database seeding complete!');
    } else {
      console.log('✅ Database already has data, skipping seed');
    }
  } catch (err) {
    console.error('❌ Error seeding database:', err);
  }
};

// ============================================================================
// DISCOUNT & PRICE ADJUSTMENT HELPERS
// ============================================================================

export interface DiscountSchemaStatus {
  packagesHasColumns: boolean;
  customItemsHasColumns: boolean;
  historyTableExists: boolean;
}

/**
 * Checks whether DISCOUNTS_MIGRATION.sql has been executed in Supabase.
 */
export const checkDiscountSchemaStatus = async (): Promise<DiscountSchemaStatus> => {
  if (!isSupabaseConfigured) {
    return {
      packagesHasColumns: false,
      customItemsHasColumns: false,
      historyTableExists: false,
    };
  }

  const checkQuery = async (table: string, columns: string): Promise<boolean> => {
    try {
      const { error } = await supabase.from(table).select(columns).limit(1);
      if (error) {
        const msg = (error.message || '').toLowerCase();
        const code = (error as any).code || '';
        if (
          code === '42703' ||
          code === '42P01' ||
          code === 'PGRST204' ||
          code === 'PGRST205' ||
          msg.includes('column') ||
          msg.includes('does not exist') ||
          msg.includes('could not find')
        ) {
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  const [packagesHasColumns, customItemsHasColumns, historyTableExists] = await Promise.all([
    checkQuery('prepared_packages', 'id, original_price, original_price_usd, discount_label'),
    checkQuery('custom_box_options', 'id, original_price, original_price_usd, discount_label'),
    checkQuery('price_adjustments', 'id'),
  ]);

  return {
    packagesHasColumns,
    customItemsHasColumns,
    historyTableExists,
  };
};

/**
 * Loads price adjustment campaign history from Supabase.
 */
export const getPriceAdjustments = async (): Promise<PriceAdjustmentRecord[]> => {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('price_adjustments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('⚠️ Could not load price_adjustments (run DISCOUNTS_MIGRATION.sql):', error.message);
      return [];
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      label: row.label || undefined,
      adjustmentType: row.adjustment_type,
      valueType: row.value_type,
      amount: Number(row.amount) || 0,
      targetScope: row.target_scope,
      categories: Array.isArray(row.categories) ? row.categories : [],
      affectedCount: Number(row.affected_count) || 0,
      reverted: Boolean(row.reverted),
      snapshot: Array.isArray(row.snapshot) ? row.snapshot : [],
      createdBy: row.created_by || undefined,
      createdAt: row.created_at || new Date().toISOString(),
      revertedAt: row.reverted_at || null,
    }));
  } catch (err) {
    console.warn('⚠️ Failed fetching price_adjustments:', err);
    return [];
  }
};

/**
 * Saves a new price adjustment record to Supabase history.
 */
export const savePriceAdjustment = async (record: PriceAdjustmentRecord): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;
  try {
    const payload = {
      id: record.id,
      label: record.label || null,
      adjustment_type: record.adjustmentType,
      value_type: record.valueType,
      amount: record.amount,
      target_scope: record.targetScope,
      categories: record.categories,
      affected_count: record.affectedCount,
      reverted: record.reverted,
      snapshot: record.snapshot,
      created_by: record.createdBy || null,
      created_at: record.createdAt,
      reverted_at: record.revertedAt || null,
    };

    const { error } = await supabase
      .from('price_adjustments')
      .upsert([payload], { onConflict: 'id' });

    if (error) {
      console.warn('⚠️ Could not save price adjustment log:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('⚠️ Error saving price adjustment log:', err);
    return false;
  }
};

/**
 * Marks a price adjustment campaign as reverted in Supabase.
 */
export const markPriceAdjustmentReverted = async (id: string): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;
  try {
    const { error } = await supabase
      .from('price_adjustments')
      .update({ reverted: true, reverted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.warn('⚠️ Could not mark price adjustment reverted:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('⚠️ Error marking price adjustment reverted:', err);
    return false;
  }
};

/**
 * Deletes a price adjustment history record from Supabase.
 */
export const deletePriceAdjustment = async (id: string): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;
  try {
    const { error } = await supabase
      .from('price_adjustments')
      .delete()
      .eq('id', id);

    if (error) {
      console.warn('⚠️ Could not delete price adjustment record:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('⚠️ Error deleting price adjustment record:', err);
    return false;
  }
};

/**
 * Updates only price / discount fields on targeted rows of prepared_packages or custom_box_options.
 * Returns { ok, usedFallback, error }.
 */
export const applyBulkPriceUpdatesToDb = async (
  table: 'prepared_packages' | 'custom_box_options',
  updates: Array<{
    id: string;
    price: number;
    price_usd?: number | null;
    originalPrice?: number | null;
    originalPriceUsd?: number | null;
    discountLabel?: string | null;
  }>
): Promise<{ ok: boolean; usedFallback: boolean; error?: string }> => {
  if (!isSupabaseConfigured) {
    return { ok: false, usedFallback: false, error: 'Supabase not configured' };
  }
  if (updates.length === 0) {
    return { ok: true, usedFallback: false };
  }

  let usedFallback = false;

  for (const u of updates) {
    const fullPayload: Record<string, any> = {
      price: u.price,
      price_usd: u.price_usd ?? null,
      original_price: u.originalPrice ?? null,
      original_price_usd: u.originalPriceUsd ?? null,
      discount_label: u.discountLabel ?? null,
    };

    const { error } = await supabase.from(table).update(fullPayload).eq('id', u.id);
    if (error) {
      const msg = (error.message || '').toLowerCase();
      const code = (error as any).code || '';
      if (
        code === '42703' ||
        code === 'PGRST204' ||
        msg.includes('column') ||
        msg.includes('original_price') ||
        msg.includes('discount_label')
      ) {
        usedFallback = true;
        const basePayload: Record<string, any> = {
          price: u.price,
          price_usd: u.price_usd ?? null,
        };
        const { error: baseError } = await supabase.from(table).update(basePayload).eq('id', u.id);
        if (baseError) {
          return { ok: false, usedFallback, error: baseError.message };
        }
      } else {
        return { ok: false, usedFallback, error: error.message };
      }
    }
  }

  return { ok: true, usedFallback };
};
