import React, { useEffect } from 'react';
import { ArrowLeft, Gift, Search, Home } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CartItem } from '../types/cart';
import { updateDocumentHead, SITE_URL } from '../utils/seoData';

interface NotFoundPageProps {
  session: any;
  cartItems: CartItem[];
  onOpenCart: () => void;
  onNavigateToLogin: () => void;
  onNavigate: (path: string) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  session,
  cartItems,
  onOpenCart,
  onNavigateToLogin,
  onNavigate,
}) => {
  useEffect(() => {
    updateDocumentHead({
      title: 'Page Not Found (404) | MBM Luxury Gifts Ethiopia',
      description: 'The requested gift page or package could not be found. Explore our luxury curated gift collections in Ethiopia.',
      canonicalUrl: `${SITE_URL}/404`,
      robots: 'noindex, nofollow'
    });
  }, []);

  return (
    <div className="min-h-screen w-full text-[#241A15] font-inter selection:bg-[#E6D5B8] selection:text-[#241A15] bg-transparent relative flex flex-col justify-between">
      <Navbar
        session={session}
        cartItems={cartItems}
        onOpenCart={onOpenCart}
        onNavigateToLogin={onNavigateToLogin}
        onNavigate={onNavigate}
      />

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-20 flex flex-col items-center justify-center text-center">
        <div className="w-20 h-20 rounded-3xl bg-[#FAF6EE] border border-[#D8C6A8] flex items-center justify-center text-[#B8944A] shadow-lg mb-6">
          <Gift className="w-10 h-10" />
        </div>

        <span className="text-xs font-black uppercase tracking-[0.25em] text-[#8E6E2F] mb-2">
          404 — Page Not Found
        </span>

        <h1 className="font-podium text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#241A15] mb-4">
          Looking for a Specific Gift?
        </h1>

        <p className="text-xs sm:text-sm text-[#756457] max-w-lg mb-8 leading-relaxed">
          The gift package, category, or link you were looking for may have moved or is temporarily unavailable. Browse our popular collections below to find the perfect surprise in Ethiopia.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          <button
            onClick={() => onNavigate('/gifts')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer"
          >
            <Gift className="w-4 h-4 text-[#B8944A]" />
            <span>Browse All Gifts</span>
          </button>

          <button
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FBF8F2] hover:bg-[#FAF6EE] border border-[#D8C6A8] text-[#241A15] text-xs font-bold uppercase tracking-wider transition-all shadow-sm cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#B8944A]" />
            <span>Go to Homepage</span>
          </button>
        </div>

        {/* Quick Category Suggestions */}
        <div className="w-full bg-[#FBF8F2]/80 border border-[#D8C6A8]/60 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-[#756457] mb-3">
            Popular Gift Categories in Ethiopia
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { label: 'Birthday Gifts', slug: '/birthday-gifts' },
              { label: "Father's Day", slug: '/fathers-day-gifts' },
              { label: "Mother's Day", slug: '/mothers-day-gifts' },
              { label: 'Graduation Gifts', slug: '/graduation-gifts' },
              { label: 'Gifts for Women', slug: '/gifts-for-women' },
              { label: 'Gifts for Men', slug: '/gifts-for-men' },
              { label: 'Spiritual Gifts', slug: '/spiritual-gifts' },
            ].map(item => (
              <button
                key={item.slug}
                onClick={() => onNavigate(item.slug)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#241A15] bg-white border border-[#D8C6A8]/60 hover:border-[#B8944A] hover:bg-[#FAF6EE] transition-all cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

