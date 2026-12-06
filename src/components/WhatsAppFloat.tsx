import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../utils/commerce';

export const WhatsAppFloat: React.FC = () => {
  const { settings, route } = useStore();
  if (route.startsWith('/admin')) return null;

  const baseUrl = settings?.contact.whatsappUrl || 'https://wa.me/923217755506';
  const href = buildWhatsAppUrl(
    baseUrl,
    'Assalam-o-Alaikum SMART FASHION! I have a question about your clothing collection.'
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with SMART FASHION on WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#111111] text-[#FAF8F5] shadow-lg border border-[#2E2E2E] hover:bg-[#1E3A2F] transition-all duration-200 text-xs font-medium whitespace-nowrap"
    >
      <MessageCircle className="w-4 h-4 text-[#4ADE80]" strokeWidth={2} />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
};
