import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Heart, MessageCircle, Minus, Plus, ShieldCheck, Star, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../utils/commerce';
import {
  buildProductInquiryMessage,
  buildWhatsAppUrl,
  formatPKR,
  getDiscountPercent,
  getEffectivePrice,
} from '../utils/commerce';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

interface ProductDetailPageProps {
  slug: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ slug }) => {
  const { products, navigate, addToCart, wishlist, toggleWishlist, settings } = useStore();
  const [product, setProduct] = useState<Product | null>(() => products.find((p) => p.slug === slug) || null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(!product);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Not found'))))
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setRelated(data.related || []);
        setActiveImgIdx(0);
        setSelectedSize(data.product.sizes?.[0] || 'Standard');
        setSelectedColor(data.product.colors?.[0] || 'Default');
        setQuantity(1);
      })
      .catch(() => {
        if (!active) return;
        const local = products.find((p) => p.slug === slug);
        setProduct(local || null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, products]);

  if (loading && !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#EAE4DA]" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-4 w-32 bg-[#EAE4DA]" />
            <div className="h-10 w-3/4 bg-[#EAE4DA]" />
            <div className="h-6 w-40 bg-[#EAE4DA]" />
            <div className="h-24 w-full bg-[#EAE4DA]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-[#111111]">Piece Not Found</h1>
        <p className="mt-3 text-sm text-[#525252]">
          The requested garment may have been archived or updated in our catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em]"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const effectivePrice = getEffectivePrice(product.originalPrice, product.discountedPrice);
  const discountPct = getDiscountPercent(product.originalPrice, product.discountedPrice);
  const isSaved = wishlist.includes(product.id);
  const whatsappHref = buildWhatsAppUrl(
    settings?.contact.whatsappUrl || 'https://wa.me/923217755506',
    buildProductInquiryMessage(product)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#525252] hover:text-[#111111] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Collection</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Sticky Image Gallery */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div className="aspect-[4/3] w-full bg-[#F3EFE8] border border-[#EAE4DA] overflow-hidden">
            <SafeImage
              src={product.images[activeImgIdx] || product.images[0]}
              alt={product.title}
              eager
              fallbackLabel={product.title}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  aria-label={`View image ${idx + 1} of ${product.title}`}
                  className={`aspect-[4/3] overflow-hidden border transition-all ${
                    activeImgIdx === idx ? 'border-[#111111] ring-1 ring-[#111111]' : 'border-[#EAE4DA] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.title} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6 bg-white border border-[#EAE4DA] p-6 sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.16em] text-[#78716C]">
              <span>
                {product.categoryName || product.categorySlug}
                {product.badge ? ` · ${product.badge}` : ''}
              </span>
              <span className="inline-flex items-center gap-1 text-[#111111] font-medium normal-case tracking-normal tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#8C7258] text-[#8C7258]" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-semibold text-[#111111] leading-tight">
              {product.title}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#111111]">{formatPKR(effectivePrice)}</span>
              {discountPct > 0 && (
                <>
                  <span className="text-base text-[#78716C] line-through">{formatPKR(product.originalPrice)}</span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#8C7258]">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm text-[#525252] leading-relaxed border-t border-[#F3EFE8] pt-5">
            {product.description}
          </p>

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold uppercase tracking-[0.12em] text-[#111111]">Select Size</span>
              <span className="text-[#78716C]">{selectedSize}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] px-3.5 py-2 text-xs font-medium border transition-colors ${
                    selectedSize === size
                      ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
                      : 'bg-[#FAF8F5] text-[#111111] border-[#DCD4C8] hover:border-[#111111]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Color Selector */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2.5">
              <span className="font-semibold uppercase tracking-[0.12em] text-[#111111]">Color</span>
              <span className="text-[#78716C]">{selectedColor}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`px-3.5 py-2 text-xs font-medium border transition-colors ${
                    selectedColor === color
                      ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
                      : 'bg-[#FAF8F5] text-[#111111] border-[#DCD4C8] hover:border-[#111111]'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Availability */}
          <div className="flex items-center justify-between pt-2">
            <div className="inline-flex items-center border border-[#DCD4C8]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-10 flex items-center justify-center hover:bg-[#F3EFE8]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-10 flex items-center justify-center hover:bg-[#F3EFE8]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="text-xs font-medium tabular-nums">
              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-800">
                  <Check className="w-3.5 h-3.5" />
                  In Stock ({product.stock} available)
                </span>
              ) : (
                <span className="text-red-700">Currently Out of Stock</span>
              )}
            </span>
          </div>

          {/* Primary Purchase Actions */}
          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addToCart(product, selectedSize, selectedColor, quantity)}
              className="w-full py-3.5 px-6 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#2A2A2A] transition-colors disabled:opacity-50"
            >
              {product.stock > 0 ? 'Add to Shopping Bag' : 'Out of Stock'}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="py-3 px-4 border border-[#DCD4C8] text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-2 hover:border-[#111111] transition-colors"
              >
                <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                <span>{isSaved ? 'Saved' : 'Wishlist'}</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-4 border border-[#111111] text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-[#111111] hover:text-white transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Inquire WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Delivery & Exchange Guarantees */}
          <div className="pt-5 border-t border-[#F3EFE8] space-y-2.5 text-xs text-[#525252]">
            <p className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#8C7258] shrink-0" />
              <span>Cash on Delivery &amp; Bank Transfer across Karachi and all of Pakistan</span>
            </p>
            <p className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#8C7258] shrink-0" />
              <span>7-Day Hassle-Free Size Exchange from our Karachi West studio</span>
            </p>
          </div>
        </div>
      </div>

      {/* Related Pieces */}
      {related.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#E5DFD5]">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] mb-8">
            You May Also Pair With
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
