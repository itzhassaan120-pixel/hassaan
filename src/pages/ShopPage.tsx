import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { getEffectivePrice } from '../utils/commerce';

interface ShopPageProps {
  initialCategory?: string;
}

export const ShopPage: React.FC<ShopPageProps> = ({ initialCategory = 'all' }) => {
  const { products, categories, route } = useStore();

  const urlParams = useMemo(() => {
    const queryPart = route.includes('?') ? route.split('?')[1] : window.location.search.replace(/^\?/, '');
    return new URLSearchParams(queryPart);
  }, [route]);

  const [selectedCategory, setSelectedCategory] = useState<string>(
    urlParams.get('category') || initialCategory || 'all'
  );
  const [searchTerm, setSearchTerm] = useState<string>(urlParams.get('search') || '');
  const [onlySale, setOnlySale] = useState<boolean>(urlParams.get('sale') === 'true');
  const [maxPrice, setMaxPrice] = useState<number>(20000);
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price_asc' | 'price_desc'>('featured');

  useEffect(() => {
    const catParam = urlParams.get('category');
    const searchParam = urlParams.get('search');
    const saleParam = urlParams.get('sale');
    if (catParam) setSelectedCategory(catParam);
    else setSelectedCategory(initialCategory || 'all');
    if (searchParam !== null) setSearchTerm(searchParam);
    if (saleParam === 'true') setOnlySale(true);
  }, [initialCategory, urlParams]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const pageTitle = activeCategoryObj ? activeCategoryObj.name : 'All Collections';
  const pageSubtitle =
    activeCategoryObj?.description ||
    'Refined contemporary essentials crafted in breathable natural fabrics for Karachi and beyond.';

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (onlySale && (p.discountedPrice === null || p.discountedPrice >= p.originalPrice)) return false;
      const effective = getEffectivePrice(p.originalPrice, p.discountedPrice);
      if (effective > maxPrice) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !(p.categoryName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    list = [...list];
    if (sortBy === 'price_asc') {
      list.sort((a, b) => getEffectivePrice(a.originalPrice, a.discountedPrice) - getEffectivePrice(b.originalPrice, b.discountedPrice));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => getEffectivePrice(b.originalPrice, b.discountedPrice) - getEffectivePrice(a.originalPrice, a.discountedPrice));
    } else if (sortBy === 'newest') {
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } else {
      list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.rating - a.rating);
    }
    return list;
  }, [products, selectedCategory, onlySale, maxPrice, searchTerm, sortBy]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchTerm('');
    setOnlySale(false);
    setMaxPrice(20000);
    setSortBy('featured');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      {/* Page Header */}
      <div className="border-b border-[#E5DFD5] pb-8">
        <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">SMART FASHION Catalog</p>
        <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold text-[#111111]">
          {pageTitle}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#525252] max-w-2xl">{pageSubtitle}</p>
      </div>

      {/* Filters & Controls */}
      <div className="py-6 border-b border-[#E5DFD5] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
                  : 'bg-white text-[#525252] border-[#DCD4C8] hover:border-[#111111]'
              }`}
            >
              All ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.slug
                    ? 'bg-[#111111] text-[#FAF8F5] border-[#111111]'
                    : 'bg-white text-[#525252] border-[#DCD4C8] hover:border-[#111111]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Search + Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
              <label htmlFor="shop-search" className="sr-only">
                Search products
              </label>
              <input
                id="shop-search"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search collection..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-[#DCD4C8] text-xs text-[#111111] placeholder:text-[#78716C] focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="shop-sort" className="text-xs text-[#78716C] whitespace-nowrap">
                Sort:
              </label>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 bg-white border border-[#DCD4C8] text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Price Ceiling & Sale Filter */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-[#525252]">
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={onlySale}
                onChange={(e) => setOnlySale(e.target.checked)}
                className="accent-[#111111]"
              />
              <span>Special Offers Only</span>
            </label>

            <div className="flex items-center gap-3">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#78716C]" />
              <label htmlFor="price-range" className="whitespace-nowrap tabular-nums">
                Max Price: <strong className="text-[#111111]">PKR {maxPrice.toLocaleString('en-US')}</strong>
              </label>
              <input
                id="price-range"
                type="range"
                min={2000}
                max={20000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-32 accent-[#111111]"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              Showing <strong className="text-[#111111]">{filteredProducts.length}</strong> pieces
            </span>
            {(selectedCategory !== 'all' || searchTerm || onlySale || maxPrice < 20000) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[#111111] underline underline-offset-4 hover:text-[#8C7258]"
              >
                <X className="w-3 h-3" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#EAE4DA] mt-8 p-8">
          <p className="font-display text-2xl text-[#111111]">No matching pieces found</p>
          <p className="text-sm text-[#78716C] mt-2">
            Try clearing your filters or searching another garment style.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 px-6 py-2.5 bg-[#111111] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
