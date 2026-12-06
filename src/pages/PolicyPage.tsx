import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface PolicyPageProps {
  type: 'privacy' | 'terms' | 'returns';
}

export const PolicyPage: React.FC<PolicyPageProps> = ({ type }) => {
  const { navigate } = useStore();

  const content = {
    privacy: {
      kicker: 'Data Protection',
      title: 'Privacy Policy',
      updated: 'Effective December 2026',
      sections: [
        {
          heading: '01. Information We Collect',
          body: 'When you place an order or create a client account with SMART FASHION, we collect only the details necessary to fulfill your delivery: your full name, mobile phone number, email address, and shipping destination within Pakistan.',
        },
        {
          heading: '02. How We Use Your Details',
          body: 'Your contact and address information is strictly used to process Cash on Delivery or Bank Transfer orders, share courier tracking updates, and assist you via our official WhatsApp concierge (+92 321 7755506). We never sell or rent customer data.',
        },
        {
          heading: '03. Account Security',
          body: 'Customer passwords are protected using salted cryptographic hashing on our server. You may update your saved delivery profile or contact our Karachi studio anytime to request account updates.',
        },
      ],
    },
    terms: {
      kicker: 'Store Guidelines',
      title: 'Terms & Conditions',
      updated: 'Effective December 2026',
      sections: [
        {
          heading: '01. Orders & Pricing',
          body: 'All garment prices are listed in Pakistani Rupees (PKR). Promotional codes apply only during active campaign windows. Orders are confirmed upon stock verification from our Karachi West studio.',
        },
        {
          heading: '02. Payment Methods',
          body: 'We accept Cash on Delivery (COD) nationwide across Pakistan as well as direct Bank Transfers. For Bank Transfer orders, dispatch begins immediately once payment confirmation is verified via WhatsApp.',
        },
        {
          heading: '03. Delivery Timelines',
          body: 'Orders within Karachi typically deliver within 24–48 hours. Nationwide deliveries across Lahore, Islamabad, Rawalpindi, and other cities arrive within 3–5 business days.',
        },
      ],
    },
    returns: {
      kicker: 'Client Assurance',
      title: 'Return & Exchange Policy',
      updated: 'Effective December 2026',
      sections: [
        {
          heading: '01. 7-Day Size & Style Exchange',
          body: 'If a garment does not fit as expected, SMART FASHION offers a 7-day exchange window from the date of delivery. Items must be unworn, unwashed, and include original tags and packaging.',
        },
        {
          heading: '02. Defective or Incorrect Items',
          body: 'In the rare case an item arrives damaged or differs from your order confirmation, contact us within 48 hours on WhatsApp (+92 321 7755506) with your Order ID for an immediate complimentary replacement.',
        },
        {
          heading: '03. Karachi Studio Drop-Off & Pickup',
          body: 'Exchanges may be coordinated through doorstep courier pickup or directly at our studio in Karachi West, Sector 12/L, Sector 12 Orangi Town, Karachi, 75800.',
        },
      ],
    },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-[#525252] hover:text-[#111111] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return Home</span>
      </button>

      <div className="bg-white border border-[#EAE4DA] p-8 sm:p-10 space-y-8">
        <div className="border-b border-[#F3EFE8] pb-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">{content.kicker}</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#111111]">
            {content.title}
          </h1>
          <p className="mt-2 text-xs text-[#78716C]">{content.updated} · SMART FASHION Karachi</p>
        </div>

        <div className="space-y-6">
          {content.sections.map((sec, idx) => (
            <section key={idx} className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[#111111]">{sec.heading}</h2>
              <p className="text-sm text-[#525252] leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
