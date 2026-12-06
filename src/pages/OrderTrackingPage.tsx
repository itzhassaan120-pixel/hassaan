import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Package, Search, Truck, XCircle } from 'lucide-react';
import { formatPKR } from '../utils/commerce';
import type { OrderRecord } from '../types';
import { useStore } from '../context/StoreContext';

const STEPS = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'] as const;

export const OrderTrackingPage: React.FC = () => {
  const { route } = useStore();
  const initialCode = new URLSearchParams(
    route.includes('?') ? route.split('?')[1] : window.location.search.replace(/^\?/, '')
  ).get('code') || '';

  const [orderCode, setOrderCode] = useState(initialCode);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookupOrder = async (codeToTrack: string) => {
    const clean = codeToTrack.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order);
      }
    } catch {
      setError('Unable to reach tracking server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      lookupOrder(initialCode);
    }
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupOrder(orderCode);
  };

  const currentIdx = order ? STEPS.indexOf(order.orderStatus as (typeof STEPS)[number]) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
      <div className="text-center mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Dispatch Status</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
          Track Your Order
        </h1>
        <p className="mt-3 text-sm text-[#525252]">
          Enter your SMART FASHION Order ID (e.g. SF-261206-1234) to inspect live fulfillment progress.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-8">
        <label htmlFor="track-order-input" className="sr-only">
          Order ID
        </label>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#78716C] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            id="track-order-input"
            type="text"
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value)}
            placeholder="Enter Order ID (e.g. SF-261206-4821)"
            className="w-full pl-11 pr-4 py-3.5 bg-white border border-[#DCD4C8] text-sm font-mono uppercase focus:outline-none focus:border-[#111111]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-7 py-3.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#2A2A2A] transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {loading ? 'Searching...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div className="p-5 bg-white border border-red-200 text-sm text-red-800 text-center" role="alert">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white border border-[#EAE4DA] p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F3EFE8] pb-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#78716C]">Order Reference</p>
              <p className="font-mono text-xl font-semibold text-[#111111] mt-0.5">{order.orderCode}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-[#78716C]">Status</p>
              <p className="text-sm font-semibold uppercase tracking-wider text-[#111111] mt-0.5">
                {order.orderStatus}
              </p>
            </div>
          </div>

          {order.orderStatus === 'cancelled' ? (
            <div className="p-4 bg-red-50 border border-red-200 flex items-center gap-3 text-sm text-red-800">
              <XCircle className="w-5 h-5 shrink-0" />
              <span>This order has been cancelled. Reach us on WhatsApp (+92 321 7755506) for assistance.</span>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 text-center">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                const Icon =
                  idx === 0
                    ? Clock
                    : idx === 1
                    ? CheckCircle2
                    : idx === 2
                    ? Package
                    : idx === 3
                    ? Truck
                    : CheckCircle2;
                return (
                  <div key={step} className="flex flex-col items-center gap-2">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                        done
                          ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
                          : 'bg-[#FAF8F5] text-[#A8A29E] border-[#DCD4C8]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-[11px] uppercase tracking-wider font-medium ${
                        done ? 'text-[#111111]' : 'text-[#A8A29E]'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#F3EFE8] text-xs">
            <div>
              <p className="text-[#78716C]">Destination</p>
              <p className="font-semibold text-[#111111] mt-0.5">{order.city}</p>
            </div>
            <div>
              <p className="text-[#78716C]">Payment</p>
              <p className="font-semibold text-[#111111] mt-0.5">
                {order.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery'}
              </p>
            </div>
            <div>
              <p className="text-[#78716C]">Payment Status</p>
              <p className="font-semibold text-[#111111] mt-0.5 uppercase">{order.paymentStatus.replace('_', ' ')}</p>
            </div>
            <div>
              <p className="text-[#78716C]">Total Amount</p>
              <p className="font-semibold text-[#111111] tabular-nums mt-0.5">
                {formatPKR(order.totalAmount)}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#F3EFE8] pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">Order Items</p>
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm py-1.5">
                <span className="text-[#111111]">
                  {item.title} ({item.size}, {item.color}) × {item.quantity}
                </span>
                <span className="font-medium tabular-nums">
                  {formatPKR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
