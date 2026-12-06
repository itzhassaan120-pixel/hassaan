import React, { useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import type { Category } from '../../utils/commerce';
import type { Review, SiteSettings } from '../../types';

interface AdminCmsPanelProps {
  settings: SiteSettings;
  categories: Category[];
  reviews: Review[];
  adminToken: string;
  onRefresh: () => Promise<void>;
  showToast: (msg: string) => void;
}

export const AdminCmsPanel: React.FC<AdminCmsPanelProps> = ({
  settings,
  categories,
  reviews,
  adminToken,
  onRefresh,
  showToast,
}) => {
  const [draft, setDraft] = useState<SiteSettings>(() => structuredClone(settings));
  const [saving, setSaving] = useState(false);

  // New Category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatImg, setNewCatImg] = useState('/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg');

  // New Review form
  const [revName, setRevName] = useState('');
  const [revLoc, setRevLoc] = useState('Karachi');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revProduct, setRevProduct] = useState('');

  const uploadImage = async (file: File): Promise<string | null> => {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/admin/uploads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ dataUrl, filename: file.name }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url;
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        await onRefresh();
        showToast('Website settings & banners updated live.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: newCatName, description: newCatDesc, image: newCatImg }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not create category.');
      return;
    }
    setNewCatName('');
    setNewCatDesc('');
    await onRefresh();
    showToast(`Category "${data.category.name}" created.`);
  };

  const handleDeleteCategory = async (id: string) => {
    await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await onRefresh();
    showToast('Category removed.');
  };

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    const res = await fetch('/api/admin/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerName: revName,
        location: revLoc,
        rating: revRating,
        comment: revComment,
        productTitle: revProduct,
      }),
    });
    if (res.ok) {
      setRevName('');
      setRevComment('');
      setRevProduct('');
      await onRefresh();
      showToast('Customer review published.');
    }
  };

  const handleDeleteReview = async (id: string) => {
    await fetch(`/api/admin/reviews/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await onRefresh();
    showToast('Review deleted.');
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Announcement & Hero */}
        <div className="bg-white border border-[#EAE4DA] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#F3EFE8] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#111111]">
              Homepage Hero &amp; Announcement Bar
            </h2>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Live Site'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#111111] mb-1">
                Announcement Bar Text
              </label>
              <input
                type="text"
                value={draft.announcement.text}
                onChange={(e) =>
                  setDraft({ ...draft, announcement: { ...draft.announcement, text: e.target.value } })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Hero Headline</label>
              <input
                type="text"
                value={draft.hero.headline}
                onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, headline: e.target.value } })}
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Hero Subtitle</label>
              <input
                type="text"
                value={draft.hero.subtitle}
                onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, subtitle: e.target.value } })}
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Hero CTA Button</label>
              <input
                type="text"
                value={draft.hero.ctaText}
                onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, ctaText: e.target.value } })}
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Hero Image URL</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draft.hero.image}
                  onChange={(e) => setDraft({ ...draft, hero: { ...draft.hero, image: e.target.value } })}
                  className="flex-1 px-3 py-2 border border-[#DCD4C8] text-xs"
                />
                <label className="px-3 py-2 bg-[#F3EFE8] border border-[#DCD4C8] text-xs cursor-pointer inline-flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadImage(f);
                      if (url) setDraft({ ...draft, hero: { ...draft.hero, image: url } });
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Promotional Offer */}
        <div className="bg-white border border-[#EAE4DA] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#111111] border-b border-[#F3EFE8] pb-3">
            Promotional Offer &amp; Discount Code
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Offer Title</label>
              <input
                type="text"
                value={draft.promoBanner.title}
                onChange={(e) =>
                  setDraft({ ...draft, promoBanner: { ...draft.promoBanner, title: e.target.value } })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Promo Code</label>
              <input
                type="text"
                value={draft.promoBanner.code}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    promoBanner: { ...draft.promoBanner, code: e.target.value.toUpperCase() },
                  })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Discount %</label>
              <input
                type="number"
                min={0}
                max={90}
                value={draft.promoBanner.discountPercent}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    promoBanner: { ...draft.promoBanner, discountPercent: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm tabular-nums"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#111111] mb-1">Offer Subtitle</label>
              <input
                type="text"
                value={draft.promoBanner.subtitle}
                onChange={(e) =>
                  setDraft({ ...draft, promoBanner: { ...draft.promoBanner, subtitle: e.target.value } })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.promoBanner.active}
                  onChange={(e) =>
                    setDraft({ ...draft, promoBanner: { ...draft.promoBanner, active: e.target.checked } })
                  }
                  className="accent-[#111111]"
                />
                <span>Show Promotional Banner</span>
              </label>
            </div>
          </div>
        </div>

        {/* Shipping, Bank Transfer & Contact */}
        <div className="bg-white border border-[#EAE4DA] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#111111] border-b border-[#F3EFE8] pb-3">
            Shipping, Payment &amp; Store Contact
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Flat Shipping Rate (PKR)</label>
              <input
                type="number"
                min={0}
                value={draft.shipping.flatRate}
                onChange={(e) =>
                  setDraft({ ...draft, shipping: { ...draft.shipping, flatRate: Number(e.target.value) } })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">
                Free Shipping Threshold (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={draft.shipping.freeShippingThreshold}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    shipping: { ...draft.shipping, freeShippingThreshold: Number(e.target.value) },
                  })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Bank Name</label>
              <input
                type="text"
                value={draft.shipping.bankName}
                onChange={(e) =>
                  setDraft({ ...draft, shipping: { ...draft.shipping, bankName: e.target.value } })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111111] mb-1">Bank IBAN</label>
              <input
                type="text"
                value={draft.shipping.bankIban}
                onChange={(e) =>
                  setDraft({ ...draft, shipping: { ...draft.shipping, bankIban: e.target.value } })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm font-mono"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#111111] mb-1">Store Address</label>
              <input
                type="text"
                value={draft.contact.address}
                onChange={(e) =>
                  setDraft({ ...draft, contact: { ...draft.contact, address: e.target.value } })
                }
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#111111] mb-1">About Us Headline</label>
              <input
                type="text"
                value={draft.about.headline}
                onChange={(e) => setDraft({ ...draft, about: { ...draft.about, headline: e.target.value } })}
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#111111] mb-1">About Us Story</label>
              <textarea
                rows={3}
                value={draft.about.story}
                onChange={(e) => setDraft({ ...draft, about: { ...draft.about, story: e.target.value } })}
                className="w-full px-3 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-wider"
            >
              {saving ? 'Saving...' : 'Publish Website Changes'}
            </button>
          </div>
        </div>
      </form>

      {/* Categories Management */}
      <div className="bg-white border border-[#EAE4DA] p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-[#111111]">Categories</h2>
        <div className="divide-y divide-[#F3EFE8] border border-[#F3EFE8]">
          {categories.map((cat) => (
            <div key={cat.id} className="p-3.5 flex items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-medium text-[#111111]">{cat.name}</p>
                <p className="text-xs text-[#78716C]">/{cat.slug} · {cat.description}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteCategory(cat.id)}
                aria-label={`Delete category ${cat.name}`}
                className="p-2 text-[#78716C] hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateCategory} className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
          <input
            type="text"
            required
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name"
            className="px-3 py-2 border border-[#DCD4C8] text-xs"
          />
          <input
            type="text"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
            placeholder="Short description"
            className="px-3 py-2 border border-[#DCD4C8] text-xs"
          />
          <input
            type="text"
            value={newCatImg}
            onChange={(e) => setNewCatImg(e.target.value)}
            placeholder="Image URL"
            className="px-3 py-2 border border-[#DCD4C8] text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#111111] text-[#FAF8F5] text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Category</span>
          </button>
        </form>
      </div>

      {/* Customer Reviews Management */}
      <div className="bg-white border border-[#EAE4DA] p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-[#111111]">Customer Reviews</h2>
        <div className="divide-y divide-[#F3EFE8] border border-[#F3EFE8]">
          {reviews.map((r) => (
            <div key={r.id} className="p-3.5 flex items-start justify-between gap-4 text-xs">
              <div>
                <p className="font-semibold text-[#111111]">
                  {r.customerName} · {r.location} ({r.rating}/5)
                </p>
                <p className="text-[#525252] mt-1">{r.comment}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteReview(r.id)}
                aria-label={`Delete review by ${r.customerName}`}
                className="p-1.5 text-[#78716C] hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateReview} className="grid grid-cols-1 md:grid-cols-5 gap-3 pt-2">
          <input
            type="text"
            required
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            placeholder="Customer name"
            className="px-3 py-2 border border-[#DCD4C8] text-xs"
          />
          <input
            type="text"
            value={revLoc}
            onChange={(e) => setRevLoc(e.target.value)}
            placeholder="Location (e.g. Clifton)"
            className="px-3 py-2 border border-[#DCD4C8] text-xs"
          />
          <input
            type="text"
            value={revProduct}
            onChange={(e) => setRevProduct(e.target.value)}
            placeholder="Product name"
            className="px-3 py-2 border border-[#DCD4C8] text-xs"
          />
          <input
            type="text"
            required
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="Review text"
            className="px-3 py-2 border border-[#DCD4C8] text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#111111] text-[#FAF8F5] text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Review</span>
          </button>
        </form>
      </div>
    </div>
  );
};
