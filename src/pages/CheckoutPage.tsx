import React, { useState } from 'react';
import { Banknote, CheckCircle2, Landmark, MessageCircle, PackageCheck, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  buildOrderWhatsAppMessage,
  buildWhatsAppUrl,
  formatPKR,
  validateCheckoutInput,
} from '../utils/commerce';
import type { OrderRecord } from '../types';
import { SafeImage } from '../components/SafeImage';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartTotals,
    promoCode,
    setPromoCode,
    clearCart,
    customer,
    customerToken,
    settings,
    navigate,
    refreshStorefront,
  } = useStore();

  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(customer?.address || '');
  const [city, setCity] = useState(customer?.city || 'Karachi');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer'>('cod');
  const [promoInput, setPromoInput] = useState(promoCode);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const shipping = settings?.shipping;

  if (confirmedOrder) {
    const whatsappHref = buildWhatsAppUrl(
      settings?.contact.whatsappUrl || 'https://wa.me/923217755506',
      buildOrderWhatsAppMessage({
        orderCode: confirmedOrder.orderCode,
        customerName: confirmedOrder.customerName,
        customerPhone: confirmedOrder.customerPhone || customerPhone,
        deliveryAddress: confirmedOrder.deliveryAddress || deliveryAddress,
        city: confirmedOrder.city || city,
        paymentMethod: confirmedOrder.paymentMethod,
        totalAmount: confirmedOrder.totalAmount,
        items: confirmedOrder.items,
      })
    );

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <div className="bg-white border border-[#EAE4DA] p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-4 border-b border-[#F3EFE8] pb-6">
            <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0 mt-1" />
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Order Confirmed</p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[#111111]">
                Thank You, {confirmedOrder.customerName}
              </h1>
              <p className="mt-2 text-sm text-[#525252]">
                Your order{' '}
                <strong className="font-mono text-[#111111]">{confirmedOrder.orderCode}</strong> has been
                received and queued for dispatch from our Karachi studio.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#FAF8F5] border border-[#EAE4DA] p-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#78716C]">Order Reference</p>
              <p className="font-mono font-semibold text-[#111111] mt-1">{confirmedOrder.orderCode}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#78716C]">Payment Method</p>
              <p className="font-medium text-[#111111] mt-1">
                {confirmedOrder.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#78716C]">Delivery Address</p>
              <p className="text-[#111111] mt-1">
                {confirmedOrder.deliveryAddress}, {confirmedOrder.city}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#78716C]">Total Payable</p>
              <p className="font-semibold text-[#111111] tabular-nums mt-1">
                {formatPKR(confirmedOrder.totalAmount)}
              </p>
            </div>
          </div>

          {confirmedOrder.paymentMethod === 'bank_transfer' && shipping && (
            <div className="p-5 bg-[#F3EFE8] border border-[#DCD4C8] text-xs space-y-1.5">
              <p className="font-semibold text-[#111111] uppercase tracking-wider">
                Bank Transfer Instructions
              </p>
              <p>Bank: {shipping.bankName}</p>
              <p>Account Title: {shipping.bankAccountTitle}</p>
              <p className="font-mono">Account No: {shipping.bankAccountNumber}</p>
              <p className="font-mono">IBAN: {shipping.bankIban}</p>
              <p className="text-[#525252] pt-1">
                Please share your transfer receipt alongside Order ID {confirmedOrder.orderCode} on WhatsApp for priority dispatch.
              </p>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#78716C]">
              Items Ordered
            </h2>
            <div className="divide-y divide-[#F3EFE8] border border-[#F3EFE8]">
              {confirmedOrder.items.map((item, idx) => (
                <div key={idx} className="p-3.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#111111]">{item.title}</p>
                    <p className="text-xs text-[#78716C]">
                      Size {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium tabular-nums">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#2A2A2A] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#4ADE80]" />
              <span>Confirm Order on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => navigate(`/track-order?code=${encodeURIComponent(confirmedOrder.orderCode)}`)}
              className="px-6 py-3.5 border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#F3EFE8]"
            >
              <PackageCheck className="w-4 h-4" />
              <span>Track Order</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-5 py-3.5 text-xs font-medium text-[#525252] hover:text-[#111111]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl text-[#111111]">Your Bag is Empty</h1>
        <p className="mt-2 text-sm text-[#525252]">
          Add items to your shopping bag before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-7 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em]"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const fieldErrors = validateCheckoutInput({
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      city,
      postalCode,
      paymentMethod,
    });
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress,
          city,
          postalCode,
          notes,
          paymentMethod,
          promoCode,
          items: cart.map((i) => ({
            productId: i.productId,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fields) setErrors(data.fields);
        setServerError(data.error || 'Could not place your order.');
        return;
      }

      setConfirmedOrder(data.order);
      clearCart();
      refreshStorefront();
    } catch {
      setServerError('Network error while placing order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="border-b border-[#E5DFD5] pb-6 mb-8">
        <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Secure Checkout</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
          Delivery &amp; Payment
        </h1>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Customer & Shipping Form */}
        <div className="lg:col-span-7 bg-white border border-[#EAE4DA] p-6 sm:p-8 space-y-6">
          {serverError && (
            <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-800" role="alert">
              {serverError}
            </div>
          )}

          <div>
            <h2 className="font-display text-xl font-semibold text-[#111111] mb-4">
              01. Recipient Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="co-name" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="co-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Hamza Siddiqui"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                />
                {errors.customerName && <p className="text-xs text-red-700 mt-1">{errors.customerName}</p>}
              </div>

              <div>
                <label htmlFor="co-phone" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+92 321 7755506"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm tabular-nums focus:outline-none focus:border-[#111111]"
                />
                {errors.customerPhone && <p className="text-xs text-red-700 mt-1">{errors.customerPhone}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-email" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="co-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                />
                {errors.customerEmail && <p className="text-xs text-red-700 mt-1">{errors.customerEmail}</p>}
              </div>
            </div>
          </div>

          <div className="border-t border-[#F3EFE8] pt-6">
            <h2 className="font-display text-xl font-semibold text-[#111111] mb-4">
              02. Delivery Address
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="co-address" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Street Address, House / Apartment &amp; Sector *
                </label>
                <input
                  id="co-address"
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House / Flat #, Street, Sector / Phase"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                />
                {errors.deliveryAddress && (
                  <p className="text-xs text-red-700 mt-1">{errors.deliveryAddress}</p>
                )}
              </div>

              <div>
                <label htmlFor="co-city" className="block text-xs font-medium text-[#111111] mb-1.5">
                  City *
                </label>
                <input
                  id="co-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Karachi"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                />
                {errors.city && <p className="text-xs text-red-700 mt-1">{errors.city}</p>}
              </div>

              <div>
                <label htmlFor="co-postal" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Postal Code (Optional)
                </label>
                <input
                  id="co-postal"
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="75800"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm tabular-nums focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-notes" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Delivery Note (Optional)
                </label>
                <textarea
                  id="co-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Landmark or preferred delivery timing"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-[#F3EFE8] pt-6">
            <h2 className="font-display text-xl font-semibold text-[#111111] mb-4">
              03. Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {shipping?.codEnabled !== false && (
                <label
                  className={`p-4 border cursor-pointer flex items-start gap-3 transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#111111] bg-[#FAF8F5]'
                      : 'border-[#DCD4C8] bg-white hover:border-[#8C7258]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 accent-[#111111]"
                  />
                  <div>
                    <span className="text-sm font-semibold text-[#111111] flex items-center gap-1.5">
                      <Banknote className="w-4 h-4 text-[#8C7258]" />
                      Cash on Delivery
                    </span>
                    <span className="block text-xs text-[#78716C] mt-1">
                      Pay in cash upon doorstep arrival anywhere in Pakistan.
                    </span>
                  </div>
                </label>
              )}

              {shipping?.bankTransferEnabled !== false && (
                <label
                  className={`p-4 border cursor-pointer flex items-start gap-3 transition-colors ${
                    paymentMethod === 'bank_transfer'
                      ? 'border-[#111111] bg-[#FAF8F5]'
                      : 'border-[#DCD4C8] bg-white hover:border-[#8C7258]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={() => setPaymentMethod('bank_transfer')}
                    className="mt-1 accent-[#111111]"
                  />
                  <div>
                    <span className="text-sm font-semibold text-[#111111] flex items-center gap-1.5">
                      <Landmark className="w-4 h-4 text-[#8C7258]" />
                      Bank Transfer
                    </span>
                    <span className="block text-xs text-[#78716C] mt-1">
                      Direct IBFT transfer to {shipping?.bankName || 'SMART FASHION Bank'}.
                    </span>
                  </div>
                </label>
              )}
            </div>

            {paymentMethod === 'bank_transfer' && shipping && (
              <div className="mt-4 p-4 bg-[#F3EFE8] border border-[#DCD4C8] text-xs space-y-1">
                <p className="font-semibold text-[#111111]">
                  {shipping.bankName} · {shipping.bankAccountTitle}
                </p>
                <p className="font-mono text-[#525252]">Account: {shipping.bankAccountNumber}</p>
                <p className="font-mono text-[#525252]">IBAN: {shipping.bankIban}</p>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-5 bg-white border border-[#EAE4DA] p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#111111]">Order Summary</h2>

          <div className="divide-y divide-[#F3EFE8] max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3.5 items-center">
                <div className="w-14 h-14 bg-[#F3EFE8] shrink-0 overflow-hidden border border-[#EAE4DA]">
                  <SafeImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#111111] truncate">{item.title}</p>
                  <p className="text-[11px] text-[#78716C]">
                    {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[#111111]">
                  {formatPKR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t border-[#F3EFE8]">
            <label htmlFor="co-promo" className="sr-only">
              Promo code
            </label>
            <input
              id="co-promo"
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Promo code (e.g. SMART10)"
              className="flex-1 px-3 py-2 border border-[#DCD4C8] text-xs font-mono uppercase focus:outline-none focus:border-[#111111]"
            />
            <button
              type="button"
              onClick={() => setPromoCode(promoInput.trim().toUpperCase())}
              className="px-4 py-2 bg-[#F3EFE8] border border-[#DCD4C8] text-xs font-medium text-[#111111]"
            >
              Apply
            </button>
          </div>

          <div className="space-y-2 text-sm border-t border-[#F3EFE8] pt-4">
            <div className="flex justify-between text-[#525252]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#111111]">
                {formatPKR(cartTotals.subtotal)}
              </span>
            </div>
            {cartTotals.promoDiscount > 0 && (
              <div className="flex justify-between text-emerald-800">
                <span>Promo Discount</span>
                <span className="tabular-nums">-{formatPKR(cartTotals.promoDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#525252]">
              <span>Shipping</span>
              <span className="tabular-nums">
                {cartTotals.shippingFee === 0 ? 'Complimentary' : formatPKR(cartTotals.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[#111111] pt-3 border-t border-[#E5DFD5]">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatPKR(cartTotals.total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#2A2A2A] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Confirming Order...' : `Place Order · ${formatPKR(cartTotals.total)}`}
          </button>

          <p className="flex items-center justify-center gap-2 text-xs text-[#78716C]">
            <ShieldCheck className="w-4 h-4 text-[#8C7258]" />
            <span>Verified order confirmation &amp; instant WhatsApp support</span>
          </p>
        </aside>
      </form>
    </div>
  );
};
