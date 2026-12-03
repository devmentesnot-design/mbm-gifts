import React from 'react';
import { ArrowUpRight, Award, Sparkles, PackageCheck, Truck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarket } from '../context/MarketContext';
import { HeroPackageShowcase } from './HeroPackageShowcase';
import { PreparedPackage } from '../data/giftsData';

interface HeroProps {
  onExplorePackages: () => void;
  onOpenCustomizer?: () => void;
  packages?: PreparedPackage[];
  onViewPackageDetail?: (id: string) => void;
}

export const Hero: React.FC<HeroProps> = ({
  onExplorePackages,
  packages = [],
  onViewPackageDetail,
}) => {
  const { t } = useLanguage();
  const { buyerMarket } = useMarket();

  return (
    <section
      className="relative w-full min-h-[340px] sm:min-h-[400px] lg:min-h-[500px] lg:h-[calc(100svh-80px)] lg:max-h-[860px] overflow-hidden flex flex-col justify-between select-none bg-[#fcead4]"
    >
      {/* Full-bleed Hero Image sized to fit 1870x841 banner cleanly edge-to-edge */}
      <img
        src="/cristmass%20header.png"
        alt="MBM Luxury Christmas Gift Arrangement"
        className="absolute inset-0 w-full h-full object-cover object-bottom lg:object-center pointer-events-none z-0"
        loading="eager"
      />

      {/* Compact Mobile-Only Top Hero Row (left headline + right signature accent, sits cleanly above the bouquet) */}
      <div className="lg:hidden relative z-10 px-4 pt-3 pb-2 flex items-start justify-between gap-2">
        <div className="flex flex-col items-start max-w-[66%]">
          <div className="inline-flex items-center gap-1 bg-[#E6D5B8]/85 border border-[#D8C6A8] text-[#8E6E2F] text-[8.5px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1">
            <Sparkles className="w-2.5 h-2.5 text-[#B8944A]" />
            <span>{t('hero.badge')}</span>
          </div>
          <h1 className="font-podium font-black uppercase tracking-tight text-[1.15rem] sm:text-[1.5rem] leading-[1.05]">
            <span className="block" style={{ color: '#7A5C1E', textShadow: '0 1px 6px rgba(255,255,255,0.75)' }}>
              {t('hero.titleLine1')}
            </span>
            <span className="block" style={{ color: '#1A1008', textShadow: '0 1px 6px rgba(255,255,255,0.6)' }}>
              {t('hero.titleLine2')} {t('hero.titleLine3')}
            </span>
          </h1>
          <button
            onClick={onExplorePackages}
            className="mt-2 bg-gradient-to-r from-[#E6D5B8] via-[#F7F1E7] to-[#E6D5B8] text-[#241A15] border border-[#D8C6A8] px-3.5 py-1.5 text-[9.5px] tracking-wider uppercase inline-flex items-center gap-1 font-inter font-bold rounded-full shadow-sm cursor-pointer"
          >
            <span>{t('hero.exploreBtn')}</span>
            <ArrowUpRight className="w-3 h-3 text-[#B8944A]" />
          </button>
        </div>

        {/* Right-side mobile accent */}
        <div className="flex flex-col items-end text-right pt-0.5 max-w-[32%]">
          <div className="inline-flex items-center gap-1 bg-[#FBF8F2]/85 border border-[#D8C6A8] px-2 py-1 rounded-xl shadow-sm">
            <Award className="w-3.5 h-3.5 text-[#B8944A] flex-shrink-0" />
            <div className="text-[8px] leading-tight uppercase font-inter font-bold text-[#241A15]">
              <div>{t('hero.topRated')}</div>
              <div className="text-[#8E6E2F]">{t('hero.studio')}</div>
            </div>
          </div>
          <p className="mt-1.5 font-handwriting text-[13px] sm:text-[15px] text-[#3A2A20] leading-tight">
            Because she deserves the best ♡
          </p>
        </div>
      </div>

      {/* Desktop Hero Container */}
      <div className="hidden lg:flex w-full h-full px-5 sm:px-8 md:px-10 lg:px-14 xl:px-18 flex-1 flex-row items-center justify-between z-10 py-6 pb-12 gap-6">

        {/* ========================================================================= */}
        {/* LEFT COLUMN: HERO HEADLINE, CTAS, STATS (Strictly confined to left silk)   */}
        {/* ========================================================================= */}
        <div className="w-full lg:w-[33%] xl:w-[29%] lg:max-w-[350px] xl:max-w-[410px] flex flex-col justify-center">
          {/* Market-aware Badges */}
          <div className="flex flex-wrap items-center gap-2 mb-2 sm:mb-3.5">
            <div className="inline-flex items-center gap-1.5 bg-[#E6D5B8]/85 border border-[#D8C6A8] text-[#8E6E2F] text-[11px] sm:text-[11px] font-bold uppercase tracking-widest px-3 py-1.5 sm:px-3 sm:py-1.5 rounded-full shadow-sm">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#B8944A]" />
              <span>{t('hero.badge')}</span>
            </div>

            {buyerMarket === 'INTERNATIONAL' && (
              <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 text-[9px] sm:text-[11px] font-bold uppercase tracking-widest px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full animate-fade-in shadow-sm">
                <Truck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                <span>{t('hero.intlBadge')}</span>
              </div>
            )}
          </div>

          {/* Main Heading */}
          <h1 className="animate-fade-up-delay-1 font-podium font-black uppercase tracking-tight text-[2.5rem] sm:text-[2.6rem] lg:text-[2.4rem] xl:text-[2.95rem] leading-[1.08] sm:leading-[1.05]">
            <span className="block font-black" style={{ color: '#7A5C1E', textShadow: '0 1px 8px rgba(255,255,255,0.7)' }}>
              {t('hero.titleLine1')}
            </span>
            <span className="block mt-0.5" style={{ color: '#1A1008', textShadow: '0 1px 6px rgba(255,255,255,0.5)' }}>
              {t('hero.titleLine2')}
            </span>
            <span className="block" style={{ color: '#1A1008', textShadow: '0 1px 6px rgba(255,255,255,0.5)' }}>
              {t('hero.titleLine3')}
            </span>
          </h1>

          {/* Subtext — hidden on mobile to reduce clutter */}
          <p className="hidden sm:block animate-fade-up-delay-2 mt-3 sm:mt-3.5 text-[#3A2A20]/90 text-[13px] sm:text-[14px] lg:text-[13px] xl:text-[14.5px] font-inter leading-relaxed max-w-[340px] xl:max-w-[380px]">
            {buyerMarket === 'INTERNATIONAL'
              ? t('hero.subtitleIntl')
              : t('hero.subtitle')}
          </p>

          {/* CTA Row */}
          <div className="animate-fade-up-delay-3 mt-4 sm:mt-5 flex items-center gap-3">
            <button
              onClick={onExplorePackages}
              className="group bg-gradient-to-r from-[#E6D5B8] via-[#F7F1E7] to-[#E6D5B8] hover:from-[#ecdcc2] hover:to-[#dfcaa8] text-[#241A15] border border-[#D8C6A8] px-7 sm:px-7 py-3.5 sm:py-3.5 text-[13px] sm:text-xs tracking-wider uppercase flex items-center gap-2 font-inter font-bold sm:font-extrabold transition-all duration-300 cursor-pointer rounded-full shadow-sm sm:shadow-md sm:shadow-[#B8944A]/10 hover:shadow-md transform hover:-translate-y-0.5"
            >
              <span>{t('hero.exploreBtn')}</span>
              <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-[#B8944A]" />
            </button>

            {/* TOP-RATED badge — desktop only */}
            <div className="hidden sm:flex items-center gap-2 border-l border-[#D8C6A8]/60 pl-3.5">
              <Award className="w-6 h-6 text-[#B8944A] flex-shrink-0" />
              <div className="text-[#756457] text-[10px] tracking-wider uppercase font-inter leading-tight">
                <div className="font-semibold text-[#241A15]">{t('hero.topRated')}</div>
                <div>{t('hero.studio')}</div>
              </div>
            </div>
          </div>

          {/* Compact Stats Bar — desktop only to keep mobile clean */}
          <div className="hidden sm:flex animate-fade-up-delay-4 mt-4.5 lg:mt-5 items-center gap-3.5 sm:gap-5 pt-3.5 border-t border-[#D8C6A8]/50 max-w-[330px]">
            <div>
              <div className="font-inter text-[#1A1008] text-[15px] lg:text-[17px] font-bold tracking-tight">
                12,500+
              </div>
              <div className="text-[#5A4030] text-[9px] tracking-wider uppercase font-medium">
                {t('hero.stat1')}
              </div>
            </div>

            <div className="h-6 w-[1px] bg-[#D8C6A8]/60" />

            <div>
              <div className="font-inter text-[#1A1008] text-[15px] lg:text-[17px] font-bold tracking-tight">
                99.2%
              </div>
              <div className="text-[#5A4030] text-[9px] tracking-wider uppercase font-medium">
                {t('hero.stat2')}
              </div>
            </div>

            <div className="h-6 w-[1px] bg-[#D8C6A8]/60" />

            <div>
              <div className="font-inter text-[#1A1008] text-[15px] lg:text-[17px] font-bold tracking-tight flex items-center gap-0.5">
                <PackageCheck className="w-3.5 h-3.5 text-[#8E6E2F]" />
                <span>100%</span>
              </div>
              <div className="text-[#5A4030] text-[9px] tracking-wider uppercase font-medium">
                {t('hero.stat3')}
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: PC-ONLY 3-SECOND PROMO POPUP CARD (On right silk space)     */}
        {/* ========================================================================= */}
        <div className="hidden lg:flex items-center justify-end z-20 self-center">
          <HeroPackageShowcase
            packages={packages}
            onSelectPackage={onViewPackageDetail}
            onExplorePackages={onExplorePackages}
          />
        </div>
      </div>

      {/* Smooth Symmetrical Arch Transition with Golden Glow into #fcead4 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10"
      >
        {/* Subtle warm fade so banner melts smoothly into the cream background */}
        <div
          className="w-full h-6 sm:h-12 lg:h-24"
          style={{
            background:
              'linear-gradient(to bottom, rgba(252, 234, 212, 0) 0%, rgba(252, 234, 212, 0.35) 60%, rgba(252, 234, 212, 0.85) 100%)',
          }}
        />
        {/* Single wide, smooth, symmetrical arch with soft luxury golden shadow */}
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="block w-full h-4 sm:h-7 lg:h-12 -mt-3 sm:-mt-5 lg:-mt-10 translate-y-[1px] overflow-visible"
          style={{
            filter: 'drop-shadow(0 -8px 18px rgba(184, 148, 74, 0.32))',
          }}
        >
          <defs>
            <linearGradient id="heroArchGold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(184, 148, 74, 0)" />
              <stop offset="25%" stopColor="rgba(212, 175, 55, 0.35)" />
              <stop offset="50%" stopColor="rgba(212, 175, 55, 0.55)" />
              <stop offset="75%" stopColor="rgba(212, 175, 55, 0.35)" />
              <stop offset="100%" stopColor="rgba(184, 148, 74, 0)" />
            </linearGradient>
          </defs>
          <path
            d="M0,74 Q720,0 1440,74 L1440,80 L0,80 Z"
            fill="#fcead4"
          />
          <path
            d="M0,74 Q720,0 1440,74"
            fill="none"
            stroke="url(#heroArchGold)"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </section>
  );
};
