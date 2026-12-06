import React, { useState } from 'react';
import { Clock, ExternalLink, MapPin, MessageCircle, Phone, Send, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../utils/commerce';

export const ContactPage: React.FC = () => {
  const { settings } = useStore();
  const contact = settings?.contact;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Sizing & Order Inquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const address =
    contact?.address ||
    'Karachi West, Sector 12/L, Sector 12 Orangi Town, Karachi, 75800, Pakistan.';
  const phoneDisplay = contact?.phone || '+92 321 7755506';
  const whatsappUrl = buildWhatsAppUrl(
    contact?.whatsappUrl || 'https://wa.me/923217755506',
    'Assalam-o-Alaikum SMART FASHION! I would like to speak with your Karachi store team.'
  );
  const mapsUrl = contact?.googleMapsUrl || 'https://maps.app.goo.gl/Bj23D4ppLpgiCeHf9';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Please check your message fields.' });
      } else {
        setStatusMsg({ type: 'ok', text: data.message });
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error. Please contact us via WhatsApp.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="border-b border-[#E5DFD5] pb-8 mb-10">
        <p className="text-xs uppercase tracking-[0.18em] text-[#8C7258]">Karachi Studio &amp; Concierge</p>
        <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold text-[#111111]">
          Contact &amp; Location
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#525252] max-w-2xl">
          Reach our Karachi West customer care desk for sizing assistance, custom dispatch inquiries, or store directions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Direct Business Info & Google Maps */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-[#EAE4DA] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-[#F3EFE8] pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#111111]">
                  {contact?.businessName || 'SMART FASHION'}
                </h2>
                <p className="text-xs text-[#78716C] mt-0.5">Online Clothing Store · Karachi, Pakistan</p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                <Star className="w-4 h-4 fill-[#8C7258] text-[#8C7258]" />
                <span>{contact?.googleRating || '5.0 Stars'}</span>
              </div>
            </div>

            <div className="space-y-4 text-sm text-[#262626]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#8C7258] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-[#111111]">Official Address</p>
                  <p className="text-[#525252] mt-0.5">{address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#8C7258] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-[#111111]">Direct Phone</p>
                  <a href="tel:+923217755506" className="text-[#525252] hover:text-[#111111] tabular-nums">
                    {phoneDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#8C7258] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-[#111111]">Concierge Hours</p>
                  <p className="text-[#525252] mt-0.5">
                    {contact?.hours || 'Monday – Saturday · 11:00 AM – 10:00 PM PKT'}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 flex flex-wrap gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#2A2A2A]"
              >
                <MessageCircle className="w-4 h-4 text-[#4ADE80]" />
                <span>Chat on WhatsApp</span>
              </a>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#F3EFE8]"
              >
                <MapPin className="w-4 h-4" />
                <span>Get Directions</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Google Maps Embed */}
          <div className="bg-white border border-[#EAE4DA] overflow-hidden">
            <div className="px-5 py-3 border-b border-[#F3EFE8] flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111111]">
                Karachi West · Sector 12/L Orangi Town
              </span>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8C7258] hover:underline inline-flex items-center gap-1"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="relative w-full h-72 bg-[#F3EFE8] overflow-hidden">
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F3EFE8] via-[#EAE4DA] to-[#DFD6C7]">
                <MapPin className="w-7 h-7 text-[#111111] mb-2" />
                <p className="font-display text-lg font-semibold text-[#111111]">
                  SMART FASHION · Karachi West
                </p>
                <p className="text-xs text-[#525252] mt-1 max-w-xs">{address}</p>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 px-4 py-2 bg-[#111111] text-[#FAF8F5] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <span>Open Pin on Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                title="SMART FASHION Karachi Location Map"
                src="https://www.google.com/maps?q=Sector+12+L+Orangi+Town+Karachi+75800+Pakistan&output=embed"
                className="relative z-10 w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>

        {/* Contact Inquiry Form */}
        <div className="lg:col-span-6 bg-white border border-[#EAE4DA] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#111111]">Send a Message</h2>
          <p className="text-xs text-[#78716C] mt-1 mb-6">
            Our team responds within a few hours during business days.
          </p>

          {statusMsg && (
            <div
              role="status"
              className={`mb-5 p-4 border text-xs ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ct-name" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Your Name *
                </label>
                <input
                  id="ct-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label htmlFor="ct-phone" className="block text-xs font-medium text-[#111111] mb-1.5">
                  Phone / WhatsApp
                </label>
                <input
                  id="ct-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 3xx xxxxxxx"
                  className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ct-email" className="block text-xs font-medium text-[#111111] mb-1.5">
                Email Address *
              </label>
              <input
                id="ct-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label htmlFor="ct-subject" className="block text-xs font-medium text-[#111111] mb-1.5">
                Subject
              </label>
              <input
                id="ct-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label htmlFor="ct-msg" className="block text-xs font-medium text-[#111111] mb-1.5">
                Message *
              </label>
              <textarea
                id="ct-msg"
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about the item, size, or order ID..."
                className="w-full px-3.5 py-2.5 border border-[#DCD4C8] text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full py-3.5 px-6 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#2A2A2A] disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? 'Sending...' : 'Send Inquiry'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
