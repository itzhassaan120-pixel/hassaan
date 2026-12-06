import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { AccountPage } from './pages/AccountPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PolicyPage } from './pages/PolicyPage';
import { AdminPage } from './pages/AdminPage';

const RouterView: React.FC = () => {
  const { route, toast } = useStore();
  const pathname = route.split('?')[0] || '/';
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  const renderPage = () => {
    if (pathname === '/' || pathname === '') return <HomePage />;
    if (pathname === '/shop') return <ShopPage initialCategory="all" />;
    if (pathname === '/men') return <ShopPage initialCategory="men" />;
    if (pathname === '/women') return <ShopPage initialCategory="women" />;
    if (pathname === '/kids') return <ShopPage initialCategory="kids" />;
    if (pathname === '/accessories') return <ShopPage initialCategory="accessories" />;
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.replace('/product/', ''));
      return <ProductDetailPage slug={slug} />;
    }
    if (pathname === '/cart') return <CartPage />;
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname === '/track-order') return <OrderTrackingPage />;
    if (pathname === '/account') return <AccountPage />;
    if (pathname === '/about') return <AboutPage />;
    if (pathname === '/contact') return <ContactPage />;
    if (pathname === '/privacy-policy') return <PolicyPage type="privacy" />;
    if (pathname === '/terms') return <PolicyPage type="terms" />;
    if (pathname === '/return-policy') return <PolicyPage type="returns" />;
    if (isAdmin) return <AdminPage />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#111111]">
      {!isAdmin && <Header />}
      <main className="flex-1">{renderPage()}</main>
      {!isAdmin && <Footer />}
      <CartDrawer />
      <WhatsAppFloat />
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-medium shadow-xl border border-[#333333] max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <RouterView />
    </StoreProvider>
  );
}
