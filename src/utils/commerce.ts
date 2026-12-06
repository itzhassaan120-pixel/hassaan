export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  categorySlug: string;
  categoryName?: string;
  originalPrice: number;
  discountedPrice: number | null;
  images: string[];
  sizes: string[];
  colors: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  badge: string | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  sortOrder: number;
}

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  image: string;
  size: string;
  color: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  maxStock: number;
}

export interface ShippingConfig {
  flatRate: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  bankName: string;
  bankAccountTitle: string;
  bankAccountNumber: string;
  bankIban: string;
}

export interface PromoConfig {
  active: boolean;
  title: string;
  subtitle: string;
  code: string;
  discountPercent: number;
}

export interface OrderSummaryInput {
  items: CartItem[];
  shipping: ShippingConfig;
  promo?: PromoConfig | null;
  appliedPromoCode?: string;
}

export interface OrderTotals {
  subtotal: number;
  productSavings: number;
  promoDiscount: number;
  shippingFee: number;
  freeShippingRemaining: number;
  total: number;
}

export function formatPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `PKR ${safe.toLocaleString('en-US')}`;
}

export function getEffectivePrice(originalPrice: number, discountedPrice: number | null): number {
  if (
    discountedPrice !== null &&
    Number.isFinite(discountedPrice) &&
    discountedPrice > 0 &&
    discountedPrice < originalPrice
  ) {
    return Math.round(discountedPrice);
  }
  return Math.round(originalPrice);
}

export function getDiscountPercent(originalPrice: number, discountedPrice: number | null): number {
  if (
    discountedPrice === null ||
    !Number.isFinite(discountedPrice) ||
    discountedPrice <= 0 ||
    discountedPrice >= originalPrice ||
    originalPrice <= 0
  ) {
    return 0;
  }
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
}

export function calculateCartTotals(input: OrderSummaryInput): OrderTotals {
  const subtotal = input.items.reduce(
    (sum, item) => sum + Math.max(0, item.unitPrice) * Math.max(1, item.quantity),
    0
  );
  const originalSubtotal = input.items.reduce(
    (sum, item) =>
      sum + Math.max(item.unitPrice, item.originalPrice || item.unitPrice) * Math.max(1, item.quantity),
    0
  );
  const productSavings = Math.max(0, originalSubtotal - subtotal);

  let promoDiscount = 0;
  const code = (input.appliedPromoCode || '').trim().toUpperCase();
  if (
    input.promo &&
    input.promo.active &&
    code &&
    code === input.promo.code.trim().toUpperCase() &&
    input.promo.discountPercent > 0 &&
    input.promo.discountPercent <= 90
  ) {
    promoDiscount = Math.round((subtotal * input.promo.discountPercent) / 100);
  }

  const afterPromo = Math.max(0, subtotal - promoDiscount);
  const threshold = Math.max(0, input.shipping.freeShippingThreshold);
  const flatRate = Math.max(0, input.shipping.flatRate);
  const shippingFee = input.items.length === 0 ? 0 : afterPromo >= threshold ? 0 : flatRate;
  const freeShippingRemaining = Math.max(0, threshold - afterPromo);
  const total = afterPromo + shippingFee;

  return {
    subtotal,
    productSavings,
    promoDiscount,
    shippingFee,
    freeShippingRemaining,
    total,
  };
}

export function generateOrderCode(date = new Date(), randomSuffix?: number): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const rand =
    typeof randomSuffix === 'number'
      ? String(Math.floor(randomSuffix)).padStart(4, '0').slice(-4)
      : String(Math.floor(1000 + Math.random() * 9000));
  return `SF-${yy}${mm}${dd}-${rand}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/api/uploads/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildWhatsAppUrl(baseUrl: string, message: string): string {
  const cleanBase = baseUrl.replace(/\?.*$/, '');
  return `${cleanBase}?text=${encodeURIComponent(message)}`;
}

export function buildProductInquiryMessage(product: Pick<Product, 'title' | 'originalPrice' | 'discountedPrice' | 'slug'>): string {
  const price = getEffectivePrice(product.originalPrice, product.discountedPrice);
  return `Assalam-o-Alaikum SMART FASHION! I would like to inquire about "${product.title}" (${formatPKR(price)}). Is it currently available for delivery?`;
}

export function buildOrderWhatsAppMessage(order: {
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  paymentMethod: string;
  totalAmount: number;
  items: Array<{ title: string; size: string; color: string; quantity: number; unitPrice: number }>;
}): string {
  const lines = [
    `SMART FASHION — Order Confirmation`,
    `Order ID: ${order.orderCode}`,
    `Customer: ${order.customerName} (${order.customerPhone})`,
    `Address: ${order.deliveryAddress}, ${order.city}`,
    `Payment: ${order.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Cash on Delivery'}`,
    ``,
    `Items:`,
    ...order.items.map(
      (i) => `- ${i.title} (${i.size}, ${i.color}) x${i.quantity} — ${formatPKR(i.unitPrice * i.quantity)}`
    ),
    ``,
    `Total Payable: ${formatPKR(order.totalAmount)}`,
  ];
  return lines.join('\n');
}

export function buildCartWhatsAppMessage(items: CartItem[], total: number): string {
  const lines = [
    `Assalam-o-Alaikum SMART FASHION! I'd like to place an order from my shopping bag:`,
    ``,
    ...items.map(
      (i) => `- ${i.title} (${i.size} / ${i.color}) x${i.quantity} — ${formatPKR(i.unitPrice * i.quantity)}`
    ),
    ``,
    `Estimated Total: ${formatPKR(total)}`,
  ];
  return lines.join('\n');
}

export interface CheckoutInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  postalCode?: string;
  paymentMethod: 'cod' | 'bank_transfer';
}

export function validateCheckoutInput(input: CheckoutInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.customerName || input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name.';
  }
  if (!input.customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customerEmail.trim())) {
    errors.customerEmail = 'Please enter a valid email address.';
  }
  const cleanPhone = (input.customerPhone || '').replace(/[\s\-()]/g, '');
  if (cleanPhone.length < 10 || !/^\+?\d{10,15}$/.test(cleanPhone)) {
    errors.customerPhone = 'Please enter a valid Pakistani or international mobile number.';
  }
  if (!input.deliveryAddress || input.deliveryAddress.trim().length < 8) {
    errors.deliveryAddress = 'Please enter a complete street/house delivery address.';
  }
  if (!input.city || input.city.trim().length < 2) {
    errors.city = 'Please enter your city.';
  }
  if (input.paymentMethod !== 'cod' && input.paymentMethod !== 'bank_transfer') {
    errors.paymentMethod = 'Select a valid payment method.';
  }
  return errors;
}
