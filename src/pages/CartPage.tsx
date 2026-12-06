import React, { useState } from 'react';
import { ArrowRight, MessageCircle, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildCartWhatsAppMessage, buildWhatsAppUrl, formatPKR } from '../utils/commerce';
import { SafeImage } from '../components/SafeImage';

export const CartPage: React.FC = () => {
  const {
    cart,
    updateCartQty,
    removeFromCart,
    cartTotals,
    promoCode,
    setPromoCode,
    navigate,
    settings,
    showToast,
  } = useStore();
  const [codeInput, setCodeInput] = useState(promoCode);

  const handleApplyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    setPromoCode(cleaned);
    if (
      settings?.promoBanner?.active &&
      cleaned === settings.promoBanner.code.trim().toUpperCase()
    ) {
      showToast(`Code ${cleaned} applied (${settings.promoBanner.discountPercent}% off).`);
    } else if (cleaned) {
      showToast('Promo code checked. No matching active offer found.');
    }
  };

  const whatsappHref = buildWhatsAppUrl(
    settings?.contact.whatsappUrl || 'https://wa.me/923217755506',
    buildCartWhatsAppMessage(cart, cartTotals.total)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="border-b border-[#E5DFD5] pb-6 mb-8">
        <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">SMART FASHION</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
          Your Shopping Bag
        </h1>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#EAE4DA] py-20 px-6 text-center">
          <ShoppingBag className="w-10 h-10 text-[#A8A29E] mx-auto mb-3" strokeWidth={1.25} />
          <h2 className="font-display text-2xl text-[#111111]">Your shopping bag is currently empty</h2>
          <p className="mt-2 text-sm text-[#78716C]">
            Browse our latest Karachi atelier releases and add your preferred sizes.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 px-7 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em]"
          >
            Explore Collection
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Items Table */}
          <div className="lg:col-span-8 bg-white border border-[#EAE4DA] divide-y divide-[#F3EFE8]">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5"
              >
                <a
                  href={`/product/${item.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/product/${item.slug}`);
                  }}
                  className="w-24 h-24 bg-[#F3EFE8] shrink-0 overflow-hidden border border-[#EAE4DA]"
                >
                  <SafeImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
                </a>

                <div className="flex-1 min-w-0">
                  <a
                    href={`/product/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/product/${item.slug}`);
                    }}
                    className="text-base font-semibold text-[#111111] hover:text-[#8C7258] transition-colors"
                  >
                    {item.title}
                  </a>
                  <p className="text-xs text-[#78716C] mt-1">
                    Size: {item.size} · Color: {item.color}
                  </p>
                  <p className="text-xs text-[#525252] mt-1 tabular-nums">
                    Unit Price: {formatPKR(item.unitPrice)}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center border border-[#DCD4C8]">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.size, item.color, -1)}
                      aria-label={`Decrease quantity for ${item.title}`}
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE8]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.size, item.color, 1)}
                      aria-label={`Increase quantity for ${item.title}`}
                      className="w-9 h-9 flex items-center justify-center hover:bg-[#F3EFE8]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="w-28 text-right text-sm font-semibold text-[#111111] tabular-nums">
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.size, item.color)}
                    aria-label={`Remove ${item.title}`}
                    className="p-2 text-[#78716C] hover:text-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4 bg-white border border-[#EAE4DA] p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#111111]">Order Summary</h2>

            <form onSubmit={handleApplyCode} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                <label htmlFor="cart-promo" className="sr-only">
                  Promotional code
                </label>
                <input
                  id="cart-promo"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Promo code (e.g. SMART10)"
                  className="w-full pl-9 pr-3 py-2.5 border border-[#DCD4C8] text-xs font-mono uppercase focus:outline-none focus:border-[#111111]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-[#F3EFE8] border border-[#DCD4C8] text-xs font-medium text-[#111111] hover:bg-[#EAE4DA]"
              >
                Apply
              </button>
            </form>

            <div className="space-y-2.5 text-sm border-t border-[#F3EFE8] pt-4">
              <div className="flex justify-between text-[#525252]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#111111]">
                  {formatPKR(cartTotals.subtotal)}
                </span>
              </div>
              {cartTotals.productSavings > 0 && (
                <div className="flex justify-between text-[#8C7258]">
                  <span>Catalog Savings</span>
                  <span className="tabular-nums">-{formatPKR(cartTotals.productSavings)}</span>
                </div>
              )}
              {cartTotals.promoDiscount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Promo ({promoCode.toUpperCase()})</span>
                  <span className="tabular-nums">-{formatPKR(cartTotals.promoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#525252]">
                <span>Shipping</span>
                <span className="tabular-nums">
                  {cartTotals.shippingFee === 0 ? 'Complimentary' : formatPKR(cartTotals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#111111] pt-3 border-t border-[#E5DFD5]">
                <span>Total</span>
                <span className="tabular-nums">{formatPKR(cartTotals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-3.5 px-5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#2A2A2A] transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-5 border border-[#111111] text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-[#111111] hover:text-white transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Order via WhatsApp</span>
            </a>
          </aside>
        </div>
      )}
    </div>
  );
};
