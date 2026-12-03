import React, { useState } from 'react';
import { Gift, Send, Instagram, Facebook } from 'lucide-react';
import { LegalModal } from './LegalModal';
import { useLanguage } from '../context/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="w-full bg-[#1F1510] border-t border-[#D8C6A8]/40 text-[#F7F1E7] font-inter">
      {/* Newsletter Bar */}
      <div className="px-6 sm:px-10 lg:px-16 py-12 border-b border-[#D8C6A8]/30 bg-[#281D16]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-podium text-2xl uppercase font-bold text-[#FBF8F2] mb-1">
              {t('footer.newsletterTitle')}
            </h3>
            <p className="text-[#F7F1E7]/70 text-xs max-w-md">
              {t('footer.newsletterSub')}
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="w-full md:w-auto flex items-center gap-2">
            {subscribed ? (
              <div className="text-[#E6D5B8] font-bold text-xs uppercase tracking-wider bg-[#E6D5B8]/10 border border-[#D8C6A8]/40 px-6 py-3 rounded-xl">
                {t('footer.subscribed')}
              </div>
            ) : (
              <>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address..."
                  className="bg-black/40 border border-[#D8C6A8]/40 rounded-xl px-4 py-3 text-xs text-[#FBF8F2] placeholder-[#F7F1E7]/40 focus:outline-none focus:border-[#E6D5B8] w-full md:w-72"
                />
                <button
                  type="submit"
                  className="bg-[#E6D5B8] hover:bg-[#DCC39A] text-[#241A15] font-extrabold px-6 py-3 text-xs tracking-widest uppercase rounded-xl flex items-center gap-1.5 transition-all flex-shrink-0 cursor-pointer shadow-sm"
                >
                  <span>{t('footer.newsletterBtn')}</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </form>
        </div>
      </div>

      {/* Links Grid */}
      <div className="px-6 sm:px-10 lg:px-16 py-16 max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10 text-xs">
        <div>
          <div className="mb-4">
            <img
              src="/cristmass%20logo.png"
              alt="MBM Gifts"
              referrerPolicy="no-referrer"
              className="h-14 sm:h-16 w-auto object-contain drop-shadow-md"
            />
          </div>
          <p className="text-[#F7F1E7]/70 leading-relaxed mb-4">
            {t('footer.desc')}
          </p>
          <div className="flex items-center space-x-3 text-[#F7F1E7]/80">
            <a
              href="https://www.instagram.com/mbm_gifts/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow MBM Gifts on Instagram"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:border-transparent hover:text-white transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg shadow-black/40"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://web.facebook.com/profile.php?id=61596791442702"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow MBM Gifts on Facebook"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center hover:bg-[#1877F2] hover:border-transparent hover:text-white transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg shadow-black/40"
            >
              <Facebook className="w-4 h-4" />
            </a>
            <a
              href="https://www.tiktok.com/@mbmgifts.official?_r=1&_t=ZS-98kF663UmiW"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow MBM Gifts on TikTok"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center hover:bg-black hover:border-white/30 hover:text-white transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg shadow-black/40 group"
            >
              <svg className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.48 6.34 6.34 0 0 0 1.97-4.48V8.75a8.28 8.28 0 0 0 4.8 1.51V6.8a4.85 4.85 0 0 1-1-.11z"/>
              </svg>
            </a>
            <a
              href="https://t.me/mbmsupportteam"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow MBM Gifts on Telegram"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center hover:bg-[#229ED9] hover:border-transparent hover:text-white transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg shadow-black/40 group"
            >
              <svg className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.12-.05-.18-.06-.05-.15-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.15 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06-.01.24-.03.38z"/>
              </svg>
            </a>
            <a
              href="https://wa.me/251943207808"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with MBM Gifts on WhatsApp"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center hover:bg-[#25D366] hover:border-transparent hover:text-white transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg shadow-black/40 group"
            >
              <svg className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.188.109-1.922-.125-.453-.141-1.031-.344-1.766-.656-3.094-1.328-5.109-4.453-5.266-4.656-.156-.203-1.266-1.688-1.266-3.219s.797-2.281 1.078-2.594c.281-.313.609-.391.813-.391.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.344-.313.531-.156.188-.328.406-.469.547-.156.156-.328.328-.141.656.188.328.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.625 1.609.328.156.516.125.703-.094.188-.219.813-.953 1.031-1.281.219-.328.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.813-.172 1.516z"/>
              </svg>
            </a>
          </div>
        </div>

        <div>
          <div className="font-podium text-sm uppercase font-bold text-[#E6D5B8] mb-4 tracking-wider">
            {t('footer.collections')}
          </div>
          <ul className="space-y-2.5 text-[#F7F1E7]/70">
            <li><a href="#packages" className="hover:text-[#E6D5B8] transition-colors">{t('shop.modePkg')}</a></li>
            <li><a href="#packages" className="hover:text-[#E6D5B8] transition-colors">{t('shop.customStudio')}</a></li>
            <li><a href="#packages" className="hover:text-[#E6D5B8] transition-colors">Luxury Edition</a></li>
            <li><a href="#packages" className="hover:text-[#E6D5B8] transition-colors">Anniversary &amp; Romance</a></li>
            <li><a href="#packages" className="hover:text-[#E6D5B8] transition-colors">Corporate Executive</a></li>
          </ul>
        </div>

        <div>
          <div className="font-podium text-sm uppercase font-bold text-[#E6D5B8] mb-4 tracking-wider">
            {t('footer.customerCare')}
          </div>
          <ul className="space-y-2.5 text-[#F7F1E7]/70">
            <li><button onClick={() => setLegalModal('terms')} className="hover:text-[#E6D5B8] transition-colors text-left cursor-pointer">{t('footer.terms')}</button></li>
            <li><button onClick={() => setLegalModal('privacy')} className="hover:text-[#E6D5B8] transition-colors text-left cursor-pointer">{t('footer.privacy')}</button></li>
            <li><a href="/my-orders" className="hover:text-[#E6D5B8] transition-colors">{t('footer.trackOrder')}</a></li>
            <li><a href="#packages" className="hover:text-[#E6D5B8] transition-colors">{t('footer.handPacked')}</a></li>
            <li><a href="#packages" className="hover:text-[#E6D5B8] transition-colors">{t('footer.corporateBulk')}</a></li>
          </ul>
        </div>

        <div>
          <div className="font-podium text-sm uppercase font-bold text-[#E6D5B8] mb-4 tracking-wider">
            {t('footer.concierge')}
          </div>
          <div className="text-[#F7F1E7]/70 space-y-2">
            <div>Email: <a href="mailto:info@mbmgifts.app" className="text-[#FBF8F2] hover:text-[#E6D5B8] transition-colors font-medium">info@mbmgifts.app</a></div>
            <div>Phone: <a href="tel:+251970026433" className="text-[#FBF8F2] hover:text-[#E6D5B8] transition-colors font-medium">0970026433</a> / <a href="tel:+251935538009" className="text-[#FBF8F2] hover:text-[#E6D5B8] transition-colors font-medium">093 553 8009</a></div>
            <div>Headquarters: <span className="text-[#FBF8F2]">Bole Luxury District, Addis Ababa, Ethiopia</span></div>
            <div className="text-[#E6D5B8] font-bold mt-2 flex items-center gap-1.5 bg-[#E6D5B8]/10 border border-[#D8C6A8]/30 px-2.5 py-1 rounded-lg w-fit">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>24/7 Round-The-Clock Service Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Rights */}
      <div className="px-6 sm:px-10 lg:px-16 py-6 border-t border-[#D8C6A8]/20 flex flex-col sm:flex-row items-center justify-between text-[10px] text-[#F7F1E7]/50 uppercase tracking-widest gap-2">
        <div>© {new Date().getFullYear()} MBM GIFTS INC. {t('footer.rights')}</div>
        <div className="flex items-center gap-4">
          <button onClick={() => setLegalModal('terms')} className="hover:text-[#E6D5B8] transition-colors cursor-pointer">{t('footer.terms')}</button>
          <span>•</span>
          <button onClick={() => setLegalModal('privacy')} className="hover:text-[#E6D5B8] transition-colors cursor-pointer">{t('footer.privacy')}</button>
        </div>
      </div>

      <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
    </footer>
  );
};
