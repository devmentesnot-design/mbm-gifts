import React, { useState, useMemo } from 'react';
import { PreparedPackage } from '../data/giftsData';
import { Sparkles, ShoppingBag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarket } from '../context/MarketContext';
import { formatPrice } from '../utils/currency';
import { getDiscountDisplayInfo } from '../utils/pricing';

interface GiftFinderProps {
  packages: PreparedPackage[];
  onAddToCart: (pkg: PreparedPackage) => void;
}

export const GiftFinder: React.FC<GiftFinderProps> = ({ packages, onAddToCart }) => {
  const { t } = useLanguage();
  const { buyerMarket, currency } = useMarket();
  const [recipient, setRecipient] = useState<string>('');
  const [occasion, setOccasion] = useState<string>('');
  const [budget, setBudget] = useState<string>('');

  const getPkgPrice = (pkg: PreparedPackage): number => {
    if (buyerMarket === 'INTERNATIONAL') {
      if (pkg.price_usd != null && pkg.price_usd > 0) return pkg.price_usd;
      return Math.round((pkg.price / 120) * 100) / 100;
    }
    return pkg.price;
  };

  // Extract unique occasions from real packages (supporting multiple comma-separated categories)
  const occasions = useMemo(() => {
    const unique = new Set<string>();
    packages.forEach((p) => {
      if (p.category) {
        p.category.split(',').forEach((c) => {
          const trimmed = c.trim();
          if (trimmed) unique.add(trimmed);
        });
      }
    });
    return Array.from(unique).sort();
  }, [packages]);

  // Filter packages based on selections
  const matchedPackage = useMemo(() => {
    let filtered = [...packages];

    // Filter by occasion
    if (occasion) {
      filtered = filtered.filter((p) => {
        if (!p.category) return false;
        const cats = p.category.split(',').map((c) => c.trim().toLowerCase());
        return cats.includes(occasion.toLowerCase());
      });
    }

    // Filter by budget
    if (budget) {
      const [min, max] = budget.split('-').map(v => v === '+' ? Infinity : parseFloat(v));
      filtered = filtered.filter(p => {
        const price = getPkgPrice(p);
        return price >= min && (max === Infinity || price <= max);
      });
    }

    // Return first match or first package
    return filtered.length > 0 ? filtered[0] : packages[0];
  }, [packages, occasion, budget, buyerMarket]);

  return (
    <section id="finder" className="w-full px-4 sm:px-8 lg:px-12 py-12 sm:py-16 text-[#241A15] relative">
      <div className="max-w-4xl mx-auto bg-[#FBF8F2] border border-[#D8C6A8] rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden">
        {/* Subtle decorative top gold bar */}
        <div className="absolute top-0 left-12 right-12 h-[2px] bg-gradient-to-r from-transparent via-[#B8944A]/50 to-transparent" />

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 text-[#8E6E2F] text-xs font-inter tracking-[0.2em] uppercase font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#B8944A]" />
            <span>{t('finder.title')}</span>
          </div>
          <h2 className="font-podium text-2xl sm:text-4xl font-extrabold text-[#241A15] uppercase">
            {t('finder.heading')}
          </h2>
        </div>

        {/* 3 Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6 font-inter">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#8E6E2F] font-bold mb-1.5">{t('finder.step1')}</label>
            <select
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full bg-[#FAF6EE] border border-[#D8C6A8] rounded-xl p-3 text-sm text-[#241A15] focus:outline-none focus:border-[#B8944A] cursor-pointer"
            >
              <option value="">{t('finder.anyone')}</option>
              <option value="Partner">{t('finder.partner')}</option>
              <option value="Friend">{t('finder.friend')}</option>
              <option value="Colleague">{t('finder.colleague')}</option>
              <option value="Parent">{t('finder.parent')}</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#8E6E2F] font-bold mb-1.5">{t('finder.step2')}</label>
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full bg-[#FAF6EE] border border-[#D8C6A8] rounded-xl p-3 text-sm text-[#241A15] focus:outline-none focus:border-[#B8944A] cursor-pointer"
            >
              <option value="">{t('finder.allOccasions')}</option>
              {occasions.map(occ => (
                <option key={occ} value={occ}>{occ}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-[#8E6E2F] font-bold mb-1.5">{t('finder.step3')}</label>
            <select
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full bg-[#FAF6EE] border border-[#D8C6A8] rounded-xl p-3 text-sm text-[#241A15] focus:outline-none focus:border-[#B8944A] cursor-pointer"
            >
              <option value="">{t('finder.anyBudget')}</option>
              {buyerMarket === 'INTERNATIONAL' ? (
                <>
                  <option value="0-30">Under $30</option>
                  <option value="30-60">$30 - $60</option>
                  <option value="60-100">$60 - $100</option>
                  <option value="100-+">$100+</option>
                </>
              ) : (
                <>
                  <option value="0-2000">Under 2,000 ብር</option>
                  <option value="2000-5000">2,000 - 5,000 ብር</option>
                  <option value="5000-10000">5,000 - 10,000 ብር</option>
                  <option value="10000-+">10,000+ ብር</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Matched Package */}
        {matchedPackage && (
          <div className="bg-[#FAF6EE] border border-[#D8C6A8] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 animate-scale-in shadow-md">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden border border-[#D8C6A8]/60 bg-white/70 flex-shrink-0">
              <img
                src={matchedPackage.image}
                alt={matchedPackage.name}
                className="w-full h-full object-contain p-2"
              />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <span className="text-[10px] text-[#8E6E2F] tracking-widest uppercase font-inter font-bold">
                ★ {t('finder.resultTitle')}
              </span>
              <h3 className="font-podium text-lg sm:text-xl font-bold text-[#241A15] mt-1">
                {matchedPackage.name}
              </h3>
              <p className="text-[#756457] text-xs font-inter line-clamp-2 my-2">
                {matchedPackage.shortDesc}
              </p>
              {(() => {
                const finderDiscount = getDiscountDisplayInfo(matchedPackage, currency);
                return (
                  <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-2">
                    <span className={`text-lg font-bold font-inter ${finderDiscount.isDiscounted ? 'text-emerald-700' : 'text-[#B8944A]'}`}>
                      {formatPrice(getPkgPrice(matchedPackage), currency)}
                    </span>
                    {finderDiscount.isDiscounted && finderDiscount.originalPrice != null && (
                      <>
                        <span className="text-xs font-semibold font-inter text-[#756457]/80 line-through">
                          {formatPrice(finderDiscount.originalPrice, currency)}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-extrabold uppercase">
                          {finderDiscount.badgeText}
                        </span>
                      </>
                    )}
                  </div>
                );
              })()}
            </div>

            <button
              onClick={() => onAddToCart(matchedPackage)}
              className="w-full sm:w-auto bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] font-extrabold px-6 py-3 text-xs font-inter tracking-wider uppercase rounded-xl flex items-center justify-center gap-2 transition-all flex-shrink-0 cursor-pointer shadow-md"
            >
              <ShoppingBag className="w-4 h-4 text-[#E6D5B8]" />
              <span>{t('shop.addToCart')}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

