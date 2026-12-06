import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SmartFashionLogo } from './SmartFashionLogo';

export const Header: React.FC = () => {
  const { route, navigate, settings, cartCount, setCartOpen, customer } = useStore();
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const announcement = settings?.announcement;
  const showAnnouncement = Boolean(announcement?.active && announcement.text && !announcementDismissed);

  const navItems = [
    { label: 'Shop', path: '/shop' },
    { label: 'Men', path: '/men' },
    { label: 'Women', path: '/women' },
    { label: 'Kids', path: '/kids' },
    { label: 'Track Order', path: '/track-order' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <div className="sticky top-0 z-40">
      {showAnnouncement && announcement && (
        <div className="bg-[#111111] text-[#FAF8F5] text-xs py-2 px-4 flex items-center justify-center gap-3 relative">
          <p className="truncate max-w-[85vw] text-center tracking-wide">
            {announcement.text}
            {announcement.ctaLabel && (
              <button
                type="button"
                onClick={() => navigate(announcement.ctaPath || '/shop')}
                className="ml-2 underline underline-offset-4 text-[#E6D9C6] hover:text-white transition-colors whitespace-nowrap"
              >
                {announcement.ctaLabel}
              </button>
            )}
          </p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A8A29E] hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E5DFD5]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-1.5 -ml-1 text-[#111111] hover:bg-[#EFECE6] rounded-md transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              aria-label="SMART FASHION Home"
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-sm"
            >
              <SmartFashionLogo />
            </a>
          </div>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525252]" aria-label="Primary">
            {navItems.map((item) => {
              const active = route === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.path);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                    active
                      ? 'text-[#111111] border-[#111111]'
                      : 'border-transparent hover:text-[#111111] hover:border-[#8C7258]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Search, Account & Shopping Bag */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search catalog"
              aria-expanded={searchOpen}
              className="p-2 text-[#111111] hover:bg-[#EFECE6] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <a
              href="/account"
              onClick={(e) => {
                e.preventDefault();
                navigate('/account');
              }}
              aria-label={customer ? `Account (${customer.name})` : 'My Account'}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#111111] hover:bg-[#EFECE6] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-[17px] h-[17px]" strokeWidth={1.75} />
              <span>{customer ? customer.name.split(' ')[0] : 'Account'}</span>
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag, ${cartCount} items`}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-medium bg-[#111111] text-[#FAF8F5] hover:bg-[#2A2A2A] rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
              <span>Bag ({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E5DFD5] bg-[#FAF8F5] px-4 sm:px-6 lg:px-8 py-3">
            <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex items-center gap-3">
              <label htmlFor="header-search-input" className="sr-only">
                Search SMART FASHION products
              </label>
              <Search className="w-4 h-4 text-[#78716C] shrink-0" />
              <input
                id="header-search-input"
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search linen overshirts, silk dresses, leather totes..."
                className="w-full bg-transparent text-sm text-[#111111] placeholder:text-[#78716C] focus:outline-none py-1.5"
              />
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#111111] text-[#FAF8F5] text-xs font-medium rounded-md hover:bg-[#2A2A2A] transition-colors whitespace-nowrap shrink-0"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-[#78716C] hover:text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#FAF8F5] h-full shadow-2xl flex flex-col justify-between p-6 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E5DFD5]">
                <SmartFashionLogo />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-[#111111] hover:bg-[#EFECE6] rounded-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="mt-5 flex items-center gap-2 border border-[#DCD4C8] rounded-md px-3 py-2 bg-white">
                <Search className="w-4 h-4 text-[#78716C]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pieces..."
                  className="w-full text-sm bg-transparent focus:outline-none"
                />
              </form>

              <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile navigation">
                {[
                  { label: 'Home', path: '/' },
                  { label: 'Shop All', path: '/shop' },
                  { label: "Men's Fashion", path: '/men' },
                  { label: "Women's Fashion", path: '/women' },
                  { label: "Kids' Fashion", path: '/kids' },
                  { label: 'Accessories', path: '/accessories' },
                  { label: 'Track Order', path: '/track-order' },
                  { label: 'About Us', path: '/about' },
                  { label: 'Contact & Store Map', path: '/contact' },
                  { label: 'My Account', path: '/account' },
                  { label: 'Admin Dashboard', path: '/admin' },
                ].map((link) => (
                  <button
                    key={link.path}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate(link.path);
                    }}
                    className={`text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                      route === link.path
                        ? 'bg-[#111111] text-[#FAF8F5]'
                        : 'text-[#111111] hover:bg-[#EFECE6]'
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="pt-6 border-t border-[#E5DFD5] text-xs text-[#78716C] space-y-1">
              <p className="font-medium text-[#111111]">Karachi Flagship Store</p>
              <p>Sector 12/L, Orangi Town, Karachi</p>
              <p className="tabular-nums">+92 321 7755506</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
