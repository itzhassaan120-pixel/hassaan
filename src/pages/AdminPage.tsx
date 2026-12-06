import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR, getEffectivePrice, type Product } from '../utils/commerce';
import type { OrderRecord } from '../types';
import { SmartFashionLogo } from '../components/SmartFashionLogo';
import { SafeImage } from '../components/SafeImage';
import { AdminProductModal } from '../components/admin/AdminProductModal';
import { AdminCmsPanel } from '../components/admin/AdminCmsPanel';

type AdminTab = 'overview' | 'products' | 'orders' | 'cms' | 'customers';

interface OverviewStats {
  totalSales: number;
  activeOrders: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockCount: number;
  newsletterCount: number;
}

export const AdminPage: React.FC = () => {
  const {
    adminToken,
    setAdminToken,
    products,
    categories,
    reviews,
    settings,
    refreshStorefront,
    navigate,
    showToast,
  } = useStore();

  const [authStatus, setAuthStatus] = useState<{ configured: boolean; envManaged: boolean } | null>(null);
  const [adminEmail, setAdminEmail] = useState('admin@smartfashion.pk');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overviewStats, setOverviewStats] = useState<OverviewStats | null>(null);
  const [statusBreakdown, setStatusBreakdown] = useState<Array<{ status: string; count: number; amount: number }>>([]);
  const [recentOrders, setRecentOrders] = useState<OrderRecord[]>([]);
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; email: string; phone: string; city: string; orderCount: number; totalSpent: number; createdAt: string }>>([]);
  const [messages, setMessages] = useState<Array<{ id: string; name: string; email: string; phone: string; subject: string; message: string; status: string; created_at: string }>>([]);

  const [productSearch, setProductSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((res) => res.json())
      .then((data) => setAuthStatus(data))
      .catch(() => setAuthStatus({ configured: true, envManaged: false }));
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    const headers = { Authorization: `Bearer ${adminToken}` };
    const [ovRes, ordRes, custRes, msgRes] = await Promise.all([
      fetch('/api/admin/overview', { headers }),
      fetch('/api/admin/orders', { headers }),
      fetch('/api/admin/customers', { headers }),
      fetch('/api/admin/messages', { headers }),
    ]);
    if (ovRes.status === 401 || ovRes.status === 403) {
      setAdminToken(null);
      return;
    }
    if (ovRes.ok) {
      const ov = await ovRes.json();
      setOverviewStats(ov.stats);
      setStatusBreakdown(ov.statusBreakdown || []);
      setRecentOrders(ov.recentOrders || []);
    }
    if (ordRes.ok) {
      const ord = await ordRes.json();
      setAllOrders(ord.orders || []);
    }
    if (custRes.ok) {
      const cust = await custRes.json();
      setCustomers(cust.customers || []);
    }
    if (msgRes.ok) {
      const msg = await msgRes.json();
      setMessages(msg.messages || []);
    }
  }, [adminToken, setAdminToken]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (adminPassword.length < 8) {
      setAuthError('Please choose an admin password of at least 8 characters.');
      return;
    }
    if (adminPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      setAdminToken(data.token);
      setAuthStatus({ configured: true, envManaged: false });
      showToast('Admin credentials claimed & secured.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setAdminToken(data.token);
      showToast('Signed in to SMART FASHION Admin.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleDeleteProduct = async (id: string, title: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await refreshStorefront();
      await loadAdminData();
      showToast(`Deleted "${title}".`);
    }
  };

  const handleOrderUpdate = async (orderId: string, orderStatus: string, paymentStatus?: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ orderStatus, paymentStatus }),
    });
    if (res.ok) {
      await loadAdminData();
      showToast('Order status updated.');
    }
  };

  const handleResolveMessage = async (id: string, currentStatus: string) => {
    if (!adminToken) return;
    const nextStatus = currentStatus === 'resolved' ? 'new' : 'resolved';
    await fetch(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAdminData();
  };

  // ---------- AUTH GATE ----------
  if (!adminToken) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4 py-16 bg-[#F3EFE8]">
        <div className="w-full max-w-md bg-white border border-[#DCD4C8] p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-3 border-b border-[#F3EFE8] pb-6">
            <SmartFashionLogo showTagline />
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#8C7258] pt-2">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {authStatus && !authStatus.configured ? 'First-Run Admin Claim' : 'Protected Admin Portal'}
              </span>
            </div>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800" role="alert">
              {authError}
            </div>
          )}

          {authStatus && !authStatus.configured ? (
            <form onSubmit={handleFirstRunSetup} className="space-y-4">
              <p className="text-xs text-[#525252] leading-relaxed">
                Set your store administrator email and password to lock and activate the SMART FASHION Admin Dashboard.
              </p>
              <div>
                <label htmlFor="adm-setup-email" className="block text-xs font-medium text-[#111111] mb-1">
                  Admin Email
                </label>
                <input
                  id="adm-setup-email"
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
                />
              </div>
              <div>
                <label htmlFor="adm-setup-pass" className="block text-xs font-medium text-[#111111] mb-1">
                  Choose Password (min 8 chars)
                </label>
                <input
                  id="adm-setup-pass"
                  type="password"
                  required
                  minLength={8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
                />
              </div>
              <div>
                <label htmlFor="adm-setup-confirm" className="block text-xs font-medium text-[#111111] mb-1">
                  Confirm Password
                </label>
                <input
                  id="adm-setup-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full py-3.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em]"
              >
                {submittingAuth ? 'Securing...' : 'Claim Admin Access'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              {!authStatus?.envManaged && (
                <div>
                  <label htmlFor="adm-login-email" className="block text-xs font-medium text-[#111111] mb-1">
                    Admin Email
                  </label>
                  <input
                    id="adm-login-email"
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
                  />
                </div>
              )}
              <div>
                <label htmlFor="adm-login-pass" className="block text-xs font-medium text-[#111111] mb-1">
                  {authStatus?.envManaged ? 'Server Admin Passcode' : 'Password'}
                </label>
                <input
                  id="adm-login-pass"
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full py-3.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em]"
              >
                {submittingAuth ? 'Signing In...' : 'Enter Dashboard'}
              </button>
            </form>
          )}

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs text-[#78716C] hover:text-[#111111] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter(
    (p) =>
      p.title.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.categorySlug.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredOrders =
    orderStatusFilter === 'all'
      ? allOrders
      : allOrders.filter((o) => o.orderStatus === orderStatusFilter);

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full lg:w-64 bg-[#111111] text-[#FAF8F5] shrink-0 flex flex-col justify-between p-6">
        <div>
          <div className="pb-6 border-b border-[#262626]">
            <SmartFashionLogo variant="light" showTagline compact />
          </div>

          <nav className="mt-6 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0" aria-label="Admin sections">
            {(
              [
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'products', label: 'Products', icon: ShoppingBag },
                { id: 'orders', label: 'Orders', icon: Package },
                { id: 'cms', label: 'Website CMS', icon: Globe },
                { id: 'customers', label: 'Customers', icon: Users },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === item.id
                      ? 'bg-[#FAF8F5] text-[#111111]'
                      : 'text-[#D6D0C4] hover:bg-[#1F1F1F] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 pt-6 border-t border-[#262626]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full px-3.5 py-2.5 border border-[#333333] text-xs text-[#D6D0C4] hover:text-white inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>View Live Store</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="w-full px-3.5 py-2.5 text-xs text-[#A8A29E] hover:text-white inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-6 sm:p-8 lg:p-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD5] pb-5">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#8C7258]">SMART FASHION Admin</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#111111] capitalize">
              {activeTab === 'cms' ? 'Website & Storefront Management' : activeTab}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="px-4 py-2.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {[
                { label: 'Total Sales', value: formatPKR(overviewStats?.totalSales || 0) },
                { label: 'Total Orders', value: String(overviewStats?.totalOrders || 0) },
                { label: 'Registered Customers', value: String(overviewStats?.totalCustomers || 0) },
                { label: 'Catalog Products', value: String(overviewStats?.totalProducts || products.length) },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#EAE4DA] p-5">
                  <p className="text-xs uppercase tracking-wider text-[#78716C]">{kpi.label}</p>
                  <p className="mt-2 text-2xl font-semibold text-[#111111] tabular-nums">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white border border-[#EAE4DA] p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#111111]">Order Statistics</h2>
                {statusBreakdown.length === 0 ? (
                  <p className="text-xs text-[#78716C]">Orders placed by shoppers will appear here.</p>
                ) : (
                  <div className="space-y-3">
                    {statusBreakdown.map((s) => (
                      <div key={s.status} className="flex items-center justify-between text-xs py-2 border-b border-[#F3EFE8]">
                        <span className="uppercase tracking-wider font-medium text-[#111111]">
                          {s.status}
                        </span>
                        <span className="tabular-nums text-[#525252]">
                          {s.count} order(s) · {formatPKR(s.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 bg-white border border-[#EAE4DA] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#111111]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs underline text-[#111111]"
                  >
                    Manage All
                  </button>
                </div>
                {recentOrders.length === 0 ? (
                  <p className="text-xs text-[#78716C]">No orders received yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#EAE4DA] text-[#78716C] uppercase">
                          <th className="py-2 pr-3">Order ID</th>
                          <th className="py-2 pr-3">Customer</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3EFE8]">
                        {recentOrders.map((o) => (
                          <tr key={o.id}>
                            <td className="py-2.5 pr-3 font-mono font-semibold">{o.orderCode}</td>
                            <td className="py-2.5 pr-3">
                              {o.customerName} · {o.city}
                            </td>
                            <td className="py-2.5 pr-3 uppercase">{o.orderStatus}</td>
                            <td className="py-2.5 text-right font-semibold tabular-nums">
                              {formatPKR(o.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {activeTab === 'products' && (
          <div className="bg-white border border-[#EAE4DA] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filter inventory by title or category..."
                className="w-full sm:w-80 px-3.5 py-2 border border-[#DCD4C8] text-xs"
              />
              <span className="text-xs text-[#78716C] tabular-nums">
                {filteredProducts.length} product(s)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EAE4DA] text-[#78716C] uppercase">
                    <th className="py-2.5 pr-4">Piece</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4 text-right">Price</th>
                    <th className="py-2.5 pr-4 text-right">Stock</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFE8]">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF8F5]">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 bg-[#F3EFE8] shrink-0 overflow-hidden border border-[#EAE4DA]">
                            <SafeImage src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <p className="font-semibold text-[#111111]">{p.title}</p>
                            <p className="text-[11px] text-[#78716C]">
                              {p.sizes.join(', ')} · {p.colors.join(', ')}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-[#525252]">{p.categoryName || p.categorySlug}</td>
                      <td className="py-3 pr-4 text-right tabular-nums">
                        <span className="font-semibold text-[#111111]">
                          {formatPKR(getEffectivePrice(p.originalPrice, p.discountedPrice))}
                        </span>
                        {p.discountedPrice && (
                          <span className="block text-[11px] text-[#78716C] line-through">
                            {formatPKR(p.originalPrice)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums font-medium">{p.stock}</td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          aria-label={`Edit ${p.title}`}
                          className="p-2 text-[#111111] hover:bg-[#EFECE6] rounded-xs"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.title)}
                          aria-label={`Delete ${p.title}`}
                          className="p-2 text-[#78716C] hover:text-red-700 rounded-xs"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-[#EAE4DA] p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {['all', 'pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3.5 py-1.5 text-xs uppercase tracking-wider border ${
                    orderStatusFilter === st
                      ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
                      : 'bg-white text-[#525252] border-[#DCD4C8]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {filteredOrders.length === 0 ? (
              <p className="text-sm text-[#78716C] py-8 text-center">No orders match this status.</p>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((ord) => (
                  <div key={ord.id} className="border border-[#EAE4DA] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="font-mono text-sm font-semibold text-[#111111]">
                          {ord.orderCode}
                        </span>
                        <span className="ml-3 text-xs text-[#78716C]">
                          {new Date(ord.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <select
                          aria-label={`Order status for ${ord.orderCode}`}
                          value={ord.orderStatus}
                          onChange={(e) => handleOrderUpdate(ord.id, e.target.value, ord.paymentStatus)}
                          className="px-2.5 py-1.5 border border-[#DCD4C8] text-xs uppercase bg-white"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="packed">Packed</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>

                        <select
                          aria-label={`Payment status for ${ord.orderCode}`}
                          value={ord.paymentStatus}
                          onChange={(e) => handleOrderUpdate(ord.id, ord.orderStatus, e.target.value)}
                          className="px-2.5 py-1.5 border border-[#DCD4C8] text-xs uppercase bg-white"
                        >
                          <option value="cod_pending">COD Pending</option>
                          <option value="awaiting_transfer">Awaiting Transfer</option>
                          <option value="paid">Paid</option>
                          <option value="refunded">Refunded</option>
                        </select>

                        <span className="text-sm font-semibold tabular-nums">
                          {formatPKR(ord.totalAmount)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#525252] bg-[#FAF8F5] p-3">
                      <p>
                        <strong className="text-[#111111]">Customer:</strong> {ord.customerName} ({ord.customerPhone}) · {ord.customerEmail}
                      </p>
                      <p>
                        <strong className="text-[#111111]">Address:</strong> {ord.deliveryAddress}, {ord.city}
                      </p>
                    </div>

                    <div className="text-xs text-[#525252] flex flex-wrap gap-3">
                      {ord.items.map((item, idx) => (
                        <span key={idx} className="bg-[#F3EFE8] px-2.5 py-1">
                          {item.title} ({item.size}, {item.color}) × {item.quantity}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* WEBSITE CMS */}
        {activeTab === 'cms' && settings && (
          <AdminCmsPanel
            settings={settings}
            categories={categories}
            reviews={reviews}
            adminToken={adminToken}
            onRefresh={refreshStorefront}
            showToast={showToast}
          />
        )}

        {/* CUSTOMERS & MESSAGES */}
        {activeTab === 'customers' && (
          <div className="space-y-8">
            <div className="bg-white border border-[#EAE4DA] p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#111111]">
                Registered Customers ({customers.length})
              </h2>
              {customers.length === 0 ? (
                <p className="text-xs text-[#78716C]">No registered customer accounts yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#EAE4DA] text-[#78716C] uppercase">
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Email</th>
                        <th className="py-2 pr-4">Phone / City</th>
                        <th className="py-2 pr-4 text-right">Orders</th>
                        <th className="py-2 text-right">Total Spent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EFE8]">
                      {customers.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2.5 pr-4 font-semibold text-[#111111]">{c.name}</td>
                          <td className="py-2.5 pr-4">{c.email}</td>
                          <td className="py-2.5 pr-4">
                            {c.phone || '—'} · {c.city}
                          </td>
                          <td className="py-2.5 pr-4 text-right tabular-nums">{c.orderCount}</td>
                          <td className="py-2.5 text-right font-semibold tabular-nums">
                            {formatPKR(c.totalSpent)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#EAE4DA] p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#111111] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#8C7258]" />
                <span>Contact Inquiries ({messages.length})</span>
              </h2>
              {messages.length === 0 ? (
                <p className="text-xs text-[#78716C]">No customer inquiries submitted yet.</p>
              ) : (
                <div className="divide-y divide-[#F3EFE8]">
                  {messages.map((m) => (
                    <div key={m.id} className="py-3.5 flex flex-wrap items-start justify-between gap-4 text-xs">
                      <div className="space-y-1 max-w-2xl">
                        <p className="font-semibold text-[#111111]">
                          {m.subject} — {m.name} ({m.email} {m.phone ? `· ${m.phone}` : ''})
                        </p>
                        <p className="text-[#525252]">{m.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleResolveMessage(m.id, m.status)}
                        className={`px-3 py-1.5 border text-[11px] uppercase tracking-wider ${
                          m.status === 'resolved'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-[#FAF8F5] border-[#DCD4C8] text-[#111111]'
                        }`}
                      >
                        {m.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {editingProduct !== undefined && (
        <AdminProductModal
          product={editingProduct}
          categories={categories}
          adminToken={adminToken}
          onClose={() => setEditingProduct(undefined)}
          onSaved={async () => {
            await refreshStorefront();
            await loadAdminData();
            showToast(editingProduct ? 'Product updated.' : 'New product published.');
          }}
        />
      )}
    </div>
  );
};
