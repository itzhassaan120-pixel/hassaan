import React, { useState } from 'react';
import { ImagePlus, Trash2, Upload, X } from 'lucide-react';
import type { Category, Product } from '../../utils/commerce';
import { SafeImage } from '../SafeImage';

interface AdminProductModalProps {
  product: Product | null;
  categories: Category[];
  adminToken: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export const AdminProductModal: React.FC<AdminProductModalProps> = ({
  product,
  categories,
  adminToken,
  onClose,
  onSaved,
}) => {
  const [title, setTitle] = useState(product?.title || '');
  const [categorySlug, setCategorySlug] = useState(product?.categorySlug || categories[0]?.slug || 'men');
  const [originalPrice, setOriginalPrice] = useState(String(product?.originalPrice || ''));
  const [discountedPrice, setDiscountedPrice] = useState(
    product?.discountedPrice ? String(product.discountedPrice) : ''
  );
  const [stock, setStock] = useState(String(product?.stock ?? 10));
  const [badge, setBadge] = useState(product?.badge || '');
  const [description, setDescription] = useState(product?.description || '');
  const [sizesText, setSizesText] = useState((product?.sizes || ['S', 'M', 'L', 'XL']).join(', '));
  const [colorsText, setColorsText] = useState((product?.colors || ['Black', 'Warm Beige']).join(', '));
  const [images, setImages] = useState<string[]>(product?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? true);
  const [isNewArrival, setIsNewArrival] = useState(product?.isNewArrival ?? true);
  const [isTrending, setIsTrending] = useState(product?.isTrending ?? false);
  const [isBestSeller, setIsBestSeller] = useState(product?.isBestSeller ?? false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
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
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Image upload failed.');
      } else {
        setImages((prev) => [...prev, data.url]);
      }
    } catch {
      setError('Failed to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        categorySlug,
        originalPrice: Number(originalPrice),
        discountedPrice: discountedPrice.trim() ? Number(discountedPrice) : null,
        stock: Number(stock),
        badge: badge.trim() || null,
        description,
        sizes: sizesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        colors: colorsText
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        images,
        isFeatured,
        isNewArrival,
        isTrending,
        isBestSeller,
      };

      const url = product ? `/api/admin/products/${product.id}` : '/api/admin/products';
      const method = product ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save product.');
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setError('Network error saving product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label={product ? 'Edit Product' : 'Add New Product'}>
      <div className="bg-white border border-[#DCD4C8] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-[#EAE4DA] flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#111111]">
            {product ? `Edit: ${product.title}` : 'Add New Apparel Piece'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="p-2 text-[#525252] hover:text-[#111111]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800" role="alert">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="adm-prod-title" className="block text-xs font-medium text-[#111111] mb-1">
                Product Title *
              </label>
              <input
                id="adm-prod-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Tailored Sand Cotton Kurta"
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div>
              <label htmlFor="adm-prod-cat" className="block text-xs font-medium text-[#111111] mb-1">
                Category *
              </label>
              <select
                id="adm-prod-cat"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adm-prod-badge" className="block text-xs font-medium text-[#111111] mb-1">
                Editorial Tag (Optional)
              </label>
              <input
                id="adm-prod-badge"
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. New Arrival, Limited Edit"
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div>
              <label htmlFor="adm-prod-orig" className="block text-xs font-medium text-[#111111] mb-1">
                Original Price (PKR) *
              </label>
              <input
                id="adm-prod-orig"
                type="number"
                min={1}
                required
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="adm-prod-disc" className="block text-xs font-medium text-[#111111] mb-1">
                Discounted Price (PKR, optional)
              </label>
              <input
                id="adm-prod-disc"
                type="number"
                min={0}
                value={discountedPrice}
                onChange={(e) => setDiscountedPrice(e.target.value)}
                placeholder="Leave empty if no discount"
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="adm-prod-stock" className="block text-xs font-medium text-[#111111] mb-1">
                Stock Quantity *
              </label>
              <input
                id="adm-prod-stock"
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="adm-prod-sizes" className="block text-xs font-medium text-[#111111] mb-1">
                Sizes (comma-separated)
              </label>
              <input
                id="adm-prod-sizes"
                type="text"
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="adm-prod-colors" className="block text-xs font-medium text-[#111111] mb-1">
                Colors (comma-separated)
              </label>
              <input
                id="adm-prod-colors"
                type="text"
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="adm-prod-desc" className="block text-xs font-medium text-[#111111] mb-1">
                Description
              </label>
              <textarea
                id="adm-prod-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 border border-[#DCD4C8] text-sm"
              />
            </div>
          </div>

          {/* Product Images */}
          <div className="border-t border-[#F3EFE8] pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#111111]">
                Product Photography ({images.length})
              </span>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#111111] text-[#FAF8F5] text-xs font-medium cursor-pointer hover:bg-[#2A2A2A]">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Image File'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste image URL (/src/assets/images/... or https://...)"
                className="flex-1 px-3 py-2 border border-[#DCD4C8] text-xs"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 py-2 border border-[#DCD4C8] bg-[#FAF8F5] text-xs font-medium inline-flex items-center gap-1 hover:bg-[#EAE4DA]"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Add URL</span>
              </button>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="relative aspect-[4/3] border border-[#EAE4DA] bg-[#F3EFE8] group">
                    <SafeImage src={url} alt={`Product image ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove image ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 p-1 bg-white/90 text-red-700 hover:bg-red-700 hover:text-white rounded-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Merchandising Flags */}
          <div className="border-t border-[#F3EFE8] pt-4 flex flex-wrap gap-5 text-xs text-[#111111]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-[#111111]" />
              <span>Featured</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} className="accent-[#111111]" />
              <span>New Arrival</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isTrending} onChange={(e) => setIsTrending(e.target.checked)} className="accent-[#111111]" />
              <span>Trending</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isBestSeller} onChange={(e) => setIsBestSeller(e.target.checked)} className="accent-[#111111]" />
              <span>Best Seller</span>
            </label>
          </div>

          <div className="pt-3 border-t border-[#EAE4DA] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-[#DCD4C8] text-xs font-medium text-[#525252]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#111111] text-[#FAF8F5] text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-60"
            >
              {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
