import { useState, useEffect, useMemo } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { GiftShopBody } from './components/GiftShopBody';
import { AboutUsPage } from './components/AboutUsPage';
import { HowToOrderPage } from './components/HowToOrderPage';
import { GiftFinder } from './components/GiftFinder';
import { Reviews } from './components/Reviews';
import { CartPage } from './components/CartPage';
import { CheckoutPaymentPage } from './components/CheckoutPaymentPage';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';
import { LoginPage } from './components/LoginPage';
import { AccessDeniedView } from './components/AccessDeniedView';
import { PackageDetailPage } from './components/PackageDetailPage';
import { MyOrdersPage } from './components/MyOrdersPage';
import { ProfilePage } from './components/ProfilePage';
import { MarketWelcomeModal } from './components/MarketWelcomeModal';
import { AdvanceNoticeModal } from './components/AdvanceNoticeModal';
import { NotFoundPage } from './components/NotFoundPage';
import { ScrollStickman } from './components/ScrollStickman';
import { ContinuousSatinBackground } from './components/ContinuousSatinBackground';
import { FloatingDiscountButton } from './components/FloatingDiscountButton';
import {
  SITE_URL,
  DEFAULT_OG_IMAGE,
  createSlug,
  CATEGORY_ALIAS_MAP,
  CORE_CATEGORY_SEO,
  resolveCategorySEO,
  updateDocumentHead
} from './utils/seoData';
import { supabase } from './lib/supabase';
import { CartItem, CartItemPrepared, CartItemCustom, Order, OrderStatus, PaymentStatus } from './types/cart';
import {
  PreparedPackage,
  CustomBoxOption,
  GiftCategory,
  GiftBoxStyle,
  DEFAULT_CATEGORIES,
  getStoredPackages,
  saveStoredPackages,
  deleteStoredPackage,
  getStoredCustomItems,
  saveStoredCustomItems,
  deleteStoredCustomItem,
  getStoredCategories,
  saveStoredCategories,
  deleteStoredCategory,
  getStoredGiftBoxes,
  saveStoredGiftBoxes,
  deleteStoredGiftBox,
  getStoredOrders,
  saveSingleOrder,
  updateOrderStatusInDb,
  seedInitialData,
} from './data/giftsData';

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [userRole, setUserRole] = useState<'admin' | 'customer' | null>(null);
  const [isCheckingRole, setIsCheckingRole] = useState<boolean>(true);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname);

  // Cart persistence
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('mbm_gifts_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [customizerPackage, setCustomizerPackage] = useState<PreparedPackage | null>(null);
  const [categoryJump, setCategoryJump] = useState<{
    category: string;
    mode?: 'pkg' | 'build';
    token: number;
  } | null>(null);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(() => {
    try {
      const saved = localStorage.getItem('mbm_pending_order');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Dynamic state loaded from localStorage / Supabase defaults
  const [packages, setPackages] = useState<PreparedPackage[]>([]);
  const [customItems, setCustomItems] = useState<CustomBoxOption[]>([]);
  const [categories, setCategories] = useState<GiftCategory[]>([]);
  const [giftBoxes, setGiftBoxes] = useState<GiftBoxStyle[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // Listen to popstate for SPA routing
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Save cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('mbm_gifts_cart', JSON.stringify(cartItems));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cartItems]);

  // Determine if current URL corresponds to a category landing page or subcategory
  const matchedCategory = useMemo(() => {
    const [pathPart, queryPart] = currentPath.split('?');
    const rawSlug = pathPart.replace(/^\//, '').replace(/\/$/, '').toLowerCase().trim();
    const searchParams = new URLSearchParams(queryPart || (typeof window !== 'undefined' ? window.location.search : ''));
    const querySub = searchParams.get('sub') || searchParams.get('subcategory') || undefined;

    if (!rawSlug || rawSlug === 'gifts') {
      return { isCategory: true, name: 'All', slug: 'gifts', subcategory: querySub };
    }

    const allCategoriesList = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;

    // 1. Check alias dictionary (e.g. 'birthday-gifts', 'fathers-day-gifts', etc.)
    const aliasKey = CATEGORY_ALIAS_MAP[rawSlug];
    if (aliasKey && CORE_CATEGORY_SEO[aliasKey]) {
      const preset = CORE_CATEGORY_SEO[aliasKey];
      return { isCategory: true, name: preset.name, slug: preset.slug, subcategory: querySub };
    }

    // 2. Check dynamic categories from state/database
    const found = allCategoriesList.find(
      (c: GiftCategory) => (c.slug && c.slug.toLowerCase().trim() === rawSlug) || createSlug(c.name) === rawSlug
    );
    if (found) {
      return {
        isCategory: true,
        name: found.name,
        slug: found.slug || createSlug(found.name),
        subcategory: querySub,
      };
    }

    // 3. Subcategory in path with slash (e.g. /birthday-gifts/for-him or /birthday/for-him)
    if (rawSlug.includes('/')) {
      const [parentPart, subPart] = rawSlug.split('/');
      const parentAlias = CATEGORY_ALIAS_MAP[parentPart];
      const parentPreset = parentAlias ? CORE_CATEGORY_SEO[parentAlias] : null;
      const parentCat = allCategoriesList.find(
        (c) => (c.slug && c.slug.toLowerCase().trim() === parentPart) || createSlug(c.name) === parentPart
      ) || (parentPreset ? { name: parentPreset.name, slug: parentPreset.slug, subcategories: [] } : null);

      if (parentCat) {
        const catObj = allCategoriesList.find(c => c.name.toLowerCase() === parentCat.name.toLowerCase());
        const exactSub = catObj?.subcategories?.find(
          s => createSlug(s) === subPart || s.toLowerCase() === subPart.replace(/-/g, ' ')
        );
        return {
          isCategory: true,
          name: parentCat.name,
          slug: parentCat.slug || createSlug(parentCat.name),
          subcategory: exactSub || subPart.replace(/-/g, ' '),
        };
      }
    }

    // 4. Subcategory in slug with dash (e.g. /birthday-for-him or /birthday-gifts-for-him)
    for (const cat of allCategoriesList) {
      const catSlug = (cat.slug || createSlug(cat.name)).toLowerCase();
      const baseCatSlug = createSlug(cat.name).toLowerCase();
      if (cat.subcategories && cat.subcategories.length > 0) {
        for (const sub of cat.subcategories) {
          const subSlug = createSlug(sub).toLowerCase();
          if (
            rawSlug === `${catSlug}-${subSlug}` ||
            rawSlug === `${baseCatSlug}-${subSlug}` ||
            rawSlug === `${catSlug}/${subSlug}`
          ) {
            return {
              isCategory: true,
              name: cat.name,
              slug: cat.slug || createSlug(cat.name),
              subcategory: sub,
            };
          }
        }
      }
    }

    return null;
  }, [currentPath, categories]);

  // Dynamic SEO Synchronization for Category Landing Pages & Home
  useEffect(() => {
    const isSpecialRoute =
      currentPath.startsWith('/login') ||
      currentPath.startsWith('/cart') ||
      currentPath.startsWith('/admin') ||
      currentPath.startsWith('/profile') ||
      currentPath.startsWith('/my-orders') ||
      currentPath.startsWith('/orders') ||
      currentPath.startsWith('/about') ||
      currentPath.startsWith('/how-to-order') ||
      currentPath.startsWith('/checkout') ||
      currentPath.startsWith('/products/') ||
      currentPath.startsWith('/package/');

    if (isSpecialRoute) return;

    if (matchedCategory) {
      const seo = resolveCategorySEO(matchedCategory.name, categories);
      const canonicalUrl =
        matchedCategory.slug === 'gifts' && currentPath === '/'
          ? `${SITE_URL}/`
          : `${SITE_URL}/${matchedCategory.slug}`;

      const jsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          'name': seo.seoTitle,
          'description': seo.metaDescription,
          'url': canonicalUrl,
          'hasPart': {
            '@type': 'ItemList',
            'name': `${seo.name} Gifts in Ethiopia`
          }
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          'itemListElement': [
            {
              '@type': 'ListItem',
              'position': 1,
              'name': 'Home',
              'item': `${SITE_URL}/`
            },
            ...(matchedCategory.slug !== 'gifts'
              ? [
                {
                  '@type': 'ListItem',
                  'position': 2,
                  'name': seo.name,
                  'item': canonicalUrl
                }
              ]
              : [])
          ]
        },
        ...(seo.faqs && seo.faqs.length > 0
          ? [
            {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              'mainEntity': seo.faqs.map((f) => ({
                '@type': 'Question',
                'name': f.question,
                'acceptedAnswer': {
                  '@type': 'Answer',
                  'text': f.answer
                }
              }))
            }
          ]
          : [])
      ];

      updateDocumentHead({
        title: seo.seoTitle,
        description: seo.metaDescription,
        canonicalUrl: canonicalUrl,
        keywords: seo.relatedKeywords,
        robots: seo.isIndexed !== false ? 'index, follow' : 'noindex, nofollow',
        ogType: 'website',
        ogImage: seo.bannerImage || DEFAULT_OG_IMAGE,
        jsonLd
      });
    }
  }, [matchedCategory, currentPath, categories]);

  useEffect(() => {
    // Handle OAuth callback from URL hash
    const handleOAuthCallback = async () => {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');

      if (accessToken) {
        console.log('🔐 OAuth callback detected, processing...');
        // OAuth callback detected - let Supabase handle it
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
          console.log('✅ Session retrieved:', data.session.user.email);
          setSession(data.session);
          localStorage.removeItem('mbm_demo_session');
          // Clean up URL
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }
      }
    };

    handleOAuthCallback();

    // Supabase auth setup - prioritize real Supabase sessions
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) {
        console.log('✅ Existing session found:', data.session.user.email);
        setSession(data.session);
        // Clear any demo sessions when real auth exists
        localStorage.removeItem('mbm_demo_session');
      } else {
        console.log('❌ No session found');
      }
    }).catch((err) => {
      console.error('❌ Session error:', err);
      // Only use demo session if Supabase completely fails
      const demo = localStorage.getItem('mbm_demo_session');
      if (demo) {
        try {
          setSession(JSON.parse(demo));
        } catch { }
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('🔄 Auth state changed:', event, session?.user?.email);
      if (session) {
        setSession(session);
        // Clear demo session when real auth comes in
        localStorage.removeItem('mbm_demo_session');
        if (pendingPath) {
          navigateTo(pendingPath);
        }
      } else {
        setSession(null);
      }
    });

    // Fetch data from Supabase
    const loadData = async () => {
      // First, seed initial data if database is empty
      await seedInitialData();

      // Then load data
      const [pkgs, items, ords, cats, boxes] = await Promise.all([
        getStoredPackages(),
        getStoredCustomItems(),
        getStoredOrders(),
        getStoredCategories(),
        getStoredGiftBoxes(),
      ]);
      setPackages(pkgs);
      setCustomItems(items);
      setOrders(ords);
      setCategories(cats);
      setGiftBoxes(boxes);
    };

    loadData();

    return () => subscription.unsubscribe();
  }, [pendingPath]);

  // Fetch user role directly from Supabase profiles or session metadata
  useEffect(() => {
    let isMounted = true;
    const resolveRole = async () => {
      if (!session?.user?.id) {
        if (isMounted) {
          setUserRole(null);
          setIsCheckingRole(false);
        }
        return;
      }

      setIsCheckingRole(true);

      const cachedRole = localStorage.getItem(`mbm_user_role_${session.user.id}`) || localStorage.getItem('mbm_global_role');
      if (cachedRole === 'admin' && isMounted) {
        setUserRole('admin');
      }

      try {
        const { data } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .maybeSingle();

        if (data?.role && isMounted) {
          setUserRole(data.role as 'admin' | 'customer');
          localStorage.setItem(`mbm_user_role_${session.user.id}`, data.role);
          localStorage.setItem('mbm_global_role', data.role);
          setIsCheckingRole(false);
          return;
        }
      } catch (err) {
        console.warn('Could not query profiles for user role:', err);
      }

      const metaRole = session?.user?.user_metadata?.role;
      const finalRole = (cachedRole || metaRole || 'customer') as 'admin' | 'customer';
      if (isMounted) {
        setUserRole(finalRole);
        setIsCheckingRole(false);
      }
    };

    resolveRole();
    return () => {
      isMounted = false;
    };
  }, [session]);

  // Strict Route Locking Enforcement:
  // Admins ONLY see Admin Dashboard (/admin). Customer pages are locked for Admin.
  useEffect(() => {
    if (isCheckingRole || !session) return;

    if (userRole === 'admin' && currentPath !== '/admin') {
      console.log('🔒 Admin account active. Locking customer pages & redirecting to /admin portal...');
      navigateTo('/admin');
    }
  }, [session, userRole, isCheckingRole, currentPath]);

  // Save & Delete Packages update
  const handleSavePackages = async (updatedPkgs: PreparedPackage[]) => {
    const prev = [...packages];
    setPackages(updatedPkgs);
    try {
      await saveStoredPackages(updatedPkgs);
    } catch (err: any) {
      alert('Database Save Failed (Packages): ' + (err.message || 'Please ensure you have Admin permissions in Supabase.'));
      setPackages(prev);
    }
  };

  const handleDeletePackage = async (id: string) => {
    setPackages((prev) => prev.filter((p) => p.id !== id));
    await deleteStoredPackage(id);
  };

  // Save & Delete Custom Items update
  const handleSaveCustomItems = async (updatedItems: CustomBoxOption[]) => {
    const prev = [...customItems];
    setCustomItems(updatedItems);
    try {
      await saveStoredCustomItems(updatedItems);
    } catch (err: any) {
      alert('Database Save Failed (Single Items): ' + (err.message || 'Please ensure you have Admin permissions in Supabase.'));
      setCustomItems(prev);
    }
  };

  const handleDeleteCustomItem = async (id: string) => {
    setCustomItems((prev) => prev.filter((i) => i.id !== id));
    await deleteStoredCustomItem(id);
  };

  // Save & Delete Categories update
  const handleSaveCategories = async (updatedCategories: GiftCategory[]) => {
    const prev = [...categories];
    setCategories(updatedCategories);
    try {
      await saveStoredCategories(updatedCategories);
    } catch (err: any) {
      alert('Database Save Failed (Categories): ' + (err.message || 'Please ensure you have Admin permissions in Supabase.'));
      setCategories(prev);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    await deleteStoredCategory(id);
  };

  // Save & Delete Gift Boxes update
  const handleSaveGiftBoxes = async (updatedBoxes: GiftBoxStyle[]) => {
    const prev = [...giftBoxes];
    setGiftBoxes(updatedBoxes);
    try {
      await saveStoredGiftBoxes(updatedBoxes);
    } catch (err: any) {
      alert('Database Save Failed (Gift Boxes): ' + (err.message || 'Please ensure you have Admin permissions in Supabase.'));
      setGiftBoxes(prev);
    }
  };

  const handleDeleteGiftBox = async (id: string) => {
    // Optimistic UI removal
    setGiftBoxes((prev) => prev.filter((b) => b.id !== id));
    try {
      // Delete from DB first
      await deleteStoredGiftBox(id);
      // Re-fetch the authoritative list from DB to prevent stale re-hydration
      const freshBoxes = await getStoredGiftBoxes();
      setGiftBoxes(freshBoxes);
      console.log('✅ Gift box deleted and state refreshed from DB');
    } catch (err) {
      console.error('❌ Failed to delete gift box:', err);
      // On error, restore from DB
      const freshBoxes = await getStoredGiftBoxes();
      setGiftBoxes(freshBoxes);
      alert('Failed to delete gift box: ' + (err as Error).message);
    }
  };

  // Update Order Status directly in DB
  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    console.log('📝 Updating order status:', orderId, '→', newStatus);
    try {
      await updateOrderStatusInDb(orderId, newStatus);
      const freshOrders = await getStoredOrders();
      setOrders(freshOrders);
      console.log('✅ Order status updated in database successfully');
    } catch (err) {
      console.error('❌ Failed to update order status in database:', err);
      alert('Failed to update status in database: ' + (err as Error).message);
    }
  };

  // Create new order on Checkout completion (goes to payment first)
  const handleNewOrderCreated = (newOrder: Order) => {
    setPendingOrder(newOrder);
    try {
      localStorage.setItem('mbm_pending_order', JSON.stringify(newOrder));
    } catch { }
    navigateTo('/checkout/payment');
  };

  // Finalize order after payment directly to DB
  const handlePaymentSubmitted = async (
    receiptUrl: string,
    paymentMethod: string,
    chapaTxRef?: string,
    paymentStatus?: PaymentStatus,
    senderName?: string,
    transactionId?: string
  ) => {
    if (pendingOrder) {
      console.log('💾 Saving finalized order to database:', pendingOrder.id);

      const nowIso = new Date().toISOString();
      const isPaid = paymentStatus === 'PAID';

      // Update order with payment receipt, method, and transaction reference
      const finalizedOrder: Order = {
        ...pendingOrder,
        paymentReceiptUrl: receiptUrl,
        paymentMethod: paymentMethod,
        chapaTxRef: chapaTxRef || pendingOrder.chapaTxRef,
        paymentStatus: paymentStatus || (paymentMethod.includes('Manual') ? 'UNDER_REVIEW' : 'PAID'),
        status: isPaid ? 'Processing' : 'Pending',
        senderName: senderName || pendingOrder.senderName,
        transactionId: transactionId || pendingOrder.transactionId,
        paymentSubmittedAt: nowIso,
      };

      try {
        await saveSingleOrder(finalizedOrder);
        console.log('✅ Order saved to database successfully:', finalizedOrder.id);

        // Fetch fresh orders directly from DB
        const freshOrders = await getStoredOrders();
        setOrders(freshOrders);

        // Clear active cart items upon successful DB save
        setCartItems([]);
        localStorage.removeItem('mbm_gifts_cart');

        // Keep finalized order in pendingOrder state
        setPendingOrder(finalizedOrder);
        localStorage.setItem('mbm_pending_order', JSON.stringify(finalizedOrder));
      } catch (err: any) {
        console.error('❌ Failed to save order to database:', err);
        alert('Database Order Save Error: ' + (err?.message || 'Could not save order to database. Please check Supabase configuration or try again.'));
      }
    }
  };

  // Add prepared package to cart
  const handleAddToCartPrepared = (
    pkg: PreparedPackage,
    customNote?: string,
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
    selectedSize?: string,
    subItemCustomizations?: Record<string, any>
  ) => {
    const existingIndex = cartItems.findIndex(
      (item) =>
        item.type === 'package' &&
        item.package.id === pkg.id &&
        item.customNote === customNote &&
        item.customerInputText === customerInputText &&
        item.customerInputImageUrl === customerInputImageUrl &&
        item.customSidesSelected === customSidesSelected &&
        item.frontInputText === frontInputText &&
        item.frontInputImageUrl === frontInputImageUrl &&
        item.backInputText === backInputText &&
        item.backInputImageUrl === backInputImageUrl &&
        item.customUnitValue === customUnitValue &&
        item.selectedSize === selectedSize
    );

    if (existingIndex > -1) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += 1;
      setCartItems(updated);
    } else {
      const newItem: CartItemPrepared = {
        id: `cart-pkg-${Date.now()}-${Math.random()}`,
        type: 'package',
        package: pkg,
        quantity: 1,
        customNote,
        customerInputText,
        customerInputImageUrl,
        customSidesSelected,
        frontInputText,
        frontInputImageUrl,
        backInputText,
        backInputImageUrl,
        backSidePrice,
        customUnitValue,
        customUnitName,
        unitCalculatedPrice,
        selectedSize,
        subItemCustomizations,
      };
      setCartItems([...cartItems, newItem]);
    }
  };

  const handleNavigateToCart = () => {
    navigateTo('/cart');
  };

  // Add single items / custom items to cart as individual line items
  const handleAddToCartCustom = (customBox: {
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
  }) => {
    if (!customBox.selectedItems || customBox.selectedItems.length === 0) return;

    // Group the items by ID so we know each unique item's quantity
    const itemCounts = new Map<string, { item: CustomBoxOption; qty: number }>();
    customBox.selectedItems.forEach((it) => {
      const existing = itemCounts.get(it.id);
      if (existing) {
        existing.qty += 1;
      } else {
        itemCounts.set(it.id, { item: it, qty: 1 });
      }
    });

    let currentList = [...cartItems];

    itemCounts.forEach(({ item, qty }) => {
      // Check if this single item already exists in cart with same customization & unit value & size
      const existingIdx = currentList.findIndex(
        (ci) =>
          ci.type !== 'package' &&
          (('item' in ci && ci.item?.id === item.id) ||
            ('selectedItems' in ci && ci.selectedItems?.length === 1 && ci.selectedItems[0]?.id === item.id)) &&
          ci.customerInputText === customBox.customerInputText &&
          ci.customerInputImageUrl === customBox.customerInputImageUrl &&
          ci.customSidesSelected === customBox.customSidesSelected &&
          ci.frontInputText === customBox.frontInputText &&
          ci.frontInputImageUrl === customBox.frontInputImageUrl &&
          ci.backInputText === customBox.backInputText &&
          ci.backInputImageUrl === customBox.backInputImageUrl &&
          ci.customUnitValue === customBox.customUnitValue &&
          ci.selectedSize === customBox.selectedSize
      );

      if (existingIdx > -1) {
        currentList[existingIdx] = {
          ...currentList[existingIdx],
          quantity: currentList[existingIdx].quantity + qty,
        };
      } else {
        const newItem: CartItem = {
          id: `cart-single-${item.id}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          type: 'single',
          item: item,
          quantity: qty,
          customNote: customBox.cardMessage,
          customerInputText: customBox.customerInputText,
          customerInputImageUrl: customBox.customerInputImageUrl,
          customSidesSelected: customBox.customSidesSelected,
          frontInputText: customBox.frontInputText,
          frontInputImageUrl: customBox.frontInputImageUrl,
          backInputText: customBox.backInputText,
          backInputImageUrl: customBox.backInputImageUrl,
          backSidePrice: customBox.backSidePrice,
          customUnitValue: customBox.customUnitValue,
          customUnitName: customBox.customUnitName,
          unitCalculatedPrice: customBox.unitCalculatedPrice,
          selectedSize: customBox.selectedSize,
        };
        currentList.push(newItem);
      }
    });

    setCartItems(currentList);

    // Auto navigate to cart
    handleNavigateToCart();
  };


  // Quantity updates
  const handleUpdateQuantity = (id: string, delta: number) => {
    const updated = cartItems
      .map((item) => {
        if (item.id === id) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];

    setCartItems(updated);
  };

  // Remove item
  const handleRemoveItem = (id: string) => {
    setCartItems(cartItems.filter((item) => item.id !== id));
  };

  // Scroll to section
  const handleExplorePackages = () => {
    if (currentPath !== '/') {
      navigateTo('/');
      setTimeout(() => {
        const el = document.getElementById('shop-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById('shop-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenCustomizer = (pkg?: PreparedPackage) => {
    if (pkg) {
      setCustomizerPackage(pkg);
    }
    if (currentPath !== '/') {
      navigateTo('/');
      setTimeout(() => {
        const el = document.getElementById('shop-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById('shop-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (currentPath === '/admin') {
    if (!session) {
      window.location.href = '/login?redirect=/admin';
      return null;
    }

    const currentRole = userRole ||
      session?.user?.user_metadata?.role ||
      localStorage.getItem(`mbm_user_role_${session.user?.id}`) ||
      localStorage.getItem('mbm_global_role') ||
      'customer';

    if (currentRole !== 'admin') {
      return (
        <AccessDeniedView
          session={session}
          onNavigate={navigateTo}
          onPromoteToAdmin={async () => {
            if (session?.user?.id) {
              localStorage.setItem(`mbm_user_role_${session.user.id}`, 'admin');
              localStorage.setItem('mbm_global_role', 'admin');
              try {
                await supabase.from('profiles').update({ role: 'admin' }).eq('id', session.user.id);
              } catch { }
              setUserRole('admin');
            }
            navigateTo('/admin');
          }}
        />
      );
    }

    return (
      <div className="min-h-screen w-full bg-[#1f0305] text-white font-inter">
        <AdminDashboard
          isOpen={true}
          onClose={async () => {
            await supabase.auth.signOut();
            localStorage.removeItem('mbm_global_role');
            if (session?.user?.id) {
              localStorage.removeItem(`mbm_user_role_${session.user.id}`);
            }
            window.location.href = '/login';
          }}
          packages={packages}
          customItems={customItems}
          categories={categories}
          giftBoxes={giftBoxes}
          orders={orders}
          onSavePackages={handleSavePackages}
          onDeletePackage={handleDeletePackage}
          onSaveCustomItems={handleSaveCustomItems}
          onDeleteCustomItem={handleDeleteCustomItem}
          onSaveCategories={handleSaveCategories}
          onDeleteCategory={handleDeleteCategory}
          onSaveGiftBoxes={handleSaveGiftBoxes}
          onDeleteGiftBox={handleDeleteGiftBox}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onCreateOrder={handleNewOrderCreated}
          onProductsPriceAdjusted={(updatedPkgs, updatedItems) => {
            setPackages(updatedPkgs);
            setCustomItems(updatedItems);
          }}
          session={session}
        />
      </div>
    );
  }

  if (currentPath.startsWith('/login')) {
    if (session) {
      const searchParams = new URLSearchParams(window.location.search);
      const redirectPath = searchParams.get('redirect') || '/';
      navigateTo(redirectPath);
      return null;
    }
    return <LoginPage />;
  }

  if (currentPath === '/checkout/payment') {
    const searchParams = new URLSearchParams(window.location.search);
    const returnTxRef = searchParams.get('tx_ref') || searchParams.get('trx_ref');
    const orderIdParam = searchParams.get('order_id');

    let activeOrder: Order | null = pendingOrder;
    if (orderIdParam) {
      activeOrder = orders.find(o => o.id === orderIdParam) || null;
    }
    if (!activeOrder && returnTxRef) {
      activeOrder = orders.find(o => o.chapaTxRef === returnTxRef || returnTxRef.includes(o.id)) || null;
    }
    if (!activeOrder) {
      const savedPending = localStorage.getItem('mbm_pending_order');
      if (savedPending) {
        try {
          activeOrder = JSON.parse(savedPending) as Order;
        } catch (e) { }
      }
    }

    if (!activeOrder) {
      navigateTo('/cart');
      return null;
    }
    return (
      <CheckoutPaymentPage
        order={activeOrder}
        onPaymentSubmitted={handlePaymentSubmitted}
        onBack={() => navigateTo('/cart')}
        onNavigate={navigateTo}
      />
    );
  }

  if (currentPath === '/cart' || currentPath.startsWith('/cart')) {
    return (
      <CartPage
        session={session}
        items={cartItems}
        orders={orders}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCartItems([])}
        onOrderCreated={handleNewOrderCreated}
        onNavigate={navigateTo}
      />
    );
  }

  if (currentPath === '/profile') {
    if (!session) {
      window.location.href = '/login?redirect=/profile';
      return null;
    }
    return (
      <ProfilePage
        session={session}
        onNavigate={navigateTo}
      />
    );
  }

  if (currentPath === '/my-orders' || currentPath === '/orders') {
    return (
      <MyOrdersPage
        orders={orders}
        session={session}
        onNavigate={navigateTo}
        onSelectOrderForPayment={(ord) => setPendingOrder(ord)}
      />
    );
  }

  if (currentPath === '/about') {
    return (
      <AboutUsPage
        session={session}
        cartItems={cartItems}
        onOpenCart={handleNavigateToCart}
        onNavigateToLogin={() => navigateTo('/login')}
        onNavigate={navigateTo}
      />
    );
  }

  if (currentPath === '/how-to-order') {
    return (
      <HowToOrderPage
        session={session}
        cartItems={cartItems}
        onOpenCart={handleNavigateToCart}
        onNavigateToLogin={() => navigateTo('/login')}
        onNavigate={navigateTo}
      />
    );
  }

  if (currentPath.startsWith('/products/') || currentPath.startsWith('/package/')) {
    const slugOrId = currentPath.startsWith('/products/')
      ? currentPath.replace('/products/', '')
      : currentPath.replace('/package/', '');

    const pkgData = packages.find(
      (p) => (p.slug && p.slug.toLowerCase() === slugOrId.toLowerCase()) ||
        createSlug(p.name) === slugOrId.toLowerCase() ||
        p.id === slugOrId
    );

    if (pkgData) {
      return (
        <PackageDetailPage
          packageData={pkgData}
          allPackages={packages}
          customItems={customItems}
          session={session}
          cartItems={cartItems}
          onOpenCart={handleNavigateToCart}
          onNavigateToLogin={() => navigateTo('/login')}
          onNavigateToPackage={(identifier: string) => navigateTo(`/products/${identifier}`)}
          onNavigateHome={() => navigateTo('/')}
          onAddToCartPrepared={handleAddToCartPrepared}
        />
      );
    }

    if (packages.length > 0) {
      return (
        <NotFoundPage
          session={session}
          cartItems={cartItems}
          onOpenCart={handleNavigateToCart}
          onNavigateToLogin={() => navigateTo('/login')}
          onNavigate={navigateTo}
        />
      );
    }
  }

  // If the path does not match any known category or static page, render 404
  if (!matchedCategory) {
    return (
      <NotFoundPage
        session={session}
        cartItems={cartItems}
        onOpenCart={handleNavigateToCart}
        onNavigateToLogin={() => navigateTo('/login')}
        onNavigate={navigateTo}
      />
    );
  }

  return (
    <>
      {/* First-visit market welcome modal — rendered above all pages */}
      <MarketWelcomeModal />

      {/* First-visit ordering notice modal */}
      <AdvanceNoticeModal />

      <div className="min-h-screen w-full text-[#241A15] font-inter selection:bg-[#E6D5B8] selection:text-[#241A15] bg-transparent relative flex flex-col justify-between">
        {/* Top Navbar */}
        <Navbar
          session={session}
          cartItems={cartItems}
          onOpenCart={handleNavigateToCart}
          onNavigateToLogin={() => navigateTo('/login')}
          onNavigate={navigateTo}
        />

        {/* Hero Section */}
        <Hero
          onExplorePackages={handleExplorePackages}
          packages={packages}
          onViewPackageDetail={(idOrSlug) => navigateTo(`/products/${idOrSlug}`)}
        />

        {/* Continuous #fcead4 background across all post-hero sections & footer */}
        <ContinuousSatinBackground>
          {/* Unified Gift Shop Body Section (Packages & Custom Builder) */}
          <GiftShopBody
            categories={categories}
            giftBoxes={giftBoxes}
            packages={packages}
            customItems={customItems}
            onAddToCartPrepared={handleAddToCartPrepared}
            onAddToCartCustom={handleAddToCartCustom}
            onViewPackageDetail={(id: string) => navigateTo(`/package/${id}`)}
            categoryJump={categoryJump}
          />

          {/* Smart Gift Assistant Finder */}
          <GiftFinder packages={packages} onAddToCart={handleAddToCartPrepared} />

          {/* Customer Reviews & Quality Guarantees */}
          <Reviews />

          {/* Footer */}
          <Footer />
        </ContinuousSatinBackground>
      </div>

      {/* Cute Christmas Scroll Stickman fixed on far-right edge */}
      <ScrollStickman />

      {/* Floating Discount Notification Button (auto-shown when discounts are active) */}
      <FloatingDiscountButton
        packages={packages}
        customItems={customItems}
        categories={categories}
        onSelectCategory={(categoryName, targetMode) => {
          setCategoryJump({
            category: categoryName,
            mode: targetMode,
            token: Date.now(),
          });
        }}
      />
    </>
  );
}
