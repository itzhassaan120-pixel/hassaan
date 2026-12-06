import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPKR,
  getEffectivePrice,
  getDiscountPercent,
  calculateCartTotals,
  generateOrderCode,
  slugify,
  isSafeImageUrl,
  validateCheckoutInput,
  buildOrderWhatsAppMessage,
} from './commerce';

test('formatPKR formats currency with thousand separators', () => {
  assert.equal(formatPKR(4850), 'PKR 4,850');
  assert.equal(formatPKR(0), 'PKR 0');
  assert.equal(formatPKR(-50), 'PKR 0');
});

test('getEffectivePrice and getDiscountPercent handle sale and regular pricing', () => {
  assert.equal(getEffectivePrice(6500, 4950), 4950);
  assert.equal(getEffectivePrice(6500, null), 6500);
  assert.equal(getEffectivePrice(6500, 7000), 6500);
  assert.equal(getDiscountPercent(10000, 7500), 25);
  assert.equal(getDiscountPercent(10000, null), 0);
});

test('calculateCartTotals computes subtotal, savings, promo discount, and free shipping threshold', () => {
  const shipping = {
    flatRate: 250,
    freeShippingThreshold: 5000,
    codEnabled: true,
    bankTransferEnabled: true,
    bankName: 'Meezan Bank',
    bankAccountTitle: 'SMART FASHION',
    bankAccountNumber: '0123456789',
    bankIban: 'PK00MEZN0000000123456789',
  };
  const promo = {
    active: true,
    title: 'Welcome Offer',
    subtitle: '10% Off',
    code: 'SMART10',
    discountPercent: 10,
  };

  const resBelow = calculateCartTotals({
    items: [
      {
        productId: 'p1',
        slug: 'shirt',
        title: 'Linen Shirt',
        image: '/src/assets/images/test.jpg',
        size: 'M',
        color: 'Ivory',
        unitPrice: 3500,
        originalPrice: 4000,
        quantity: 1,
        maxStock: 5,
      },
    ],
    shipping,
    promo,
    appliedPromoCode: 'SMART10',
  });

  assert.equal(resBelow.subtotal, 3500);
  assert.equal(resBelow.productSavings, 500);
  assert.equal(resBelow.promoDiscount, 350);
  assert.equal(resBelow.shippingFee, 250);
  assert.equal(resBelow.total, 3400);
  assert.equal(resBelow.freeShippingRemaining, 1850);

  const resAbove = calculateCartTotals({
    items: [
      {
        productId: 'p1',
        slug: 'coat',
        title: 'Wool Coat',
        image: '/src/assets/images/test.jpg',
        size: 'L',
        color: 'Black',
        unitPrice: 8000,
        originalPrice: 8000,
        quantity: 1,
        maxStock: 5,
      },
    ],
    shipping,
    promo,
  });

  assert.equal(resAbove.shippingFee, 0);
  assert.equal(resAbove.total, 8000);
  assert.equal(resAbove.freeShippingRemaining, 0);
});

test('generateOrderCode produces deterministic formatted IDs', () => {
  const code = generateOrderCode(new Date('2026-12-06T10:00:00Z'), 42);
  assert.equal(code, 'SF-261206-0042');
});

test('slugify and isSafeImageUrl sanitize strings and reject dangerous schemes', () => {
  assert.equal(slugify("Men's Tailored Linen Overshirt!"), 'mens-tailored-linen-overshirt');
  assert.equal(isSafeImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageUrl('/api/uploads/img_123'), true);
  assert.equal(isSafeImageUrl('https://cdn.example.com/photo.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('validateCheckoutInput flags incomplete fields and accepts valid Pakistani address', () => {
  const bad = validateCheckoutInput({
    customerName: 'A',
    customerEmail: 'bad-email',
    customerPhone: '123',
    deliveryAddress: 'Short',
    city: '',
    paymentMethod: 'cod',
  });
  assert.ok(bad.customerName);
  assert.ok(bad.customerEmail);
  assert.ok(bad.customerPhone);
  assert.ok(bad.deliveryAddress);
  assert.ok(bad.city);

  const ok = validateCheckoutInput({
    customerName: 'Ayesha Siddiqui',
    customerEmail: 'ayesha@example.com',
    customerPhone: '+92 321 7755506',
    deliveryAddress: 'House 14, Sector 12/L, Orangi Town',
    city: 'Karachi',
    paymentMethod: 'cod',
  });
  assert.deepEqual(ok, {});
});

test('buildOrderWhatsAppMessage includes order ID, customer, items, and total', () => {
  const msg = buildOrderWhatsAppMessage({
    orderCode: 'SF-261206-1024',
    customerName: 'Bilal Khan',
    customerPhone: '+923001234567',
    deliveryAddress: 'Sector 12/L, Orangi Town',
    city: 'Karachi',
    paymentMethod: 'cod',
    totalAmount: 4850,
    items: [{ title: 'Linen Overshirt', size: 'L', color: 'Charcoal', quantity: 1, unitPrice: 4850 }],
  });
  assert.match(msg, /SF-261206-1024/);
  assert.match(msg, /PKR 4,850/);
  assert.match(msg, /Cash on Delivery/);
});
