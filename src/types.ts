import type { Category, Product, PromoConfig, ShippingConfig } from './utils/commerce';

export interface SiteSettings {
  announcement: {
    text: string;
    ctaLabel: string;
    ctaPath: string;
    active: boolean;
  };
  hero: {
    kicker: string;
    headline: string;
    subtitle: string;
    ctaText: string;
    secondaryCtaText: string;
    image: string;
  };
  promoBanner: PromoConfig & { image: string };
  about: {
    headline: string;
    lead: string;
    story: string;
    image: string;
    pillars: Array<{ title: string; detail: string }>;
  };
  contact: {
    businessName: string;
    address: string;
    phone: string;
    whatsappNumber: string;
    whatsappUrl: string;
    googleMapsUrl: string;
    googleRating: string;
    hours: string;
  };
  shipping: ShippingConfig;
}

export interface Review {
  id: string;
  customerName: string;
  location: string;
  rating: number;
  comment: string;
  productTitle: string;
  featured: number;
  createdAt?: string;
}

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  wishlist: string[];
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerId?: string | null;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  city?: string;
  postalCode?: string;
  notes?: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  totalAmount: number;
  promoCode?: string;
  items: Array<{
    productId: string;
    slug: string;
    title: string;
    image: string;
    size: string;
    color: string;
    unitPrice: number;
    originalPrice?: number;
    quantity: number;
  }>;
  createdAt: string;
  updatedAt?: string;
}

export interface StorefrontPayload {
  settings: SiteSettings;
  categories: Category[];
  products: Product[];
  reviews: Review[];
}
