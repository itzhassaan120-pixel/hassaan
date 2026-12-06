import React from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildCartWhatsAppMessage, buildWhatsAppUrl, formatPKR } from '../utils/commerce';
import { SafeImage } from './SafeImage';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    cartTotals,
    navigate,
    settings,
  } = useStore();

  if (!cartOpen) return null;

  const whatsappBase = settings?.contact.whatsappUrl || 'https://wa.me/923217755506';
  const whatsappOrderUrl = buildWhatsAppUrl(
    whatsappBase,
    buildCartWhatsAppMessage(cart, cartTotals.total)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
        onClick={() => setCartOpen(false)}
      />

      <div className="relative w-full max-w-md bg-[#FAF8F5] h-full shadow-2xl flex flex-col justify-between z-10 border-l border-[#E5DFD5]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5DFD5] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#111111]" strokeWidth={1.75} />
            <h2 className="font-display text-lg font-semibold text-[#111111]">
              Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#525252] hover:text-[#111111] hover:bg-[#F3EFE8] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F3EFE8] border-b border-[#E5DFD5] text-xs text-[#525252]">
            {cartTotals.freeShippingRemaining > 0 ? (
              <p className="tabular-nums">
                Add <strong className="text-[#111111]">{formatPKR(cartTotals.freeShippingRemaining)}</strong> more for complimentary delivery across Pakistan.
              </p>
            ) : (
              <p className="text-[#111111] font-medium">
                You have unlocked complimentary nationwide delivery.
              </p>
            )}
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-[#A8A29E] mb-3" strokeWidth={1.25} />
              <p className="font-display text-xl text-[#111111]">Your shopping bag is empty</p>
              <p className="text-sm text-[#78716C] mt-1.5 max-w-xs">
                Explore our Men&apos;s, Women&apos;s, Kids&apos;, and Accessories collections tailored in Karachi.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-2.5 bg-[#111111] text-[#FAF8F5] text-xs font-medium tracking-wider uppercase hover:bg-[#2A2A2A] transition-colors"
              >
                Explore Shop
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-4 pb-5 border-b border-[#E5DFD5] last:border-b-0"
              >
                <div className="w-20 h-20 bg-[#F3EFE8] shrink-0 overflow-hidden border border-[#EAE4DA]">
                  <SafeImage
                    src={item.image}
                    alt={item.title}
                    fallbackLabel={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-medium text-[#111111] font-sans line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        Size {item.size} · {item.color}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.size, item.color)}
                      aria-label={`Remove ${item.title}`}
                      className="p-1 text-[#78716C] hover:text-red-700 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#DCD4C8] bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.size, item.color, -1)}
                        aria-label={`Decrease quantity of ${item.title}`}
                        className="w-7 h-7 flex items-center justify-center text-[#111111] hover:bg-[#F3EFE8]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.size, item.color, 1)}
                        aria-label={`Increase quantity of ${item.title}`}
                        className="w-7 h-7 flex items-center justify-center text-[#111111] hover:bg-[#F3EFE8]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-[#111111] tabular-nums">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Actions */}
        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E5DFD5] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#525252]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#111111]">
                  {formatPKR(cartTotals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#525252]">
                <span>Delivery</span>
                <span className="tabular-nums">
                  {cartTotals.shippingFee === 0 ? 'Complimentary' : formatPKR(cartTotals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#111111] pt-2 border-t border-[#F3EFE8]">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatPKR(cartTotals.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="w-full py-3 px-4 bg-[#111111] text-[#FAF8F5] text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#2A2A2A] transition-colors"
              >
                Proceed to Checkout
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    navigate('/cart');
                  }}
                  className="py-2.5 px-3 border border-[#DCD4C8] text-[#111111] text-xs font-medium hover:bg-[#F3EFE8] transition-colors"
                >
                  View Full Bag
                </button>
                <a
                  href={whatsappOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 border border-[#111111] text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#111111] hover:text-white transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Order WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
