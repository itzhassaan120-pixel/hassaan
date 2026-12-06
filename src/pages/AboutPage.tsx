import React from 'react';
import { ArrowRight, MapPin, MessageCircle, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';

export const AboutPage: React.FC = () => {
  const { settings, navigate } = useStore();
  const about = settings?.about;
  const contact = settings?.contact;

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Our Story · Karachi</p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#111111] leading-tight [text-wrap:balance]">
              {about?.headline || 'Crafted for Modern Karachi. Tailored for Confidence.'}
            </h1>
            <p className="text-base text-[#262626] leading-relaxed">
              {about?.lead}
            </p>
            <p className="text-sm text-[#525252] leading-relaxed">
              {about?.story}
            </p>

            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#2A2A2A]"
              >
                <span>Explore Apparel</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-6 py-3 border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#F3EFE8]"
              >
                Visit Karachi Studio
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 aspect-[4/3] bg-[#F3EFE8] border border-[#EAE4DA] overflow-hidden">
            <SafeImage
              src={about?.image || '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg'}
              alt="SMART FASHION Tailoring Studio"
              eager
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-white border-y border-[#EAE4DA] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {(about?.pillars || []).map((pillar, idx) => (
              <div key={idx} className="p-6 bg-[#FAF8F5] border border-[#EAE4DA] space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#111111]">{pillar.title}</h2>
                <p className="text-sm text-[#525252] leading-relaxed">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C7258]">
          <Star className="w-4 h-4 fill-[#8C7258]" />
          <span>{contact?.googleRating || '5.0 Stars'} Verified Local Store</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#111111]">
          Rooted in Karachi West, Delivering Nationwide
        </h2>
        <p className="text-sm text-[#525252] flex items-center justify-center gap-2">
          <MapPin className="w-4 h-4 text-[#8C7258] shrink-0" />
          <span>
            {contact?.address ||
              'Karachi West, Sector 12/L, Sector 12 Orangi Town, Karachi, 75800, Pakistan.'}
          </span>
        </p>
        <div className="pt-3 flex justify-center gap-3">
          <a
            href={contact?.whatsappUrl || 'https://wa.me/923217755506'}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2"
          >
            <MessageCircle className="w-4 h-4 text-[#4ADE80]" />
            <span>WhatsApp +92 321 7755506</span>
          </a>
        </div>
      </section>
    </div>
  );
};
