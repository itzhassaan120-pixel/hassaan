import React from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../utils/commerce';
import { formatPKR, getDiscountPercent, getEffectivePrice } from '../utils/commerce';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, addToCart, wishlist, toggleWishlist } = useStore();
  const effectivePrice = getEffectivePrice(product.originalPrice, product.discountedPrice);
  const discountPct = getDiscountPercent(product.originalPrice, product.discountedPrice);
  const isSaved = wishlist.includes(product.id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col bg-white border border-[#EAE4DA] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EFE8]">
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="block w-full h-full"
          aria-label={`View ${product.title}`}
        >
          <SafeImage
            src={product.images[0]}
            alt={product.title}
            fallbackLabel={product.title}
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </a>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center rounded-full bg-white/90 backdrop-blur-xs text-[#111111] hover:bg-[#111111] hover:text-white transition-colors shadow-xs"
        >
          <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} strokeWidth={1.75} />
        </button>

        {!outOfStock && (
          <button
            type="button"
            onClick={() => addToCart(product, product.sizes[0] || 'Standard', product.colors[0] || 'Default', 1)}
            aria-label={`Quick add ${product.title} to bag`}
            className="
              absolute bottom-3 left-3 right-3 py-2.5 px-4
              bg-[#111111]/92 backdrop-blur-xs text-[#FAF8F5] text-xs font-medium tracking-wide
              inline-flex items-center justify-center gap-2
              opacity-100 md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0
              focus-visible:opacity-100 focus-visible:translate-y-0
              transition-all duration-200 hover:bg-[#111111]
            "
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Quick Add</span>
          </button>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#78716C]">
            <span>{product.categoryName || product.categorySlug}</span>
            {product.badge && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#8C7258] font-medium">{product.badge}</span>
              </>
            )}
            {outOfStock && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-red-700 font-medium">Sold Out</span>
              </>
            )}
          </div>

          <h3 className="mt-1.5 text-[15px] font-semibold text-[#111111] leading-snug line-clamp-2 font-sans">
            <a
              href={`/product/${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/product/${product.slug}`);
              }}
              className="hover:text-[#8C7258] transition-colors"
            >
              {product.title}
            </a>
          </h3>
        </div>

        <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-[#F3EFE8]">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-sm font-semibold text-[#111111]">{formatPKR(effectivePrice)}</span>
            {discountPct > 0 && (
              <span className="text-xs text-[#78716C] line-through">{formatPKR(product.originalPrice)}</span>
            )}
          </div>
          {discountPct > 0 && (
            <span className="text-[11px] font-medium text-[#8C7258] tabular-nums">Save {discountPct}%</span>
          )}
        </div>
      </div>
    </article>
  );
};
