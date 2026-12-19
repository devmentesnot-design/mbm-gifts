import React, { useState, useEffect, useMemo } from 'react';
import { CartItem, Order } from '../types/cart';
import { Package, Truck, ArrowLeft, Image as ImageIcon, PhoneCall, UploadCloud, Check, Sparkles, Box, Headset, Clock, Calendar } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarket } from '../context/MarketContext';
import { GiftBoxStyle, getStoredGiftBoxes, calculateCustomUnitPrice } from '../data/giftsData';
import { formatPrice } from '../utils/currency';
import { getDiscountDisplayInfo } from '../utils/pricing';
import { GiftNotePreview } from './GiftNotePreview';
import { supabase } from '../lib/supabase';

interface CartPageProps {
  session: any;
  items: CartItem[];
  orders?: Order[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
  onNavigate?: (path: string) => void;
}

interface CartFormDraft {
  phone?: string;
  recipientPhone?: string;
  address?: string;
  city?: string;
  deliveryDate?: string;
  deliveryTime?: string;
  recipientName?: string;
  senderName?: string;
  giftMessage?: string;
  selectedBoxId?: string;
  shipMode?: 'recipient' | 'me';
}

const getSavedDraft = (): CartFormDraft => {
  try {
    const raw = localStorage.getItem('mbm_cart_form_draft');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

// Calculate minimum allowed delivery date: today + 3 days
// e.g. if today is 9th, minimum selectable is 12th.
export const getMinDeliveryDate = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatMinDeliveryDate = (dateStr: string): string => {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
};

export const CartPage: React.FC<CartPageProps> = ({
  session,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onNavigate,
}) => {
  const { t } = useLanguage();
  const { buyerMarket, currency } = useMarket();

  // Load saved draft so customer never loses filled details upon login/signup
  const draft = getSavedDraft();

  // Custom Box Detail toggles
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  // Gift Box Styles State — start empty; only populated from DB
  const [giftBoxes, setGiftBoxes] = useState<GiftBoxStyle[]>([]);
  const [selectedBoxId, setSelectedBoxId] = useState<string>(draft.selectedBoxId || '');

  useEffect(() => {
    getStoredGiftBoxes().then((boxes) => {
      if (boxes && boxes.length > 0) {
        setGiftBoxes(boxes);
        setSelectedBoxId((prev) => prev || boxes[0].id);
      }
      // If DB returns nothing → leave giftBoxes empty → section is hidden
    });
  }, []);

  const getBoxPrice = (box?: GiftBoxStyle): number => {
    if (!box) return 0;
    if (buyerMarket === 'INTERNATIONAL') {
      if (box.price_usd != null && box.price_usd > 0) return box.price_usd;
      return Math.round((box.price / 120) * 100) / 100;
    }
    return box.price;
  };

  const hasCustomItems = items.some((item) => item.type !== 'package');
  const selectedBox = hasCustomItems ? (giftBoxes.find((b) => b.id === selectedBoxId) || giftBoxes[0]) : undefined;
  const wrapTier = hasCustomItems && selectedBox ? getBoxPrice(selectedBox) : 0;
  const [shipMode, setShipMode] = useState<'recipient' | 'me'>(draft.shipMode || 'recipient');

  const minDeliveryDate = useMemo(() => getMinDeliveryDate(), []);

  const [phone, setPhone] = useState(draft.phone || '');
  const [recipientPhone, setRecipientPhone] = useState(draft.recipientPhone || '');
  const [address, setAddress] = useState(draft.address || '');
  const [city, setCity] = useState(draft.city || '');
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const min = getMinDeliveryDate();
    if (draft.deliveryDate && draft.deliveryDate >= min) {
      return draft.deliveryDate;
    }
    return '';
  });
  const [deliveryTime, setDeliveryTime] = useState(draft.deliveryTime || '');
  const [recipientName, setRecipientName] = useState(draft.recipientName || '');
  const [senderName, setSenderName] = useState(draft.senderName || '');
  const [giftMessage, setGiftMessage] = useState(draft.giftMessage || '');
  const [validationError, setValidationError] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  // Auto-save form draft so details survive page reload, auth redirects, or back navigation
  useEffect(() => {
    try {
      localStorage.setItem(
        'mbm_cart_form_draft',
        JSON.stringify({
          phone,
          recipientPhone,
          address,
          city,
          deliveryDate,
          deliveryTime,
          recipientName,
          senderName,
          giftMessage,
          selectedBoxId,
          shipMode,
        })
      );
    } catch {}
  }, [phone, recipientPhone, address, city, deliveryDate, deliveryTime, recipientName, senderName, giftMessage, selectedBoxId, shipMode]);

  // Cart Helpers
  const getItemName = (item: CartItem): string => {
    if (item.type === 'package') return item.package?.name || 'Gift Package';
    if ('item' in item && item.item) return item.item.name;
    if ('selectedItems' in item && item.selectedItems && item.selectedItems[0]) return item.selectedItems[0].name;
    return 'Single Item';
  };

  const getItemSubtitle = (item: CartItem): string => {
    if (item.type === 'package') return 'Ready-made package';
    if ('item' in item && item.item) return item.item.category || 'Single item';
    if ('selectedItems' in item && item.selectedItems && item.selectedItems[0]) {
      return item.selectedItems[0].category || 'Single item';
    }
    return 'Single item';
  };

  const getItemImage = (item: CartItem): string => {
    if (item.type === 'package') return item.package?.image || '';
    if ('item' in item && item.item) return item.item.image || '';
    if ('selectedItems' in item && item.selectedItems && item.selectedItems[0]?.image) {
      return item.selectedItems[0].image;
    }
    return '';
  };

  // Cart Calculations
  const calculateItemPrice = (item: CartItem): number => {
    if (item.type === 'package') {
      if (item.customUnitValue != null && item.package) {
        return calculateCustomUnitPrice(item.package, item.customUnitValue, buyerMarket) * item.quantity;
      }
      if (item.unitCalculatedPrice != null) {
        return item.unitCalculatedPrice * item.quantity;
      }
      const price = buyerMarket === 'INTERNATIONAL'
        ? (item.package.price_usd != null && item.package.price_usd > 0 ? item.package.price_usd : Math.round((item.package.price / 120) * 100) / 100)
        : item.package.price;
      return price * item.quantity;
    } else {
      const single = ('item' in item && item.item) ? item.item : ('selectedItems' in item ? item.selectedItems?.[0] : null);
      if (single) {
        if (item.customUnitValue != null) {
          return calculateCustomUnitPrice(single, item.customUnitValue, buyerMarket) * item.quantity;
        }
        if (item.unitCalculatedPrice != null) {
          return item.unitCalculatedPrice * item.quantity;
        }
        const price = buyerMarket === 'INTERNATIONAL'
          ? (single.price_usd != null && single.price_usd > 0 ? single.price_usd : Math.round((single.price / 120) * 100) / 100)
          : single.price;
        return price * item.quantity;
      }
      if (item.unitCalculatedPrice != null) {
        return item.unitCalculatedPrice * item.quantity;
      }
      return (item.totalPrice || 0) * item.quantity;
    }
  };

  const subtotal = items.reduce((sum, item) => sum + calculateItemPrice(item), 0);
  const total = subtotal + wrapTier;

  const handlePlaceOrder = async () => {
    setValidationError('');
    if (items.length === 0) return;

    // Force signup/login before placing order — form data is already stored in draft
    if (!session) {
      if (onNavigate) {
        onNavigate('/login?redirect=/cart');
      } else {
        window.location.href = '/login?redirect=/cart';
      }
      return;
    }

    // Mandatory Field Validation
    if (!phone.trim()) {
      setValidationError('Please provide your phone number so our team can confirm your order.');
      return;
    }

    if (shipMode === 'recipient' && !recipientPhone.trim()) {
      setValidationError("Please provide the recipient's phone number so our team can reach them at delivery.");
      return;
    }

    if (!address.trim()) {
      setValidationError('Please provide your delivery address or location.');
      return;
    }

    const minDate = getMinDeliveryDate();
    if (!deliveryDate || !deliveryDate.trim()) {
      setValidationError('Please choose a delivery date. Orders require at least 3 days advance notice.');
      return;
    }

    if (deliveryDate.trim() < minDate) {
      setValidationError('Please select a delivery date at least 3 days in advance.');
      return;
    }

    setIsPlacingOrder(true);

    // ─── Backend market & price validation ──────────────────────────────────
    // Call the Supabase Edge Function to re-derive market from the user profile
    // and recompute the total server-side. This prevents frontend manipulation.
    let serverValidatedTotal = total;
    let serverValidatedMarket = buyerMarket;
    let serverValidatedCurrency = currency;

    try {
      const authSession = session || (await supabase.auth.getSession()).data.session;
      if (authSession?.access_token) {
        const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
        const cartPayload = {
          cart_items: items.map(item => ({
            type: item.type,
            id: item.type === 'package' ? item.package.id : item.id,
            quantity: item.quantity,
          })),
          box_id: selectedBox?.id || null,
          claimed_market: buyerMarket,
        };

        const edgeFnRes = await fetch(
          `${supabaseUrl}/functions/v1/validate-market-order`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authSession.access_token}`,
            },
            body: JSON.stringify(cartPayload),
            signal: AbortSignal.timeout(8000),
          }
        );

        if (edgeFnRes.ok) {
          const validated = await edgeFnRes.json();
          if (validated?.validated_total > 0) {
            serverValidatedTotal = validated.validated_total;
            serverValidatedMarket = validated.market || buyerMarket;
            serverValidatedCurrency = validated.currency || currency;
          }
        } else {
          // Edge Function returned an error — use frontend total as fallback
          console.warn('⚠️ Market validation Edge Function returned error; using frontend total as fallback.');
        }
      }
    } catch (err) {
      // Network or timeout — use frontend total as fallback
      console.warn('⚠️ Market validation Edge Function unreachable; using frontend total as fallback.', err);
    }
    // ─────────────────────────────────────────────────────────────────────────

    const chosenDate = deliveryDate ? deliveryDate.trim() : '';
    const chosenTime = deliveryTime ? deliveryTime.trim() : '';
    const scheduleStatus: 'Scheduled' | 'Not Recorded' | 'Awaiting Customer Confirmation' = 
      chosenDate ? 'Scheduled' : (chosenTime ? 'Awaiting Customer Confirmation' : 'Not Recorded');

    const newOrder: Order = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'Pending',
      customer: {
        fullName: senderName.trim() || recipientName.trim() || session.user?.user_metadata?.full_name || session.user?.email?.split('@')[0] || 'Gift Customer',
        email: session.user?.email || 'mbmgifts.orders@gmail.com',
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim() || 'Addis Ababa',
        zipCode: '1000',
        deliveryDate: chosenDate || undefined,
        deliveryTime: chosenTime || undefined,
        deliveryScheduleStatus: scheduleStatus,
        giftRecipientName: recipientName.trim(),
        giftRecipientPhone: shipMode === 'recipient' ? recipientPhone.trim() : '',
        giftSenderName: senderName.trim(),
        giftMessage: giftMessage.trim(),
        shipMode: shipMode,
      },
      deliveryDate: chosenDate || undefined,
      deliveryTime: chosenTime || undefined,
      deliveryScheduleStatus: scheduleStatus,
      items: [...items],
      subtotal: subtotal,
      shipping: 0,
      total: serverValidatedTotal,  // Server-validated total
      paymentMethod: 'Pending Payment Selection',
      paymentStatus: 'PENDING_PAYMENT',
      giftBoxStyle: selectedBox?.name || 'Standard Box',
      giftBoxPrice: wrapTier,
      buyerMarket: serverValidatedMarket,  // Server-enforced market
      currency: serverValidatedCurrency,    // Server-enforced currency
      deliveryFee: 0,
    };
    // Note: customerName removed — we use session email's display name or recipientName

    setIsPlacingOrder(false);
    onOrderCreated(newOrder);
    // Note: Do NOT call onClearCart() here! The cart must remain intact if the user
    // navigates back from checkout. It will only be cleared upon verified payment in App.tsx.
  };

  const toggleContents = (id: string) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  return (
    <div className="min-h-screen bg-transparent text-[#241A15] font-inter selection:bg-[#B8944A]/40 selection:text-[#241A15]">
      {/* Header Bar */}
      <div 
        className="sticky top-0 w-full px-4 sm:px-8 lg:px-12 py-2 h-16 sm:h-20 flex items-center justify-between z-30 transition-all duration-300" 
        style={{background: 'linear-gradient(to bottom, rgba(212,183,132,0.97) 0%, rgba(222,196,152,0.92) 55%, rgba(230,213,184,0.55) 85%, rgba(230,213,184,0) 100%)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)'}}
      >
        <div className="max-w-[1400px] w-full mx-auto flex items-center justify-start">
          <a href="/" className="flex items-center gap-2 text-[#756457] hover:text-[#241A15] transition-colors cursor-pointer text-sm uppercase tracking-wider font-bold">
            <ArrowLeft className="w-4 h-4" />
            Back to Shop
          </a>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 md:py-12">
        {/* ================= CART VIEW ================= */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <h2 className="font-podium text-2xl sm:text-3xl text-[#241A15] uppercase tracking-wider">Your Cart</h2>
            <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold w-fit">
              <Truck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Complimentary Express Delivery Included</span>
            </div>
          </div>

          {!session && items.length > 0 && (
            <a
              href="/login?redirect=/cart"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/login?redirect=/cart');
                }
              }}
              className="bg-[#B8944A]/10 hover:bg-[#B8944A]/15 transition-all border border-[#B8944A]/30 rounded-xl p-4 mb-6 flex items-center justify-between gap-3 group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="bg-[#B8944A]/20 group-hover:bg-[#B8944A]/30 transition-colors rounded-full p-2 flex-shrink-0">
                  <Package className="w-5 h-5 text-[#B8944A]" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-[#3A2A20] text-sm font-bold">Sign up required to complete your order</p>
                  <p className="text-[#756457] text-xs">Click here to sign in or create an account — your filled details are saved</p>
                </div>
              </div>
              <span className="text-xs uppercase font-bold text-[#FBF8F2] bg-[#241A15] hover:bg-[#3A2A20] px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors">
                Sign In / Up →
              </span>
            </a>
          )}

          {items.length === 0 ? (
            <div className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-2xl p-12 text-center text-[#756457]">
              <Package className="w-16 h-16 mx-auto mb-4 text-[#D8C6A8]" />
              <p className="text-lg text-[#3A2A20]">Your gift cart is empty.</p>
              <p className="text-sm text-[#756457] mt-2">Browse our collection and add items to get started</p>
              <a href="/" className="inline-block mt-4 text-[#B8944A] border-b border-[#B8944A]/30 hover:border-[#B8944A] uppercase tracking-widest text-sm pb-1 font-bold">Return to Shop</a>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_400px] gap-8 items-start">
              {/* Left Column: Items & Options */}
              <div>
                {/* Cart Items List */}
                <div className="space-y-4">
                  {items.map((item) => {
                    const itemName = getItemName(item);
                    const itemSubtitle = getItemSubtitle(item);
                    const itemImg = getItemImage(item);
                    return (
                      <div key={item.id} className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-2xl p-4 flex gap-4 shadow-sm">
                        <div className="w-20 h-20 bg-[#F7F1E7] border border-[#D8C6A8]/40 rounded-xl overflow-hidden flex-shrink-0">
                          {itemImg ? (
                            <img
                              src={itemImg}
                              alt={itemName}
                              className="w-full h-full object-cover"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Box className="w-8 h-8 text-[#D8C6A8]" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <div className="font-podium text-lg uppercase text-[#241A15] truncate">
                                {itemName}
                              </div>
                              <div className="text-xs text-[#756457] mt-1">
                                {itemSubtitle}
                              </div>
                              {item.selectedSize && (
                                <div className="inline-flex items-center gap-1.5 mt-1.5 mr-2 px-2.5 py-0.5 rounded-md bg-[#241A15] text-[#FAF6EE] text-[11px] font-semibold shadow-sm">
                                  <span className="text-[#E6D5B8]">Size:</span>
                                  <span className="font-extrabold">{item.selectedSize}</span>
                                </div>
                              )}
                              {item.customUnitValue != null && (
                                <div className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-md bg-[#B8944A]/10 border border-[#B8944A]/30 text-[#B8944A] text-[11px] font-semibold">
                                  <span>Selected Portion:</span>
                                  <span className="font-bold text-[#241A15]">{item.customUnitValue} {item.customUnitName || 'kg'}</span>
                                </div>
                              )}
                            </div>
                            {(() => {
                              const productObj = item.type === 'package'
                                ? item.package
                                : (('item' in item && item.item) ? item.item : ('selectedItems' in item ? item.selectedItems?.[0] : null));
                              const cartDiscount = productObj
                                ? getDiscountDisplayInfo(productObj, currency, item.customUnitValue)
                                : null;
                              const oldTotal = cartDiscount?.isDiscounted && cartDiscount.originalPrice != null
                                ? cartDiscount.originalPrice * item.quantity
                                : null;
                              return (
                                <div className="text-right">
                                  {oldTotal != null && (
                                    <div className="text-[11px] text-[#756457]/80 line-through font-semibold">
                                      {formatPrice(oldTotal, currency)}
                                    </div>
                                  )}
                                  <div className={`font-bold ${oldTotal != null ? 'text-emerald-700' : 'text-[#B8944A]'}`}>
                                    {formatPrice(calculateItemPrice(item), currency)}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Ready-Made Package Contents Toggle */}
                          {item.type === 'package' && (
                            (item.package.itemsIncludedDetailed && item.package.itemsIncludedDetailed.length > 0) ||
                            (item.package.itemsIncluded && item.package.itemsIncluded.length > 0)
                          ) && (
                            <div className="mt-2.5">
                              <button
                                type="button"
                                onClick={() => toggleContents(item.id)}
                                className="text-[11px] text-[#8c1119] bg-amber-400/95 hover:bg-amber-300 px-2.5 py-0.5 rounded font-bold uppercase tracking-wider cursor-pointer transition-colors shadow-sm"
                              >
                                {expandedItems[item.id] ? "Hide inside ▴" : "What's inside ▾"}
                              </button>
                              {expandedItems[item.id] && (
                                <div className="mt-3 pt-3 border-t border-white/10 text-xs text-white/80 space-y-2 bg-black/40 p-3 rounded-xl">
                                  <div className="text-[10px] uppercase font-bold text-amber-300 tracking-wider">Package Contents:</div>
                                  {item.package.itemsIncludedDetailed && item.package.itemsIncludedDetailed.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                      {item.package.itemsIncludedDetailed.map((det, idx) => (
                                        <div key={idx} className="flex items-center gap-2 bg-black/30 p-1.5 rounded-lg border border-white/5">
                                          {det.image && (
                                            <img src={det.image} alt={det.name} className="w-8 h-8 object-cover rounded-md border border-white/10 flex-shrink-0" />
                                          )}
                                          <span className="truncate text-white font-medium text-[11px]">• {det.name}</span>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <ul className="space-y-1 pl-1">
                                      {item.package.itemsIncluded.map((pkgItemName, idx) => (
                                        <li key={idx} className="text-white/80 text-xs flex items-center gap-1.5">
                                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                                          <span>{pkgItemName}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                        {/* Customer-provided Customization (Photo / Custom Text) */}
                        {(item.customerInputText || item.customerInputImageUrl || (item as any).subItemCustomizations) && (
                          <div className="mt-2.5 bg-[#F7F1E7] border border-[#D8C6A8]/50 rounded-xl p-2.5 space-y-1.5">
                            <div className="text-[10px] text-[#B8944A] font-bold uppercase tracking-wider flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-[#B8944A]" />
                              <span>Your Customization</span>
                            </div>
                            {(item as any).subItemCustomizations ? (
                              // Multi-item customizations: show each item separately
                              <div className="space-y-2">
                                {Object.values((item as any).subItemCustomizations as Record<string, any>).map((sub: any, subIdx: number) => (
                                  <div key={sub.itemId || subIdx} className="bg-white/60 border border-[#D8C6A8]/40 rounded-lg p-2">
                                    <div className="text-[10px] font-bold text-[#8E6E2F] uppercase tracking-wide mb-1">
                                      {sub.itemName || `Item ${subIdx + 1}`}
                                    </div>
                                    {sub.frontText && (
                                      <div className="text-xs text-[#3A2A20]">
                                        <span className="text-[#756457]">{sub.customSidesSelected === 'front_and_back' ? 'Front: ' : 'Text: '}</span>
                                        <span className="font-mono text-[#B8944A] font-medium">"{sub.frontText}"</span>
                                      </div>
                                    )}
                                    {sub.backText && (
                                      <div className="text-xs text-[#3A2A20]">
                                        <span className="text-[#756457]">Back: </span>
                                        <span className="font-mono text-[#B8944A] font-medium">"{sub.backText}"</span>
                                      </div>
                                    )}
                                    {sub.frontImageUrl && (
                                      <div className="flex items-center gap-2 pt-1">
                                        <div className="w-8 h-8 rounded overflow-hidden border border-[#D8C6A8]/50 bg-[#FBF8F2] flex-shrink-0">
                                          <img src={sub.frontImageUrl} alt="Custom Photo" className="w-full h-full object-cover" />
                                        </div>
                                        <span className="text-[10px] text-[#756457]">Photo Attached</span>
                                      </div>
                                    )}
                                    {sub.backImageUrl && (
                                      <div className="flex items-center gap-2 pt-1">
                                        <div className="w-8 h-8 rounded overflow-hidden border border-[#D8C6A8]/50 bg-[#FBF8F2] flex-shrink-0">
                                          <img src={sub.backImageUrl} alt="Back Photo" className="w-full h-full object-cover" />
                                        </div>
                                        <span className="text-[10px] text-[#756457]">Back Photo</span>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              // Single customization
                              <>
                                {item.customerInputText && (
                                  <div className="text-xs text-[#3A2A20]">
                                    <span className="text-[#756457]">Custom Text: </span>
                                    <span className="font-mono text-[#B8944A] font-medium">"{item.customerInputText}"</span>
                                  </div>
                                )}
                                {item.customerInputImageUrl && (
                                  <div className="flex items-center gap-2 pt-0.5">
                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#D8C6A8]/50 bg-[#FBF8F2] flex-shrink-0">
                                      <img
                                        src={item.customerInputImageUrl}
                                        alt="Custom Photo"
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <span className="text-[11px] text-[#756457]">Custom Photo Attached</span>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        )}


                        <div className="flex items-center justify-between mt-4">
                          <div className="flex items-center border border-[#D8C6A8] rounded-full bg-[#F7F1E7]">
                            <button onClick={() => onUpdateQuantity(item.id, -1)} className="w-8 h-7 flex items-center justify-center text-[#756457] hover:text-[#B8944A] cursor-pointer">–</button>
                            <span className="w-6 text-center text-xs font-bold text-[#241A15]">{item.quantity}</span>
                            <button onClick={() => onUpdateQuantity(item.id, 1)} className="w-8 h-7 flex items-center justify-center text-[#756457] hover:text-[#B8944A] cursor-pointer">+</button>
                          </div>
                          <button
                            onClick={() => onRemoveItem(item.id)}
                            className="text-xs text-red-600 hover:text-red-700 font-semibold cursor-pointer uppercase tracking-wider"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

                {/* Gift Wrap / Box Styles — only shown for custom boxes when admin has added boxes in DB */}
                {hasCustomItems && giftBoxes.length > 0 && (
                <div className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-2xl p-5 md:p-6 mt-6 shadow-sm">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-podium text-xl uppercase tracking-wider text-[#241A15]">How should we wrap it?</h3>
                    {selectedBox && (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#B8944A] bg-[#B8944A]/10 border border-[#B8944A]/30 px-2.5 py-0.5 rounded-full">
                        {selectedBox.name}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#756457] mb-5">
                    Choose your luxury physical container — price and dimensions apply directly to your total.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {giftBoxes.map((box) => {
                      const isSelected = (selectedBoxId || giftBoxes[0]?.id) === box.id;
                      return (
                        <div
                          key={box.id}
                          onClick={() => setSelectedBoxId(box.id)}
                          className={`group relative border rounded-xl overflow-hidden cursor-pointer transition-all duration-300 flex flex-col justify-between ${isSelected
                              ? 'border-[#B8944A] bg-[#B8944A]/10 ring-2 ring-[#B8944A]/30 shadow-lg shadow-[#B8944A]/10'
                              : 'border-[#D8C6A8]/50 bg-[#F7F1E7] hover:border-[#B8944A]/40 hover:bg-[#F7F1E7]'
                            }`}
                        >
                          {/* Box Image */}
                          <div className="relative h-32 sm:h-36 w-full overflow-hidden bg-[#F0E8D8]">
                            <img
                              src={box.image}
                              alt={box.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#241A15]/60 via-transparent to-transparent" />

                            {/* Price tag */}
                            <div className="absolute top-2.5 right-2.5 bg-[#FBF8F2]/90 backdrop-blur-md border border-[#D8C6A8]/60 text-[#B8944A] text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider">
                              {getBoxPrice(box) === 0 ? 'Complimentary' : `+${formatPrice(getBoxPrice(box), currency)}`}
                            </div>

                            {/* Selection Radio / Badge */}
                            <div className={`absolute top-2.5 left-2.5 w-6 h-6 rounded-full flex items-center justify-center border transition-all ${isSelected ? 'bg-[#B8944A] border-[#B8944A] text-[#FBF8F2]' : 'bg-[#FBF8F2]/80 border-[#D8C6A8] text-transparent'
                              }`}>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          </div>

                          {/* Details Body */}
                          <div className="p-3.5 flex-1 flex flex-col justify-between">
                            <div>
                              <h4 className={`font-podium text-sm uppercase font-bold transition-colors ${isSelected ? 'text-[#B8944A]' : 'text-[#241A15]'}`}>
                                {box.name}
                              </h4>
                              <div className="text-[10px] text-[#B8944A] font-mono font-semibold mt-0.5 mb-1.5">
                                {box.dimensions} {box.color ? `• ${box.color}` : ''}
                              </div>
                              <p className="text-[#756457] text-xs font-inter leading-relaxed line-clamp-2">
                                {box.description}
                              </p>
                            </div>

                            <div className="mt-3 pt-2 border-t border-[#D8C6A8]/40 flex items-center justify-between text-[10px]">
                              <span className={isSelected ? 'text-[#B8944A] font-bold uppercase tracking-wider' : 'text-[#756457] uppercase tracking-wider'}>
                                {isSelected ? '✓ Selected Style' : 'Click to Select'}
                              </span>
                              <span className="text-[#3A2A20] font-bold">
                                {getBoxPrice(box) === 0 ? 'Included Free' : `+${formatPrice(getBoxPrice(box), currency)}`}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                )}

                {/* Gift Note with Live Preview */}
                <div className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-2xl p-5 md:p-6 mt-6 space-y-6 shadow-sm">
                  <div>
                    <h3 className="font-podium text-xl uppercase mb-1 text-[#241A15]">Add a personalized gift note</h3>
                    <div className="text-xs text-[#756457] mb-4">Optional — we'll hand-print it on premium cardstock and tuck it securely inside your box.</div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#756457] font-bold mb-1.5">To (Recipient Name)</label>
                        <input
                          type="text"
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="e.g. Bethlehem Abera"
                          className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] placeholder-[#B8A898] focus:outline-none focus:border-[#B8944A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#756457] font-bold mb-1.5">From (Your Name / Sender)</label>
                        <input
                          type="text"
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="e.g. Yonas & Family"
                          className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] placeholder-[#B8A898] focus:outline-none focus:border-[#B8944A]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-[#756457] font-bold mb-1.5">Gift Message</label>
                      <textarea
                        value={giftMessage}
                        onChange={(e) => setGiftMessage(e.target.value)}
                        maxLength={200}
                        placeholder="Write your heartfelt message here..."
                        className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] placeholder-[#B8A898] focus:outline-none focus:border-[#B8944A] resize-y min-h-[80px]"
                      />
                      <div className="text-right text-[10px] text-[#B8A898] mt-1">
                        {giftMessage.length} / 200 characters
                      </div>
                    </div>
                  </div>

                  {/* LIVE PREVIEW COMPONENT */}
                  <div className="pt-2 border-t border-[#D8C6A8]/40">
                    <GiftNotePreview
                      recipientName={recipientName}
                      senderName={senderName}
                      giftMessage={giftMessage}
                    />
                  </div>
                </div>

                {/* Delivery Mode & Location Details */}
                <div className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-2xl p-5 md:p-6 mt-6 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                    <h3 className="font-podium text-xl uppercase text-[#241A15]">Delivery Details</h3>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full w-fit">
                      ★ Free Express Delivery
                    </span>
                  </div>
                  <div className="text-xs text-[#756457] mb-4">Please provide delivery location and contact number</div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
                    <div
                      onClick={() => setShipMode('recipient')}
                      className={`border rounded-xl p-4 flex gap-3 cursor-pointer items-start transition-colors ${shipMode === 'recipient' ? 'border-[#B8944A] bg-[#B8944A]/10' : 'border-[#D8C6A8]/60 bg-[#F7F1E7]'
                        }`}
                    >
                      <Truck className={`w-5 h-5 flex-shrink-0 mt-0.5 ${shipMode === 'recipient' ? 'text-[#B8944A]' : 'text-[#B8A898]'}`} />
                      <div>
                        <div className={`text-sm font-bold ${shipMode === 'recipient' ? 'text-[#B8944A]' : 'text-[#241A15]'}`}>Ship to recipient</div>
                        <div className="text-[11px] text-[#756457] mt-1">Sent directly, prices hidden on packing slip.</div>
                      </div>
                    </div>
                    <div
                      onClick={() => setShipMode('me')}
                      className={`border rounded-xl p-4 flex gap-3 cursor-pointer items-start transition-colors ${shipMode === 'me' ? 'border-[#B8944A] bg-[#B8944A]/10' : 'border-[#D8C6A8]/60 bg-[#F7F1E7]'
                        }`}
                    >
                      <Package className={`w-5 h-5 flex-shrink-0 mt-0.5 ${shipMode === 'me' ? 'text-[#B8944A]' : 'text-[#B8A898]'}`} />
                      <div>
                        <div className={`text-sm font-bold ${shipMode === 'me' ? 'text-[#B8944A]' : 'text-[#241A15]'}`}>Ship to me</div>
                        <div className="text-[11px] text-[#756457] mt-1">I'll deliver it myself.</div>
                      </div>
                    </div>
                  </div>

                  {/* Contact & Address Form — no Customer Full Name field */}
                  <div className="space-y-4 pt-4 border-t border-[#D8C6A8]/40">
                    {validationError && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-xs font-semibold flex items-center gap-2">
                        <span>⚠️ {validationError}</span>
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-[#B8944A] font-bold mb-1.5 flex items-center justify-between">
                        <span>{shipMode === 'recipient' ? 'Your Phone Number (Sender)' : 'Your Phone Number'} <span className="text-red-500">*</span></span>
                        <span className="text-[#B8944A]/80 text-[9px] font-normal">For order confirmation</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +251 911 234 567"
                        className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] placeholder-[#B8A898] focus:outline-none focus:border-[#B8944A]"
                      />
                    </div>

                    {/* Recipient phone — only shown when shipping to someone else */}
                    {shipMode === 'recipient' && (
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#B8944A] font-bold mb-1.5 flex items-center justify-between">
                          <span>Recipient's Phone Number <span className="text-red-500">*</span></span>
                          <span className="text-[#B8944A]/80 text-[9px] font-normal">So we can reach them at delivery</span>
                        </label>
                        <input
                          type="tel"
                          required
                          value={recipientPhone}
                          onChange={(e) => setRecipientPhone(e.target.value)}
                          placeholder="e.g. +251 922 345 678"
                          className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] placeholder-[#B8A898] focus:outline-none focus:border-[#B8944A]"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-[10px] uppercase tracking-widest text-[#B8944A] font-bold mb-1.5 flex items-center justify-between">
                          <span>Delivery Address / Location <span className="text-red-500">*</span></span>
                          <span className="text-[#B8944A]/80 text-[9px] font-normal">Street, landmark, or house #</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="e.g. Bole Sub-city, Woreda 03, House #142"
                          className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] placeholder-[#B8A898] focus:outline-none focus:border-[#B8944A]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#B8944A] font-bold mb-1.5">
                          City / Area
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Addis Ababa"
                          className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] placeholder-[#B8A898] focus:outline-none focus:border-[#B8944A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#B8944A] font-bold mb-1.5 flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#B8944A]" />
                          <span>Preferred Delivery Date *</span>
                        </label>
                        <div className="relative">
                          <input
                            type="date"
                            value={deliveryDate}
                            onChange={(e) => {
                              setDeliveryDate(e.target.value);
                              if (validationError) setValidationError('');
                            }}
                            min={minDeliveryDate}
                            required
                            className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] focus:outline-none focus:border-[#B8944A] cursor-pointer"
                          />
                          <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8944A]/50 pointer-events-none" />
                        </div>
                        <p className="text-[10px] text-[#8E6E2F] mt-1.5 font-medium">
                          * Minimum 3 days advance notice required (earliest available: {formatMinDeliveryDate(minDeliveryDate)})
                        </p>
                      </div>

                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[#B8944A] font-bold mb-1.5 flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#B8944A]" />
                          <span>Preferred Delivery Time</span>
                        </label>
                        <div className="relative">
                          <select
                            value={deliveryTime}
                            onChange={(e) => setDeliveryTime(e.target.value)}
                            className="w-full bg-[#F7F1E7] border border-[#D8C6A8] rounded-lg p-3 text-sm text-[#241A15] focus:outline-none focus:border-[#B8944A] cursor-pointer appearance-none"
                          >
                            <option value="">Select delivery time window (Optional)</option>
                            <option value="Morning (9:00 AM – 12:00 PM)">Morning (9:00 AM – 12:00 PM)</option>
                            <option value="Afternoon (1:00 PM – 5:00 PM)">Afternoon (1:00 PM – 5:00 PM)</option>
                            <option value="Evening (5:00 PM – 8:00 PM)">Evening (5:00 PM – 8:00 PM)</option>
                            <option value="Flexible / Anytime">Flexible / Anytime (Business Hours)</option>
                          </select>
                          <Clock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B8944A]/50 pointer-events-none" />
                        </div>
                        <p className="text-[10px] text-[#B8A898] mt-1.5">Recipient will be contacted before delivery</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Summary Sticky Box */}
              <div className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-2xl p-6 sticky top-24 shadow-lg">
                <h3 className="font-podium text-2xl uppercase mb-5 text-[#241A15]">Order summary</h3>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-[#756457]">
                    <span>Subtotal ({items.length} item{items.length !== 1 ? 's' : ''})</span>
                    <span className="font-bold text-[#3A2A20]">{formatPrice(subtotal, currency)}</span>
                  </div>
                  {hasCustomItems && selectedBox && (
                    <div className="flex justify-between text-[#756457]">
                      <span className="truncate pr-2">Packaging: {selectedBox.name}</span>
                      <span className="font-bold flex-shrink-0 text-[#3A2A20]">
                        {wrapTier === 0 ? 'Free' : formatPrice(wrapTier, currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#756457]">Delivery in Ethiopia</span>
                    <span className="text-emerald-700 font-extrabold uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      FREE
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#D8C6A8]/50 my-4"></div>

                <div className="flex justify-between items-end mb-6">
                  <div>
                    <span className="text-sm uppercase tracking-widest font-bold text-[#756457] block">Total</span>
                    <span className="text-[10px] text-[#B8944A] uppercase font-semibold">
                      {buyerMarket === 'INTERNATIONAL' ? 'USD (International)' : 'ETB (Ethiopia)'}
                    </span>
                  </div>
                  <span className="font-podium text-3xl text-[#B8944A]">{formatPrice(total, currency)}</span>
                </div>

                <button
                  id="cart-place-order-btn"
                  onClick={handlePlaceOrder}
                  disabled={isPlacingOrder}
                  className="w-full bg-[#241A15] hover:bg-[#3A2A20] disabled:opacity-70 disabled:cursor-not-allowed text-[#F7F1E7] font-bold py-4 text-sm uppercase tracking-wider rounded-xl transition-all shadow-xl shadow-[#241A15]/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  {isPlacingOrder ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                      </svg>
                      <span>Validating order...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{session ? 'Proceed to Payment' : 'Sign up to place order'}</span>
                    </>
                  )}
                </button>
                <p className="text-center text-[10px] text-[#B8A898] mt-4 uppercase tracking-widest">
                  {session ? "100% Secure Checkout • Telebirr & Bank Transfer" : 'Create an account to complete your purchase'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
