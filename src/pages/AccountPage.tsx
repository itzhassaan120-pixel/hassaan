import React, { useEffect, useState } from 'react';
import { Heart, LogOut, Package, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { OrderRecord } from '../types';
import { formatPKR } from '../utils/commerce';
import { ProductCard } from '../components/ProductCard';

export const AccountPage: React.FC = () => {
  const {
    customer,
    customerToken,
    setCustomerSession,
    wishlist,
    products,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist' | 'profile'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [profileName, setProfileName] = useState(customer?.name || '');
  const [profilePhone, setProfilePhone] = useState(customer?.phone || '');
  const [profileAddress, setProfileAddress] = useState(customer?.address || '');
  const [profileCity, setProfileCity] = useState(customer?.city || 'Karachi');

  useEffect(() => {
    if (!customerToken) return;
    setProfileName(customer?.name || '');
    setProfilePhone(customer?.phone || '');
    setProfileAddress(customer?.address || '');
    setProfileCity(customer?.city || 'Karachi');

    fetch('/api/auth/orders', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data) => setOrders(data.orders || []))
      .catch(() => {});
  }, [customerToken, customer]);

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login' ? { email, password } : { name, email, phone, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setCustomerSession(data.token, data.user);
      showToast(`Welcome, ${data.user.name}.`);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken || !customer) return;
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        name: profileName,
        phone: profilePhone,
        address: profileAddress,
        city: profileCity,
      }),
    });
    if (res.ok) {
      setCustomerSession(customerToken, {
        ...customer,
        name: profileName,
        phone: profilePhone,
        address: profileAddress,
        city: profileCity,
      });
      showToast('Profile details saved.');
    }
  };

  if (!customer || !customerToken) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-12">
        <div className="max-w-md mx-auto bg-white border border-[#EAE4DA] p-7 sm:p-9">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Client Portal</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#111111]">
            {authMode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>

          <div className="mt-5 grid grid-cols-2 border border-[#DCD4C8] p-1 bg-[#F3EFE8]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-medium ${
                authMode === 'login' ? 'bg-[#111111] text-[#FAF8F5]' : 'text-[#525252]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-medium ${
                authMode === 'register' ? 'bg-[#111111] text-[#FAF8F5]' : 'text-[#525252]'
              }`}
            >
              Register
            </button>
          </div>

          {authError && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 text-xs text-red-800" role="alert">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label htmlFor="acc-name" className="block text-xs font-medium text-[#111111] mb-1">
                    Full Name
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label htmlFor="acc-phone" className="block text-xs font-medium text-[#111111] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="acc-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 3xx xxxxxxx"
                    className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="acc-email" className="block text-xs font-medium text-[#111111] mb-1">
                Email Address
              </label>
              <input
                id="acc-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label htmlFor="acc-pass" className="block text-xs font-medium text-[#111111] mb-1">
                Password
              </label>
              <input
                id="acc-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#2A2A2A] disabled:opacity-60"
            >
              {submitting ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>

        {/* Guest Wishlist Preview */}
        {wishlistProducts.length > 0 && (
          <section className="pt-8 border-t border-[#E5DFD5]">
            <h2 className="font-display text-2xl font-semibold text-[#111111] mb-6">
              Saved Wishlist ({wishlistProducts.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5DFD5] pb-6 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Member Account</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#111111]">
            Welcome, {customer.name}
          </h1>
          <p className="text-xs text-[#78716C] mt-1">{customer.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCustomerSession(null, null);
            showToast('Signed out.');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#DCD4C8] text-xs font-medium text-[#111111] hover:bg-[#F3EFE8] self-start"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border ${
            activeTab === 'orders'
              ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
              : 'bg-white text-[#525252] border-[#DCD4C8]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Orders ({orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('wishlist')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border ${
            activeTab === 'wishlist'
              ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
              : 'bg-white text-[#525252] border-[#DCD4C8]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Wishlist ({wishlistProducts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border ${
            activeTab === 'profile'
              ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
              : 'bg-white text-[#525252] border-[#DCD4C8]'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Delivery Profile</span>
        </button>
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#EAE4DA] p-12 text-center">
              <p className="font-display text-xl text-[#111111]">No orders placed yet</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="mt-4 px-6 py-2.5 bg-[#111111] text-[#FAF8F5] text-xs uppercase tracking-[0.14em]"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="bg-white border border-[#EAE4DA] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#111111]">{ord.orderCode}</p>
                  <p className="text-xs text-[#78716C] mt-1">
                    {ord.items.length} item(s) · {new Date(ord.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-xs uppercase tracking-wider font-medium text-[#8C7258]">
                    {ord.orderStatus}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-[#111111]">
                    {formatPKR(ord.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/track-order?code=${encodeURIComponent(ord.orderCode)}`)}
                    className="px-3.5 py-2 border border-[#111111] text-xs font-medium hover:bg-[#111111] hover:text-white transition-colors"
                  >
                    Track
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white border border-[#EAE4DA] p-12 text-center">
              <p className="font-display text-xl text-[#111111]">Your wishlist is empty</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <form onSubmit={handleProfileSave} className="max-w-lg bg-white border border-[#EAE4DA] p-6 sm:p-8 space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[#111111] mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-[#111111] mb-1">
              Mobile Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-address" className="block text-xs font-medium text-[#111111] mb-1">
              Saved Delivery Address
            </label>
            <input
              id="prof-address"
              type="text"
              value={profileAddress}
              onChange={(e) => setProfileAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
            />
          </div>
          <div>
            <label htmlFor="prof-city" className="block text-xs font-medium text-[#111111] mb-1">
              City
            </label>
            <input
              id="prof-city"
              type="text"
              value={profileCity}
              onChange={(e) => setProfileCity(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.14em]"
          >
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
};
