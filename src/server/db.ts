import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import type { Category, Product } from '../utils/commerce.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'smart-fashion.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    image TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    category_slug TEXT NOT NULL,
    original_price INTEGER NOT NULL,
    discounted_price INTEGER,
    images_json TEXT NOT NULL DEFAULT '[]',
    sizes_json TEXT NOT NULL DEFAULT '[]',
    colors_json TEXT NOT NULL DEFAULT '[]',
    stock INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 5.0,
    review_count INTEGER NOT NULL DEFAULT 0,
    badge TEXT,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_new_arrival INTEGER NOT NULL DEFAULT 0,
    is_trending INTEGER NOT NULL DEFAULT 0,
    is_best_seller INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT 'Karachi',
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer',
    wishlist_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin_credentials (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_code TEXT NOT NULL UNIQUE,
    customer_id TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    city TEXT NOT NULL,
    postal_code TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'pending',
    order_status TEXT NOT NULL DEFAULT 'pending',
    subtotal INTEGER NOT NULL,
    discount_total INTEGER NOT NULL DEFAULT 0,
    shipping_fee INTEGER NOT NULL DEFAULT 0,
    total_amount INTEGER NOT NULL,
    promo_code TEXT NOT NULL DEFAULT '',
    items_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT 'Karachi',
    rating INTEGER NOT NULL DEFAULT 5,
    comment TEXT NOT NULL,
    product_title TEXT NOT NULL DEFAULT '',
    featured INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS media_uploads (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    data_base64 TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export const DEFAULT_SETTINGS = {
  announcement: {
    text: 'Complimentary Nationwide Delivery across Pakistan on orders above PKR 5,000 · Cash on Delivery Available',
    ctaLabel: 'Explore New Arrivals',
    ctaPath: '/shop',
    active: true,
  },
  hero: {
    kicker: 'Karachi Flagship · Seasonal Edit',
    headline: 'STYLE THAT DEFINES YOU.',
    subtitle: 'Discover Your Style. Express Your Confidence.',
    ctaText: 'Shop Now',
    secondaryCtaText: 'View Collections',
    image: '/src/assets/images/hero_smart_fashion_1796587634804.jpg',
  },
  promoBanner: {
    active: true,
    title: 'Seasonal Atelier Privilege',
    subtitle: 'Enjoy 10% off your first curated wardrobe order with code SMART10 at checkout.',
    code: 'SMART10',
    discountPercent: 10,
    image: '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg',
  },
  about: {
    headline: 'Crafted for Modern Karachi. Tailored for Confidence.',
    lead: 'Founded in Karachi West, SMART FASHION pairs refined international silhouettes with breathable natural fabrics engineered for South Asian climates.',
    story:
      'From our studio at Sector 12/L, Orangi Town, every garment is curated for clean lines, enduring drape, and effortless versatility. Whether dressing for the boardroom, evening gatherings, or relaxed weekends, our collections bring understated luxury within everyday reach.',
    image: '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg',
    pillars: [
      {
        title: '01. Architectural Tailoring',
        detail: 'Balanced cuts in combed cotton, Belgian-inspired linen, and fluid crepe for structured comfort.',
      },
      {
        title: '02. Transparent Quality',
        detail: 'Small-batch quality checks on stitching density, hardware finish, and colorfastness before dispatch.',
      },
      {
        title: '03. Direct Concierge',
        detail: 'Personal sizing guidance and instant order confirmation via WhatsApp at +92 321 7755506.',
      },
    ],
  },
  contact: {
    businessName: 'SMART FASHION',
    address: 'Karachi West, Sector 12/L, Sector 12 Orangi Town, Karachi, 75800, Pakistan.',
    phone: '+92 321 7755506',
    whatsappNumber: '923217755506',
    whatsappUrl: 'https://wa.me/923217755506',
    googleMapsUrl: 'https://maps.app.goo.gl/Bj23D4ppLpgiCeHf9',
    googleRating: '5.0 Stars',
    hours: 'Monday – Saturday · 11:00 AM – 10:00 PM PKT',
  },
  shipping: {
    flatRate: 250,
    freeShippingThreshold: 5000,
    codEnabled: true,
    bankTransferEnabled: true,
    bankName: 'Meezan Bank Limited',
    bankAccountTitle: 'SMART FASHION',
    bankAccountNumber: '0104-0109284712',
    bankIban: 'PK48MEZN0001040109284712',
  },
};

export function seedInitialDataIfEmpty(): void {
  const settingsCount = (db.prepare('SELECT COUNT(*) as c FROM site_settings').get() as { c: number }).c;
  if (settingsCount === 0) {
    const insertSetting = db.prepare('INSERT INTO site_settings (key, value_json) VALUES (?, ?)');
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      insertSetting.run(key, JSON.stringify(value));
    }
  }

  const catCount = (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c;
  if (catCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (id, name, slug, description, image, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const categories: Category[] = [
      {
        id: 'cat_men',
        name: "Men's Fashion",
        slug: 'men',
        description: 'Tailored overshirts, breathable linen, and refined everyday essentials.',
        image: '/src/assets/images/mens_tailored_linen_1796587635074.jpg',
        sortOrder: 1,
      },
      {
        id: 'cat_women',
        name: "Women's Fashion",
        slug: 'women',
        description: 'Fluid outerwear, silk silhouettes, and contemporary modest tailoring.',
        image: '/src/assets/images/womens_silk_ensemble_1796587634882.jpg',
        sortOrder: 2,
      },
      {
        id: 'cat_kids',
        name: "Kids' Fashion",
        slug: 'kids',
        description: 'Soft organic cotton knits and durable weekend separates.',
        image: '/src/assets/images/kids_organic_knitwear_1796587635213.jpg',
        sortOrder: 3,
      },
      {
        id: 'cat_accessories',
        name: 'Accessories',
        slug: 'accessories',
        description: 'Structured leather totes, cashmere wraps, and brushed hardware.',
        image: '/src/assets/images/luxury_leather_accessories_1796587635688.jpg',
        sortOrder: 4,
      },
    ];
    for (const c of categories) {
      insertCat.run(c.id, c.name, c.slug, c.description, c.image, c.sortOrder);
    }
  }

  const prodCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  if (prodCount === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (
        id, title, slug, description, category_slug, original_price, discounted_price,
        images_json, sizes_json, colors_json, stock, rating, review_count, badge,
        is_featured, is_new_arrival, is_trending, is_best_seller
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const starterProducts: Array<Omit<Product, 'categoryName'>> = [
      {
        id: 'prod_charcoal_linen_overshirt',
        title: 'Charcoal Tailored Linen Overshirt',
        slug: 'charcoal-tailored-linen-overshirt',
        description:
          'Cut from breathable long-staple linen blend with twin chest pockets and horn-finish buttons. Designed for effortless layering over fine cotton tees.',
        categorySlug: 'men',
        originalPrice: 6800,
        discountedPrice: 5450,
        images: [
          '/src/assets/images/mens_tailored_linen_1796587635074.jpg',
          '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg',
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Charcoal', 'Obsidian', 'Warm Sand'],
        stock: 24,
        rating: 4.9,
        reviewCount: 38,
        badge: 'New Arrival',
        isFeatured: true,
        isNewArrival: true,
        isTrending: true,
        isBestSeller: true,
      },
      {
        id: 'prod_camel_drape_trench',
        title: 'Camel Wool-Blend Drape Trench',
        slug: 'camel-wool-blend-drape-trench',
        description:
          'An architectural longline trench in warm camel beige with a clean notched lapel, belted waist, and smooth satin lining for day-to-evening elegance.',
        categorySlug: 'women',
        originalPrice: 12500,
        discountedPrice: 9850,
        images: [
          '/src/assets/images/womens_silk_ensemble_1796587634882.jpg',
          '/src/assets/images/hero_smart_fashion_1796587634804.jpg',
        ],
        sizes: ['XS', 'S', 'M', 'L'],
        colors: ['Warm Camel', 'Obsidian'],
        stock: 16,
        rating: 5.0,
        reviewCount: 52,
        badge: 'Best Seller',
        isFeatured: true,
        isNewArrival: true,
        isTrending: true,
        isBestSeller: true,
      },
      {
        id: 'prod_ivory_pleated_trouser',
        title: 'Ivory Relaxed Pleated Trouser',
        slug: 'ivory-relaxed-pleated-trouser',
        description:
          'High-density organic cotton twill trousers featuring a crisp single front pleat and clean tapered leg that pairs effortlessly with blazers or tees.',
        categorySlug: 'men',
        originalPrice: 5200,
        discountedPrice: null,
        images: [
          '/src/assets/images/mens_tailored_linen_1796587635074.jpg',
          '/src/assets/images/hero_smart_fashion_1796587634804.jpg',
        ],
        sizes: ['30', '32', '34', '36'],
        colors: ['Ivory', 'Warm Beige', 'Black'],
        stock: 30,
        rating: 4.8,
        reviewCount: 27,
        badge: 'Essential',
        isFeatured: true,
        isNewArrival: false,
        isTrending: true,
        isBestSeller: true,
      },
      {
        id: 'prod_obsidian_silk_midi',
        title: 'Obsidian Bias-Cut Silk Midi Dress',
        slug: 'obsidian-bias-cut-silk-midi-dress',
        description:
          'Gracefully draped bias-cut dress with a soft cowl neckline and luminous matte-silk finish. Effortless alone or layered beneath tailored outerwear.',
        categorySlug: 'women',
        originalPrice: 8900,
        discountedPrice: 7400,
        images: [
          '/src/assets/images/womens_silk_ensemble_1796587634882.jpg',
          '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg',
        ],
        sizes: ['XS', 'S', 'M', 'L'],
        colors: ['Obsidian', 'Champagne'],
        stock: 19,
        rating: 4.9,
        reviewCount: 41,
        badge: 'Limited Edit',
        isFeatured: true,
        isNewArrival: true,
        isTrending: false,
        isBestSeller: true,
      },
      {
        id: 'prod_kids_organic_cardigan',
        title: 'Junior Ribbed Organic Cardigan Set',
        slug: 'junior-ribbed-organic-cardigan-set',
        description:
          'Ultra-soft combed cotton ribbed cardigan paired with an ivory crew tee and stone chino trousers. Gentle on sensitive skin and built for play.',
        categorySlug: 'kids',
        originalPrice: 4400,
        discountedPrice: 3650,
        images: [
          '/src/assets/images/kids_organic_knitwear_1796587635213.jpg',
          '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg',
        ],
        sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'],
        colors: ['Warm Oatmeal', 'Soft Ivory'],
        stock: 28,
        rating: 5.0,
        reviewCount: 33,
        badge: 'New Arrival',
        isFeatured: true,
        isNewArrival: true,
        isTrending: true,
        isBestSeller: false,
      },
      {
        id: 'prod_calfskin_atelier_tote',
        title: 'Structured Matte Leather Tote',
        slug: 'structured-matte-leather-tote',
        description:
          'Architectural everyday tote crafted from pebbled matte leather with brushed brass rivets, spacious interior pocket, and reinforced shoulder straps.',
        categorySlug: 'accessories',
        originalPrice: 9500,
        discountedPrice: 7900,
        images: [
          '/src/assets/images/luxury_leather_accessories_1796587635688.jpg',
          '/src/assets/images/hero_smart_fashion_1796587634804.jpg',
        ],
        sizes: ['One Size'],
        colors: ['Matte Black', 'Espresso'],
        stock: 14,
        rating: 4.9,
        reviewCount: 44,
        badge: 'Best Seller',
        isFeatured: true,
        isNewArrival: false,
        isTrending: true,
        isBestSeller: true,
      },
      {
        id: 'prod_cashmere_sand_wrap',
        title: 'Warm Sand Fringed Cashmere Wrap',
        slug: 'warm-sand-fringed-cashmere-wrap',
        description:
          'Featherlight woven wrap in signature warm beige with hand-twisted fringe edges. Ideal for breezy evenings and travel layering.',
        categorySlug: 'accessories',
        originalPrice: 3900,
        discountedPrice: 3200,
        images: [
          '/src/assets/images/luxury_leather_accessories_1796587635688.jpg',
          '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg',
        ],
        sizes: ['One Size'],
        colors: ['Warm Sand', 'Ivory'],
        stock: 40,
        rating: 4.8,
        reviewCount: 19,
        badge: 'Sale',
        isFeatured: false,
        isNewArrival: true,
        isTrending: false,
        isBestSeller: false,
      },
      {
        id: 'prod_monochrome_tailored_coat',
        title: 'Signature Obsidian Overcoat',
        slug: 'signature-obsidian-overcoat',
        description:
          'From our flagship campaign lookbook: a cleanly tailored double-faced wool-blend overcoat in deep obsidian with sharp lapels and deep welt pockets.',
        categorySlug: 'women',
        originalPrice: 14500,
        discountedPrice: 11900,
        images: [
          '/src/assets/images/hero_smart_fashion_1796587634804.jpg',
          '/src/assets/images/womens_silk_ensemble_1796587634882.jpg',
        ],
        sizes: ['S', 'M', 'L'],
        colors: ['Obsidian'],
        stock: 11,
        rating: 5.0,
        reviewCount: 29,
        badge: 'Campaign Pick',
        isFeatured: true,
        isNewArrival: true,
        isTrending: true,
        isBestSeller: true,
      },
    ];

    for (const p of starterProducts) {
      insertProd.run(
        p.id,
        p.title,
        p.slug,
        p.description,
        p.categorySlug,
        p.originalPrice,
        p.discountedPrice,
        JSON.stringify(p.images),
        JSON.stringify(p.sizes),
        JSON.stringify(p.colors),
        p.stock,
        p.rating,
        p.reviewCount,
        p.badge,
        p.isFeatured ? 1 : 0,
        p.isNewArrival ? 1 : 0,
        p.isTrending ? 1 : 0,
        p.isBestSeller ? 1 : 0
      );
    }
  }

  const revCount = (db.prepare('SELECT COUNT(*) as c FROM reviews').get() as { c: number }).c;
  if (revCount === 0) {
    const insertRev = db.prepare(
      'INSERT INTO reviews (id, customer_name, location, rating, comment, product_title, featured) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const reviews = [
      {
        id: 'rev_1',
        name: 'Ayesha Siddiqui',
        location: 'DHA Phase 6, Karachi',
        rating: 5,
        comment:
          'The Camel Drape Trench looks straight out of a European atelier. Stitching and lining exceeded my expectations, and WhatsApp sizing help was instant.',
        product: 'Camel Wool-Blend Drape Trench',
      },
      {
        id: 'rev_2',
        name: 'Hamza Tariq',
        location: 'Clifton, Karachi',
        rating: 5,
        comment:
          'Ordered two Charcoal Linen Overshirts on Cash on Delivery. Arrived next day in Karachi with immaculate packaging and breathable fabric.',
        product: 'Charcoal Tailored Linen Overshirt',
      },
      {
        id: 'rev_3',
        name: 'Sana & Zayan',
        location: 'Gulshan-e-Iqbal, Karachi',
        rating: 5,
        comment:
          'Finally a local brand with true minimalist taste. The Junior Organic Cardigan set is unbelievably soft and keeps its shape after washing.',
        product: 'Junior Ribbed Organic Cardigan Set',
      },
    ];
    for (const r of reviews) {
      insertRev.run(r.id, r.name, r.location, r.rating, r.comment, r.product, 1);
    }
  }
}

export function mapProductRow(row: Record<string, unknown>, categoryName?: string): Product {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    description: String(row.description || ''),
    categorySlug: String(row.category_slug),
    categoryName: categoryName || String(row.category_slug),
    originalPrice: Number(row.original_price),
    discountedPrice: row.discounted_price === null || row.discounted_price === undefined ? null : Number(row.discounted_price),
    images: safeJsonArray<string>(row.images_json),
    sizes: safeJsonArray<string>(row.sizes_json),
    colors: safeJsonArray<string>(row.colors_json),
    stock: Number(row.stock || 0),
    rating: Number(row.rating || 5),
    reviewCount: Number(row.review_count || 0),
    badge: row.badge ? String(row.badge) : null,
    isFeatured: Boolean(row.is_featured),
    isNewArrival: Boolean(row.is_new_arrival),
    isTrending: Boolean(row.is_trending),
    isBestSeller: Boolean(row.is_best_seller),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

export function safeJsonArray<T>(raw: unknown): T[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function getAllSettings(): typeof DEFAULT_SETTINGS {
  const rows = db.prepare('SELECT key, value_json FROM site_settings').all() as Array<{ key: string; value_json: string }>;
  const merged = structuredClone(DEFAULT_SETTINGS) as Record<string, unknown>;
  for (const row of rows) {
    try {
      merged[row.key] = JSON.parse(row.value_json);
    } catch {
      // keep default
    }
  }
  return merged as typeof DEFAULT_SETTINGS;
}
