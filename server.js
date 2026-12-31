'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const fsPromises = require('node:fs/promises');
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const multer = require('multer');
const mysql = require('mysql2/promise');

const app = express();
const root = __dirname;
const port = Number(process.env.PORT || 8080);
const careerUploadDirectory = path.resolve(process.env.CAREER_UPLOAD_DIR || path.join(root, 'private_uploads', 'careers'));
fs.mkdirSync(careerUploadDirectory, { recursive: true, mode: 0o700 });
const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(48).toString('hex');
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || 'tulin_agrovet',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  charset: 'utf8mb4'
});

const categories = ['seeds', 'fertilizers', 'pesticides', 'vet', 'feed', 'equipment'];
const orderStatuses = ['pending', 'confirmed', 'processing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'refunded'];
const paymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
const enquiryStatuses = ['new', 'in_progress', 'resolved', 'closed'];
const careerApplicationStatuses = ['new', 'reviewing', 'shortlisted', 'interviewed', 'accepted', 'declined'];
const loginAttempts = new Map();
const careerSubmissionAttempts = new Map();

const careerFileTypes = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};
const careerUpload = multer({
  storage: multer.diskStorage({
    destination: careerUploadDirectory,
    filename: (req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${crypto.randomUUID()}${extension}`);
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (careerFileTypes[extension] !== file.mimetype) {
      return callback(new Error('Upload a PDF, DOC, or DOCX file.'));
    }
    callback(null, true);
  }
}).single('resume');

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '100kb' }));
app.use(session({
  name: 'tulin_admin_session',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000
  }
}));

const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const money = value => `KES ${Number(value || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const validChoice = (value, allowed, fallback) => allowed.includes(value) ? value : fallback;

function csrfToken(req) {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  return req.session.csrfToken;
}

function csrfField(req) {
  return `<input type="hidden" name="csrf_token" value="${escapeHtml(csrfToken(req))}">`;
}

function checkCsrf(req, res, next) {
  const supplied = req.body.csrf_token || req.get('x-csrf-token') || '';
  const suppliedBuffer = Buffer.from(String(supplied));
  const expectedBuffer = Buffer.from(String(req.session.csrfToken || ''));
  if (!expectedBuffer.length || suppliedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    return res.status(403).send('Invalid or expired security token.');
  }
  next();
}

function requireLogin(req, res, next) {
  if (!req.session.admin) return res.redirect('/admin/login');
  next();
}

function limitLoginAttempts(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const attempt = loginAttempts.get(key);
  if (attempt && now - attempt.startedAt < 15 * 60 * 1000 && attempt.count >= 10) {
    return res.status(429).send('Too many sign-in attempts. Try again in 15 minutes.');
  }
  if (!attempt || now - attempt.startedAt >= 15 * 60 * 1000) {
    loginAttempts.set(key, { startedAt: now, count: 0 });
  }
  next();
}

function limitCareerApplications(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const attempt = careerSubmissionAttempts.get(key);
  if (attempt && now - attempt.startedAt < 60 * 60 * 1000 && attempt.count >= 3) {
    return careerApplicationRedirect(res, '', 'rate-limited');
  }
  if (!attempt || now - attempt.startedAt >= 60 * 60 * 1000) {
    careerSubmissionAttempts.set(key, { startedAt: now, count: 0 });
  }
  careerSubmissionAttempts.get(key).count += 1;
  next();
}

function careerApplicationRedirect(res, applicationType, status) {
  const pages = {
    job: 'job-application.html',
    internship: 'internship-application.html',
    attachment: 'attachment-application.html'
  };
  const page = pages[applicationType] || 'careers.html';
  const section = page === 'careers.html' ? '#opportunity-types' : '#application-form';
  return res.redirect(`/${page}?career=${status}${section}`);
}

async function hasExpectedFileSignature(file) {
  const handle = await fsPromises.open(file.path, 'r');
  try {
    const header = Buffer.alloc(8);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    if (file.mimetype === 'application/pdf') return bytesRead >= 5 && header.subarray(0, 5).toString() === '%PDF-';
    if (file.mimetype === 'application/msword') return header.subarray(0, 8).equals(Buffer.from('D0CF11E0A1B11AE1', 'hex'));
    if (file.mimetype === careerFileTypes['.docx']) return bytesRead >= 4 && header.subarray(0, 4).equals(Buffer.from('504B0304', 'hex'));
    return false;
  } finally {
    await handle.close();
  }
}

function safeOriginalFilename(filename) {
  return path.basename(String(filename).replace(/\\/g, '/'))
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .slice(0, 255);
}

function page(title, content, user = null) {
  const nav = user ? `
    <div class="admin-shell">
      <aside class="sidebar">
        <h2>Tulin Agrovet</h2>
        <nav>
          <a href="/admin">Overview</a>
          <a href="/admin/products">Products</a>
          <a href="/admin/orders">Orders</a>
          <a href="/admin/customers">Customers</a>
          <a href="/admin/inventory">Inventory</a>
          <a href="/admin/enquiries">Enquiries</a>
          <a href="/admin/career-applications">Career applications</a>
          <a href="/">View store</a>
          <form method="post" action="/admin/logout">${csrfFieldFromSession(user.csrfToken)}<button class="nav-button">Sign out</button></form>
        </nav>
      </aside>
      <main class="admin-main">
        <header class="topbar"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(user.name)} · ${escapeHtml(user.role)}</span></header>
        <div class="content">${content}</div>
      </main>
    </div>` : `<main class="login-page"><section class="login-card"><h1 class="brand">${escapeHtml(title)}</h1>${content}</section></main>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} - Tulin Agrovet</title><link rel="stylesheet" href="/admin/assets/admin.css"></head><body>${nav}</body></html>`;
}

function csrfFieldFromSession(token) {
  return `<input type="hidden" name="csrf_token" value="${escapeHtml(token || '')}">`;
}

function adminUser(req) {
  return { ...req.session.admin, csrfToken: csrfToken(req) };
}

function showMessage(message) {
  return message ? `<p class="notice">${escapeHtml(message)}</p>` : '';
}

app.get('/admin/assets/admin.css', (req, res) => res.sendFile(path.join(root, 'admin', 'assets', 'admin.css')));

app.get('/admin/setup', asyncRoute(async (req, res) => {
  const [[{ count }]] = await pool.query("SELECT COUNT(*) AS count FROM admin_users WHERE role='super_admin' AND is_active=1");
  if (Number(count) > 0) return res.status(403).send('Admin setup is disabled because an active administrator already exists.');
  const content = `
    <p class="muted">Set up the first administrator account.</p>
    ${showMessage(req.query.message)}
    <form method="post" action="/admin/setup">
      ${csrfField(req)}
      <label class="form-field">Full name<input name="name" minlength="2" maxlength="100" required></label>
      <label class="form-field">Email address<input type="email" name="email" maxlength="190" required></label>
      <label class="form-field">Password (minimum 10 characters)<input type="password" name="password" minlength="10" required></label>
      <button class="btn" type="submit" style="width:100%">Create administrator</button>
    </form>`;
  res.send(page('Admin setup', content));
}));

app.post('/admin/setup', checkCsrf, asyncRoute(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
    return res.status(400).send('Enter a valid name, email and password of at least 10 characters.');
  }
  const [[{ count }]] = await pool.query("SELECT COUNT(*) AS count FROM admin_users WHERE role='super_admin' AND is_active=1");
  if (Number(count) > 0) return res.status(403).send('Admin setup is disabled because an active administrator already exists.');
  const passwordHash = await bcrypt.hash(password, 12);
  await pool.execute(
    "INSERT INTO admin_users (name,email,password_hash,role) VALUES (?,?,?,'super_admin')",
    [name, email, passwordHash]
  );
  res.redirect('/admin/login?message=Administrator%20created.%20Sign%20in%20to%20continue.');
}));

app.get(['/admin/login', '/admin'], asyncRoute(async (req, res) => {
  if (req.session.admin) return res.redirect('/admin/dashboard');
  const [[{ count }]] = await pool.query("SELECT COUNT(*) AS count FROM admin_users WHERE role='super_admin' AND is_active=1");
  const content = `
    ${Number(count) === 0 ? '<p class="muted">First time here? <a href="/admin/setup">Create the first administrator account</a>.</p>' : ''}
    ${showMessage(req.query.message)}
    ${req.query.error ? '<p class="error">Email or password is incorrect.</p>' : ''}
    <form method="post" action="/admin/login">
      ${csrfField(req)}
      <label class="form-field">Email address<input type="email" name="email" autocomplete="username" required></label>
      <label class="form-field">Password<input type="password" name="password" autocomplete="current-password" required></label>
      <button class="btn" type="submit" style="width:100%">Sign in</button>
    </form>`;
  res.send(page('Admin login', content));
}));

app.post('/admin/login', checkCsrf, limitLoginAttempts, asyncRoute(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const [admins] = await pool.execute(
    'SELECT id,name,email,password_hash,role,is_active FROM admin_users WHERE email=? LIMIT 1',
    [email]
  );
  const admin = admins[0];
  if (!admin || Number(admin.is_active) !== 1 || !(await bcrypt.compare(password, admin.password_hash))) {
    const attempt = loginAttempts.get(req.ip);
    if (attempt) attempt.count += 1;
    return res.redirect('/admin/login?error=1');
  }
  loginAttempts.delete(req.ip);
  req.session.regenerate(error => {
    if (error) return res.status(500).send('Could not start secure session.');
    req.session.admin = { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    req.session.save(saveError => {
      if (saveError) return res.status(500).send('Could not save secure session.');
      pool.execute('UPDATE admin_users SET last_login_at=NOW() WHERE id=?', [admin.id])
        .then(() => res.redirect('/admin/dashboard'))
        .catch(err => res.status(500).send(escapeHtml(err.message)));
    });
  });
}));

app.post('/admin/logout', requireLogin, checkCsrf, (req, res, next) => {
  req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie('tulin_admin_session');
    res.redirect('/admin/login');
  });
});

app.post('/api/career-applications', limitCareerApplications, (req, res, next) => {
  careerUpload(req, res, error => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return careerApplicationRedirect(res, req.body && req.body.application_type, 'file-too-large');
    }
    if (error instanceof multer.MulterError || error.message === 'Upload a PDF, DOC, or DOCX file.') {
      return careerApplicationRedirect(res, req.body && req.body.application_type, 'invalid-file');
    }
    next(error);
  });
}, asyncRoute(async (req, res) => {
  const uploadedFile = req.file;
  const cleanupUpload = async () => {
    if (!uploadedFile) return;
    try {
      await fsPromises.unlink(uploadedFile.path);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  };

  const applicationType = String(req.body.application_type || '');
  if (String(req.body.company_website || '').trim()) {
    await cleanupUpload();
    return careerApplicationRedirect(res, applicationType, 'submitted');
  }

  const fullName = String(req.body.full_name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const roleInterest = String(req.body.role_interest || '').trim();
  const institution = String(req.body.institution || '').trim();
  const coverLetter = String(req.body.cover_letter || '').trim();
  const validTypes = ['job', 'internship', 'attachment'];
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (!uploadedFile || !validTypes.includes(applicationType) ||
      fullName.length < 2 || fullName.length > 150 ||
      !validEmail || email.length > 190 ||
      phone.length < 7 || phone.length > 30 ||
      roleInterest.length < 2 || roleInterest.length > 150 ||
      (applicationType !== 'job' && institution.length < 2) ||
      institution.length > 180 || coverLetter.length > 4000 ||
      req.body.consent !== 'yes') {
    await cleanupUpload();
    return careerApplicationRedirect(res, applicationType, 'invalid');
  }

  if (!(await hasExpectedFileSignature(uploadedFile))) {
    await cleanupUpload();
    return careerApplicationRedirect(res, applicationType, 'invalid-file');
  }

  const originalFilename = safeOriginalFilename(uploadedFile.originalname);
  try {
    await pool.execute(
      `INSERT INTO career_applications
        (application_type,full_name,email,phone,role_interest,institution,cover_letter,
         resume_storage_name,resume_original_name,resume_mime_type,resume_size_bytes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [
        applicationType, fullName, email, phone, roleInterest, institution || null,
        coverLetter || null, uploadedFile.filename, originalFilename,
        uploadedFile.mimetype, uploadedFile.size
      ]
    );
  } catch (error) {
    await cleanupUpload();
    throw error;
  }

  careerApplicationRedirect(res, applicationType, 'submitted');
}));

app.get('/admin/career-applications', requireLogin, asyncRoute(async (req, res) => {
  const [applications] = await pool.query('SELECT * FROM career_applications ORDER BY created_at DESC LIMIT 300');
  const rows = applications.map(application => `<tr>
    <td><strong>${escapeHtml(application.full_name)}</strong><br>${escapeHtml(application.email)}<br>${escapeHtml(application.phone)}</td>
    <td>${escapeHtml(application.application_type)}</td>
    <td>${escapeHtml(application.role_interest)}${application.institution ? `<br><small>${escapeHtml(application.institution)}</small>` : ''}</td>
    <td>${escapeHtml(application.cover_letter || '')}</td>
    <td><span class="badge ${escapeHtml(application.status)}">${escapeHtml(application.status)}</span></td>
    <td><a class="btn secondary" href="/admin/career-applications/${Number(application.id)}/resume">Download ${escapeHtml(application.resume_original_name)}</a></td>
    <td><form method="post" action="/admin/career-applications/update">${csrfField(req)}
      <input type="hidden" name="id" value="${Number(application.id)}">
      <select name="status">${careerApplicationStatuses.map(status => `<option value="${status}" ${application.status === status ? 'selected' : ''}>${status.replaceAll('_', ' ')}</option>`).join('')}</select>
      <button class="btn" type="submit">Update</button>
    </form></td>
  </tr>`).join('');
  const content = `<section class="panel"><h3>Job, internship & attachment applications</h3>
    <table><thead><tr><th>Applicant</th><th>Type</th><th>Interest</th><th>Introduction</th><th>Status</th><th>Attachment</th><th>Review</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="7">No career applications received.</td></tr>'}</tbody></table></section>`;
  res.send(page('Career applications', content, adminUser(req)));
}));

app.post('/admin/career-applications/update', requireLogin, checkCsrf, asyncRoute(async (req, res) => {
  const id = Number.parseInt(req.body.id, 10);
  if (!Number.isInteger(id) || id < 1) return res.status(400).send('Invalid application id.');
  const status = validChoice(req.body.status, careerApplicationStatuses, 'new');
  await pool.execute('UPDATE career_applications SET status=? WHERE id=?', [status, id]);
  res.redirect('/admin/career-applications');
}));

app.get('/admin/career-applications/:id/resume', requireLogin, asyncRoute(async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) return res.status(400).send('Invalid application id.');
  const [rows] = await pool.execute('SELECT resume_storage_name,resume_original_name FROM career_applications WHERE id=? LIMIT 1', [id]);
  const application = rows[0];
  if (!application || !/^[0-9a-f-]{36}\.(pdf|doc|docx)$/i.test(application.resume_storage_name)) {
    return res.status(404).send('Application attachment not found.');
  }
  const filePath = path.join(careerUploadDirectory, application.resume_storage_name);
  res.download(filePath, application.resume_original_name, error => {
    if (!error || res.headersSent) return;
    if (error.code === 'ENOENT') return res.status(404).send('Stored application attachment is missing.');
    next(error);
  });
}));

app.get('/admin/dashboard', requireLogin, asyncRoute(async (req, res) => {
  const [[orderMetrics]] = await pool.query(`SELECT COUNT(*) AS total_orders,
    SUM(payment_status='paid' AND DATE(created_at)=CURRENT_DATE) AS paid_orders_today,
    COALESCE(SUM(CASE WHEN payment_status='paid' AND DATE(created_at)=CURRENT_DATE THEN total_amount ELSE 0 END),0) AS sales_today,
    SUM(status='pending') AS pending_orders FROM orders`);
  const [[{ low_stock }]] = await pool.query('SELECT COUNT(*) AS low_stock FROM products WHERE is_active=1 AND stock_quantity<=low_stock_threshold');
  const [[{ new_enquiries }]] = await pool.query("SELECT COUNT(*) AS new_enquiries FROM enquiries WHERE status='new'");
  const [[{ new_career_applications }]] = await pool.query("SELECT COUNT(*) AS new_career_applications FROM career_applications WHERE status='new'");
  const [orders] = await pool.query('SELECT order_number,customer_name,total_amount,status,created_at FROM orders ORDER BY created_at DESC LIMIT 8');
  const [products] = await pool.query('SELECT name,sku,stock_quantity,low_stock_threshold FROM products WHERE is_active=1 AND stock_quantity<=low_stock_threshold ORDER BY stock_quantity LIMIT 8');
  const metric = (label, value) => `<article class="metric-card"><span class="muted">${label}</span><strong>${value}</strong></article>`;
  const orderRows = orders.map(order => `<tr><td>${escapeHtml(order.order_number)}</td><td>${escapeHtml(order.customer_name)}</td><td>${money(order.total_amount)}</td><td><span class="badge ${escapeHtml(order.status)}">${escapeHtml(order.status)}</span></td></tr>`).join('');
  const productRows = products.map(product => `<tr><td>${escapeHtml(product.name)}</td><td>${escapeHtml(product.sku)}</td><td><span class="badge pending">${Number(product.stock_quantity)} left</span></td></tr>`).join('');
  const content = `
    <div class="metric-grid">
      ${metric('Total orders', Number(orderMetrics.total_orders || 0))}
      ${metric('Paid sales today', money(orderMetrics.sales_today))}
      ${metric('Pending orders', Number(orderMetrics.pending_orders || 0))}
      ${metric('Low-stock products', Number(low_stock))}
      ${metric('New enquiries', Number(new_enquiries))}
      ${metric('New career applications', Number(new_career_applications))}
    </div>
    <div class="grid-2">
      <section class="panel"><h3>Recent orders</h3><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>${orderRows || '<tr><td colspan="4">No orders recorded yet.</td></tr>'}</tbody></table></section>
      <section class="panel"><h3>Low stock</h3><table><thead><tr><th>Product</th><th>SKU</th><th>Stock</th></tr></thead><tbody>${productRows || '<tr><td colspan="3">No low-stock products.</td></tr>'}</tbody></table></section>
    </div>`;
  res.send(page('Overview', content, adminUser(req)));
}));

app.get('/admin/products', requireLogin, asyncRoute(async (req, res) => {
  const [categoriesRows] = await pool.query('SELECT id,name FROM categories ORDER BY sort_order,name');
  const [products] = await pool.query('SELECT p.*,c.name AS category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.name');
  const rows = products.map(product => `<tr>
    <td>${product.image_url ? `<img class="table-thumb" src="${escapeHtml(product.image_url)}" alt="">` : ''}</td>
    <td>${escapeHtml(product.name)}</td><td>${escapeHtml(product.sku)}</td><td>${escapeHtml(product.category_name || '')}</td>
    <td>${money(product.price)}</td><td>${Number(product.stock_quantity)}</td>
    <td><a class="btn secondary" href="/admin/products?edit=${Number(product.id)}">Edit</a></td>
  </tr>`).join('');
  const editing = products.find(product => Number(product.id) === Number(req.query.edit)) || {};
  const field = (label, name, type = 'text', value = '', attributes = '') =>
    `<label class="form-field">${label}<input type="${type}" name="${name}" value="${escapeHtml(value)}" ${attributes}></label>`;
  const categoryOptions = categoriesRows.map(category => `<option value="${Number(category.id)}" ${Number(editing.category_id) === Number(category.id) ? 'selected' : ''}>${escapeHtml(category.name)}</option>`).join('');
  const form = `
    ${showMessage(req.query.message)}
    <section class="panel"><h3>${editing.id ? 'Edit product' : 'Add product'}</h3>
      <form method="post" action="/admin/products/save">
        ${csrfField(req)}<input type="hidden" name="id" value="${Number(editing.id || 0)}">
        <div class="grid-2">
          ${field('Product name *','name','text',editing.name || '', 'required maxlength="180"')}
          ${field('SKU *','sku','text',editing.sku || '', 'required maxlength="80"')}
          ${field('URL slug *','slug','text',editing.slug || '', 'required maxlength="200"')}
          <label class="form-field">Category<select name="category_id"><option value="">Uncategorised</option>${categoryOptions}</select></label>
          ${field('Price (KES) *','price','number',editing.price ?? '0', 'required min="0" step="0.01"')}
          ${field('Compare-at price','compare_at_price','number',editing.compare_at_price ?? '', 'min="0" step="0.01"')}
          ${field('Stock quantity','stock_quantity','number',editing.stock_quantity ?? '0', 'min="0" step="1"')}
          ${field('Low-stock threshold','low_stock_threshold','number',editing.low_stock_threshold ?? '5', 'min="0" step="1"')}
          ${field('Package size','package_size','text',editing.package_size || '')}
          ${field('Image URL','image_url','url',editing.image_url || '')}
          ${field('Active ingredient','active_ingredient','text',editing.active_ingredient || '')}
          <label class="form-field">Usage instructions<textarea name="usage_instructions">${escapeHtml(editing.usage_instructions || '')}</textarea></label>
          <label class="form-field" style="grid-column:1/-1">Description<textarea name="description">${escapeHtml(editing.description || '')}</textarea></label>
          <label><input type="checkbox" name="is_featured" ${Number(editing.is_featured) ? 'checked' : ''}> Featured</label>
          <label><input type="checkbox" name="is_active" ${editing.id ? (Number(editing.is_active) ? 'checked' : '') : 'checked'}> Active</label>
        </div><button class="btn" type="submit">${editing.id ? 'Save changes' : 'Create product'}</button>
        ${editing.id ? '<a class="btn secondary" href="/admin/products">Cancel</a>' : ''}
      </form>
    </section>
    <section class="panel"><h3>All products</h3><table><thead><tr><th>Image</th><th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No products found.</td></tr>'}</tbody></table></section>`;
  res.send(page('Products', form, adminUser(req)));
}));

app.post('/admin/products/save', requireLogin, checkCsrf, asyncRoute(async (req, res) => {
  const id = Number.parseInt(req.body.id, 10) || 0;
  const name = String(req.body.name || '').trim();
  const sku = String(req.body.sku || '').trim();
  const slug = String(req.body.slug || '').trim().toLowerCase();
  const price = Number(req.body.price);
  const stock = Number.parseInt(req.body.stock_quantity, 10);
  const threshold = Number.parseInt(req.body.low_stock_threshold, 10);
  const categoryId = Number.parseInt(req.body.category_id, 10) || null;
  if (!name || !sku || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !Number.isFinite(price) || price < 0 ||
      !Number.isInteger(stock) || stock < 0 || !Number.isInteger(threshold) || threshold < 0) {
    return res.status(400).send('Check product name, SKU, lowercase URL slug, price and inventory values.');
  }
  const fields = [
    categoryId, sku, name, slug, String(req.body.description || '').trim(),
    String(req.body.active_ingredient || '').trim(), String(req.body.usage_instructions || '').trim(),
    String(req.body.package_size || '').trim(), price,
    req.body.compare_at_price === '' ? null : Number(req.body.compare_at_price),
    stock, threshold, String(req.body.image_url || '').trim(),
    req.body.is_featured ? 1 : 0, req.body.is_active ? 1 : 0
  ];
  if (fields[9] !== null && (!Number.isFinite(fields[9]) || fields[9] < 0)) return res.status(400).send('Compare-at price must be a non-negative number.');
  if (id) {
    await pool.execute(`UPDATE products SET category_id=?,sku=?,name=?,slug=?,description=?,active_ingredient=?,usage_instructions=?,package_size=?,price=?,compare_at_price=?,stock_quantity=?,low_stock_threshold=?,image_url=?,is_featured=?,is_active=? WHERE id=?`, [...fields, id]);
  } else {
    await pool.execute(`INSERT INTO products (category_id,sku,name,slug,description,active_ingredient,usage_instructions,package_size,price,compare_at_price,stock_quantity,low_stock_threshold,image_url,is_featured,is_active) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, fields);
  }
  res.redirect('/admin/products?message=Product%20saved');
}));

app.get('/admin/orders', requireLogin, asyncRoute(async (req, res) => {
  const [orders] = await pool.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 300');
  const rows = orders.map(order => `<tr><td>${escapeHtml(order.order_number)}<br><small>${escapeHtml(order.customer_name)}</small></td>
    <td>${escapeHtml(order.customer_phone)}</td><td>${money(order.total_amount)}</td>
    <td><form method="post" action="/admin/orders/update">${csrfField(req)}<input type="hidden" name="id" value="${Number(order.id)}">
      <select name="status">${orderStatuses.map(status => `<option value="${status}" ${order.status === status ? 'selected' : ''}>${status.replaceAll('_',' ')}</option>`).join('')}</select>
      <select name="payment_status">${paymentStatuses.map(status => `<option value="${status}" ${order.payment_status === status ? 'selected' : ''}>${status}</option>`).join('')}</select>
      <button class="btn" type="submit">Update</button></form></td><td>${escapeHtml(new Date(order.created_at).toLocaleString())}</td></tr>`).join('');
  res.send(page('Orders', `<section class="panel"><h3>Orders</h3><table><thead><tr><th>Order / Customer</th><th>Phone</th><th>Total</th><th>Status</th><th>Date</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No orders recorded yet.</td></tr>'}</tbody></table></section>`, adminUser(req)));
}));

app.post('/admin/orders/update', requireLogin, checkCsrf, asyncRoute(async (req, res) => {
  const status = validChoice(req.body.status, orderStatuses, 'pending');
  const paymentStatus = validChoice(req.body.payment_status, paymentStatuses, 'pending');
  const id = Number.parseInt(req.body.id, 10);
  if (!Number.isInteger(id) || id < 1) return res.status(400).send('Invalid order id.');
  await pool.execute('UPDATE orders SET status=?,payment_status=? WHERE id=?', [status, paymentStatus, id]);
  res.redirect('/admin/orders');
}));

app.get('/admin/enquiries', requireLogin, asyncRoute(async (req, res) => {
  const [enquiries] = await pool.query('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 300');
  const rows = enquiries.map(item => `<tr><td><strong>${escapeHtml(item.first_name)} ${escapeHtml(item.last_name)}</strong><br>${escapeHtml(item.email)}<br>${escapeHtml(item.phone || '')}</td>
    <td>${escapeHtml(item.subject)}</td><td>${escapeHtml(item.message)}</td><td><form method="post" action="/admin/enquiries/update">${csrfField(req)}
    <input type="hidden" name="id" value="${Number(item.id)}"><select name="status">${enquiryStatuses.map(status => `<option value="${status}" ${item.status === status ? 'selected' : ''}>${status.replaceAll('_',' ')}</option>`).join('')}</select>
    <textarea name="admin_reply" placeholder="Internal reply / follow-up note">${escapeHtml(item.admin_reply || '')}</textarea><button class="btn" type="submit">Save</button></form></td></tr>`).join('');
  res.send(page('Enquiries', `<section class="panel"><h3>Customer enquiries</h3><table><thead><tr><th>Customer</th><th>Subject</th><th>Message</th><th>Follow-up</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No enquiries received.</td></tr>'}</tbody></table></section>`, adminUser(req)));
}));

app.post('/admin/enquiries/update', requireLogin, checkCsrf, asyncRoute(async (req, res) => {
  const status = validChoice(req.body.status, enquiryStatuses, 'new');
  const id = Number.parseInt(req.body.id, 10);
  if (!Number.isInteger(id) || id < 1) return res.status(400).send('Invalid enquiry id.');
  await pool.execute('UPDATE enquiries SET status=?,admin_reply=? WHERE id=?', [status, String(req.body.admin_reply || '').trim(), id]);
  res.redirect('/admin/enquiries');
}));

app.get('/admin/customers', requireLogin, asyncRoute(async (req, res) => {
  const [customers] = await pool.query(`SELECT c.*,COUNT(o.id) AS order_count,COALESCE(SUM(o.total_amount),0) AS lifetime_value
    FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id ORDER BY c.created_at DESC LIMIT 500`);
  const rows = customers.map(customer => `<tr><td>${escapeHtml(customer.name)}</td><td>${escapeHtml(customer.phone)}</td><td>${escapeHtml(customer.email || '')}</td><td>${Number(customer.order_count)}</td><td>${money(customer.lifetime_value)}</td></tr>`).join('');
  res.send(page('Customers', `<section class="panel"><h3>Customers</h3><table><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Orders</th><th>Lifetime value</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No customers recorded yet.</td></tr>'}</tbody></table></section>`, adminUser(req)));
}));

app.get('/admin/inventory', requireLogin, asyncRoute(async (req, res) => {
  const [products] = await pool.query('SELECT p.*,c.name AS category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.stock_quantity,p.name');
  const rows = products.map(product => `<tr><td>${escapeHtml(product.name)}</td><td>${escapeHtml(product.category_name || '')}</td><td>${escapeHtml(product.sku)}</td><td>${Number(product.stock_quantity)}</td><td>${Number(product.low_stock_threshold)}</td><td><span class="badge ${Number(product.stock_quantity) <= Number(product.low_stock_threshold) ? 'pending' : 'delivered'}">${Number(product.stock_quantity) <= Number(product.low_stock_threshold) ? 'Low stock' : 'Available'}</span></td></tr>`).join('');
  res.send(page('Inventory', `<section class="panel"><h3>Stock levels</h3><table><thead><tr><th>Product</th><th>Category</th><th>SKU</th><th>On hand</th><th>Threshold</th><th>Status</th></tr></thead><tbody>${rows || '<tr><td colspan="6">No products found.</td></tr>'}</tbody></table></section>`, adminUser(req)));
}));

app.use((req, res, next) => {
  if (/^\/(?:admin|database|node_modules|private_uploads)(?:\/|$)/.test(req.path) || /^\/(?:server\.js|package(?:-lock)?\.json|README\.md|\.gitignore)$/i.test(req.path)) {
    return res.status(404).send('Not found.');
  }
  next();
});
app.use(express.static(root, { dotfiles: 'deny', index: false, fallthrough: true }));
app.get('/', (req, res) => res.sendFile(path.join(root, 'index.html')));

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).send(process.env.NODE_ENV === 'production' ? 'An internal error occurred.' : escapeHtml(error.message));
});

async function start() {
  await pool.query('SELECT 1');
  app.listen(port, () => {
    console.log(`Tulin Agrovet server running at http://localhost:${port}`);
    console.log(`Admin dashboard: http://localhost:${port}/admin/login`);
  });
}

start().catch(error => {
  console.error('Could not connect to MySQL. Check DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD.');
  console.error(error.message);
  process.exitCode = 1;
});
