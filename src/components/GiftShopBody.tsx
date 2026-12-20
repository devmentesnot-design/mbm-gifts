import React, { useState, useMemo, useEffect, useRef } from 'react';
import { PreparedPackage, CustomBoxOption, GiftCategory, GiftBoxStyle, CUSTOM_ITEMS, PREPARED_PACKAGES, calculateCustomUnitPrice } from '../data/giftsData';
import {
  ShoppingBag,
  Star,
  Eye,
  X,
  Check,
  Search,
  Filter,
  Plus,
  Minus,
  PackageCheck,
  Sparkles,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Camera,
  FileText,
  Upload,
  Loader2,
  PenTool,
  Gift,
  Wand2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarket } from '../context/MarketContext';
import { formatPrice } from '../utils/currency';
import { getDiscountDisplayInfo } from '../utils/pricing';
import { uploadToCloudinary } from '../utils/cloudinary';
import { MultiSideCustomizationSection } from './MultiSideCustomizationSection';
import { CategorySeoSection } from './CategorySeoSection';
import { resolveCategorySEO, createSlug } from '../utils/seoData';

interface GiftShopBodyProps {
  packages?: PreparedPackage[];
  customItems?: CustomBoxOption[];
  categories?: GiftCategory[];
  giftBoxes?: GiftBoxStyle[];
  onAddToCartPrepared: (
    pkg: PreparedPackage,
    note?: string,
    customerInputText?: string,
    customerInputImageUrl?: string,
    customUnitValue?: number,
    customUnitName?: string,
    unitCalculatedPrice?: number,
    customSidesSelected?: 'front_only' | 'front_and_back',
    frontInputText?: string,
    frontInputImageUrl?: string,
    backInputText?: string,
    backInputImageUrl?: string,
    backSidePrice?: number,
    selectedSize?: string
  ) => void;
  onAddToCartCustom: (customBox: {
    boxStyle?: CustomBoxOption;
    selectedItems: CustomBoxOption[];
    cardMessage?: string;
    ribbonColor?: string;
    totalPrice?: number;
    customerInputText?: string;
    customerInputImageUrl?: string;
    customSidesSelected?: 'front_only' | 'front_and_back';
    frontInputText?: string;
    frontInputImageUrl?: string;
    backInputText?: string;
    backInputImageUrl?: string;
    backSidePrice?: number;
    customUnitValue?: number;
    customUnitName?: string;
    unitCalculatedPrice?: number;
    selectedSize?: string;
  }) => void;
  onViewPackageDetail?: (pkgId: string) => void;
  categoryJump?: {
    category: string;
    mode?: 'pkg' | 'build';
    token: number;
  } | null;
}

export const GiftShopBody: React.FC<GiftShopBodyProps> = ({
  packages = PREPARED_PACKAGES,
  customItems = CUSTOM_ITEMS,
  categories = [],
  giftBoxes = [],
  onAddToCartPrepared,
  onAddToCartCustom,
  onViewPackageDetail,
  categoryJump,
}) => {
  const { t, lang } = useLanguage();
  const { buyerMarket, currency } = useMarket();
  const [mode, setMode] = useState<'pkg' | 'build'>('pkg');

  const selectCategoryWithRoute = (categoryKey: string) => {
    setActiveCategory(categoryKey);
    if (typeof window === 'undefined') return;

    let targetPath = '/';
    if (categoryKey && categoryKey !== 'All') {
      if (categoryKey.includes(' > ')) {
        const [parentName, subName] = categoryKey.split(' > ').map((s) => s.trim());
        const parentObj = categories.find(
          (c) => c.name.toLowerCase().trim() === parentName.toLowerCase()
        );
        const parentSlug =
          parentObj?.slug ||
          resolveCategorySEO(parentName, categories).slug ||
          createSlug(parentName);
        targetPath = `/${parentSlug}/${createSlug(subName)}`;
      } else {
        const catObj = categories.find(
          (c) => c.name.toLowerCase().trim() === categoryKey.toLowerCase().trim()
        );
        const slug =
          catObj?.slug ||
          resolveCategorySEO(categoryKey, categories).slug ||
          createSlug(categoryKey);
        targetPath = slug === 'gifts' ? '/' : `/${slug}`;
      }
    }

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const getCategoryLabel = (cat: string) => {
    if (cat === 'All') return t('shop.all');
    if (lang === 'am') {
      const map: Record<string, string> = {
        'Birthday': 'ልደት',
        'Romance': 'ፍቅር',
        'Luxury': 'ልዩ ቅንጦት',
        'Corporate': 'የድርጅት',
        'Anniversary': 'የጋብቻ አመት',
        'Self-Care': 'የግል እንክብካቤ',
        'Wedding': 'ሰርግ',
        'Chocolates': 'ቸኮሌቶች',
        'Candles': 'ሻማዎች',
        'Accessories': 'መለዋወጫዎች',
        'Leather Goods': 'የቆዳ እቃዎች',
        'Glassware': 'ብርጭቆዎች',
      };
      return map[cat] || cat;
    }
    return cat;
  };

  // Market Price Helpers
  const getPkgPrice = (pkg: PreparedPackage): number => {
    if (pkg.hasCustomUnit) {
      // Use the same formula as the modal so card price === modal opening price
      return calculateCustomUnitPrice(pkg, pkg.customUnitMin && pkg.customUnitMin > 0 ? pkg.customUnitMin : 1, buyerMarket === 'INTERNATIONAL' ? 'INTERNATIONAL' : 'ETB');
    }
    if (buyerMarket === 'INTERNATIONAL') {
      if (pkg.price_usd != null && pkg.price_usd > 0) return pkg.price_usd;
      return Math.round((pkg.price / 120) * 100) / 100;
    }
    return pkg.price;
  };

  const getItemPrice = (item: CustomBoxOption): number => {
    if (item.hasCustomUnit) {
      return calculateCustomUnitPrice(item, item.customUnitMin && item.customUnitMin > 0 ? item.customUnitMin : 1, buyerMarket === 'INTERNATIONAL' ? 'INTERNATIONAL' : 'ETB');
    }
    if (buyerMarket === 'INTERNATIONAL') {
      if (item.price_usd != null && item.price_usd > 0) return item.price_usd;
      return Math.round((item.price / 120) * 100) / 100;
    }
    return item.price;
  };
  
  // Shared Filter State
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('default');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isMobileCategoryOpen, setIsMobileCategoryOpen] = useState<boolean>(false);
  const [expandedShopCategories, setExpandedShopCategories] = useState<Set<string>>(new Set());
  const [pkgPage, setPkgPage] = useState(1);
  const [buildPage, setBuildPage] = useState(1);
  const SHOP_PAGE_SIZE = 20; // 5 rows × 4 cols

  // Prepared Packages State
  const [selectedModalPkg, setSelectedModalPkg] = useState<PreparedPackage | null>(null);
  const [selectedCustomItemModal, setSelectedCustomItemModal] = useState<CustomBoxOption | null>(null);
  const [modalUnitValue, setModalUnitValue] = useState<number>(1);
  const [giftNote, setGiftNote] = useState<string>('');

  // Customer Customization State (for modals & direct add prompts)
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [customSidesSelected, setCustomSidesSelected] = useState<'front_only' | 'front_and_back'>('front_only');
  const [frontCustomText, setFrontCustomText] = useState<string>('');
  const [frontCustomImageUrl, setFrontCustomImageUrl] = useState<string>('');
  const [backCustomText, setBackCustomText] = useState<string>('');
  const [backCustomImageUrl, setBackCustomImageUrl] = useState<string>('');
  const [customPromptTarget, setCustomPromptTarget] = useState<{
    pkg?: PreparedPackage;
    item?: CustomBoxOption;
  } | null>(null);

  const resetCustomizationState = (target?: PreparedPackage | CustomBoxOption | null) => {
    if (target?.customizationSides === 'front_back' && target.backCustomOptional === false) {
      setCustomSidesSelected('front_and_back');
    } else {
      setCustomSidesSelected('front_only');
    }
    setFrontCustomText('');
    setFrontCustomImageUrl('');
    setBackCustomText('');
    setBackCustomImageUrl('');
    if (target?.hasSizeOptions && target.sizeOptions && target.sizeOptions.length > 0) {
      setSelectedSize(target.sizeOptions[0].label);
    } else {
      setSelectedSize('');
    }
  };

  // Helper: auto-detect if a package contains any sub-item that requires client customization
  const getEffectivePkg = (pkg: PreparedPackage): PreparedPackage => {
    if (pkg.requiresCustomInput) return pkg;
    const detailed = pkg.itemsIncludedDetailed || [];
    const items = detailed.length > 0
      ? detailed.map(i => i.name)
      : (pkg.itemsIncluded || []);
    const pool = (customItems && customItems.length > 0) ? customItems : CUSTOM_ITEMS;
    const match = pool.find(ci =>
      ci.requiresCustomInput && (
        detailed.some(d => d.customItemId && d.customItemId === ci.id) ||
        items.some(itemName => itemName && ci.name && (
          itemName.toLowerCase().trim() === ci.name.toLowerCase().trim() ||
          itemName.toLowerCase().includes(ci.name.toLowerCase()) ||
          ci.name.toLowerCase().includes(itemName.toLowerCase())
        ))
      )
    );
    if (!match) return pkg;
    return {
      ...pkg,
      requiresCustomInput: true,
      customInputType: pkg.customInputType || match.customInputType || 'both',
      customInputLabel: pkg.customInputLabel || match.customInputLabel || `Customization for ${match.name}`,
      customizationSides: pkg.customizationSides || match.customizationSides || 'single',
      frontCustomType: pkg.frontCustomType || match.frontCustomType || match.customInputType || 'both',
      frontCustomLabel: pkg.frontCustomLabel || match.frontCustomLabel || match.customInputLabel || `Front for ${match.name}`,
      backCustomType: pkg.backCustomType || match.backCustomType || 'both',
      backCustomLabel: pkg.backCustomLabel || match.backCustomLabel || '',
      backCustomOptional: pkg.backCustomOptional ?? match.backCustomOptional ?? true,
      backCustomPrice: pkg.backCustomPrice ?? match.backCustomPrice,
      backCustomPriceUsd: pkg.backCustomPriceUsd ?? match.backCustomPriceUsd,
    };
  };

  // Helper: returns true only when the package actually has sub-items that need customization.
  // Used to prevent showing the customization box when requiresCustomInput is set on the
  // package-level DB record but no concrete customizable sub-items were detected.
  const pkgHasCustomizableSubItems = (pkg: PreparedPackage): boolean => {
    const pool = (customItems && customItems.length > 0) ? customItems : CUSTOM_ITEMS;
    const detailed = pkg.itemsIncludedDetailed || [];
    if (detailed.length > 0) {
      return detailed.some(sub => {
        if (sub.requiresCustomInput) return true;
        const ci = sub.customItemId
          ? pool.find(c => c.id === sub.customItemId)
          : pool.find(c => sub.name && c.name && sub.name.toLowerCase().trim() === c.name.toLowerCase().trim());
        return ci ? !!ci.requiresCustomInput : false;
      });
    }
    // Fall back to itemsIncluded name matching
    const names = pkg.itemsIncluded || [];
    return names.some(name =>
      pool.some(ci => ci.requiresCustomInput && ci.name && (
        name.toLowerCase().trim() === ci.name.toLowerCase().trim() ||
        name.toLowerCase().includes(ci.name.toLowerCase()) ||
        ci.name.toLowerCase().includes(name.toLowerCase())
      ))
    );
  };

  const validateCustomizationInputs = (target: PreparedPackage | CustomBoxOption): boolean => {
    const effectiveTarget = ('category' in target && (target as any).itemsIncluded)
      ? getEffectivePkg(target as PreparedPackage)
      : target;

    if (!effectiveTarget.requiresCustomInput) return true;

    if (effectiveTarget.customizationSides === 'front_back') {
      const frontType = effectiveTarget.frontCustomType || effectiveTarget.customInputType || 'text';
      const backType = effectiveTarget.backCustomType || 'text';
      const frontPrompt = effectiveTarget.frontCustomLabel || effectiveTarget.customInputLabel || 'Front side';
      const backPrompt = effectiveTarget.backCustomLabel || 'Back side';

      // For 'both': customer must provide at least one of text OR image (not both required)
      if (frontType === 'text' && !frontCustomText.trim()) {
        alert(`Please fill in required front text: ${frontPrompt}`);
        return false;
      }
      if (frontType === 'image' && !frontCustomImageUrl) {
        alert('Please upload your front photo.');
        return false;
      }
      if (frontType === 'both' && !frontCustomText.trim() && !frontCustomImageUrl) {
        alert(`Please provide at least a text or photo for the front side: ${frontPrompt}`);
        return false;
      }

      if (customSidesSelected === 'front_and_back') {
        if (backType === 'text' && !backCustomText.trim()) {
          alert(`Please fill in required back text: ${backPrompt}`);
          return false;
        }
        if (backType === 'image' && !backCustomImageUrl) {
          alert('Please upload your back photo.');
          return false;
        }
        if (backType === 'both' && !backCustomText.trim() && !backCustomImageUrl) {
          alert(`Please provide at least a text or photo for the back side: ${backPrompt}`);
          return false;
        }
      }
      return true;
    }

    const inputType = target.customInputType || 'text';
    if (inputType === 'text' && !frontCustomText.trim()) {
      alert(`Please fill in required custom text: ${target.customInputLabel || 'Custom text'}`);
      return false;
    }
    if (inputType === 'image' && !frontCustomImageUrl) {
      alert('Please upload your custom photo before adding to cart.');
      return false;
    }
    if (inputType === 'both' && !frontCustomText.trim() && !frontCustomImageUrl) {
      alert(`Please provide at least a text or photo for: ${target.customInputLabel || 'customization'}`);
      return false;
    }
    return true;
  };

  // Custom Build State (Cart)
  const [customCart, setCustomCart] = useState<Record<string, number>>({});
  
  // Automatic signature gift box (complimentary inclusion or configured default)
  const automaticBox: CustomBoxOption = {
    id: giftBoxes[0]?.id || 'box-automatic-signature',
    name: giftBoxes[0]?.name || 'Signature MBM Crimson Velvet Keepsake Box',
    category: 'box',
    price: giftBoxes[0]?.price || 0,
    image: giftBoxes[0]?.image || '/header_hero.jpg',
    description: giftBoxes[0]?.description || 'Complimentary signature deep red box lined with plush velvet lining & gold foil embossing.',
  };

  // Dynamically compute available categories strictly from master DB categories
  const dynamicCategories = useMemo(() => {
    const list: string[] = ['All'];
    const added = new Set<string>(['All']);

    if (categories && categories.length > 0) {
      const allowedType = mode === 'pkg' ? ['package', 'both'] : ['custom_item', 'both'];
      categories.forEach(c => {
        const catType = c.type || 'both';
        if (allowedType.includes(catType)) {
          if (!added.has(c.name)) {
            added.add(c.name);
            list.push(c.name);
          }
        }
      });
    } else {
      // Fallback only if database categories array is empty
      if (mode === 'pkg') {
        packages.forEach(p => {
          if (p.category) {
            p.category.split(',').forEach(c => {
              const trimmed = c.trim();
              if (trimmed && !added.has(trimmed)) {
                added.add(trimmed);
                list.push(trimmed);
              }
            });
          }
        });
      } else {
        customItems.forEach(i => {
          if (i.category) {
            i.category.split(',').forEach(c => {
              const trimmed = c.trim();
              if (trimmed && !added.has(trimmed)) {
                added.add(trimmed);
                list.push(trimmed);
              }
            });
          }
        });
      }
    }

    return list;
  }, [mode, categories, packages, customItems]);

  // Full GiftCategory objects for currently relevant categories (for subcategory data)
  const dynamicCategoryObjects = useMemo(() => {
    if (!categories || categories.length === 0) return [];

    if (mode === 'pkg') {
      const pkgCats = categories.filter(c => !c.type || c.type === 'package' || c.type === 'both');
      return pkgCats.map(cat => {
        const catNameLower = cat.name.toLowerCase().trim();
        const subSet = new Set<string>();

        // 1. Subcategories explicitly stored in DB on this category
        if (Array.isArray(cat.subcategories)) {
          cat.subcategories.forEach(s => {
            if (s && typeof s === 'string' && s.trim()) {
              subSet.add(s.trim());
            }
          });
        }

        // 2. Subcategories found in actual packages (e.g. "spritual > christian")
        packages.forEach(p => {
          if (!p.category) return;
          p.category.split(',').forEach(pc => {
            const trimmed = pc.trim();
            const lower = trimmed.toLowerCase();
            if (lower.startsWith(catNameLower + ' > ')) {
              const sub = trimmed.slice(catNameLower.length + 3).trim();
              if (sub) {
                const exists = Array.from(subSet).some(existing => existing.toLowerCase() === sub.toLowerCase());
                if (!exists) subSet.add(sub);
              }
            }
          });
        });

        if (subSet.size > 0) {
          const subs = Array.from(subSet).map(s => s.charAt(0).toUpperCase() + s.slice(1));
          return { ...cat, subcategories: subs };
        }
        return { ...cat, subcategories: [] };
      });
    } else {
      // Build Your Own: use DB custom_item/both categories with their DB subcategories
      return categories.filter(c => c.type === 'custom_item' || c.type === 'both');
    }
  }, [mode, categories, packages]);

  // Handle outside click for sort menu
  const sortMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Reset to page 1 whenever filter/search/mode changes
  useEffect(() => { setPkgPage(1); setBuildPage(1); }, [activeCategory, searchTerm, mode]);

  // Respond to external category jump requests (e.g. FloatingDiscountButton)
  useEffect(() => {
    if (!categoryJump) return;
    if (categoryJump.mode) {
      setMode(categoryJump.mode);
    }
    setSearchTerm('');
    setPkgPage(1);
    setBuildPage(1);
    selectCategoryWithRoute(categoryJump.category);

    const timer = window.setTimeout(() => {
      const el = document.getElementById('packages');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);

    return () => window.clearTimeout(timer);
  }, [categoryJump?.token]);

  // Precise category matcher — no fuzzy/substring logic to avoid cross-category contamination.
  // Items store their category as either:
  //   • "Men's Gifts"             (parent only)
  //   • "Men's Gifts > Wallets"   (compound parent > subcategory)
  //   • "Men's Gifts, Women's Gifts" (comma-separated multi-category)
  //
  // activeCat is either:
  //   • "All"                      → show everything
  //   • "Men's Gifts"              → show all men's items (parent-only OR compound starting with "Men's Gifts > ")
  //   • "Men's Gifts > Wallets"    → show only items whose compound category exactly matches
  const isCategoryMatch = (itemCat: string, activeCat: string): boolean => {
    if (!activeCat || activeCat === 'All') return true;
    if (!itemCat) return false;

    const activeLower = activeCat.toLowerCase().trim();
    const isCompoundFilter = activeLower.includes(' > ');

    // Each item can have comma-separated categories
    const itemCats = itemCat.split(',').map(c => c.toLowerCase().trim()).filter(Boolean);

    for (const singleItemCat of itemCats) {
      if (isCompoundFilter) {
        // Compound filter "Men's Gifts > Wallets" — item must match exactly
        if (singleItemCat === activeLower) return true;
      } else {
        // Parent-only filter "Men's Gifts" — match exact OR compound items under this parent
        if (singleItemCat === activeLower) return true;
        // Match compound stored items: "men's gifts > wallets" when filtering by "men's gifts"
        if (singleItemCat.startsWith(activeLower + ' > ')) return true;

        // Also resolve via slug (e.g. slug "mens-gifts" vs name "Men's Gifts")
        if (categories && categories.length > 0) {
          const catObj = categories.find(
            c => c.name.toLowerCase().trim() === activeLower || c.slug.toLowerCase().trim() === activeLower
          );
          if (catObj) {
            const slugLower = catObj.slug.toLowerCase().trim();
            const nameLower = catObj.name.toLowerCase().trim();
            if (singleItemCat === slugLower || singleItemCat === nameLower) return true;
            if (singleItemCat.startsWith(nameLower + ' > ') || singleItemCat.startsWith(slugLower + ' > ')) return true;
          }
        }
      }
    }

    return false;
  };

  // Resolved SEO metadata for the currently active category
  const currentSeo = useMemo(() => resolveCategorySEO(activeCategory, categories), [activeCategory, categories]);

  // Filtered & Sorted Packages with Smart Keyword / Multi-Word Matching
  const filteredPackages = useMemo(() => {
    let result = [...packages];
    
    // Category filter
    if (activeCategory !== 'All') {
      result = result.filter(p => isCategoryMatch(p.category, activeCategory));
    }

    // Smart Multi-Word / Keyword Search
    const searchWords = searchTerm.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (searchWords.length > 0) {
      result = result.filter(p => {
        const searchableText = [
          p.name,
          p.category,
          p.badge || '',
          p.shortDesc || '',
          p.popularFor || '',
          ...(p.itemsIncluded || []),
          ...(p.itemsIncludedDetailed?.map(d => `${d.name} ${d.description}`) || []),
        ].join(' ').toLowerCase();
        
        return searchWords.every(word => searchableText.includes(word));
      });
    }

    if (sortBy === 'price-asc') {
      result.sort((a, b) => getPkgPrice(a) - getPkgPrice(b));
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => getPkgPrice(b) - getPkgPrice(a));
    }

    return result;
  }, [packages, activeCategory, searchTerm, sortBy, categories, buyerMarket]);

  // Filtered & Sorted Custom Items with Smart Keyword Matching
  const filteredCustomItems = useMemo(() => {
    let result = [...customItems];
    if (activeCategory !== 'All') {
      result = result.filter(i => isCategoryMatch(i.category, activeCategory));
    }
    
    // Smart Multi-Word / Keyword Search
    const searchWords = searchTerm.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (searchWords.length > 0) {
      result = result.filter(item => {
        const searchableText = [
          item.name,
          item.category,
          item.description || '',
        ].join(' ').toLowerCase();
        
        return searchWords.every(word => searchableText.includes(word));
      });
    }

    if (sortBy === 'price-asc') {
      result.sort((a, b) => getItemPrice(a) - getItemPrice(b));
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => getItemPrice(b) - getItemPrice(a));
    }
    
    return result;
  }, [customItems, activeCategory, searchTerm, sortBy, categories, buyerMarket]);

  // In "All" mode: select exactly ONE representative item per category
  const onePackagePerCategory = useMemo(() => {
    const nonAll = dynamicCategories.filter(c => c !== 'All');
    const result: Array<{ pkg: PreparedPackage; category: string }> = [];
    const usedIds = new Set<string>();

    for (const cat of nonAll) {
      const matching = packages.filter(p => isCategoryMatch(p.category, cat));
      if (matching.length === 0) continue;
      // Pick an available item not already chosen for another category
      const pick = matching.find(p => !usedIds.has(p.id));
      if (pick) {
        usedIds.add(pick.id);
        result.push({ pkg: pick, category: cat });
      }
    }
    return result;
  }, [dynamicCategories, packages, categories]);

  // In "All" mode: select exactly ONE representative custom item per category (e.g. 1 drink, 1 flower)
  const oneCustomItemPerCategory = useMemo(() => {
    const nonAll = dynamicCategories.filter(c => c !== 'All');
    const result: Array<{ item: CustomBoxOption; category: string }> = [];
    const usedIds = new Set<string>();

    for (const cat of nonAll) {
      const matching = customItems.filter(i => isCategoryMatch(i.category, cat));
      if (matching.length === 0) continue;
      // Pick an available item not already chosen for another category
      const pick = matching.find(i => !usedIds.has(i.id));
      if (pick) {
        usedIds.add(pick.id);
        result.push({ item: pick, category: cat });
      }
    }
    return result;
  }, [dynamicCategories, customItems, categories]);

  const handleModalAdd = () => {
    if (selectedModalPkg) {
      if (pkgHasCustomizableSubItems(selectedModalPkg) && !validateCustomizationInputs(selectedModalPkg)) return;

      const isMulti = selectedModalPkg.customizationSides === 'front_back';
      const backPrice = (isMulti && customSidesSelected === 'front_and_back')
        ? (currency === 'USD' ? (selectedModalPkg.backCustomPriceUsd || 0) : (selectedModalPkg.backCustomPrice || 0))
        : 0;

      const baseUnitCalculated = selectedModalPkg.hasCustomUnit
        ? calculateCustomUnitPrice(selectedModalPkg, modalUnitValue, currency)
        : undefined;

      const unitCalculatedPrice = baseUnitCalculated != null
        ? baseUnitCalculated + backPrice
        : undefined;

      onAddToCartPrepared(
        selectedModalPkg,
        giftNote,
        frontCustomText,
        frontCustomImageUrl,
        selectedModalPkg.hasCustomUnit ? modalUnitValue : undefined,
        selectedModalPkg.hasCustomUnit ? (selectedModalPkg.customUnitName || 'kg') : undefined,
        unitCalculatedPrice,
        isMulti ? customSidesSelected : undefined,
        isMulti ? frontCustomText : undefined,
        isMulti ? frontCustomImageUrl : undefined,
        isMulti && customSidesSelected === 'front_and_back' ? backCustomText : undefined,
        isMulti && customSidesSelected === 'front_and_back' ? backCustomImageUrl : undefined,
        backPrice,
        selectedModalPkg.hasSizeOptions ? selectedSize : undefined
      );
      setSelectedModalPkg(null);
      setGiftNote('');
      resetCustomizationState();
    }
  };

  const handleCustomQtyChange = (id: string, delta: number) => {
    setCustomCart(prev => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      const newCart = { ...prev };
      if (next === 0) {
        delete newCart[id];
      } else {
        newCart[id] = next;
      }
      return newCart;
    });
  };

  const customCartSummary = useMemo(() => {
    let count = 0;
    let total = 0;
    const selectedItemsList: CustomBoxOption[] = [];
    Object.entries(customCart).forEach(([id, qty]) => {
      const item = customItems.find(i => i.id === id);
      if (item) {
        const itemPrice = getItemPrice(item);
        count += qty;
        total += itemPrice * qty;
        for (let i=0; i<qty; i++) {
          selectedItemsList.push(item);
        }
      }
    });
    return { count, total, selectedItemsList };
  }, [customCart, customItems, buyerMarket]);

  const handleAddCustomBoxToCart = () => {
    if (customCartSummary.count === 0) return;
    onAddToCartCustom({
      boxStyle: automaticBox,
      selectedItems: customCartSummary.selectedItemsList,
      cardMessage: '', 
      ribbonColor: 'Gold Satin Ribbon',
      totalPrice: customCartSummary.total,
    });
    setCustomCart({}); // Reset cart
  };

  const getItemDetails = (pkg: PreparedPackage) => {
    if (pkg.itemsIncludedDetailed && pkg.itemsIncludedDetailed.length > 0) {
      return pkg.itemsIncludedDetailed;
    }
    return pkg.itemsIncluded.map((itemName) => {
      const matched = CUSTOM_ITEMS.find(
        (c) => c.name.toLowerCase().includes(itemName.toLowerCase()) || itemName.toLowerCase().includes(c.name.toLowerCase())
      );
      if (matched) {
        return {
          name: itemName,
          image: matched.image,
          description: matched.description,
        };
      }
      return {
        name: itemName,
        image: pkg.image,
        description: 'Hand-selected premium gift component curated for this luxury package.',
      };
    });
  };

  const handlePackageClick = (pkg: PreparedPackage) => {
    const effectivePkg = getEffectivePkg(pkg);
    if (onViewPackageDetail) {
      onViewPackageDetail(effectivePkg.id);
    } else {
      setSelectedModalPkg(effectivePkg);
      setModalUnitValue(effectivePkg.hasCustomUnit ? (effectivePkg.customUnitMin || 1) : 1);
      resetCustomizationState(effectivePkg);
    }
  };

  // Helper: renders a single package card
  const renderPkgCard = (pkg: PreparedPackage, targetCategory?: string) => {
    const effectivePkg = getEffectivePkg(pkg);
    const cats = pkg.category?.split(',').map(c => c.trim()).filter(Boolean) || [];
    const primaryCategory = targetCategory || cats[0] || (pkg.category ?? '');
    const routeCategory = targetCategory || cats[0] || primaryCategory;
    const discountInfo = getDiscountDisplayInfo(pkg, currency);
    return (
      <div
        key={pkg.id}
        className="group relative luxury-satin-card luxury-satin-card-hover rounded-xl sm:rounded-2xl overflow-hidden flex flex-col justify-between w-full shadow-sm hover:shadow-md"
      >
        <div className="p-1.5 sm:p-2.5">
          <div
            className="relative w-full aspect-square rounded-lg sm:rounded-xl overflow-hidden bg-[#F5EFE6]/60 border border-[#D8C6A8]/40 cursor-pointer group-hover:border-[#B8944A]/60 transition-all flex items-center justify-center"
            onClick={() => handlePackageClick(pkg)}
          >
            <img
              src={pkg.image}
              alt={pkg.name}
              className="absolute inset-0 w-full h-full object-contain p-1.5 sm:p-2.5 group-hover:scale-105 transition-transform duration-700"
            />
            {pkg.badge && (
              <span className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 bg-gradient-to-r from-[#E6D5B8] to-[#DCC39A] text-[#241A15] border border-[#D8C6A8] text-[8px] sm:text-[10px] font-bold tracking-wider sm:tracking-widest px-1.5 sm:px-2.5 py-0.5 sm:py-1 uppercase rounded-full shadow-sm z-10">
                {pkg.badge}
              </span>
            )}
            {discountInfo.isDiscounted && (
              <span className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 bg-gradient-to-r from-red-600 to-red-700 text-white text-[8px] sm:text-[10px] font-extrabold tracking-wider px-1.5 sm:px-2.5 py-0.5 sm:py-1 uppercase rounded-full shadow-md z-10">
                {discountInfo.badgeText}
              </span>
            )}
            {pkg.hasCustomUnit && (
              <span className="absolute bottom-1.5 right-1.5 bg-[#FBF8F2]/90 text-[#3A2A20] text-[8px] sm:text-[9px] font-inter font-bold px-1.5 py-0.5 rounded border border-[#D8C6A8] z-10 shadow-sm">
                From {pkg.customUnitMin || 1} {pkg.customUnitName || 'kg'}
              </span>
            )}
            {effectivePkg.requiresCustomInput && !pkg.hasCustomUnit && pkgHasCustomizableSubItems(effectivePkg) && (
              <span className="absolute bottom-1.5 right-1.5 bg-[#E6D5B8]/90 text-[#3A2A20] text-[8px] sm:text-[9px] font-inter font-semibold px-1.5 py-0.5 rounded border border-[#D8C6A8] z-10 shadow-sm">
                Customizable
              </span>
            )}
            {pkg.hasSizeOptions && pkg.sizeOptions && pkg.sizeOptions.length > 0 && (
              <span className="absolute bottom-1.5 left-1.5 bg-[#241A15]/90 text-[#FAF6EE] text-[8px] sm:text-[9px] font-inter font-bold px-1.5 py-0.5 rounded border border-[#3A2A20] z-10 shadow-sm">
                Sizes: {pkg.sizeOptions.map(s => s.label).join(', ')}
              </span>
            )}
          </div>
        </div>
        <div className="p-2 sm:p-4 pt-0 flex-1 flex flex-col justify-between">
          <div className="cursor-pointer" onClick={() => handlePackageClick(pkg)}>
            <div className="text-[9px] sm:text-[10px] text-[#8E6E2F] font-bold uppercase tracking-wider truncate mb-0.5">
              {primaryCategory}
            </div>
            <h3 className="font-podium text-xs sm:text-lg uppercase font-bold text-[#241A15] tracking-wide mb-1 group-hover:text-[#B8944A] transition-colors line-clamp-1">
              {pkg.name}
            </h3>
            <p className="text-[#756457] text-[10px] sm:text-[12px] font-inter line-clamp-2 leading-tight sm:leading-relaxed mb-2 sm:mb-3">
              {pkg.shortDesc}
            </p>
          </div>
          <div className="pt-2 sm:pt-3 mt-auto border-t border-[#D8C6A8]/40 z-20">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-2 sm:mb-2.5">
              <span className={`text-sm sm:text-2xl font-extrabold font-inter tracking-tight ${discountInfo.isDiscounted ? 'text-red-600' : 'text-[#7A5C1E]'}`}>
                {formatPrice(getPkgPrice(pkg), currency)}
              </span>
              {discountInfo.isDiscounted && discountInfo.originalPrice != null && (
                <span className="text-[10px] sm:text-sm font-semibold font-inter text-[#756457]/80 line-through">
                  {formatPrice(discountInfo.originalPrice, currency)}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
              <button
                onClick={(e) => { e.stopPropagation(); handlePackageClick(pkg); }}
                className="group/qv relative overflow-hidden bg-white/95 hover:bg-gradient-to-b hover:from-white hover:to-[#FAF6EE] text-[#3A2A20] hover:text-[#241A15] border border-[#D8C6A8]/80 hover:border-[#B8944A] px-2 sm:px-3 py-2 sm:py-2.5 rounded-xl text-[9px] sm:text-xs font-inter font-bold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_2px_8px_-2px_rgba(184,148,74,0.12)] hover:shadow-[0_4px_12px_-2px_rgba(184,148,74,0.25)] hover:-translate-y-0.5 active:translate-y-0"
                title="View Package Details"
              >
                <Eye className="w-3.5 sm:w-4 h-3.5 sm:h-4 flex-shrink-0 text-[#B8944A] group-hover/qv:scale-110 transition-transform duration-300" />
                <span className="truncate">{t('shop.viewDetails')}</span>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (effectivePkg.hasCustomUnit || effectivePkg.requiresCustomInput || (effectivePkg.hasSizeOptions && effectivePkg.sizeOptions && effectivePkg.sizeOptions.length > 0)) {
                    handlePackageClick(pkg);
                  } else {
                    onAddToCartPrepared(pkg);
                  }
                }}
                className="group/cart relative overflow-hidden bg-gradient-to-r from-[#241A15] via-[#2F2119] to-[#241A15] hover:from-[#3A2A20] hover:via-[#332219] hover:to-[#241A15] text-[#FBF8F2] border border-[#3A2A20] hover:border-[#B8944A]/80 font-bold px-2 sm:px-3 py-2 sm:py-2.5 text-[9px] sm:text-xs font-inter uppercase tracking-wider rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_14px_-2px_rgba(36,26,21,0.35)] hover:shadow-[0_6px_20px_-2px_rgba(184,148,74,0.35)] hover:-translate-y-0.5 active:translate-y-0"
                title="Add to Cart"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/cart:translate-x-full transition-transform duration-700 ease-out pointer-events-none" />
                <ShoppingBag className="w-3.5 sm:w-4 h-3.5 sm:h-4 flex-shrink-0 text-[#E6D5B8] group-hover/cart:text-amber-300 group-hover/cart:scale-110 transition-all duration-300" />
                <span className="truncate">{t('shop.addToCart')}</span>
              </button>
            </div>
            {/* See all button at bottom of card — shown when in 'All' browse */}
            {activeCategory === 'All' && routeCategory && (
              <button
                onClick={(e) => { e.stopPropagation(); selectCategoryWithRoute(routeCategory); }}
                className="group/sa mt-2 sm:mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-[10px] sm:text-xs text-[#8E6E2F] hover:text-[#241A15] font-inter font-bold uppercase tracking-wider rounded-xl transition-all duration-200 cursor-pointer bg-gradient-to-r from-[#FAF6EE] via-[#F3EAD8] to-[#FAF6EE] hover:from-[#F3EAD8] hover:to-[#EADEC6] border border-[#D8C6A8]/70 hover:border-[#B8944A] shadow-2xs hover:shadow-xs"
              >
                <span>See all {routeCategory}</span>
                <ArrowRight className="w-3 h-3 group-hover/sa:translate-x-1 transition-transform text-[#B8944A]" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderPackagesView = () => {
    const isAllMode = activeCategory === 'All' && !searchTerm.trim();
    const allItems = isAllMode
      ? onePackagePerCategory.map(({ pkg, category }) => ({ pkg, category }))
      : filteredPackages.map((pkg) => ({ pkg, category: undefined as string | undefined }));

    const totalPages = Math.ceil(allItems.length / SHOP_PAGE_SIZE);
    const safePage = Math.min(pkgPage, Math.max(totalPages, 1));
    const pageItems = allItems.slice((safePage - 1) * SHOP_PAGE_SIZE, safePage * SHOP_PAGE_SIZE);
    const itemsToRender = pageItems.map(({ pkg, category }) => renderPkgCard(pkg, category));

    return (
      <div>
        <div className={`grid gap-2 sm:gap-3.5 md:gap-4 grid-cols-2 ${isSidebarOpen ? 'md:grid-cols-3 lg:grid-cols-4' : 'md:grid-cols-4 lg:grid-cols-5'}`}>
          {itemsToRender}
          {allItems.length === 0 && (
            <div className="col-span-full py-16 text-center text-[#756457] border border-dashed border-[#D8C6A8] rounded-2xl p-6 bg-[#FBF8F2]/60">
              <p className="text-sm font-medium mb-2 text-[#3A2A20]">No gift packages matched your search criteria.</p>
              {searchTerm && (
                <button
                  onClick={() => { setSearchTerm(''); setActiveCategory('All'); }}
                  className="text-xs text-[#B8944A] hover:text-[#8E6E2F] underline font-bold uppercase tracking-wider cursor-pointer"
                >
                  Clear filters and search
                </button>
              )}
            </div>
          )}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8 select-none">
            <button
              onClick={() => { setPkgPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={safePage === 1}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed bg-[#FBF8F2] border-[#D8C6A8] text-[#3A2A20] hover:border-[#B8944A] hover:text-[#B8944A]"
            >
              <span>‹</span> Prev
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                const isActive = p === safePage;
                const show = p === 1 || p === totalPages || Math.abs(p - safePage) <= 1;
                if (!show) {
                  if (p === safePage - 2 || p === safePage + 2) return <span key={p} className="text-[#756457] text-xs px-1">…</span>;
                  return null;
                }
                return (
                  <button
                    key={p}
                    onClick={() => { setPkgPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className={`w-9 h-9 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${isActive ? 'bg-[#241A15] text-[#FBF8F2] border-[#241A15] shadow-sm' : 'bg-[#FBF8F2] border-[#D8C6A8] text-[#756457] hover:border-[#B8944A] hover:text-[#241A15]'}`}
                  >{p}</button>
                );
              })}
            </div>
            <button
              onClick={() => { setPkgPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={safePage === totalPages}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed bg-[#FBF8F2] border-[#D8C6A8] text-[#3A2A20] hover:border-[#B8944A] hover:text-[#B8944A]"
            >
              Next <span>›</span>
            </button>
          </div>
        )}
        {totalPages > 1 && (
          <p className="text-center text-[11px] text-[#756457] mt-2 font-inter">
            Showing {(safePage - 1) * SHOP_PAGE_SIZE + 1}–{Math.min(safePage * SHOP_PAGE_SIZE, allItems.length)} of {allItems.length} packages · Page {safePage} of {totalPages}
          </p>
        )}
      </div>
    );
  };

  const openCustomItemModal = (item: CustomBoxOption) => {
    setSelectedCustomItemModal(item);
    setModalUnitValue(item.hasCustomUnit ? (item.customUnitMin || 1) : 1);
    resetCustomizationState(item);
  };

  // Helper: renders a single custom item card
  const renderCustomItemCard = (item: CustomBoxOption, targetCategory?: string) => {
    const qty = customCart[item.id] || 0;
    const primaryCategory = targetCategory || item.category || 'Component';
    const routeCategory = targetCategory || primaryCategory;
    const discountInfo = getDiscountDisplayInfo(item, currency);
    return (
      <div
        key={item.id}
        className="group relative luxury-satin-card luxury-satin-card-hover rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 flex flex-col justify-between w-full shadow-sm hover:shadow-md"
      >
        <div
          className="relative w-full aspect-square rounded-lg sm:rounded-xl overflow-hidden bg-[#F5EFE6]/60 border border-[#D8C6A8]/40 cursor-pointer group-hover:border-[#B8944A]/60 transition-all flex items-center justify-center"
          onClick={() => openCustomItemModal(item)}
        >
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          {discountInfo.isDiscounted && (
            <span className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 bg-gradient-to-r from-red-600 to-red-700 text-white text-[8px] sm:text-[10px] font-extrabold tracking-wider px-1.5 sm:px-2.5 py-0.5 sm:py-1 uppercase rounded-full shadow-md z-10">
              {discountInfo.badgeText}
            </span>
          )}
          {item.hasCustomUnit && (
            <span className="absolute bottom-1.5 right-1.5 bg-[#FBF8F2]/90 text-[#3A2A20] text-[8px] sm:text-[9px] font-inter font-bold px-1.5 py-0.5 rounded border border-[#D8C6A8] z-10 shadow-sm">
              From {item.customUnitMin || 1} {item.customUnitName || 'kg'}
            </span>
          )}
          {item.requiresCustomInput && !item.hasCustomUnit && (
            <span className="absolute bottom-1.5 right-1.5 bg-[#E6D5B8]/90 text-[#3A2A20] text-[8px] sm:text-[9px] font-inter font-semibold px-1.5 py-0.5 rounded border border-[#D8C6A8] z-10 shadow-sm">
              Customizable
            </span>
          )}
          {item.hasSizeOptions && item.sizeOptions && item.sizeOptions.length > 0 && (
            <span className="absolute bottom-1.5 left-1.5 bg-[#241A15]/90 text-[#FAF6EE] text-[8px] sm:text-[9px] font-inter font-bold px-1.5 py-0.5 rounded border border-[#3A2A20] z-10 shadow-sm">
              Sizes: {item.sizeOptions.map(s => s.label).join(', ')}
            </span>
          )}
          <div className="absolute inset-0 bg-[#241A15]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="bg-[#FBF8F2]/95 text-[#241A15] border border-[#D8C6A8] text-[9px] sm:text-[11px] font-bold uppercase tracking-wider px-2 sm:px-3 py-1 sm:py-1.5 rounded-full flex items-center gap-1 shadow-md backdrop-blur-sm">
              <Eye className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-[#B8944A]" />
              <span className="hidden sm:inline">View Details</span>
            </span>
          </div>
        </div>
        <div className="mt-2 sm:mt-3 cursor-pointer flex-1 flex flex-col" onClick={() => openCustomItemModal(item)}>
          <div className="text-[9px] sm:text-[10px] text-[#8E6E2F] font-bold uppercase tracking-wider truncate mb-0.5">
            {primaryCategory}
          </div>
          <div className="font-podium font-bold text-xs sm:text-base text-[#241A15] uppercase line-clamp-1 group-hover:text-[#B8944A] transition-colors">{item.name}</div>
          <p className="text-[#756457] text-[10px] sm:text-xs font-inter line-clamp-2 mt-0.5 sm:mt-1 leading-tight sm:leading-snug">{item.description}</p>
        </div>
        <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-[#D8C6A8]/40">
          <div className="flex flex-wrap items-baseline justify-between gap-x-1.5 gap-y-0.5 mb-1.5 sm:mb-2.5">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className={`font-inter font-extrabold text-sm sm:text-xl tracking-tight ${discountInfo.isDiscounted ? 'text-red-600' : 'text-[#7A5C1E]'}`}>
                {formatPrice(getItemPrice(item), currency)}
              </span>
              {discountInfo.isDiscounted && discountInfo.originalPrice != null && (
                <span className="text-[10px] sm:text-xs font-semibold font-inter text-[#756457]/80 line-through">
                  {formatPrice(discountInfo.originalPrice, currency)}
                </span>
              )}
            </div>
            {item.hasCustomUnit && (
              <span className="text-[9px] text-[#756457] font-normal">
                ({item.customUnitMin || 1} {item.customUnitName || 'kg'})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => openCustomItemModal(item)}
              className="flex-1 group/qv relative overflow-hidden bg-white/95 hover:bg-gradient-to-b hover:from-white hover:to-[#FAF6EE] text-[#3A2A20] hover:text-[#241A15] border border-[#D8C6A8]/80 hover:border-[#B8944A] px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-xl text-[10px] sm:text-xs font-inter font-bold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-[0_2px_8px_-2px_rgba(184,148,74,0.12)] hover:shadow-[0_4px_12px_-2px_rgba(184,148,74,0.25)] hover:-translate-y-0.5 active:translate-y-0"
              title="View Item Details"
            >
              <Eye className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-[#B8944A] group-hover/qv:scale-110 transition-transform duration-300" />
              <span>Details</span>
            </button>
            <div className="flex items-center border border-[#D8C6A8]/80 rounded-xl overflow-hidden bg-white/95 shadow-[0_2px_8px_-2px_rgba(184,148,74,0.12)]">
              <button onClick={() => handleCustomQtyChange(item.id, -1)} className="w-7 sm:w-8 h-8 sm:h-9 flex items-center justify-center text-[#3A2A20] hover:bg-[#FAF6EE] hover:text-[#B8944A] transition-colors cursor-pointer" title="Decrease quantity">
                <Minus className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
              </button>
              <span className="w-6 sm:w-8 text-center text-xs sm:text-sm font-bold text-[#241A15] font-inter">{qty}</span>
              <button
                onClick={() => {
                  if (item.hasCustomUnit || (item.hasSizeOptions && item.sizeOptions && item.sizeOptions.length > 0)) {
                    openCustomItemModal(item);
                  } else if (item.requiresCustomInput && (!customCart[item.id] || customCart[item.id] === 0)) {
                    resetCustomizationState(item);
                    setCustomPromptTarget({ item });
                  } else {
                    handleCustomQtyChange(item.id, 1);
                  }
                }}
                className="w-7 sm:w-8 h-8 sm:h-9 flex items-center justify-center bg-[#241A15] text-[#FAF6EE] hover:bg-[#3A2A20] hover:text-[#B8944A] transition-colors cursor-pointer"
                title="Increase quantity"
              >
                <Plus className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
              </button>
            </div>
          </div>
          {/* See all button at bottom of card — shown when in 'All' browse */}
          {activeCategory === 'All' && routeCategory && (
            <button
              onClick={(e) => { e.stopPropagation(); selectCategoryWithRoute(routeCategory); }}
              className="group/sa mt-2 sm:mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-[10px] sm:text-xs text-[#8E6E2F] hover:text-[#241A15] font-inter font-bold uppercase tracking-wider rounded-xl transition-all duration-200 cursor-pointer bg-gradient-to-r from-[#FAF6EE] via-[#F3EAD8] to-[#FAF6EE] hover:from-[#F3EAD8] hover:to-[#EADEC6] border border-[#D8C6A8]/70 hover:border-[#B8944A] shadow-2xs hover:shadow-xs"
            >
              <span>See all {routeCategory}</span>
              <ArrowRight className="w-3 h-3 group-hover/sa:translate-x-1 transition-transform text-[#B8944A]" />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderBuildView = () => {
    const isAllMode = activeCategory === 'All' && !searchTerm.trim();
    const allItems = isAllMode
      ? oneCustomItemPerCategory.map(({ item, category }) => ({ item, category }))
      : filteredCustomItems.map((item) => ({ item, category: undefined as string | undefined }));

    const totalPages = Math.ceil(allItems.length / SHOP_PAGE_SIZE);
    const safePage = Math.min(buildPage, Math.max(totalPages, 1));
    const pageItems = allItems.slice((safePage - 1) * SHOP_PAGE_SIZE, safePage * SHOP_PAGE_SIZE);
    const itemsToRender = pageItems.map(({ item, category }) => renderCustomItemCard(item, category));

    return (
      <div className="pb-32">
        <div className={`grid gap-2 sm:gap-3.5 grid-cols-2 ${isSidebarOpen ? 'md:grid-cols-3 xl:grid-cols-4' : 'md:grid-cols-4 xl:grid-cols-5'}`}>
          {itemsToRender}
          {allItems.length === 0 && (
            <div className="col-span-full py-16 text-center text-[#756457] border border-dashed border-[#D8C6A8] rounded-2xl p-6 bg-[#FBF8F2]/60">
              <p className="text-sm font-medium mb-2 text-[#3A2A20]">No custom items matched your search criteria.</p>
              {searchTerm && (
                <button
                  onClick={() => { setSearchTerm(''); setActiveCategory('All'); }}
                  className="text-xs text-[#B8944A] hover:text-[#8E6E2F] underline font-bold uppercase tracking-wider cursor-pointer"
                >
                  Clear filters and search
                </button>
              )}
            </div>
          )}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8 select-none">
            <button
              onClick={() => { setBuildPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={safePage === 1}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed bg-[#FBF8F2] border-[#D8C6A8] text-[#3A2A20] hover:border-[#B8944A] hover:text-[#B8944A]"
            >
              <span>‹</span> Prev
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                const isActive = p === safePage;
                const show = p === 1 || p === totalPages || Math.abs(p - safePage) <= 1;
                if (!show) {
                  if (p === safePage - 2 || p === safePage + 2) return <span key={p} className="text-[#756457] text-xs px-1">…</span>;
                  return null;
                }
                return (
                  <button
                    key={p}
                    onClick={() => { setBuildPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className={`w-9 h-9 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${isActive ? 'bg-[#241A15] text-[#FBF8F2] border-[#241A15] shadow-sm' : 'bg-[#FBF8F2] border-[#D8C6A8] text-[#756457] hover:border-[#B8944A] hover:text-[#241A15]'}`}
                  >{p}</button>
                );
              })}
            </div>
            <button
              onClick={() => { setBuildPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={safePage === totalPages}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed bg-[#FBF8F2] border-[#D8C6A8] text-[#3A2A20] hover:border-[#B8944A] hover:text-[#B8944A]"
            >
              Next <span>›</span>
            </button>
          </div>
        )}
        {totalPages > 1 && (
          <p className="text-center text-[11px] text-[#756457] mt-2 mb-4 font-inter">
            Showing {(safePage - 1) * SHOP_PAGE_SIZE + 1}–{Math.min(safePage * SHOP_PAGE_SIZE, allItems.length)} of {allItems.length} items · Page {safePage} of {totalPages}
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      <section id="packages" className="w-full px-3 sm:px-6 md:px-10 lg:px-16 pt-6 sm:pt-10 lg:pt-14 pb-10 sm:pb-16 lg:pb-24 bg-transparent relative">
      <div className="max-w-[1400px] mx-auto">
        
        {/* Centered Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-9">
          <div className="flex items-center justify-center gap-3 mb-2.5">
            <span className="h-[1px] w-8 sm:w-16 bg-gradient-to-r from-transparent to-[#8E6E2F]/55" />
            <span className="text-[#6E5019] text-[10px] sm:text-xs font-inter tracking-[0.25em] uppercase font-bold">
              {t('shop.simple')}
            </span>
            <span className="h-[1px] w-8 sm:w-16 bg-gradient-to-l from-transparent to-[#8E6E2F]/55" />
          </div>
          <h2 className="font-podium text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold uppercase tracking-tight text-[#241A15] leading-tight">
            {t('shop.heading')}
          </h2>
          <p className="text-[#4A382B] text-xs sm:text-sm max-w-lg mx-auto mt-2.5 font-inter font-medium leading-relaxed">
            {t('shop.subheading')}
          </p>
        </div>

        {/* Mode Toggle (Centered on Desktop) & Search Toolbar (Right-Aligned on Desktop) */}
        <div className="flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] items-center gap-5 lg:gap-6 mb-5 sm:mb-7">
          {/* Left spacer to keep selection controls centered on desktop */}
          <div className="hidden lg:block" aria-hidden="true" />

          {/* Selection Controls + Visual Hint */}
          <div className="relative flex flex-col items-center w-full sm:w-auto">
            <div className="relative inline-flex items-center bg-[#FBF8F2]/95 border border-[#D8C6A8] rounded-full p-1.5 gap-1.5 shadow-[0_6px_22px_-4px_rgba(58,42,32,0.12)] backdrop-blur-sm max-w-full">
              {/* Ready-Made Packages */}
              <button
                onClick={() => { setMode('pkg'); setActiveCategory('All'); }}
                className={`px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-full text-[11px] sm:text-xs font-extrabold font-inter uppercase tracking-wider transition-all duration-300 cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                  mode === 'pkg'
                    ? 'bg-[#241A15] text-[#FBF8F2] shadow-md'
                    : 'bg-[#FFF9F0] text-[#241A15] hover:bg-white border border-[#D8C6A8]/70 shadow-xs'
                }`}
              >
                <Gift className={`w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 ${mode === 'pkg' ? 'text-[#E6D5B8]' : 'text-[#8E6E2F]'}`} />
                <span>{t('shop.modePkg')}</span>
              </button>

              {/* Build Your Own — Highlighted & Discoverable */}
              <div className="relative flex items-center">
                <button
                  onClick={() => { setMode('build'); setActiveCategory('All'); }}
                  className={`relative px-3.5 sm:px-6 py-2.5 sm:py-3 rounded-full text-[11px] sm:text-xs font-extrabold font-inter uppercase tracking-wider transition-all duration-300 cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                    mode === 'build'
                      ? 'bg-[#241A15] text-[#FBF8F2] shadow-md'
                      : 'bg-[#FFFDF9] text-[#241A15] hover:bg-white border border-[#D4AF37]/60 shadow-[0_0_18px_rgba(184,148,74,0.28)] hover:shadow-[0_0_22px_rgba(184,148,74,0.42)] hover:-translate-y-0.5'
                  }`}
                >
                  <Wand2 className={`w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 transition-transform duration-300 ${mode === 'build' ? 'text-[#E6D5B8]' : 'text-[#9A7121]'}`} />
                  <span>{t('shop.modeBuild')}</span>
                </button>

                {/* Subtle golden burst accent rays when Build Your Own is inactive */}
                {mode !== 'build' && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 28 28"
                    className="hidden sm:block absolute -top-2.5 -right-2.5 w-6 h-6 text-[#D4AF37] pointer-events-none animate-pulse"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  >
                    <path d="M8 6L5 2" />
                    <path d="M15 9L19 5" />
                    <path d="M18 16L24 15" />
                  </svg>
                )}
              </div>
            </div>

            {/* Tasteful Visual Hint pointing directly to "Build Your Own" */}
            {mode !== 'build' && (
              <div className="mt-2 sm:mt-2.5 flex items-center justify-end w-full pr-6 sm:pr-10 pointer-events-auto">
                <div className="inline-flex items-center gap-1.5">
                  {/* Speech bubble hint */}
                  <button
                    type="button"
                    onClick={() => { setMode('build'); setActiveCategory('All'); }}
                    className="group/hint inline-flex items-center gap-1.5 bg-[#F7E0C0] hover:bg-[#F3D5AB] border border-[#D8B98B] text-[#3A2A20] rounded-2xl px-3 py-1 sm:px-3.5 sm:py-1.5 shadow-sm -rotate-1 hover:rotate-0 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-[#9A7121] animate-pulse flex-shrink-0" />
                    <span className="font-handwriting text-[13px] sm:text-[15px] font-semibold leading-none tracking-normal whitespace-nowrap">
                      Create your perfect gift! ♡
                    </span>
                  </button>

                  {/* Curved arrow pointing straight up into Build Your Own button */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 28"
                    className="w-5 h-6 text-[#3A2A20] flex-shrink-0 -mt-2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M8 25 C12 18, 13 11, 12 4" />
                    <path d="M6 10 L12 3 L18 10" />
                  </svg>
                </div>
              </div>
            )}
          </div>

          {/* Search Input (Right-Aligned on Desktop, Full Width on Mobile/Tablet) */}
          <div className="relative w-full max-w-md lg:max-w-[260px] xl:max-w-[300px] lg:justify-self-end lg:self-start lg:mt-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#B8944A]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={mode === 'pkg' ? t('shop.searchPkg') : t('shop.searchBuild')}
              className="w-full bg-[#FBF8F2] border border-[#D8C6A8] rounded-full pl-9 pr-9 py-2.5 text-xs text-[#241A15] placeholder:text-[#756457]/60 focus:outline-none focus:border-[#B8944A] focus:ring-1 focus:ring-[#B8944A]/40 transition-all shadow-sm font-inter"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#756457] hover:text-[#241A15] p-0.5 rounded-full"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Subtle Centered Gold Divider with Gift Icon */}
        <div className="flex items-center justify-center gap-3 mb-6 sm:mb-8" aria-hidden="true">
          <span className="h-[1px] w-16 sm:w-28 bg-gradient-to-r from-transparent to-[#B8944A]/45" />
          <Gift className="w-4 h-4 text-[#9A7121]/80" />
          <span className="h-[1px] w-16 sm:w-28 bg-gradient-to-l from-transparent to-[#B8944A]/45" />
        </div>

        {/* Mobile: Vertical Category Menu (Matches PC Sidebar) */}
        <div className="md:hidden mb-5 bg-[#FBF8F2]/95 border border-[#D8C6A8] rounded-2xl p-3 shadow-md backdrop-blur-sm font-inter">
          {/* Header / Toggle Button */}
          <button
            onClick={() => setIsMobileCategoryOpen(!isMobileCategoryOpen)}
            className="w-full flex items-center justify-between py-1 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black font-inter uppercase tracking-[0.2em] text-[#8E6E2F]">
                {t('shop.categories')}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E6D5B8]/50 text-[#241A15] font-bold border border-[#D8C6A8]">
                {getCategoryLabel(activeCategory)}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs font-bold text-[#8E6E2F]">
              <span>{isMobileCategoryOpen ? t('shop.hideMenu') : t('shop.browseCategories')}</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isMobileCategoryOpen ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {/* Vertical Category Tree List */}
          {isMobileCategoryOpen && (
            <div className="mt-3 pt-3 border-t border-[#D8C6A8]/40 flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
              {dynamicCategories.map((cat) => {
                const catObj = dynamicCategoryObjects.find((c) => c.name === cat);
                const hasSubs = Boolean(catObj && catObj.subcategories && catObj.subcategories.length > 0);
                const isExpanded = expandedShopCategories.has(cat) || activeCategory.toLowerCase().startsWith(cat.toLowerCase().trim() + ' > ');
                const isCatActive = activeCategory === cat || activeCategory.toLowerCase().trim() === cat.toLowerCase().trim();
                return (
                  <div key={cat}>
                    <button
                      onClick={() => {
                        selectCategoryWithRoute(cat);
                        if (hasSubs) {
                          setExpandedShopCategories((prev) => {
                            const next = new Set(prev);
                            if (next.has(cat)) next.delete(cat);
                            else next.add(cat);
                            return next;
                          });
                        }
                      }}
                      className={`w-full text-left px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isCatActive
                          ? 'bg-[#241A15] border-[#241A15] text-[#FBF8F2] font-black shadow-sm'
                          : 'bg-[#F7F1E7]/80 border-[#D8C6A8]/40 text-[#3A2A20] hover:border-[#B8944A]/50 hover:bg-[#E6D5B8]/40'
                      }`}
                    >
                      <span className="truncate flex-1">{getCategoryLabel(cat)}</span>
                      {hasSubs && (
                        <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                      )}
                    </button>

                    {/* Subcategories Vertical List */}
                    {hasSubs && isExpanded && (
                      <div className="ml-3 mt-1.5 flex flex-col gap-1 border-l-2 border-[#D8C6A8] pl-2.5">
                        {catObj!.subcategories!.map((sub) => {
                          const compoundKey = `${cat.trim()} > ${sub.trim()}`;
                          const isSubActive = activeCategory.toLowerCase().trim() === compoundKey.toLowerCase().trim();
                          return (
                            <button
                              key={sub}
                              onClick={() => selectCategoryWithRoute(compoundKey)}
                              className={`w-full text-left px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                                isSubActive
                                  ? 'bg-[#E6D5B8] border-[#D8C6A8] text-[#241A15] font-black shadow-sm'
                                  : 'bg-[#FBF8F2] border-[#D8C6A8]/30 text-[#756457] hover:text-[#241A15] hover:bg-[#E6D5B8]/20'
                              }`}
                            >
                              <span className="text-[#8E6E2F] font-normal">↳</span>
                              <span className="truncate">{sub}</span>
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

        {/* Desktop + Mobile Grid: Sidebar (md+) + Content */}
        <div className="flex items-start gap-4">

          {/* Vertical Category Sidebar — desktop only */}
          <aside
            className="hidden md:flex flex-col flex-shrink-0 transition-[width] duration-300 ease-in-out overflow-hidden"
            style={{ width: isSidebarOpen ? '196px' : '44px' }}
          >
            {/* Sidebar header: label + toggle */}
            <div className={`flex items-center mb-3 gap-2 ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
              {isSidebarOpen && (
                <span className="text-[9px] font-black font-inter uppercase tracking-[0.22em] text-[#8E6E2F] whitespace-nowrap pl-1">
                  {t('shop.categories')}
                </span>
              )}
              <button
                onClick={() => setIsSidebarOpen(prev => !prev)}
                title={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                className="flex items-center justify-center w-8 h-8 rounded-full bg-[#FBF8F2] border border-[#D8C6A8] hover:border-[#B8944A] text-[#3A2A20] hover:text-[#B8944A] transition-all cursor-pointer flex-shrink-0 shadow-sm"
              >
                {isSidebarOpen
                  ? <ChevronLeft className="w-4 h-4" />
                  : <ChevronRight className="w-4 h-4" />
                }
              </button>
            </div>

            {/* Category Buttons with Subcategory Expand */}
            <div
              className="flex flex-col gap-1 overflow-y-auto overflow-x-hidden max-h-[70vh] pr-0.5"
              style={{
                opacity: isSidebarOpen ? 1 : 0,
                pointerEvents: isSidebarOpen ? 'auto' : 'none',
                transition: 'opacity 200ms ease',
              }}
            >
              {dynamicCategories.map(cat => {
                const catObj = dynamicCategoryObjects.find(c => c.name === cat);
                const hasSubs = Boolean(catObj && catObj.subcategories && catObj.subcategories.length > 0);
                const isExpanded = expandedShopCategories.has(cat) || activeCategory.toLowerCase().startsWith(cat.toLowerCase().trim() + ' > ');
                const isCatActive = activeCategory === cat || activeCategory.toLowerCase().trim() === cat.toLowerCase().trim();
                return (
                  <div key={cat}>
                    <button
                      onClick={() => {
                        selectCategoryWithRoute(cat);
                        if (hasSubs) {
                          setExpandedShopCategories(prev => {
                            const next = new Set(prev);
                            if (next.has(cat)) next.delete(cat); else next.add(cat);
                            return next;
                          });
                        }
                      }}
                      className={`w-full text-left px-3 py-2 text-[10px] font-bold font-inter uppercase tracking-wider rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-1 ${
                        isCatActive
                        ? 'bg-[#241A15] border-[#241A15] text-[#FBF8F2] font-black shadow-sm'
                        : 'bg-[#F7F1E7]/80 border-[#D8C6A8]/40 text-[#3A2A20] hover:border-[#B8944A]/50 hover:bg-[#E6D5B8]/40'
                      }`}
                    >
                      <span className="truncate flex-1">{getCategoryLabel(cat)}</span>
                      {hasSubs && (
                        <ChevronRight className={`w-3 h-3 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                      )}
                    </button>
                    {/* Indented Subcategory Buttons */}
                    {hasSubs && isExpanded && (
                      <div className="ml-2 mt-0.5 flex flex-col gap-0.5 border-l border-[#D8C6A8] pl-2">
                        {catObj!.subcategories!.map(sub => {
                          const compoundKey = `${cat.trim()} > ${sub.trim()}`;
                          const isSubActive = activeCategory.toLowerCase().trim() === compoundKey.toLowerCase().trim();
                          return (
                            <button
                              key={sub}
                              onClick={() => selectCategoryWithRoute(compoundKey)}
                              className={`w-full text-left px-2.5 py-1.5 text-[9px] font-bold font-inter uppercase tracking-wider rounded-md border transition-all cursor-pointer truncate ${
                                isSubActive
                                ? 'bg-[#E6D5B8] border-[#D8C6A8] text-[#241A15] font-black shadow-sm'
                                : 'bg-[#FBF8F2] border-[#D8C6A8]/30 text-[#756457] hover:text-[#241A15] hover:bg-[#E6D5B8]/20'
                              }`}
                            >
                              {sub}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Content Panel */}
          <div className="flex-1 min-w-0">

            {/* Sort & Results Bar */}
            <div className="flex items-center justify-between border-b border-[#D8C6A8]/40 pb-3 mb-5">
              <span className="text-[11px] text-[#756457] font-inter hidden md:block">
                {(mode === 'pkg' ? filteredPackages.length : filteredCustomItems.length)}{' '}
                {t('shop.results')}
              </span>

              {/* Sort Dropdown */}
              <div className="relative shrink-0 z-30 ml-auto" ref={sortMenuRef}>
                <button
                  onClick={() => setIsSortOpen(!isSortOpen)}
                  className="flex items-center gap-1.5 sm:gap-2 bg-[#FBF8F2] border border-[#D8C6A8] hover:border-[#B8944A] text-[#241A15] px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[10px] sm:text-[11px] font-bold font-inter uppercase tracking-wider transition-colors cursor-pointer shadow-sm"
                >
                  <span>{lang === 'am' ? 'ደርድር' : 'Sort'}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#B8944A] transition-transform ${isSortOpen ? 'rotate-180' : ''}`} />
                </button>

                {isSortOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] w-48 bg-[#FBF8F2] border border-[#D8C6A8] rounded-2xl shadow-xl overflow-hidden font-inter text-sm backdrop-blur-xl z-40">
                    {[
                      { id: 'popular', label: t('shop.sortFeatured') },
                      { id: 'price-asc', label: t('shop.sortPriceAsc') },
                      { id: 'price-desc', label: t('shop.sortPriceDesc') },
                      { id: 'newest', label: lang === 'am' ? 'አዳዲስ' : 'Newest' }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        onClick={() => { setSortBy(opt.id); setIsSortOpen(false); }}
                        className={`w-full text-left px-4 py-3 hover:bg-[#E6D5B8]/30 transition-colors cursor-pointer ${sortBy === opt.id ? 'text-[#B8944A] font-bold bg-[#E6D5B8]/20' : 'text-[#3A2A20]'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Main Content Area */}
            {mode === 'pkg' ? renderPackagesView() : renderBuildView()}

          </div>
        </div>

      </div>

      {/* Package Detail Modal (re-used from PreparedPackages) */}
      {selectedModalPkg && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#FBF8F2] border border-[#D8C6A8] rounded-3xl max-w-5xl w-full p-6 sm:p-8 lg:p-10 relative shadow-2xl backdrop-blur-xl animate-scale-in my-auto max-h-[92vh] overflow-y-auto font-inter text-[#241A15]">
            {/* Close Button */}
            <button
              onClick={() => setSelectedModalPkg(null)}
              className="absolute top-4 right-4 text-[#756457] hover:text-[#241A15] p-2 rounded-full bg-[#E6D5B8]/40 hover:bg-[#E6D5B8]/80 transition-all cursor-pointer z-20"
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Top Package Overview Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-8 pb-8 border-b border-[#D8C6A8]/50">
              {/* Left Column: Image & Stats (5 cols) */}
              <div className="lg:col-span-5 relative">
                <div className="relative w-full aspect-square rounded-xl overflow-hidden border border-[#D8C6A8]/50 bg-[#FAF6EE] shadow-md group">
                  <img
                    src={selectedModalPkg.image}
                    alt={selectedModalPkg.name}
                    className="absolute inset-0 w-full h-full object-contain p-4"
                  />
                  {selectedModalPkg.badge && (
                    <span className="absolute top-4 left-4 bg-[#E6D5B8] text-[#241A15] border border-[#D8C6A8] text-xs font-bold tracking-widest px-3 py-1 uppercase rounded-full shadow-sm z-10">
                      {selectedModalPkg.badge}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-[#756457] font-inter px-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#B8944A] font-bold">★ {selectedModalPkg.rating}</span>
                    <span className="text-[#D8C6A8]">•</span>
                    <span>{selectedModalPkg.reviewsCount} customer reviews</span>
                  </div>
                  {selectedModalPkg.popularFor && (
                    <span className="text-[#8E6E2F] font-medium text-[11px] truncate max-w-[180px]">
                      {selectedModalPkg.popularFor}
                    </span>
                  )}
                </div>
              </div>

              {/* Right Column: Title, Price & Order Action (7 cols) */}
              <div className="lg:col-span-7 flex flex-col justify-between h-full">
                <div>
                  <h2 className="font-podium text-2xl sm:text-4xl uppercase text-[#241A15] font-bold tracking-tight mb-2">
                    {selectedModalPkg.name}
                  </h2>

                  {(() => {
                    const modalDiscount = getDiscountDisplayInfo(
                      selectedModalPkg,
                      currency,
                      selectedModalPkg.hasCustomUnit ? modalUnitValue : undefined
                    );
                    return (
                      <div className="flex flex-wrap items-baseline gap-3 mb-4">
                        <span className={`text-3xl font-bold font-inter ${modalDiscount.isDiscounted ? 'text-red-600' : 'text-[#B8944A]'}`}>
                          {formatPrice(
                            selectedModalPkg.hasCustomUnit
                              ? calculateCustomUnitPrice(selectedModalPkg, modalUnitValue, currency)
                              : getPkgPrice(selectedModalPkg),
                            currency
                          )}
                        </span>
                        {modalDiscount.isDiscounted && modalDiscount.originalPrice != null && (
                          <>
                            <span className="text-lg font-semibold font-inter text-[#756457]/80 line-through">
                              {formatPrice(modalDiscount.originalPrice, currency)}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                              {modalDiscount.badgeText}
                            </span>
                          </>
                        )}
                        {selectedModalPkg.hasCustomUnit && (
                          <span className="text-xs text-[#756457] font-inter font-semibold">
                            ({modalUnitValue} {selectedModalPkg.customUnitName || 'kg'})
                          </span>
                        )}
                        <span className="text-xs text-[#756457] font-inter uppercase tracking-wider">
                          {buyerMarket === 'INTERNATIONAL' ? '✨ Free Delivery in Ethiopia' : 'Premium Packaging Included'}
                        </span>
                      </div>
                    );
                  })()}

                  <p className="text-[#3A2A20]/85 text-xs sm:text-sm font-inter leading-relaxed mb-6">
                    {selectedModalPkg.shortDesc}
                  </p>

                  {/* Scalable Unit Stepper if product has scalable size */}
                  {selectedModalPkg.hasCustomUnit && (
                    <div className="mb-5 bg-[#FAF6EE] border border-[#D8C6A8] rounded-2xl p-4 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[#8E6E2F] font-bold uppercase text-xs tracking-wider">
                          <Sparkles className="w-4 h-4 text-[#B8944A]" />
                          <span>Select {selectedModalPkg.customUnitName?.toUpperCase() || 'SIZE / WEIGHT'}</span>
                        </div>
                        <span className="text-[11px] text-[#241A15] bg-[#E6D5B8]/40 border border-[#D8C6A8] px-2.5 py-0.5 rounded-full font-medium">
                          Min: {selectedModalPkg.customUnitMin || 1} {selectedModalPkg.customUnitName || 'kg'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between bg-white border border-[#D8C6A8]/60 rounded-xl p-3">
                        <div>
                          <div className="text-[#241A15] font-bold text-sm">
                            {modalUnitValue} {selectedModalPkg.customUnitName || 'kg'}
                          </div>
                          <div className="text-[10px] text-[#756457]">
                            In {selectedModalPkg.customUnitStep || 1} {selectedModalPkg.customUnitName || 'kg'} increments
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={modalUnitValue <= (selectedModalPkg.customUnitMin || 1)}
                            onClick={() => setModalUnitValue(prev => Number((Math.max(selectedModalPkg.customUnitMin || 1, prev - (selectedModalPkg.customUnitStep || 1))).toFixed(2)))}
                            className="w-8 h-8 rounded-lg bg-[#FAF6EE] border border-[#D8C6A8] text-[#241A15] font-bold flex items-center justify-center hover:border-[#B8944A] hover:bg-[#E6D5B8]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                            title="Decrease size"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>

                          <span className="font-podium text-base font-bold text-[#B8944A] min-w-[3rem] text-center">
                            {modalUnitValue} <span className="text-[10px] text-[#756457]">{selectedModalPkg.customUnitName || 'kg'}</span>
                          </span>

                          <button
                            type="button"
                            disabled={modalUnitValue >= (selectedModalPkg.customUnitMax || 50)}
                            onClick={() => setModalUnitValue(prev => Number((Math.min(selectedModalPkg.customUnitMax || 50, prev + (selectedModalPkg.customUnitStep || 1))).toFixed(2)))}
                            className="w-8 h-8 rounded-lg bg-[#FAF6EE] border border-[#D8C6A8] text-[#241A15] font-bold flex items-center justify-center hover:border-[#B8944A] hover:bg-[#E6D5B8]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                            title="Increase size"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Size Selection Section if package has size options (e.g. S, M, L, XL) */}
                  {selectedModalPkg.hasSizeOptions && selectedModalPkg.sizeOptions && selectedModalPkg.sizeOptions.length > 0 && (
                    <div className="mb-5 bg-[#FAF6EE] border border-[#D8C6A8] rounded-2xl p-4 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[#8E6E2F] font-bold uppercase text-xs tracking-wider">
                          <Sparkles className="w-4 h-4 text-[#B8944A]" />
                          <span>Select Your Size</span>
                        </div>
                        {selectedSize && (
                          <span className="text-xs font-bold text-[#241A15]">
                            Size: <span className="text-[#8E6E2F] font-extrabold">{selectedSize}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {selectedModalPkg.sizeOptions.map((sz, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedSize(sz.label)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              selectedSize === sz.label
                                ? 'bg-[#241A15] text-[#FAF6EE] border-[#241A15] shadow-md ring-2 ring-[#B8944A]/50 scale-105'
                                : 'bg-white/80 hover:bg-[#E6D5B8]/40 text-[#241A15] border-[#D8C6A8]'
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Client Customization Requirement Section */}
                  {selectedModalPkg.requiresCustomInput && pkgHasCustomizableSubItems(selectedModalPkg) && (
                    <MultiSideCustomizationSection
                      item={selectedModalPkg}
                      customSidesSelected={customSidesSelected}
                      onChangeCustomSidesSelected={setCustomSidesSelected}
                      frontText={frontCustomText}
                      onChangeFrontText={setFrontCustomText}
                      frontImageUrl={frontCustomImageUrl}
                      onChangeFrontImageUrl={setFrontCustomImageUrl}
                      backText={backCustomText}
                      onChangeBackText={setBackCustomText}
                      backImageUrl={backCustomImageUrl}
                      onChangeBackImageUrl={setBackCustomImageUrl}
                      currency={currency}
                    />
                  )}

                </div>

                <button
                  onClick={handleModalAdd}
                  className="w-full bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] border border-[#241A15] font-bold py-4 text-xs sm:text-sm tracking-widest uppercase rounded-xl flex items-center justify-center gap-2.5 transition-all font-inter shadow-md hover:shadow-lg cursor-pointer"
                >
                  <ShoppingBag className="w-5 h-5 text-[#E6D5B8]" />
                  <span>
                    ADD PACKAGE TO CART — {formatPrice(
                      (selectedModalPkg.hasCustomUnit
                        ? calculateCustomUnitPrice(selectedModalPkg, modalUnitValue, currency)
                        : getPkgPrice(selectedModalPkg)) +
                        (selectedModalPkg.customizationSides === 'front_back' && customSidesSelected === 'front_and_back'
                          ? (currency === 'USD' ? (selectedModalPkg.backCustomPriceUsd || 0) : (selectedModalPkg.backCustomPrice || 0))
                          : 0),
                      currency
                    )}
                    {selectedModalPkg.hasCustomUnit ? ` (${modalUnitValue} ${selectedModalPkg.customUnitName || 'kg'})` : ''}
                  </span>
                </button>
              </div>
            </div>

            {/* Included Items Section - Rich Detailed Grid */}
            <div>
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-podium text-xl sm:text-2xl uppercase font-bold text-[#241A15] flex items-center gap-2.5">
                  <PackageCheck className="w-6 h-6 text-[#B8944A]" />
                  <span>Items Included Inside ({getItemDetails(selectedModalPkg).length} Items)</span>
                </h3>
                <span className="text-xs text-[#8E6E2F] font-inter font-semibold uppercase tracking-wider hidden sm:inline">
                  ★ Handcrafted & Curated
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {getItemDetails(selectedModalPkg).map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-[#FAF6EE] border border-[#D8C6A8]/50 rounded-xl p-4 flex gap-4 items-center hover:border-[#B8944A] transition-all duration-300 group shadow-sm"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden border border-[#D8C6A8]/40 bg-white flex-shrink-0 relative">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute bottom-1 right-1 bg-[#241A15] text-[#E6D5B8] p-1 rounded-full shadow-sm">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#8E6E2F] font-bold uppercase tracking-widest bg-[#E6D5B8]/40 px-2 py-0.5 rounded border border-[#D8C6A8]/40">
                          Item #{idx + 1}
                        </span>
                      </div>
                      <h4 className="font-podium text-base font-bold text-[#241A15] uppercase mt-1 line-clamp-1 group-hover:text-[#B8944A] transition-colors">
                        {item.name}
                      </h4>
                      <p className="text-[#756457] text-xs font-inter mt-1 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Single Custom Item Detail Modal */}
      {selectedCustomItemModal && (
        <div className="fixed inset-0 z-[65] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto font-inter">
          <div className="bg-[#FBF8F2] border border-[#D8C6A8] rounded-3xl max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl backdrop-blur-xl animate-scale-in my-auto max-h-[90vh] overflow-y-auto text-[#241A15]">
            {/* Close Button */}
            <button
              onClick={() => setSelectedCustomItemModal(null)}
              className="absolute top-4 right-4 text-[#756457] hover:text-[#241A15] p-2 rounded-full bg-[#E6D5B8]/40 hover:bg-[#E6D5B8]/80 transition-all cursor-pointer z-20"
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex flex-col sm:flex-row gap-6 items-start">
              {/* Left: Image Container */}
              <div className="w-full sm:w-1/2">
                <div className="relative rounded-xl overflow-hidden border border-[#D8C6A8]/50 bg-[#FAF6EE] shadow-md">
                  <img
                    src={selectedCustomItemModal.image}
                    alt={selectedCustomItemModal.name}
                    className="w-full h-56 sm:h-64 object-contain p-4"
                  />
                </div>
              </div>

              {/* Right: Item Info & Box Control */}
              <div className="flex-1 flex flex-col justify-between w-full">
                <div>
                  <div className="text-[#8E6E2F] text-xs font-bold uppercase tracking-widest mb-1">
                    Custom Box Gift Component
                  </div>
                  <h3 className="font-podium text-2xl uppercase text-[#241A15] font-bold mb-2">
                    {selectedCustomItemModal.name}
                  </h3>

                  {(() => {
                    const modalDiscount = getDiscountDisplayInfo(
                      selectedCustomItemModal,
                      currency,
                      selectedCustomItemModal.hasCustomUnit ? modalUnitValue : undefined
                    );
                    return (
                      <div className="flex flex-wrap items-baseline gap-2.5 mb-3">
                        <span className={`text-2xl font-bold font-inter ${modalDiscount.isDiscounted ? 'text-red-600' : 'text-[#B8944A]'}`}>
                          {formatPrice(
                            selectedCustomItemModal.hasCustomUnit
                              ? calculateCustomUnitPrice(selectedCustomItemModal, modalUnitValue, currency)
                              : getItemPrice(selectedCustomItemModal),
                            currency
                          )}
                        </span>
                        {modalDiscount.isDiscounted && modalDiscount.originalPrice != null && (
                          <>
                            <span className="text-base font-semibold font-inter text-[#756457]/80 line-through">
                              {formatPrice(modalDiscount.originalPrice, currency)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold uppercase tracking-wider">
                              {modalDiscount.badgeText}
                            </span>
                          </>
                        )}
                        {selectedCustomItemModal.hasCustomUnit && (
                          <span className="text-xs text-[#756457] font-inter font-semibold">
                            ({modalUnitValue} {selectedCustomItemModal.customUnitName || 'kg'})
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  <p className="text-[#3A2A20]/85 text-xs sm:text-sm font-inter leading-relaxed mb-4">
                    {selectedCustomItemModal.description}
                  </p>

                  {/* Scalable Unit Stepper if item has scalable size */}
                  {selectedCustomItemModal.hasCustomUnit && (
                    <div className="mb-4 bg-[#FAF6EE] border border-[#D8C6A8] rounded-2xl p-4 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[#8E6E2F] font-bold uppercase text-xs tracking-wider">
                          <Sparkles className="w-4 h-4 text-[#B8944A]" />
                          <span>Select {selectedCustomItemModal.customUnitName?.toUpperCase() || 'SIZE / WEIGHT'}</span>
                        </div>
                        <span className="text-[11px] text-[#241A15] bg-[#E6D5B8]/40 border border-[#D8C6A8] px-2.5 py-0.5 rounded-full font-medium">
                          Min: {selectedCustomItemModal.customUnitMin || 1} {selectedCustomItemModal.customUnitName || 'kg'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between bg-white border border-[#D8C6A8]/60 rounded-xl p-3">
                        <div>
                          <div className="text-[#241A15] font-bold text-sm">
                            {modalUnitValue} {selectedCustomItemModal.customUnitName || 'kg'}
                          </div>
                          <div className="text-[10px] text-[#756457]">
                            In {selectedCustomItemModal.customUnitStep || 1} {selectedCustomItemModal.customUnitName || 'kg'} increments
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={modalUnitValue <= (selectedCustomItemModal.customUnitMin || 1)}
                            onClick={() => setModalUnitValue(prev => Number((Math.max(selectedCustomItemModal.customUnitMin || 1, prev - (selectedCustomItemModal.customUnitStep || 1))).toFixed(2)))}
                            className="w-8 h-8 rounded-lg bg-[#FAF6EE] border border-[#D8C6A8] text-[#241A15] font-bold flex items-center justify-center hover:border-[#B8944A] hover:bg-[#E6D5B8]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                            title="Decrease size"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>

                          <span className="font-podium text-base font-bold text-[#B8944A] min-w-[3rem] text-center">
                            {modalUnitValue} <span className="text-[10px] text-[#756457]">{selectedCustomItemModal.customUnitName || 'kg'}</span>
                          </span>

                          <button
                            type="button"
                            disabled={modalUnitValue >= (selectedCustomItemModal.customUnitMax || 50)}
                            onClick={() => setModalUnitValue(prev => Number((Math.min(selectedCustomItemModal.customUnitMax || 50, prev + (selectedCustomItemModal.customUnitStep || 1))).toFixed(2)))}
                            className="w-8 h-8 rounded-lg bg-[#FAF6EE] border border-[#D8C6A8] text-[#241A15] font-bold flex items-center justify-center hover:border-[#B8944A] hover:bg-[#E6D5B8]/50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                            title="Increase size"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Size Selection Section if item has size options (e.g. S, M, L, XL or Shoe Sizes) */}
                  {selectedCustomItemModal.hasSizeOptions && selectedCustomItemModal.sizeOptions && selectedCustomItemModal.sizeOptions.length > 0 && (
                    <div className="mb-5 bg-[#FAF6EE] border border-[#D8C6A8] rounded-2xl p-4 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[#8E6E2F] font-bold uppercase text-xs tracking-wider">
                          <Sparkles className="w-4 h-4 text-[#B8944A]" />
                          <span>Select Your Size</span>
                        </div>
                        {selectedSize && (
                          <span className="text-xs font-bold text-[#241A15]">
                            Size: <span className="text-[#8E6E2F] font-extrabold">{selectedSize}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {selectedCustomItemModal.sizeOptions.map((sz, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedSize(sz.label)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              selectedSize === sz.label
                                ? 'bg-[#241A15] text-[#FAF6EE] border-[#241A15] shadow-md ring-2 ring-[#B8944A]/50 scale-105'
                                : 'bg-white/80 hover:bg-[#E6D5B8]/40 text-[#241A15] border-[#D8C6A8]'
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Client Customization Section if item requires custom input */}
                  {selectedCustomItemModal.requiresCustomInput && (
                    <MultiSideCustomizationSection
                      item={selectedCustomItemModal}
                      customSidesSelected={customSidesSelected}
                      onChangeCustomSidesSelected={setCustomSidesSelected}
                      frontText={frontCustomText}
                      onChangeFrontText={setFrontCustomText}
                      frontImageUrl={frontCustomImageUrl}
                      onChangeFrontImageUrl={setFrontCustomImageUrl}
                      backText={backCustomText}
                      onChangeBackText={setBackCustomText}
                      backImageUrl={backCustomImageUrl}
                      onChangeBackImageUrl={setBackCustomImageUrl}
                      currency={currency}
                    />
                  )}

                  {!selectedCustomItemModal.requiresCustomInput && !selectedCustomItemModal.hasCustomUnit && !selectedCustomItemModal.hasSizeOptions && (
                    <div className="bg-[#FAF6EE] border border-[#D8C6A8]/50 rounded-xl p-3 mb-6 text-xs text-[#3A2A20] font-inter space-y-1">
                      <div className="flex items-center gap-2 text-[#8E6E2F] font-bold uppercase text-[11px] tracking-wider">
                        <Sparkles className="w-4 h-4 text-[#B8944A]" />
                        <span>Signature Quality</span>
                      </div>
                      <p className="text-[#756457] text-[11px]">
                        Hand-packed in your custom luxury box with elegant wrapping.
                      </p>
                    </div>
                  )}
                </div>

                {/* Add to Cart Controls */}
                <div className="pt-4 border-t border-[#D8C6A8]/40 flex items-center justify-between gap-3">
                  {(selectedCustomItemModal.requiresCustomInput || selectedCustomItemModal.hasCustomUnit || (selectedCustomItemModal.hasSizeOptions && selectedCustomItemModal.sizeOptions && selectedCustomItemModal.sizeOptions.length > 0)) ? (
                    <button
                      onClick={() => {
                        if (selectedCustomItemModal.requiresCustomInput) {
                          if (!validateCustomizationInputs(selectedCustomItemModal)) return;
                        }

                        const isMulti = selectedCustomItemModal.customizationSides === 'front_back';
                        const backPrice = (isMulti && customSidesSelected === 'front_and_back')
                          ? (currency === 'USD' ? (selectedCustomItemModal.backCustomPriceUsd || 0) : (selectedCustomItemModal.backCustomPrice || 0))
                          : 0;

                        const baseItemTotal = selectedCustomItemModal.hasCustomUnit
                          ? calculateCustomUnitPrice(selectedCustomItemModal, modalUnitValue, currency)
                          : getItemPrice(selectedCustomItemModal);
                        const calculatedItemTotal = baseItemTotal + backPrice;

                        onAddToCartCustom({
                          selectedItems: [selectedCustomItemModal],
                          cardMessage: '',
                          ribbonColor: 'Gold Satin Ribbon',
                          totalPrice: calculatedItemTotal,
                          customerInputText: frontCustomText,
                          customerInputImageUrl: frontCustomImageUrl,
                          customSidesSelected: isMulti ? customSidesSelected : undefined,
                          frontInputText: isMulti ? frontCustomText : undefined,
                          frontInputImageUrl: isMulti ? frontCustomImageUrl : undefined,
                          backInputText: isMulti && customSidesSelected === 'front_and_back' ? backCustomText : undefined,
                          backInputImageUrl: isMulti && customSidesSelected === 'front_and_back' ? backCustomImageUrl : undefined,
                          backSidePrice: backPrice,
                          customUnitValue: selectedCustomItemModal.hasCustomUnit ? modalUnitValue : undefined,
                          customUnitName: selectedCustomItemModal.hasCustomUnit ? (selectedCustomItemModal.customUnitName || 'kg') : undefined,
                          unitCalculatedPrice: selectedCustomItemModal.hasCustomUnit ? calculatedItemTotal : undefined,
                          selectedSize: selectedCustomItemModal.hasSizeOptions ? selectedSize : undefined,
                        });

                        setSelectedCustomItemModal(null);
                        resetCustomizationState();
                      }}
                      className="w-full bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] font-bold py-3 px-6 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md flex items-center justify-center gap-2"
                    >
                      <ShoppingBag className="w-4 h-4 text-[#E6D5B8]" />
                      <span>
                        Add Item to Cart — {formatPrice(
                          (selectedCustomItemModal.hasCustomUnit
                            ? calculateCustomUnitPrice(selectedCustomItemModal, modalUnitValue, currency)
                            : getItemPrice(selectedCustomItemModal)) +
                            (selectedCustomItemModal.customizationSides === 'front_back' && customSidesSelected === 'front_and_back'
                              ? (currency === 'USD' ? (selectedCustomItemModal.backCustomPriceUsd || 0) : (selectedCustomItemModal.backCustomPrice || 0))
                              : 0),
                          currency
                        )}
                        {selectedCustomItemModal.hasCustomUnit ? ` (${modalUnitValue} ${selectedCustomItemModal.customUnitName || 'kg'})` : ''}
                      </span>
                    </button>
                  ) : (
                    <>
                      <span className="text-xs text-[#756457] font-bold uppercase tracking-wider">Quantity:</span>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center border border-[#D8C6A8] rounded-full overflow-hidden bg-[#FAF6EE] h-10">
                          <button
                            onClick={() => handleCustomQtyChange(selectedCustomItemModal.id, -1)}
                            className="w-10 h-full flex items-center justify-center text-[#3A2A20] hover:bg-[#E6D5B8]/50 transition-colors cursor-pointer"
                            title="Decrease quantity"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-10 text-center text-sm font-bold text-[#241A15] font-inter">
                            {customCart[selectedCustomItemModal.id] || 0}
                          </span>
                          <button
                            onClick={() => handleCustomQtyChange(selectedCustomItemModal.id, 1)}
                            className="w-10 h-full flex items-center justify-center text-[#3A2A20] hover:bg-[#E6D5B8]/50 transition-colors cursor-pointer"
                            title="Increase quantity"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          onClick={() => {
                            if (!customCart[selectedCustomItemModal.id]) {
                              handleCustomQtyChange(selectedCustomItemModal.id, 1);
                            }
                            setSelectedCustomItemModal(null);
                          }}
                          className="bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] font-bold px-5 py-2.5 rounded-full text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                        >
                          Done
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CLIENT CUSTOMIZATION PROMPT MODAL (for quick-add on cards) */}
      {/* ========================================================================= */}
      {customPromptTarget && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto font-inter">
          <div className="bg-[#FBF8F2] border border-[#D8C6A8] rounded-3xl max-w-lg w-full p-5 sm:p-7 relative shadow-2xl backdrop-blur-xl animate-scale-in my-auto max-h-[92vh] overflow-y-auto text-[#241A15]">
            {/* Close button */}
            <button
              onClick={() => {
                setCustomPromptTarget(null);
                setFrontCustomText('');
                setFrontCustomImageUrl('');
              }}
              className="absolute top-4 right-4 text-[#756457] hover:text-[#241A15] p-2 rounded-full bg-[#E6D5B8]/40 hover:bg-[#E6D5B8]/80 transition-all cursor-pointer z-20"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Target Header */}
            <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-[#D8C6A8]/40">
              <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF6EE] border border-[#D8C6A8]/50 flex-shrink-0">
                <img
                  src={customPromptTarget.pkg?.image || customPromptTarget.item?.image}
                  alt={customPromptTarget.pkg?.name || customPromptTarget.item?.name}
                  className="w-full h-full object-contain p-1.5"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] text-[#8E6E2F] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#B8944A]" />
                  <span>Customization Required</span>
                </div>
                <h3 className="font-podium text-lg sm:text-xl uppercase text-[#241A15] font-bold truncate mt-0.5">
                  {customPromptTarget.pkg?.name || customPromptTarget.item?.name}
                </h3>
                <span className="text-xs font-bold text-[#B8944A] font-inter">
                  {customPromptTarget.pkg
                    ? formatPrice(getPkgPrice(customPromptTarget.pkg), currency)
                    : formatPrice(getItemPrice(customPromptTarget.item!), currency)}
                </span>
              </div>
            </div>

            {/* Prompt Customization Section */}
            {(() => {
              const targetObj = customPromptTarget.pkg || customPromptTarget.item;
              if (!targetObj) return null;
              return (
                <div className="space-y-4">
                  {targetObj.hasSizeOptions && targetObj.sizeOptions && targetObj.sizeOptions.length > 0 && (
                    <div className="bg-[#FAF6EE] border border-[#D8C6A8] rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-[#8E6E2F] font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#B8944A]" />
                          Select Size
                        </span>
                        {selectedSize && (
                          <span className="text-[11px] font-bold text-[#241A15]">
                            Size: <span className="text-[#8E6E2F] font-extrabold">{selectedSize}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {targetObj.sizeOptions.map((sz, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedSize(sz.label)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                              selectedSize === sz.label
                                ? 'bg-[#241A15] text-[#FAF6EE] border-[#241A15] shadow-sm'
                                : 'bg-white/80 hover:bg-[#E6D5B8]/40 text-[#241A15] border-[#D8C6A8]'
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <MultiSideCustomizationSection
                    item={targetObj}
                    customSidesSelected={customSidesSelected}
                    onChangeCustomSidesSelected={setCustomSidesSelected}
                    frontText={frontCustomText}
                    onChangeFrontText={setFrontCustomText}
                    frontImageUrl={frontCustomImageUrl}
                    onChangeFrontImageUrl={setFrontCustomImageUrl}
                    backText={backCustomText}
                    onChangeBackText={setBackCustomText}
                    backImageUrl={backCustomImageUrl}
                    onChangeBackImageUrl={setBackCustomImageUrl}
                    currency={currency}
                  />
                </div>
              );
            })()}

            {/* Actions */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCustomPromptTarget(null);
                  resetCustomizationState();
                }}
                className="flex-1 py-3 rounded-xl bg-[#FAF6EE] hover:bg-[#E6D5B8]/50 border border-[#D8C6A8] text-[#3A2A20] font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetObj = customPromptTarget.pkg || customPromptTarget.item;
                  if (!targetObj) return;

                  if (!validateCustomizationInputs(targetObj)) return;

                  const isMulti = targetObj.customizationSides === 'front_back';
                  const backPrice = (isMulti && customSidesSelected === 'front_and_back')
                    ? (currency === 'USD' ? (targetObj.backCustomPriceUsd || 0) : (targetObj.backCustomPrice || 0))
                    : 0;

                  if (customPromptTarget.pkg) {
                    onAddToCartPrepared(
                      customPromptTarget.pkg,
                      '',
                      frontCustomText,
                      frontCustomImageUrl,
                      undefined,
                      undefined,
                      undefined,
                      isMulti ? customSidesSelected : undefined,
                      isMulti ? frontCustomText : undefined,
                      isMulti ? frontCustomImageUrl : undefined,
                      isMulti && customSidesSelected === 'front_and_back' ? backCustomText : undefined,
                      isMulti && customSidesSelected === 'front_and_back' ? backCustomImageUrl : undefined,
                      backPrice,
                      customPromptTarget.pkg.hasSizeOptions ? selectedSize : undefined
                    );
                  } else if (customPromptTarget.item) {
                    onAddToCartCustom({
                      selectedItems: [customPromptTarget.item],
                      cardMessage: '',
                      ribbonColor: 'Gold Satin Ribbon',
                      totalPrice: getItemPrice(customPromptTarget.item) + backPrice,
                      customerInputText: frontCustomText,
                      customerInputImageUrl: frontCustomImageUrl,
                      customSidesSelected: isMulti ? customSidesSelected : undefined,
                      frontInputText: isMulti ? frontCustomText : undefined,
                      frontInputImageUrl: isMulti ? frontCustomImageUrl : undefined,
                      backInputText: isMulti && customSidesSelected === 'front_and_back' ? backCustomText : undefined,
                      backInputImageUrl: isMulti && customSidesSelected === 'front_and_back' ? backCustomImageUrl : undefined,
                      backSidePrice: backPrice,
                      selectedSize: customPromptTarget.item.hasSizeOptions ? selectedSize : undefined,
                    });
                  }

                  setCustomPromptTarget(null);
                  resetCustomizationState();
                }}
                className="flex-[2] py-3 rounded-xl bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] border border-[#241A15] font-extrabold text-xs uppercase tracking-wider shadow-sm hover:shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4 stroke-[3] text-[#E6D5B8]" />
                <span>Confirm & Add To Cart</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FLOATING SELECTED ITEMS SUMMARY PANEL (Viewport-fixed on scroll) */}
      {/* ========================================================================= */}
      <div
        className={`fixed z-50 transition-all duration-300 ${
          mode === 'build'
            ? 'translate-y-0 opacity-100'
            : 'translate-y-full opacity-0 pointer-events-none'
        } bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-72`}
      >
        <div className="relative bg-[#FBF8F2] border border-[#D8C6A8] rounded-2xl sm:rounded-tl-xl sm:rounded-tr-xl sm:rounded-bl-xl sm:rounded-br-[26px] p-4 sm:p-5 shadow-xl font-inter sm:rotate-[-1deg] hover:rotate-0 transition-transform">
          {/* Decorative Tag Hole */}
          <div className="hidden sm:block absolute left-4 top-4 w-3.5 h-3.5 rounded-full bg-[#FAF6EE] border-2 border-[#D8C6A8] shadow-inner z-10" />
          <div className="hidden sm:block absolute left-[-6px] top-[14px] w-5 h-0.5 bg-[#B8944A] rotate-[35deg]" />

          <div className="sm:pl-6 relative z-10 flex flex-col max-h-[50vh]">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-[#8E6E2F] font-bold">Selected Items</div>
                <div className="text-xs text-[#756457] font-medium">{customCartSummary.count} item{customCartSummary.count !== 1 ? 's' : ''}</div>
              </div>
              <div className="font-podium font-bold text-xl sm:text-2xl text-[#241A15] leading-none">
                {formatPrice(customCartSummary.total, currency)}
              </div>
            </div>

            {/* List of items if any */}
            {customCartSummary.count > 0 && (
              <div className="overflow-y-auto pr-1 my-2.5 max-h-24 space-y-1 scrollbar-hide text-[11px] text-[#3A2A20] font-medium leading-tight border-t border-b border-[#D8C6A8]/60 py-1.5">
                {Object.entries(customCart).map(([id, qty]) => {
                  const item = customItems.find(i => i.id === id);
                  if (!item) return null;
                  return (
                    <div key={id} className="flex justify-between gap-2">
                      <span className="truncate">{qty}x {item.name}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {customCartSummary.count === 0 ? (
              <div className="text-[11px] text-[#756457] font-medium pt-2 text-center">Select items below to add to cart</div>
            ) : (
              <button 
                onClick={handleAddCustomBoxToCart}
                className="w-full bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] border border-[#241A15] font-bold text-[13px] uppercase tracking-wider py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md mt-2 transform hover:-translate-y-0.5"
              >
                Add to Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
      {/* SEO content — below product grid for Google, subtle for users */}
      <CategorySeoSection
        seoData={currentSeo}
        onNavigateCategory={(slug: string) => {
          if (slug === 'gifts' || slug === 'all') {
            setActiveCategory('All');
          } else {
            const matched = categories.find(
              c => c.slug?.toLowerCase() === slug.toLowerCase() || c.name.toLowerCase().trim() === slug.replace(/-/g, ' ').toLowerCase()
            );
            if (matched) {
              setActiveCategory(matched.name);
            } else {
              const fallbackMap: Record<string, string> = {
                'birthday-gifts': 'Birthday',
                'fathers-day-gifts': "Father's Day",
                'mothers-day-gifts': "Mother's Day",
                'graduation-gifts': 'Graduation',
                'new-baby-gifts': 'New baby',
                'spiritual-gifts': 'spritual',
                'holiday-gifts': 'Holiday',
                'gifts-for-women': "Women's Package",
                'gifts-for-men': "Men's Package",
              };
              setActiveCategory(fallbackMap[slug] || 'All');
            }
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </>
  );
};

