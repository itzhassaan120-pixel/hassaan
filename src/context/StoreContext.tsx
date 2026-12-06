import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Category, CartItem, Product } from '../utils/commerce';
import { calculateCartTotals, getEffectivePrice } from '../utils/commerce';
import type { CustomerUser, SiteSettings, Review } from '../types';

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  settings: SiteSettings | null;
  categories: Category[];
  products: Product[];
  reviews: Review[];
  loading: boolean;
  refreshStorefront: () => Promise<void>;
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, size: string, color: string, quantity?: number) => void;
  updateCartQty: (productId: string, size: string, color: string, delta: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  promoCode: string;
  setPromoCode: (code: string) => void;
  cartTotals: ReturnType<typeof calculateCartTotals>;
  cartCount: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  customer: CustomerUser | null;
  customerToken: string | null;
  setCustomerSession: (token: string | null, user: CustomerUser | null) => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'smart_fashion_bag_v1';
const WISHLIST_STORAGE_KEY = 'smart_fashion_wishlist_v1';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [cart, setCart] = useState<CartItem[]>(() => readStoredJson<CartItem[]>(CART_STORAGE_KEY, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [wishlist, setWishlist] = useState<string[]>(() => readStoredJson<string[]>(WISHLIST_STORAGE_KEY, []));

  // Auth tokens are held strictly in React memory (never localStorage/sessionStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname + window.location.search !== target) {
      window.history.pushState({}, '', target);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRoute(window.location.pathname + window.location.search || '/');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Failed to load storefront');
      const data = await res.json();
      setSettings(data.settings);
      setCategories(data.categories || []);
      setProducts(data.products || []);
      setReviews(data.reviews || []);
    } catch (err) {
      console.error('Storefront load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
  }, [wishlist]);

  const addToCart = useCallback(
    (product: Product, size: string, color: string, quantity = 1) => {
      if (product.stock <= 0) {
        showToast('This piece is currently out of stock.');
        return;
      }
      const unitPrice = getEffectivePrice(product.originalPrice, product.discountedPrice);
      const chosenSize = size || product.sizes[0] || 'Standard';
      const chosenColor = color || product.colors[0] || 'Default';

      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.size === chosenSize && i.color === chosenColor
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(product.stock, updated[idx].quantity + quantity);
          updated[idx] = { ...updated[idx], quantity: nextQty, unitPrice, maxStock: product.stock };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            title: product.title,
            image: product.images[0] || '',
            size: chosenSize,
            color: chosenColor,
            unitPrice,
            originalPrice: product.originalPrice,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
            maxStock: product.stock,
          },
        ];
      });
      setCartOpen(true);
      showToast(`Added "${product.title}" to your shopping bag.`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: string, size: string, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.size === size && item.color === color) {
            const next = Math.min(item.maxStock || 20, item.quantity + delta);
            return next <= 0 ? null : { ...item, quantity: next };
          }
          return item;
        })
        .filter((x): x is CartItem => x !== null)
    );
  }, []);

  const removeFromCart = useCallback((productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.size === size && item.color === color))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode('');
  }, []);

  const setCustomerSession = useCallback((token: string | null, user: CustomerUser | null) => {
    setCustomerToken(token);
    setCustomer(user);
    if (user?.wishlist && user.wishlist.length > 0) {
      setWishlist((prev) => Array.from(new Set([...prev, ...user.wishlist])));
    }
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        if (customerToken) {
          fetch('/api/auth/wishlist', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${customerToken}`,
            },
            body: JSON.stringify({ wishlist: next }),
          }).catch(() => {});
        }
        showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
        return next;
      });
    },
    [customerToken, showToast]
  );

  const cartTotals = useMemo(() => {
    const shipping = settings?.shipping || {
      flatRate: 250,
      freeShippingThreshold: 5000,
      codEnabled: true,
      bankTransferEnabled: true,
      bankName: 'Meezan Bank Limited',
      bankAccountTitle: 'SMART FASHION',
      bankAccountNumber: '',
      bankIban: '',
    };
    return calculateCartTotals({
      items: cart,
      shipping,
      promo: settings?.promoBanner || null,
      appliedPromoCode: promoCode,
    });
  }, [cart, settings, promoCode]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const value: StoreContextValue = {
    route,
    navigate,
    settings,
    categories,
    products,
    reviews,
    loading,
    refreshStorefront,
    cart,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    promoCode,
    setPromoCode,
    cartTotals,
    cartCount,
    wishlist,
    toggleWishlist,
    customer,
    customerToken,
    setCustomerSession,
    adminToken,
    setAdminToken,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
