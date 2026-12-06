import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';

type ShowcaseTab = 'new' | 'trending' | 'best' | 'sale';

export const HomePage: React.FC = () => {
  const { settings, categories, products, reviews, navigate, setPromoCode, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('new');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);
  const [newsletterMsg, setNewsletterMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const hero = settings?.hero;
  const promo = settings?.promoBanner;
  const contact = settings?.contact;

  const showcasedProducts = useMemo(() => {
    let list = products;
    if (activeTab === 'new') {
      list = products.filter((p) => p.isNewArrival);
    } else if (activeTab === 'trending') {
      list = products.filter((p) => p.isTrending);
    } else if (activeTab === 'best') {
      list = products.filter((p) => p.isBestSeller);
    } else if (activeTab === 'sale') {
      list = products.filter((p) => p.discountedPrice !== null && p.discountedPrice < p.originalPrice);
    }
    return (list.length > 0 ? list : products).slice(0, 6);
  }, [products, activeTab]);

  const handleApplyPromo = (code: string) => {
    setPromoCode(code);
    setCopiedCode(true);
    showToast(`Promo code ${code} applied to your shopping bag.`);
    window.setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNewsletter(true);
    setNewsletterMsg(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNewsletterMsg(data.error || 'Could not subscribe.');
      } else {
        setNewsletterMsg(data.message || 'Subscribed successfully.');
        setNewsletterEmail('');
      }
    } catch {
      setNewsletterMsg('Network error. Please try again.');
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  return (
    <div>
      {/* 1. Editorial Hero Campaign */}
      <section className="relative bg-[#111111] text-[#FAF8F5] overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[540px] lg:min-h-[640px]">
          <div className="lg:col-span-5 flex flex-col justify-center px-6 sm:px-10 lg:px-12 py-14 lg:py-20 z-10 bg-[#111111]">
            <p className="text-xs uppercase tracking-[0.22em] text-[#D6C7B2] mb-4">
              {hero?.kicker || 'Karachi Flagship · Seasonal Edit'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
              {hero?.headline || 'STYLE THAT DEFINES YOU.'}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#D6D0C4] leading-relaxed max-w-md">
              {hero?.subtitle || 'Discover Your Style. Express Your Confidence.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-7 py-3.5 bg-[#FAF8F5] text-[#111111] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#E6D9C6] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>{hero?.ctaText || 'Shop Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('featured-collections');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-3.5 border border-[#404040] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] hover:border-[#FAF8F5] transition-colors whitespace-nowrap shrink-0"
              >
                {hero?.secondaryCtaText || 'View Collections'}
              </button>
            </div>

            <div className="mt-10 pt-6 border-t border-[#262626] flex items-center gap-6 text-xs text-[#A8A29E]">
              <span className="inline-flex items-center gap-1.5 text-[#E6D9C6]">
                <Star className="w-3.5 h-3.5 fill-[#E6D9C6]" />
                <span>{contact?.googleRating || '5.0 Stars'} Google Rating</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Karachi &amp; Nationwide COD</span>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-full bg-[#1C1917]">
            <SafeImage
              src={hero?.image || '/src/assets/images/hero_smart_fashion_1796587634804.jpg'}
              alt="SMART FASHION Editorial Lookbook"
              eager
              className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#111111] to-transparent pointer-events-none" />
          </div>
        </div>
      </section>

      {/* 2. Featured Collections */}
      <section id="featured-collections" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Curated Departments</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
              Featured Collections
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] border-b border-[#111111] pb-1 hover:text-[#8C7258] hover:border-[#8C7258] transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            Browse All Apparel
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <a
              key={cat.id}
              href={`/${cat.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(['men', 'women', 'kids', 'accessories'].includes(cat.slug) ? `/${cat.slug}` : `/shop?category=${cat.slug}`);
              }}
              className="group relative bg-white border border-[#EAE4DA] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EFE8]">
                <SafeImage
                  src={cat.image}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#111111] group-hover:text-[#8C7258] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#525252] leading-relaxed line-clamp-2">
                    {cat.description}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#111111]">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 3. New Arrivals / Trending / Best Sellers / Special Offers */}
      <section className="bg-white border-y border-[#EAE4DA] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Seasonal Wardrobe</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
                The Atelier Selection
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3EFE8] border border-[#E5DFD5] self-start">
              {(
                [
                  { id: 'new', label: 'New Arrivals' },
                  { id: 'trending', label: 'Trending' },
                  { id: 'best', label: 'Best Sellers' },
                  { id: 'sale', label: 'Special Offers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-[#111111] text-[#FAF8F5]'
                      : 'text-[#525252] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {showcasedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-12 text-center">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-8 py-3.5 border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#111111] hover:text-[#FAF8F5] transition-colors"
            >
              Shop Full Collection
            </button>
          </div>
        </div>
      </section>

      {/* 4. Special Promotional Banner */}
      {promo?.active && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 bg-[#F3EFE8] border border-[#E5DFD5] items-stretch overflow-hidden">
            <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[380px]">
              <SafeImage
                src={promo.image || '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg'}
                alt={promo.title}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            </div>
            <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
              <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Special Privilege</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111] [text-wrap:balance]">
                {promo.title}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#525252] leading-relaxed max-w-md">
                {promo.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleApplyPromo(promo.code)}
                  className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#2A2A2A] transition-colors"
                >
                  {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span className="font-mono">{promo.code}</span>
                  <span>· Apply {promo.discountPercent}% Off</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/shop?sale=true')}
                  className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] border-b border-[#111111] pb-1 hover:text-[#8C7258]"
                >
                  View Sale Pieces
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 5. Verified Client Reviews & Google 5.0 Proof */}
      <section className="bg-white border-t border-[#EAE4DA] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Client Impressions</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
                Worn Across Karachi &amp; Beyond
              </h2>
            </div>
            <div className="flex items-center gap-2 text-sm text-[#111111]">
              <div className="flex items-center gap-0.5 text-[#8C7258]" aria-label="5 out of 5 stars">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="w-4 h-4 fill-[#8C7258]" />
                ))}
              </div>
              <span className="font-semibold tabular-nums">{contact?.googleRating || '5.0 Stars'}</span>
              <span className="text-[#78716C]">· Google Reviews</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {reviews.slice(0, 3).map((rev) => (
              <blockquote
                key={rev.id}
                className="p-7 bg-[#FAF8F5] border border-[#EAE4DA] flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#8C7258] mb-4">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#8C7258]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#262626] leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                </div>
                <footer className="pt-4 border-t border-[#E5DFD5] text-xs">
                  <p className="font-semibold text-[#111111]">{rev.customerName}</p>
                  <p className="text-[#78716C] mt-0.5">
                    {rev.location}
                    {rev.productTitle ? ` · ${rev.productTitle}` : ''}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Newsletter Subscription */}
      <section className="bg-[#F3EFE8] border-t border-[#E5DFD5] py-16">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Private Dispatch</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#111111]">
            Receive Seasonal Lookbooks First
          </h2>
          <p className="mt-3 text-sm text-[#525252]">
            Early access to limited Karachi atelier drops, private capsule releases, and seasonal privileges.
          </p>

          <form onSubmit={handleNewsletterSubmit} className="mt-7 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address for newsletter
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-3 bg-white border border-[#DCD4C8] text-sm text-[#111111] placeholder:text-[#78716C] focus:outline-none focus:border-[#111111]"
            />
            <button
              type="submit"
              disabled={submittingNewsletter}
              className="px-6 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#2A2A2A] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submittingNewsletter ? 'Joining...' : 'Subscribe'}
            </button>
          </form>

          {newsletterMsg && (
            <p className="mt-3 text-xs font-medium text-[#111111]" role="status">
              {newsletterMsg}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
