import React, { useState } from 'react';
import { ChevronDown, Sparkles, MapPin, Gift, Truck, ShieldCheck, ArrowRight } from 'lucide-react';
import { CategorySEOMetadata } from '../utils/seoData';

interface CategorySeoSectionProps {
  seoData: CategorySEOMetadata;
  onNavigateCategory: (slug: string) => void;
}

export const CategorySeoSection: React.FC<CategorySeoSectionProps> = ({
  seoData,
  onNavigateCategory,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(prev => (prev === index ? null : index));
  };

  const getCategoryTitleBySlug = (slug: string) => {
    const titles: Record<string, string> = {
      'gifts': 'All Gifts',
      'birthday-gifts': 'Birthday Gifts',
      'fathers-day-gifts': "Father's Day",
      'mothers-day-gifts': "Mother's Day",
      'graduation-gifts': 'Graduation Gifts',
      'new-baby-gifts': 'New Baby Gifts',
      'spiritual-gifts': 'Spiritual Gifts',
      'holiday-gifts': 'Holiday Gifts',
      'gifts-for-women': 'Gifts for Women',
      'gifts-for-men': 'Gifts for Men'
    };
    return titles[slug] || slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-20 pt-10 border-t border-[#D8C6A8]/50 text-[#241A15] font-inter">
      {/* Category In-Depth Overview Box */}
      <div className="bg-gradient-to-br from-[#FAF6EE] via-[#FBF8F2] to-[#F5ECE0] border border-[#D8C6A8]/70 rounded-3xl p-6 sm:p-10 shadow-sm relative overflow-hidden mb-10">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-[#B8944A]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-[#B8944A]" />
            <span className="text-[11px] font-black uppercase tracking-[0.25em] text-[#8E6E2F]">
              Curated Occasion Guide
            </span>
          </div>

          <h2 className="font-podium text-xl sm:text-2xl lg:text-3xl font-extrabold uppercase tracking-tight text-[#241A15] mb-4">
            About Our {seoData.name} Collection in Ethiopia
          </h2>

          <p className="text-[#5C4A3E] text-xs sm:text-sm leading-relaxed sm:leading-loose mb-6">
            {seoData.seoDescription}
          </p>

          {/* Value Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-[#D8C6A8]/50">
            <div className="flex items-center gap-3 bg-white/60 p-3 rounded-2xl border border-[#D8C6A8]/40">
              <div className="w-8 h-8 rounded-xl bg-[#FAF6EE] flex items-center justify-center text-[#B8944A] flex-shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#241A15]">Addis Ababa Delivery</p>
                <p className="text-[10px] text-[#756457]">Same-day & scheduled doorstep handoff</p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/60 p-3 rounded-2xl border border-[#D8C6A8]/40">
              <div className="w-8 h-8 rounded-xl bg-[#FAF6EE] flex items-center justify-center text-[#B8944A] flex-shrink-0">
                <Gift className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#241A15]">Artisanal Packaging</p>
                <p className="text-[10px] text-[#756457]">Satin ribbon & calligraphy card included</p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/60 p-3 rounded-2xl border border-[#D8C6A8]/40">
              <div className="w-8 h-8 rounded-xl bg-[#FAF6EE] flex items-center justify-center text-[#B8944A] flex-shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#241A15]">Worldwide Diaspora Orders</p>
                <p className="text-[10px] text-[#756457]">Secure international payment gateway</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions Accordion */}
      {seoData.faqs && seoData.faqs.length > 0 && (
        <div className="mb-12">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-black uppercase tracking-[0.25em] text-[#8E6E2F]">
              Gifting Knowledge
            </span>
          </div>
          <h3 className="font-podium text-lg sm:text-2xl font-bold uppercase tracking-tight text-[#241A15] mb-5">
            Frequently Asked Questions — {seoData.name} Gifts
          </h3>

          <div className="space-y-3">
            {seoData.faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="bg-[#FBF8F2] border border-[#D8C6A8]/60 rounded-2xl overflow-hidden transition-all duration-200"
                >
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-[#F7F1E7]/50 transition-colors"
                  >
                    <span className="font-bold text-xs sm:text-sm text-[#241A15]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#B8944A] flex-shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 text-xs text-[#5C4A3E] leading-relaxed border-t border-[#D8C6A8]/30 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Related Categories Internal Linking */}
      {seoData.relatedCategorySlugs && seoData.relatedCategorySlugs.length > 0 && (
        <div className="bg-[#FAF6EE]/80 border border-[#D8C6A8]/50 rounded-2xl p-5 sm:p-6 mb-8">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#756457] mb-3">
            Explore Related Gift Collections
          </h4>
          <div className="flex flex-wrap gap-2">
            {seoData.relatedCategorySlugs.map(rSlug => (
              <button
                key={rSlug}
                onClick={() => onNavigateCategory(rSlug)}
                className="group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#241A15] bg-[#FBF8F2] hover:bg-[#241A15] hover:text-[#FAF6EE] border border-[#D8C6A8] hover:border-[#241A15] transition-all duration-200 shadow-2xs cursor-pointer"
              >
                <span>{getCategoryTitleBySlug(rSlug)}</span>
                <ArrowRight className="w-3 h-3 text-[#B8944A] group-hover:text-[#FAF6EE] transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

