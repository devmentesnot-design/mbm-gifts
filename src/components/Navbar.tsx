import React, { useState, useRef, useEffect } from 'react';
import { ShoppingBag, Globe, LogIn, LogOut, ChevronDown, Package, X, Instagram, Facebook } from 'lucide-react';
import { CartItem } from '../types/cart';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../context/LanguageContext';
import { useMarket } from '../context/MarketContext';

interface NavbarProps {
  cartItems: CartItem[];
  session: any;
  onOpenCart: () => void;
  onNavigateToLogin?: () => void;
  onNavigate?: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ cartItems, session, onOpenCart, onNavigateToLogin, onNavigate }) => {
  const { lang, setLang, t } = useLanguage();
  useMarket(); // keep context connection; currency badge removed (local-only ETB)

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleNavLinkClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();

    // Special handling for packages link - scroll to packages section
    if (path === '/#packages') {
      if (onNavigate) {
        onNavigate('/');
      } else {
        window.history.pushState({}, '', '/');
        window.dispatchEvent(new Event('popstate'));
      }
      // Wait for navigation, then scroll to packages section
      setTimeout(() => {
        const packagesSection = document.getElementById('packages');
        if (packagesSection) {
          packagesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
      return;
    }

    if (onNavigate) {
      onNavigate(path);
    } else {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new Event('popstate'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLoginClick = () => {
    if (onNavigateToLogin) {
      onNavigateToLogin();
    } else {
      window.location.href = '/login';
    }
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Get user's first name and avatar
  const getUserInfo = () => {
    if (!session?.user) return { firstName: '', avatar: null };

    const fullName = session.user.user_metadata?.full_name || session.user.user_metadata?.name || '';
    const avatarUrl = session.user.user_metadata?.avatar_url || session.user.user_metadata?.picture || null;

    if (fullName.trim()) {
      const parts = fullName.trim().split(' ');
      const firstName = parts[0];
      return {
        firstName,
        avatar: avatarUrl,
      };
    }

    const email = session.user.email || '';
    const username = email.split('@')[0] || 'User';
    const capitalizedFirstName = username.charAt(0).toUpperCase() + username.slice(1);
    return {
      firstName: capitalizedFirstName,
      avatar: avatarUrl,
    };
  };

  const { firstName, avatar } = getUserInfo();

  const navLinks = [
    { label: t('nav.about'), path: '/about' },
    { label: t('nav.howToOrder'), path: '/how-to-order' },
    { label: t('nav.packages'), path: '/#packages' },
  ];

  return (
    <>
      {/* Continuous Snowfall from Navbar */}
      <style>{`
        @keyframes mbm-snowfall {
          0% {
            transform: translate3d(0, -10px, 0) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 0.85;
          }
          90% {
            opacity: 0.75;
          }
          100% {
            transform: translate3d(35px, 100vh, 0) rotate(360deg);
            opacity: 0;
          }
        }
        .mbm-snowflake {
          position: fixed;
          top: -12px;
          color: #ffffff;
          text-shadow: 0 0 6px rgba(184, 148, 74, 0.45), 0 1px 3px rgba(36, 26, 21, 0.2);
          pointer-events: none;
          user-select: none;
          z-index: 40;
          animation-name: mbm-snowfall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
      `}</style>
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-40" aria-hidden="true">
        {Array.from({ length: 32 }).map((_, idx) => {
          const left = ((idx * 37 + 11) % 100);
          const duration = 7 + (idx % 6) * 1.4;
          const delay = -((idx * 1.7) % 10);
          const size = 10 + (idx % 4) * 4;
          const opacity = 0.55 + (idx % 4) * 0.12;
          return (
            <span
              key={idx}
              className="mbm-snowflake"
              style={{
                left: `${left}%`,
                fontSize: `${size}px`,
                opacity,
                animationDuration: `${duration}s`,
                animationDelay: `${delay}s`,
              }}
            >
              ❄
            </span>
          );
        })}
      </div>

      <header className="sticky top-0 w-full px-4 sm:px-8 lg:px-12 py-2 h-16 sm:h-20 flex items-center justify-between z-30 transition-all duration-300" style={{background: 'linear-gradient(to bottom, rgba(255,252,246,0.72) 0%, rgba(250,244,232,0.58) 65%, rgba(245,236,220,0.22) 92%, rgba(245,236,220,0) 100%)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)'}}>
        {/* Brand Logo with bright faded backdrop aura */}
        <div className="relative flex items-center">
          {/* Soft bright faded backdrop spotlight for crisp logo contrast */}
          <div 
            className="absolute -inset-x-8 -inset-y-3 pointer-events-none rounded-full blur-[10px]"
            style={{
              background: 'radial-gradient(ellipse at 45% 50%, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.75) 45%, rgba(255, 255, 255, 0) 75%)',
            }}
          />
          <a
            href="/"
            onClick={(e) => handleNavLinkClick(e, '/')}
            className="relative z-10 flex items-center transition-transform hover:scale-105 py-0.5"
          >
            <img
              src="/cristmass%20logo.png"
              alt="MBM Gifts"
              referrerPolicy="no-referrer"
              className="h-12 sm:h-16 lg:h-20 w-auto object-contain drop-shadow-[0_1px_3px_rgba(36,26,21,0.2)] transform origin-left"
            />
          </a>
        </div>

        {/* Center Nav Links (Desktop) */}
        <nav className="hidden md:flex items-center space-x-6 lg:space-x-8">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.path}
              onClick={(e) => handleNavLinkClick(e, link.path)}
              className="font-inter text-xs sm:text-sm font-semibold text-[#3A2A20] tracking-widest uppercase hover:text-[#B8944A] transition-colors duration-200"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center space-x-3 lg:space-x-4">

          {/* Language Switcher Button */}
          <button
            onClick={() => setLang(lang === 'en' ? 'am' : 'en')}
            className="flex items-center gap-1.5 bg-[#E6D5B8]/40 hover:bg-[#E6D5B8]/80 text-[#3A2A20] border border-[#D8C6A8] px-3 py-1.5 rounded-full text-xs font-bold tracking-wider transition-all duration-200 cursor-pointer"
            title="Switch Language / ቋንቋ ይቀይሩ"
          >
            <Globe className="w-3.5 h-3.5 text-[#B8944A]" />
            <span className="uppercase">{lang === 'en' ? 'EN' : 'አማርኛ'}</span>
          </button>

          {/* Cart Icon */}
          <button
            onClick={onOpenCart}
            className="relative p-2 text-[#241A15] hover:text-[#B8944A] transition-colors focus:outline-none flex items-center gap-2 cursor-pointer"
            aria-label="View Shopping Cart"
          >
            <ShoppingBag className="w-5 h-5 text-[#B8944A]" />
            <span className="text-xs font-inter uppercase tracking-wider text-[#3A2A20] font-semibold hidden lg:inline">{t('nav.cart')}</span>
            {totalCartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#B8944A] text-black text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center animate-scale-in shadow-sm">
                {totalCartCount}
              </span>
            )}
          </button>

          {/* Profile Avatar / Login Button */}
          {session ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 bg-[#E6D5B8]/50 hover:bg-[#E6D5B8]/80 border border-[#D8C6A8] rounded-full pl-1.5 pr-3 py-1 text-xs text-[#241A15] transition-all duration-200 cursor-pointer shadow-sm"
              >
                {/* Avatar Image or Initial Fallback */}
                {avatar ? (
                  <img
                    src={avatar}
                    alt={firstName}
                    className="w-7 h-7 rounded-full object-cover border-2 border-[#B8944A]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#DCC39A] to-[#E6D5B8] text-[#241A15] font-extrabold flex items-center justify-center text-xs shadow-inner">
                    {firstName.charAt(0).toUpperCase()}
                  </div>
                )}
                {/* First Name Only */}
                <span className="font-semibold tracking-wide text-[#241A15] max-w-[100px] truncate">
                  {firstName}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#756457] transition-transform ${profileDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Profile Dropdown Menu */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#FBF8F2] border border-[#D8C6A8] rounded-xl shadow-xl p-2 z-50 animate-scale-in backdrop-blur-md">
                  <div className="px-3 py-2 border-b border-[#D8C6A8]/40 mb-1">
                    <p className="text-xs text-[#B8944A] font-bold truncate">{firstName}</p>
                    <p className="text-[11px] text-[#756457] truncate">{session.user?.email}</p>
                  </div>

                  <a
                    href="/my-orders"
                    onClick={(e) => {
                      setProfileDropdownOpen(false);
                      handleNavLinkClick(e, '/my-orders');
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-[#3A2A20] hover:text-[#241A15] hover:bg-[#E6D5B8]/40 rounded-lg transition-colors cursor-pointer font-medium"
                  >
                    <Package className="w-3.5 h-3.5 text-[#B8944A]" />
                    <span>My Orders</span>
                  </a>

                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      supabase.auth.signOut();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer mt-1 border-t border-[#D8C6A8]/30"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('nav.logout')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={handleLoginClick}
              className="group inline-flex items-center gap-2 bg-[#241A15] hover:bg-[#3A2A20] text-[#FBF8F2] border border-[#241A15] px-4 py-2 text-xs tracking-widest uppercase font-inter font-bold rounded-full transition-all duration-300 cursor-pointer shadow-sm hover:shadow-md"
            >
              <LogIn className="w-3.5 h-3.5 text-[#E6D5B8]" />
              <span>{t('nav.login')}</span>
            </button>
          )}
        </div>

        {/* Mobile Header Controls */}
        <div className="flex md:hidden items-center space-x-1.5">

          {/* Language Toggle Mobile */}
          <button
            onClick={() => setLang(lang === 'en' ? 'am' : 'en')}
            className="flex items-center gap-1 bg-[#E6D5B8]/40 text-[#241A15] border border-[#D8C6A8] px-2 py-1 rounded-full text-[10px] font-bold tracking-wider"
            title="Switch Language"
          >
            <Globe className="w-3 h-3 text-[#B8944A]" />
            <span>{lang === 'en' ? 'EN' : 'አማ'}</span>
          </button>

          {/* Mobile Cart Icon */}
          <button
            onClick={onOpenCart}
            className="relative p-1.5 text-[#241A15] hover:text-[#B8944A] transition-colors focus:outline-none"
            aria-label="View Shopping Cart"
          >
            <ShoppingBag className="w-5 h-5 text-[#B8944A]" />
            {totalCartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#B8944A] text-black text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center animate-scale-in shadow-sm">
                {totalCartCount}
              </span>
            )}
          </button>

          {/* Hamburger Menu Toggle */}
          <button
            onClick={() => setMenuOpen(true)}
            className="flex flex-col items-end space-y-1 p-2 focus:outline-none"
            aria-label="Open menu"
          >
            <span className="w-5 h-0.5 bg-[#241A15]" />
            <span className="w-5 h-0.5 bg-[#241A15]" />
            <span className="w-3 h-0.5 bg-[#241A15]" />
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 z-50 bg-[#241A15]/98 backdrop-blur-lg md:hidden flex flex-col justify-between transition-all duration-500 ${menuOpen ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none'
          }`}
      >
        <div className="px-6 py-5 flex items-center justify-between border-b border-[#D8C6A8]/20">
          <img
            src="/cristmass%20logo.png"
            alt="MBM Gifts"
            referrerPolicy="no-referrer"
            className="h-12 sm:h-14 w-auto object-contain drop-shadow-md"
          />
          <button
            onClick={() => setMenuOpen(false)}
            className="p-2 text-[#E6D5B8] hover:text-white transition-colors focus:outline-none"
            aria-label="Close menu"
          >
            <X className="w-7 h-7" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center space-y-6 my-auto py-6">
          {session && (
            <div className="flex flex-col items-center mb-2">
              {avatar ? (
                <img
                  src={avatar}
                  alt={firstName}
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#B8944A] shadow-lg mb-2"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#E6D5B8] text-[#241A15] font-bold font-podium text-xl flex items-center justify-center mb-2 shadow-lg">
                  {firstName.charAt(0).toUpperCase()}
                </div>
              )}
              <p className="text-[#E6D5B8] font-bold text-sm">{firstName}</p>
              <p className="text-[#F7F1E7]/60 text-xs mb-3">{session.user?.email}</p>
              <a
                href="/my-orders"
                onClick={(e) => {
                  setMenuOpen(false);
                  handleNavLinkClick(e, '/my-orders');
                }}
                className="inline-flex items-center gap-2 border border-[#D8C6A8]/50 bg-[#E6D5B8]/20 text-[#E6D5B8] font-bold px-5 py-2 text-xs font-inter tracking-widest uppercase rounded-full hover:bg-[#E6D5B8]/30 transition-all"
              >
                <Package className="w-4 h-4 text-[#B8944A]" />
                <span>My Orders</span>
              </a>
            </div>
          )}

          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.path}
              onClick={(e) => {
                setMenuOpen(false);
                handleNavLinkClick(e, link.path);
              }}
              className="font-podium text-2xl text-[#F7F1E7] uppercase tracking-wider hover:text-[#E6D5B8] transition-colors"
            >
              {link.label}
            </a>
          ))}

          {session ? (
            <button
              onClick={() => {
                supabase.auth.signOut();
                setMenuOpen(false);
              }}
              className="inline-flex items-center gap-2 border border-[#D8C6A8]/40 bg-white/5 px-6 py-3 text-xs font-inter tracking-widest uppercase text-[#F7F1E7] rounded-full hover:bg-white/10"
            >
              <LogOut className="w-4 h-4 text-[#B8944A]" />
              <span>{t('nav.logout')}</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setMenuOpen(false);
                handleLoginClick();
              }}
              className="inline-flex items-center gap-2 border border-[#E6D5B8] bg-[#E6D5B8] text-[#241A15] font-bold px-6 py-3 text-xs font-inter tracking-widest uppercase rounded-full hover:bg-[#DCC39A]"
            >
              <LogIn className="w-4 h-4" />
              <span>{t('nav.login')}</span>
            </button>
          )}
        </div>

        <div className="py-6 border-t border-[#D8C6A8]/20 flex flex-col items-center gap-4 text-xs text-[#F7F1E7]/50">
          <div className="flex items-center gap-3">
            <a
              href="https://www.instagram.com/mbmgifts"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center text-[#F7F1E7]/70 hover:text-white hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] transition-all"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://www.facebook.com/profile.php?id=61593057843519&mibextid=ZbWKwL"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center text-[#F7F1E7]/70 hover:text-white hover:bg-[#1877F2] transition-all"
            >
              <Facebook className="w-4 h-4" />
            </a>
            <a
              href="https://www.tiktok.com/@mbmgifts.official?_r=1&_t=ZS-98kF663UmiW"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center text-[#F7F1E7]/70 hover:text-white hover:bg-black hover:border-white/30 transition-all"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.48 6.34 6.34 0 0 0 1.97-4.48V8.75a8.28 8.28 0 0 0 4.8 1.51V6.8a4.85 4.85 0 0 1-1-.11z" />
              </svg>
            </a>
            <a
              href="https://t.me/mbmsupportteam"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Telegram"
              className="w-9 h-9 rounded-full bg-white/5 border border-[#D8C6A8]/20 flex items-center justify-center text-[#F7F1E7]/70 hover:text-white hover:bg-[#229ED9] transition-all"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69.01-.03.01-.12-.05-.18-.06-.05-.15-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.15 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06-.01.24-.03.38z" />
              </svg>
            </a>
          </div>
          <div>MBM GIFTS &copy; 2026</div>
        </div>
      </div>
    </>
  );
};
