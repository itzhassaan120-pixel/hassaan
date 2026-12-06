import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  db,
  seedInitialDataIfEmpty,
  getAllSettings,
  mapProductRow,
  safeJsonArray,
} from './src/server/db.ts';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  extractBearerToken,
  verifySessionToken,
  requireAuth,
  requireAdmin,
  type AuthenticatedRequest,
} from './src/server/auth.ts';
import {
  calculateCartTotals,
  generateOrderCode,
  getEffectivePrice,
  isSafeImageUrl,
  slugify,
  validateCheckoutInput,
  type CartItem,
} from './src/utils/commerce.ts';

seedInitialDataIfEmpty();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '6mb' }));

// Security headers compatible with AI Studio iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Helper: fetch category map
function getCategoryNameMap(): Record<string, string> {
  const rows = db.prepare('SELECT slug, name FROM categories').all() as Array<{ slug: string; name: string }>;
  const map: Record<string, string> = {};
  for (const r of rows) map[r.slug] = r.name;
  return map;
}

// ---------- HEALTH ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'smart-fashion' });
});

// ---------- STOREFRONT & CATALOG ----------
app.get('/api/storefront', (_req, res) => {
  const settings = getAllSettings();
  const categories = db
    .prepare('SELECT id, name, slug, description, image, sort_order as sortOrder FROM categories ORDER BY sort_order ASC, name ASC')
    .all();
  const catMap = getCategoryNameMap();
  const prodRows = db.prepare('SELECT * FROM products ORDER BY created_at DESC').all() as Array<Record<string, unknown>>;
  const products = prodRows.map((r) => mapProductRow(r, catMap[String(r.category_slug)]));
  const reviews = db
    .prepare('SELECT id, customer_name as customerName, location, rating, comment, product_title as productTitle, featured, created_at as createdAt FROM reviews WHERE featured = 1 ORDER BY created_at DESC LIMIT 12')
    .all();

  res.json({ settings, categories, products, reviews });
});

app.get('/api/products', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
  const minPrice = Number(req.query.minPrice || 0);
  const maxPrice = Number(req.query.maxPrice || 0);
  const onSale = req.query.onSale === 'true';

  const catMap = getCategoryNameMap();
  const rows = db.prepare('SELECT * FROM products').all() as Array<Record<string, unknown>>;
  let products = rows.map((r) => mapProductRow(r, catMap[String(r.category_slug)]));

  if (category && category !== 'all') {
    products = products.filter((p) => p.categorySlug.toLowerCase() === category);
  }
  if (search) {
    products = products.filter(
      (p) =>
        p.title.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        (p.categoryName || '').toLowerCase().includes(search)
    );
  }
  if (onSale) {
    products = products.filter((p) => p.discountedPrice !== null && p.discountedPrice < p.originalPrice);
  }
  if (minPrice > 0) {
    products = products.filter((p) => getEffectivePrice(p.originalPrice, p.discountedPrice) >= minPrice);
  }
  if (maxPrice > 0) {
    products = products.filter((p) => getEffectivePrice(p.originalPrice, p.discountedPrice) <= maxPrice);
  }

  if (sort === 'price_asc') {
    products.sort(
      (a, b) => getEffectivePrice(a.originalPrice, a.discountedPrice) - getEffectivePrice(b.originalPrice, b.discountedPrice)
    );
  } else if (sort === 'price_desc') {
    products.sort(
      (a, b) => getEffectivePrice(b.originalPrice, b.discountedPrice) - getEffectivePrice(a.originalPrice, a.discountedPrice)
    );
  } else if (sort === 'newest') {
    products.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } else {
    products.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.rating - a.rating);
  }

  res.json({ products });
});

app.get('/api/products/:slug', (req, res) => {
  const slug = String(req.params.slug || '').trim();
  const row = db.prepare('SELECT * FROM products WHERE slug = ? OR id = ?').get(slug, slug) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const catMap = getCategoryNameMap();
  const product = mapProductRow(row, catMap[String(row.category_slug)]);
  const relatedRows = db
    .prepare('SELECT * FROM products WHERE category_slug = ? AND id != ? LIMIT 4')
    .all(product.categorySlug, product.id) as Array<Record<string, unknown>>;
  const related = relatedRows.map((r) => mapProductRow(r, catMap[String(r.category_slug)]));

  res.json({ product, related });
});

// ---------- MEDIA UPLOADS SERVE ----------
app.get('/api/uploads/:id', (req, res) => {
  const id = String(req.params.id || '');
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
    res.status(400).send('Invalid media ID');
    return;
  }
  const row = db.prepare('SELECT mime_type, data_base64 FROM media_uploads WHERE id = ?').get(id) as
    | { mime_type: string; data_base64: string }
    | undefined;
  if (!row) {
    res.status(404).send('Not found');
    return;
  }
  const buf = Buffer.from(row.data_base64, 'base64');
  res.setHeader('Content-Type', row.mime_type);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(buf);
});

// ---------- ORDERS & TRACKING ----------
app.post('/api/orders', (req, res) => {
  const body = req.body || {};
  const validationErrors = validateCheckoutInput({
    customerName: String(body.customerName || ''),
    customerEmail: String(body.customerEmail || ''),
    customerPhone: String(body.customerPhone || ''),
    deliveryAddress: String(body.deliveryAddress || ''),
    city: String(body.city || ''),
    postalCode: String(body.postalCode || ''),
    paymentMethod: body.paymentMethod,
  });

  if (Object.keys(validationErrors).length > 0) {
    res.status(400).json({ error: 'Please correct the highlighted checkout fields.', fields: validationErrors });
    return;
  }

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Your shopping cart is empty.' });
    return;
  }

  const settings = getAllSettings();
  const verifiedItems: CartItem[] = [];

  for (const item of rawItems) {
    const prodId = String(item?.productId || '');
    const qty = Math.max(1, Math.min(20, Math.floor(Number(item?.quantity || 1))));
    const prodRow = db.prepare('SELECT * FROM products WHERE id = ?').get(prodId) as Record<string, unknown> | undefined;
    if (!prodRow) {
      res.status(400).json({ error: 'One or more products in your bag are no longer available.' });
      return;
    }
    const product = mapProductRow(prodRow);
    if (product.stock < qty) {
      res.status(400).json({
        error: `Insufficient stock for "${product.title}". Available: ${product.stock}.`,
      });
      return;
    }
    const unitPrice = getEffectivePrice(product.originalPrice, product.discountedPrice);
    verifiedItems.push({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      image: product.images[0] || '/src/assets/images/hero_smart_fashion_1796587634804.jpg',
      size: String(item?.size || product.sizes[0] || 'Standard').slice(0, 24),
      color: String(item?.color || product.colors[0] || 'Default').slice(0, 32),
      unitPrice,
      originalPrice: product.originalPrice,
      quantity: qty,
      maxStock: product.stock,
    });
  }

  const appliedPromoCode = typeof body.promoCode === 'string' ? body.promoCode.trim().toUpperCase() : '';
  const totals = calculateCartTotals({
    items: verifiedItems,
    shipping: settings.shipping,
    promo: settings.promoBanner,
    appliedPromoCode,
  });

  const token = extractBearerToken(req);
  const authUser = token ? verifySessionToken(token) : null;
  const customerId = authUser?.role === 'customer' ? authUser.sub : null;

  const orderId = `ord_${crypto.randomUUID()}`;
  const orderCode = generateOrderCode();

  try {
    db.exec('BEGIN IMMEDIATE');
    const updateStock = db.prepare("UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ? AND stock >= ?");
    for (const item of verifiedItems) {
      const info = updateStock.run(item.quantity, item.productId, item.quantity);
      if (info.changes === 0) {
        throw new Error(`Stock depleted for ${item.title}`);
      }
    }

    db.prepare(`
      INSERT INTO orders (
        id, order_code, customer_id, customer_name, customer_email, customer_phone,
        delivery_address, city, postal_code, notes, payment_method, payment_status,
        order_status, subtotal, discount_total, shipping_fee, total_amount, promo_code, items_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderId,
      orderCode,
      customerId,
      String(body.customerName).trim().slice(0, 120),
      String(body.customerEmail).trim().toLowerCase().slice(0, 160),
      String(body.customerPhone).trim().slice(0, 40),
      String(body.deliveryAddress).trim().slice(0, 300),
      String(body.city).trim().slice(0, 80),
      String(body.postalCode || '').trim().slice(0, 20),
      String(body.notes || '').trim().slice(0, 400),
      body.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'cod',
      body.paymentMethod === 'bank_transfer' ? 'awaiting_transfer' : 'cod_pending',
      'pending',
      totals.subtotal,
      totals.promoDiscount,
      totals.shippingFee,
      totals.total,
      totals.promoDiscount > 0 ? appliedPromoCode : '',
      JSON.stringify(verifiedItems)
    );
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to place order.' });
    return;
  }

  res.status(201).json({
    order: {
      id: orderId,
      orderCode,
      customerName: String(body.customerName).trim(),
      customerPhone: String(body.customerPhone).trim(),
      deliveryAddress: String(body.deliveryAddress).trim(),
      city: String(body.city).trim(),
      paymentMethod: body.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'cod',
      paymentStatus: body.paymentMethod === 'bank_transfer' ? 'awaiting_transfer' : 'cod_pending',
      orderStatus: 'pending',
      subtotal: totals.subtotal,
      discountTotal: totals.promoDiscount,
      shippingFee: totals.shippingFee,
      totalAmount: totals.total,
      items: verifiedItems,
      createdAt: new Date().toISOString(),
    },
  });
});

app.get('/api/orders/track/:orderCode', (req, res) => {
  const code = String(req.params.orderCode || '').trim().toUpperCase();
  if (!code || code.length < 5) {
    res.status(400).json({ error: 'Please provide a valid Order ID.' });
    return;
  }
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?').get(code) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: `No order found matching "${code}".` });
    return;
  }
  res.json({
    order: {
      orderCode: String(row.order_code),
      city: String(row.city),
      paymentMethod: String(row.payment_method),
      paymentStatus: String(row.payment_status),
      orderStatus: String(row.order_status),
      subtotal: Number(row.subtotal),
      discountTotal: Number(row.discount_total),
      shippingFee: Number(row.shipping_fee),
      totalAmount: Number(row.total_amount),
      items: safeJsonArray(row.items_json),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    },
  });
});

// ---------- NEWSLETTER & CONTACT ----------
app.post('/api/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  try {
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (id, email) VALUES (?, ?)').run(
      `sub_${crypto.randomUUID()}`,
      email
    );
    res.status(201).json({ subscribed: true, message: 'Thank you for joining the SMART FASHION private list.' });
  } catch {
    res.status(500).json({ error: 'Could not subscribe at this moment.' });
  }
});

app.post('/api/contact', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim();
  const subject = String(req.body?.subject || 'Store Inquiry').trim();
  const message = String(req.body?.message || '').trim();

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
    res.status(400).json({ error: 'Please fill in your name, a valid email, and your message.' });
    return;
  }

  db.prepare(
    'INSERT INTO contact_messages (id, name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`msg_${crypto.randomUUID()}`, name.slice(0, 100), email.slice(0, 150), phone.slice(0, 40), subject.slice(0, 140), message.slice(0, 2000));

  res.status(201).json({ received: true, message: 'Your message has been sent to our Karachi concierge team.' });
});

// ---------- CUSTOMER AUTH & ACCOUNT ----------
app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim();
  const password = String(req.body?.password || '');

  if (name.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = `usr_${crypto.randomUUID()}`;
  const passwordHash = hashPassword(password);
  db.prepare(
    'INSERT INTO users (id, name, email, phone, password_hash, role, wishlist_json) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name.slice(0, 100), email.slice(0, 160), phone.slice(0, 40), passwordHash, 'customer', '[]');

  const token = signSessionToken({ sub: id, email, name, role: 'customer' });
  res.status(201).json({
    token,
    user: { id, name, email, phone, address: '', city: 'Karachi', wishlist: [] },
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as Record<string, unknown> | undefined;
  if (!row || !verifyPassword(password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const user = {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone || ''),
    address: String(row.address || ''),
    city: String(row.city || 'Karachi'),
    wishlist: safeJsonArray<string>(row.wishlist_json),
  };
  const token = signSessionToken({ sub: user.id, email: user.email, name: user.name, role: 'customer' });
  res.json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.user?.role !== 'customer') {
    res.status(403).json({ error: 'Customer account required.' });
    return;
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.sub) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({
    user: {
      id: String(row.id),
      name: String(row.name),
      email: String(row.email),
      phone: String(row.phone || ''),
      address: String(row.address || ''),
      city: String(row.city || 'Karachi'),
      wishlist: safeJsonArray<string>(row.wishlist_json),
    },
  });
});

app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.user?.role !== 'customer') {
    res.status(403).json({ error: 'Customer account required.' });
    return;
  }
  const name = String(req.body?.name || '').trim();
  const phone = String(req.body?.phone || '').trim();
  const address = String(req.body?.address || '').trim();
  const city = String(req.body?.city || 'Karachi').trim();
  if (name.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }
  db.prepare('UPDATE users SET name = ?, phone = ?, address = ?, city = ? WHERE id = ?').run(
    name.slice(0, 100),
    phone.slice(0, 40),
    address.slice(0, 300),
    city.slice(0, 80),
    req.user.sub
  );
  res.json({ updated: true });
});

app.put('/api/auth/wishlist', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.user?.role !== 'customer') {
    res.status(403).json({ error: 'Customer account required.' });
    return;
  }
  const wishlist = Array.isArray(req.body?.wishlist)
    ? req.body.wishlist.filter((x: unknown) => typeof x === 'string').slice(0, 100)
    : [];
  db.prepare('UPDATE users SET wishlist_json = ? WHERE id = ?').run(JSON.stringify(wishlist), req.user.sub);
  res.json({ wishlist });
});

app.get('/api/auth/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.user?.role !== 'customer') {
    res.status(403).json({ error: 'Customer account required.' });
    return;
  }
  const rows = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? OR LOWER(customer_email) = LOWER(?) ORDER BY created_at DESC LIMIT 50')
    .all(req.user.sub, req.user.email) as Array<Record<string, unknown>>;

  const orders = rows.map((r) => ({
    id: String(r.id),
    orderCode: String(r.order_code),
    paymentMethod: String(r.payment_method),
    paymentStatus: String(r.payment_status),
    orderStatus: String(r.order_status),
    totalAmount: Number(r.total_amount),
    items: safeJsonArray(r.items_json),
    createdAt: String(r.created_at),
  }));
  res.json({ orders });
});

// ---------- ADMIN AUTH (FIRST-RUN CLAIM OR ENV PASSCODE) ----------
function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

app.get('/api/admin/auth/status', (_req, res) => {
  const envPass = getEnvAdminPasscode();
  if (envPass) {
    res.json({ configured: true, envManaged: true });
    return;
  }
  const existing = db.prepare('SELECT id FROM admin_credentials LIMIT 1').get();
  res.json({ configured: Boolean(existing), envManaged: false });
});

app.post('/api/admin/auth/setup', (req, res) => {
  if (getEnvAdminPasscode()) {
    res.status(403).json({ error: 'Admin passcode is managed via server environment configuration.' });
    return;
  }
  const email = String(req.body?.email || 'admin@smartfashion.pk').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid admin email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');
    const existing = db.prepare('SELECT id FROM admin_credentials LIMIT 1').get();
    if (existing) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'Admin password has already been claimed. Please sign in.' });
      return;
    }
    const id = `adm_${crypto.randomUUID()}`;
    db.prepare('INSERT INTO admin_credentials (id, email, password_hash) VALUES (?, ?, ?)').run(
      id,
      email.slice(0, 160),
      hashPassword(password)
    );
    db.exec('COMMIT');

    const token = signSessionToken({ sub: id, email, name: 'Store Administrator', role: 'admin' });
    res.status(201).json({ token, admin: { email, name: 'Store Administrator' } });
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({ error: 'Failed to initialize admin credentials.' });
  }
});

app.post('/api/admin/auth/login', (req, res) => {
  const password = String(req.body?.password || '');
  const email = String(req.body?.email || '').trim().toLowerCase();
  const envPass = getEnvAdminPasscode();

  if (envPass) {
    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(envPass, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }
    const token = signSessionToken({
      sub: 'admin_env',
      email: email || 'admin@smartfashion.pk',
      name: 'Store Administrator',
      role: 'admin',
    });
    res.json({ token, admin: { email: email || 'admin@smartfashion.pk', name: 'Store Administrator' } });
    return;
  }

  const cred = db.prepare('SELECT * FROM admin_credentials LIMIT 1').get() as
    | { id: string; email: string; password_hash: string }
    | undefined;
  if (!cred) {
    res.status(400).json({ error: 'Admin setup is not completed yet.' });
    return;
  }
  if ((email && email !== cred.email) || !verifyPassword(password, cred.password_hash)) {
    res.status(401).json({ error: 'Invalid admin email or password.' });
    return;
  }
  const token = signSessionToken({ sub: cred.id, email: cred.email, name: 'Store Administrator', role: 'admin' });
  res.json({ token, admin: { email: cred.email, name: 'Store Administrator' } });
});

// ---------- PROTECTED ADMIN DASHBOARD ROUTES ----------
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const salesRow = db
    .prepare("SELECT COALESCE(SUM(total_amount), 0) as totalSales, COUNT(*) as totalOrders FROM orders WHERE order_status != 'cancelled'")
    .get() as { totalSales: number; totalOrders: number };
  const allOrdersCount = (db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number }).c;
  const customersCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const productsCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  const lowStockCount = (db.prepare('SELECT COUNT(*) as c FROM products WHERE stock <= 5').get() as { c: number }).c;
  const newsletterCount = (db.prepare('SELECT COUNT(*) as c FROM newsletter_subscribers').get() as { c: number }).c;

  const statusBreakdown = db
    .prepare('SELECT order_status as status, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as amount FROM orders GROUP BY order_status')
    .all();

  const recentOrders = db
    .prepare('SELECT id, order_code as orderCode, customer_name as customerName, city, total_amount as totalAmount, order_status as orderStatus, payment_method as paymentMethod, created_at as createdAt FROM orders ORDER BY created_at DESC LIMIT 8')
    .all();

  res.json({
    stats: {
      totalSales: Number(salesRow.totalSales || 0),
      activeOrders: Number(salesRow.totalOrders || 0),
      totalOrders: allOrdersCount,
      totalCustomers: customersCount,
      totalProducts: productsCount,
      lowStockCount,
      newsletterCount,
    },
    statusBreakdown,
    recentOrders,
  });
});

app.post('/api/admin/uploads', requireAdmin, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const filename = String(req.body?.filename || 'product-image').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 80);

  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are supported.' });
    return;
  }

  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const base64 = match[2];
  const byteLength = Buffer.byteLength(base64, 'base64');
  if (byteLength > 3 * 1024 * 1024) {
    res.status(400).json({ error: 'Image size must be under 3 MB.' });
    return;
  }

  const id = `img_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  db.prepare('INSERT INTO media_uploads (id, filename, mime_type, data_base64) VALUES (?, ?, ?, ?)').run(
    id,
    filename || `${id}.jpg`,
    mimeType,
    base64
  );

  res.status(201).json({ url: `/api/uploads/${id}`, id });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const categorySlug = String(b.categorySlug || '').trim().toLowerCase();
  const originalPrice = Math.round(Number(b.originalPrice || 0));
  const discountedPrice =
    b.discountedPrice !== null && b.discountedPrice !== undefined && b.discountedPrice !== ''
      ? Math.round(Number(b.discountedPrice))
      : null;

  if (title.length < 2 || !categorySlug || originalPrice <= 0) {
    res.status(400).json({ error: 'Product title, category, and positive original price are required.' });
    return;
  }

  const images = (Array.isArray(b.images) ? b.images : []).filter((u: unknown) => typeof u === 'string' && isSafeImageUrl(u));
  if (images.length === 0) {
    res.status(400).json({ error: 'Please include at least one valid product image.' });
    return;
  }

  const sizes = (Array.isArray(b.sizes) ? b.sizes : ['S', 'M', 'L', 'XL'])
    .map((s: unknown) => String(s).trim())
    .filter(Boolean)
    .slice(0, 15);
  const colors = (Array.isArray(b.colors) ? b.colors : ['Black'])
    .map((c: unknown) => String(c).trim())
    .filter(Boolean)
    .slice(0, 15);

  const baseSlug = slugify(title) || `product-${Date.now()}`;
  const slugExists = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug);
  const finalSlug = slugExists ? `${baseSlug}-${crypto.randomBytes(2).toString('hex')}` : baseSlug;
  const id = `prod_${crypto.randomUUID().slice(0, 12)}`;

  db.prepare(`
    INSERT INTO products (
      id, title, slug, description, category_slug, original_price, discounted_price,
      images_json, sizes_json, colors_json, stock, rating, review_count, badge,
      is_featured, is_new_arrival, is_trending, is_best_seller
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    title.slice(0, 140),
    finalSlug,
    String(b.description || '').trim().slice(0, 2000),
    categorySlug,
    originalPrice,
    discountedPrice !== null && discountedPrice > 0 && discountedPrice < originalPrice ? discountedPrice : null,
    JSON.stringify(images.slice(0, 8)),
    JSON.stringify(sizes.length ? sizes : ['One Size']),
    JSON.stringify(colors.length ? colors : ['Black']),
    Math.max(0, Math.floor(Number(b.stock || 0))),
    Math.min(5, Math.max(1, Number(b.rating || 5))),
    Math.max(0, Math.floor(Number(b.reviewCount || 0))),
    b.badge ? String(b.badge).trim().slice(0, 32) : null,
    b.isFeatured ? 1 : 0,
    b.isNewArrival ? 1 : 0,
    b.isTrending ? 1 : 0,
    b.isBestSeller ? 1 : 0
  );

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ product: mapProductRow(row) });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const b = req.body || {};
  const title = String(b.title || existing.title).trim();
  const categorySlug = String(b.categorySlug || existing.category_slug).trim().toLowerCase();
  const originalPrice = Math.round(Number(b.originalPrice ?? existing.original_price));
  const discountedPrice =
    b.discountedPrice !== null && b.discountedPrice !== undefined && b.discountedPrice !== ''
      ? Math.round(Number(b.discountedPrice))
      : null;

  const images = Array.isArray(b.images)
    ? b.images.filter((u: unknown) => typeof u === 'string' && isSafeImageUrl(u))
    : safeJsonArray<string>(existing.images_json);

  if (title.length < 2 || originalPrice <= 0 || images.length === 0) {
    res.status(400).json({ error: 'Valid title, positive price, and at least one image are required.' });
    return;
  }

  const sizes = Array.isArray(b.sizes)
    ? b.sizes.map((s: unknown) => String(s).trim()).filter(Boolean)
    : safeJsonArray<string>(existing.sizes_json);
  const colors = Array.isArray(b.colors)
    ? b.colors.map((c: unknown) => String(c).trim()).filter(Boolean)
    : safeJsonArray<string>(existing.colors_json);

  db.prepare(`
    UPDATE products SET
      title = ?, description = ?, category_slug = ?, original_price = ?, discounted_price = ?,
      images_json = ?, sizes_json = ?, colors_json = ?, stock = ?, badge = ?,
      is_featured = ?, is_new_arrival = ?, is_trending = ?, is_best_seller = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title.slice(0, 140),
    String(b.description ?? existing.description).trim().slice(0, 2000),
    categorySlug,
    originalPrice,
    discountedPrice !== null && discountedPrice > 0 && discountedPrice < originalPrice ? discountedPrice : null,
    JSON.stringify(images.slice(0, 8)),
    JSON.stringify(sizes.length ? sizes : ['One Size']),
    JSON.stringify(colors.length ? colors : ['Black']),
    Math.max(0, Math.floor(Number(b.stock ?? existing.stock))),
    b.badge ? String(b.badge).trim().slice(0, 32) : null,
    b.isFeatured ? 1 : 0,
    b.isNewArrival ? 1 : 0,
    b.isTrending ? 1 : 0,
    b.isBestSeller ? 1 : 0,
    id
  );

  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ product: mapProductRow(row) });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ deleted: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200').all() as Array<Record<string, unknown>>;
  const orders = rows.map((r) => ({
    id: String(r.id),
    orderCode: String(r.order_code),
    customerId: r.customer_id ? String(r.customer_id) : null,
    customerName: String(r.customer_name),
    customerEmail: String(r.customer_email),
    customerPhone: String(r.customer_phone),
    deliveryAddress: String(r.delivery_address),
    city: String(r.city),
    postalCode: String(r.postal_code || ''),
    notes: String(r.notes || ''),
    paymentMethod: String(r.payment_method),
    paymentStatus: String(r.payment_status),
    orderStatus: String(r.order_status),
    subtotal: Number(r.subtotal),
    discountTotal: Number(r.discount_total),
    shippingFee: Number(r.shipping_fee),
    totalAmount: Number(r.total_amount),
    promoCode: String(r.promo_code || ''),
    items: safeJsonArray(r.items_json),
    createdAt: String(r.created_at),
  }));
  res.json({ orders });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const allowedStatuses = new Set(['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']);
  const allowedPay = new Set(['cod_pending', 'awaiting_transfer', 'paid', 'refunded']);

  const orderStatus = String(req.body?.orderStatus || '');
  const paymentStatus = String(req.body?.paymentStatus || '');

  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const nextOrderStatus = allowedStatuses.has(orderStatus) ? orderStatus : String(existing.order_status);
  const nextPayStatus = allowedPay.has(paymentStatus) ? paymentStatus : String(existing.payment_status);

  db.prepare("UPDATE orders SET order_status = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?").run(
    nextOrderStatus,
    nextPayStatus,
    id
  );
  res.json({ updated: true, orderStatus: nextOrderStatus, paymentStatus: nextPayStatus });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim();
  const image = String(req.body?.image || '/src/assets/images/atelier_fabric_craftsmanship_1796587636556.jpg').trim();

  if (name.length < 2) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  if (!isSafeImageUrl(image)) {
    res.status(400).json({ error: 'Please provide a valid category image URL.' });
    return;
  }

  const slug = slugify(name);
  if (!slug) {
    res.status(400).json({ error: 'Invalid category name.' });
    return;
  }
  const exists = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug);
  if (exists) {
    res.status(409).json({ error: 'A category with this name already exists.' });
    return;
  }

  const id = `cat_${crypto.randomUUID().slice(0, 8)}`;
  const maxOrder = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) as m FROM categories').get() as { m: number }).m;
  db.prepare('INSERT INTO categories (id, name, slug, description, image, sort_order) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    name.slice(0, 60),
    slug,
    description.slice(0, 300),
    image,
    maxOrder + 1
  );

  res.status(201).json({ category: { id, name, slug, description, image, sortOrder: maxOrder + 1 } });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = String(req.params.id || '');
  const info = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  res.json({ deleted: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const allowedKeys = new Set(['announcement', 'hero', 'promoBanner', 'about', 'contact', 'shipping']);
  const body = req.body || {};
  const upsert = db.prepare(
    "INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')"
  );
  for (const [key, val] of Object.entries(body)) {
    if (allowedKeys.has(key) && val && typeof val === 'object') {
      upsert.run(key, JSON.stringify(val));
    }
  }
  res.json({ settings: getAllSettings() });
});

app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
  const reviews = db
    .prepare('SELECT id, customer_name as customerName, location, rating, comment, product_title as productTitle, featured, created_at as createdAt FROM reviews ORDER BY created_at DESC')
    .all();
  res.json({ reviews });
});

app.post('/api/admin/reviews', requireAdmin, (req, res) => {
  const customerName = String(req.body?.customerName || '').trim();
  const location = String(req.body?.location || 'Karachi').trim();
  const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating || 5))));
  const comment = String(req.body?.comment || '').trim();
  const productTitle = String(req.body?.productTitle || '').trim();

  if (customerName.length < 2 || comment.length < 5) {
    res.status(400).json({ error: 'Customer name and review comment are required.' });
    return;
  }
  const id = `rev_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(
    'INSERT INTO reviews (id, customer_name, location, rating, comment, product_title, featured) VALUES (?, ?, ?, ?, ?, ?, 1)'
  ).run(id, customerName.slice(0, 80), location.slice(0, 80), rating, comment.slice(0, 600), productTitle.slice(0, 120));
  res.status(201).json({ id });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id = ?').run(String(req.params.id || ''));
  res.json({ deleted: true });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const customers = db
    .prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.city, u.created_at as createdAt,
        COUNT(o.id) as orderCount,
        COALESCE(SUM(o.total_amount), 0) as totalSpent
      FROM users u
      LEFT JOIN orders o ON (o.customer_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)) AND o.order_status != 'cancelled'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `)
    .all();
  res.json({ customers });
});

app.get('/api/admin/messages', requireAdmin, (_req, res) => {
  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 100').all();
  res.json({ messages });
});

app.patch('/api/admin/messages/:id', requireAdmin, (req, res) => {
  const status = req.body?.status === 'resolved' ? 'resolved' : 'new';
  db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, String(req.params.id || ''));
  res.json({ updated: true });
});

// ---------- VITE / STATIC SERVING ----------
async function startServer() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMART FASHION running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
