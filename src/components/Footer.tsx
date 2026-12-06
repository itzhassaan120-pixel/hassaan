import React from 'react';
import { MapPin, MessageCircle, Phone, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SmartFashionLogo } from './SmartFashionLogo';

export const Footer: React.FC = () => {
  const { navigate, settings } = useStore();
  const contact = settings?.contact;

  const navLink = (label: string, path: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        navigate(path);
      }}
      className="text-sm text-[#D6D0C4] hover:text-white transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="bg-[#111111] text-[#FAF8F5] border-t border-[#262626]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand */}
          <div className="space-y-4">
            <SmartFashionLogo variant="light" showTagline />
            <p className="text-sm text-[#A8A29E] leading-relaxed max-w-xs">
              Online Clothing Store in Karachi crafting modern monochrome &amp; warm neutral apparel for Men, Women, and Kids.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-[#E6D9C6] pt-1">
              <Star className="w-3.5 h-3.5 fill-[#E6D9C6]" />
              <span>{contact?.googleRating || '5.0 Stars'} Verified on Google</span>
            </div>
          </div>

          {/* Collections */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#A8A29E] mb-4">
              Collections
            </h3>
            <ul className="space-y-2.5">
              <li>{navLink('All Apparel', '/shop')}</li>
              <li>{navLink("Men's Fashion", '/men')}</li>
              <li>{navLink("Women's Fashion", '/women')}</li>
              <li>{navLink("Kids' Fashion", '/kids')}</li>
              <li>{navLink('Accessories', '/accessories')}</li>
            </ul>
          </div>

          {/* Client Concierge */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#A8A29E] mb-4">
              Client Care
            </h3>
            <ul className="space-y-2.5">
              <li>{navLink('Track Your Order', '/track-order')}</li>
              <li>{navLink('My Account & Wishlist', '/account')}</li>
              <li>{navLink('About SMART FASHION', '/about')}</li>
              <li>{navLink('Contact & Directions', '/contact')}</li>
              <li>{navLink('Return & Exchange Policy', '/return-policy')}</li>
              <li>{navLink('Privacy Policy', '/privacy-policy')}</li>
              <li>{navLink('Terms & Conditions', '/terms')}</li>
            </ul>
          </div>

          {/* Flagship Location */}
          <div className="space-y-3">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#A8A29E] mb-4">
              Karachi Studio
            </h3>
            <p className="text-sm text-[#D6D0C4] leading-relaxed flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#D6C7B2] shrink-0 mt-0.5" />
              <span>
                {contact?.address ||
                  'Karachi West, Sector 12/L, Sector 12 Orangi Town, Karachi, 75800, Pakistan.'}
              </span>
            </p>
            <p className="text-sm text-[#D6D0C4] flex items-center gap-2 tabular-nums">
              <Phone className="w-4 h-4 text-[#D6C7B2] shrink-0" />
              <a href="tel:+923217755506" className="hover:text-white transition-colors">
                {contact?.phone || '+92 321 7755506'}
              </a>
            </p>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <a
                href={contact?.whatsappUrl || 'https://wa.me/923217755506'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAF8F5] text-[#111111] text-xs font-medium hover:bg-[#E6D9C6] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Concierge</span>
              </a>
              <a
                href={contact?.googleMapsUrl || 'https://maps.app.goo.gl/Bj23D4ppLpgiCeHf9'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#404040] text-[#FAF8F5] text-xs font-medium hover:border-white transition-colors"
              >
                <span>Get Directions</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#262626] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A8A29E]">
          <p>© {new Date().getFullYear()} SMART FASHION Karachi. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="text-[#A8A29E] hover:text-white transition-colors"
            >
              Admin Portal
            </button>
            <span>Cash on Delivery &amp; Bank Transfer across Pakistan</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
