/* ========================================
   TULIN AGROVET - JAVASCRIPT
   ======================================== */

const productImageById = {
  p1: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=85',
  p2: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85',
  p3: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=85',
  p4: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=900&q=85',
  p5: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=85',
  p6: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85',
  p7: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85',
  p8: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=85',
  p9: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=85',
  p10: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85',
  p11: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=85',
  p12: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=85',
  p13: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=900&q=85',
  p14: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=85',
  p15: 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?auto=format&fit=crop&w=900&q=85',
  p16: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85',
  p17: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=900&q=85',
  p18: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85'
};

/* ---- Cart State ---- */
let cart = [];
try {
  const storedCart = JSON.parse(localStorage.getItem('tulin_cart') || '[]');
  if (Array.isArray(storedCart)) {
    cart = storedCart
      .filter(item => item && item.id)
      .map(item => ({
        id: String(item.id),
        name: String(item.name || 'Product'),
        price: Number(item.price) || 0,
        category: String(item.category || ''),
        img: productImageById[String(item.id)] || String(item.img || ''),
        qty: Math.max(1, parseInt(item.qty, 10) || 1)
      }));
  }
} catch (error) {
  localStorage.removeItem('tulin_cart');
}

let couponApplied = false;

function saveCart() {
  localStorage.setItem('tulin_cart', JSON.stringify(cart));
  updateCartCount();
}

function updateCartCount() {
  const total = cart.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('.cart-count').forEach(el => el.textContent = total);
}

function addToCart(id, name, price, category, img) {
  img = productImageById[id] || img;
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id, name, price: Number(price), category, img, qty: 1 });
  }
  saveCart();
  showToast(`<i class="fas fa-check-circle"></i> "${name}" added to cart!`, 'success');
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function updateCartQty(id, qty) {
  const item = cart.find(i => i.id === id);
  if (item) {
    const nextQty = parseInt(qty, 10);
    item.qty = Number.isFinite(nextQty) ? Math.max(1, nextQty) : 1;
    saveCart();
    renderCart();
  }
}

function renderCart() {
  const section = document.getElementById('cart-items-section');
  const summarySection = document.getElementById('order-summary-section');
  if (!section) return;

  if (cart.length === 0) {
    section.innerHTML = `
      <div class="empty-cart">
        <i class="fas fa-shopping-basket"></i>
        <h3>Your Cart is Empty</h3>
        <p>You haven't added any products yet. Start shopping!</p>
        <a href="shop.html" class="btn btn-primary"><i class="fas fa-store"></i> Browse Products</a>
      </div>`;
    if (summarySection) summarySection.style.display = 'none';
    return;
  }

  if (summarySection) summarySection.style.display = 'block';

  const rows = cart.map(item => `
    <tr>
      <td>
        <div class="cart-product-info">
          <img src="${item.img}" alt="${item.name}" class="cart-product-img">
          <div>
            <div class="cart-product-name">${item.name}</div>
            <div class="cart-product-meta">${item.category}</div>
          </div>
        </div>
      </td>
      <td>KES ${item.price.toLocaleString()}</td>
      <td>
        <div class="quantity-control">
          <button class="qty-btn" onclick="updateCartQty('${item.id}', ${item.qty - 1})">−</button>
          <input class="qty-input" type="number" value="${item.qty}" min="1" onchange="updateCartQty('${item.id}', this.value)">
          <button class="qty-btn" onclick="updateCartQty('${item.id}', ${item.qty + 1})">+</button>
        </div>
      </td>
      <td>KES ${(item.price * item.qty).toLocaleString()}</td>
      <td><span class="cart-remove" onclick="removeFromCart('${item.id}')"><i class="fas fa-trash-alt"></i></span></td>
    </tr>`).join('');

  section.innerHTML = `
    <div class="cart-table-wrap">
      <table class="cart-table">
        <thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="cart-coupon">
        <input type="text" id="coupon-input" placeholder="Enter coupon code (try TULIN10)...">
        <button class="btn btn-outline" onclick="applyCoupon()"><i class="fas fa-tag"></i> Apply</button>
      </div>
    </div>`;

  updateOrderSummary();
}

function updateOrderSummary() {
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = couponApplied && subtotal >= 2000 ? subtotal * 0.10 : 0;
  const discountedSubtotal = subtotal - discount;
  const shipping = discountedSubtotal > 5000 ? 0 : 300;
  const total = discountedSubtotal + shipping;
  const el = document.getElementById('summary-rows');
  if (el) el.innerHTML = `
    <div class="summary-row"><span>Subtotal</span><span>KES ${subtotal.toLocaleString()}</span></div>
    ${discount > 0 ? `<div class="summary-row"><span>Discount (TULIN10)</span><span>-KES ${discount.toLocaleString()}</span></div>` : ''}
    <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? '<span style="color:#10B981;font-weight:600">Free</span>' : 'KES ' + shipping.toLocaleString()}</span></div>
    <div class="summary-row"><span style="font-size:0.78rem;color:var(--text-gray)">Free shipping on orders above KES 5,000</span><span></span></div>
    <div class="summary-row total"><span>Total</span><span>KES ${total.toLocaleString()}</span></div>`;
}

function applyCoupon() {
  const code = (document.getElementById('coupon-input')?.value || '').trim().toUpperCase();
  if (code === 'TULIN10') {
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    if (subtotal < 2000) {
      couponApplied = false;
      showToast('<i class="fas fa-exclamation-circle"></i> TULIN10 requires an order of at least KES 2,000', 'error');
    } else {
      couponApplied = true;
      updateOrderSummary();
      showToast('<i class="fas fa-tag"></i> 10% discount coupon applied!', 'success');
    }
  } else if (code === '') {
    couponApplied = false;
    showToast('<i class="fas fa-exclamation-circle"></i> Please enter a coupon code', 'error');
  } else {
    couponApplied = false;
    showToast('<i class="fas fa-times-circle"></i> Invalid coupon code', 'error');
  }
  if (!couponApplied) updateOrderSummary();
}

function checkout() {
  if (cart.length === 0) { showToast('<i class="fas fa-exclamation-circle"></i> Your cart is empty!', 'error'); return; }
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = couponApplied && subtotal >= 2000 ? subtotal * 0.10 : 0;
  const discountedSubtotal = subtotal - discount;
  const shipping = discountedSubtotal > 5000 ? 0 : 300;
  const total = discountedSubtotal + shipping;
  const discountLine = discount > 0 ? `\nDiscount (TULIN10): -KES ${discount.toLocaleString()}` : '';
  const delivery = document.getElementById('delivery-option')?.value || 'To be confirmed';
  const msg = encodeURIComponent(`Hello Tulin Agrovet! I'd like to place an order:\n\n${cart.map(i => `• ${i.name} x${i.qty} = KES ${(i.price * i.qty).toLocaleString()}`).join('\n')}\n\nSubtotal: KES ${subtotal.toLocaleString()}${discountLine}\nShipping: ${shipping === 0 ? 'Free' : `KES ${shipping.toLocaleString()}`}\nTotal: KES ${total.toLocaleString()}\nDelivery: ${delivery}\n\nPlease confirm availability and payment instructions.`);
  window.open(`https://wa.me/254714443999?text=${msg}`, '_blank');
}

/* ---- Hero Slider ---- */
function initSlider() {
  const slides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.slider-dot');
  if (!slides.length) return;

  let current = 0;
  let timer;

  function goTo(idx) {
    slides[current].classList.remove('active');
    dots[current]?.classList.remove('active');
    current = (idx + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots[current]?.classList.add('active');
  }

  function start() { timer = setInterval(() => goTo(current + 1), 5000); }
  function stop() { clearInterval(timer); }

  document.querySelector('.slider-arrow.next')?.addEventListener('click', () => { stop(); goTo(current + 1); start(); });
  document.querySelector('.slider-arrow.prev')?.addEventListener('click', () => { stop(); goTo(current - 1); start(); });
  dots.forEach((d, i) => d.addEventListener('click', () => { stop(); goTo(i); start(); }));
  start();
}

/* ---- Sticky Header ---- */
function initStickyHeader() {
  const siteHeader = document.querySelector('.site-header');
  if (!siteHeader) return;
  window.addEventListener('scroll', () => {
    siteHeader.classList.toggle('scrolled', window.scrollY > 80);
  });
}

/* ---- Mobile Menu ---- */
function initMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  if (!toggle || !nav) return;
  const topBarLeft = document.querySelector('.top-bar-left');
  const topBarRight = document.querySelector('.top-bar-right');
  const topBar = document.querySelector('.top-bar');
  const headerSearch = document.querySelector('.header-search');
  const headerActions = document.querySelector('.header-actions');

  const details = document.createElement('div');
  details.className = 'mobile-menu-details';

  const contactDetails = document.createElement('div');
  contactDetails.className = 'mobile-menu-contacts';
  if (topBarLeft) contactDetails.append(topBarLeft.cloneNode(true));
  if (topBarRight) contactDetails.append(topBarRight.cloneNode(true));

  const headerDetails = document.createElement('div');
  headerDetails.className = 'mobile-menu-header-details';
  if (headerSearch) headerDetails.append(headerSearch.cloneNode(true));
  if (headerActions) headerDetails.append(headerActions.cloneNode(true));

  if (contactDetails.childElementCount) details.append(contactDetails);
  if (headerDetails.childElementCount) details.append(headerDetails);
  if (details.childElementCount) nav.prepend(details);

  if (topBar && topBarRight && details.childElementCount) {
    const desktopToggle = document.createElement('button');
    desktopToggle.type = 'button';
    desktopToggle.className = 'top-bar-menu-toggle';
    desktopToggle.setAttribute('aria-controls', 'top-bar-menu-panel');
    desktopToggle.setAttribute('aria-expanded', 'false');
    desktopToggle.setAttribute('aria-label', 'Open contact and header menu');
    desktopToggle.innerHTML = '<i class="fas fa-bars" aria-hidden="true"></i>';

    const desktopPanel = details.cloneNode(true);
    desktopPanel.id = 'top-bar-menu-panel';
    desktopPanel.classList.add('top-bar-menu-panel');

    topBarRight.append(desktopToggle);
    topBar.append(desktopPanel);

    desktopToggle.addEventListener('click', () => {
      const open = topBar.classList.toggle('menu-open');
      desktopToggle.setAttribute('aria-expanded', String(open));
      desktopToggle.setAttribute('aria-label', open ? 'Close contact and header menu' : 'Open contact and header menu');
      desktopToggle.innerHTML = `<i class="fas fa-${open ? 'times' : 'bars'}" aria-hidden="true"></i>`;
    });
  }

  nav.id = nav.id || 'main-navigation';
  toggle.setAttribute('aria-controls', nav.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Open navigation menu');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.innerHTML = open ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.nextElementSibling?.classList.contains('dropdown-menu')) {
      link.addEventListener('click', e => {
        if (window.innerWidth <= 768) {
          e.preventDefault();
          link.nextElementSibling.style.display =
            link.nextElementSibling.style.display === 'block' ? 'none' : 'block';
        }
      });
    }
  });
}

/* ---- Scroll Top ---- */
function initScrollTop() {
  const btn = document.querySelector('.scroll-top');
  if (!btn) return;
  window.addEventListener('scroll', () => btn.classList.toggle('show', window.scrollY > 400));
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ---- Shop Filters ---- */
function initShopFilters() {
  const items = document.querySelectorAll('.category-filter-item');
  const cards = document.querySelectorAll('.product-card[data-category]');
  if (!items.length) return;

  const applyFilters = () => {
    const activeItem = document.querySelector('.category-filter-item.active');
    const cat = activeItem?.dataset.category || 'all';
    const min = parseInt(document.getElementById('min-price')?.value, 10);
    const max = parseInt(document.getElementById('max-price')?.value, 10);
    const query = new URLSearchParams(window.location.search).get('q')?.trim().toLowerCase();
    let visible = 0;
    cards.forEach(card => {
      const price = parseInt(card.dataset.price || 0, 10);
      const categoryMatch = cat === 'all' || card.dataset.category === cat;
      const priceMatch = (!Number.isFinite(min) || price >= min) && (!Number.isFinite(max) || price <= max);
      const searchMatch = !query || (card.dataset.name || '').toLowerCase().includes(query) ||
        (card.dataset.category || '').toLowerCase().includes(query);
      const show = categoryMatch && priceMatch && searchMatch;
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    const countEl = document.querySelector('.toolbar-left');
    if (countEl) countEl.textContent = `Showing ${visible} product${visible !== 1 ? 's' : ''}`;
  };

  items.forEach(item => {
    item.addEventListener('click', () => {
      items.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      applyFilters();
    });
  });

  const categoryAliases = {
    seeds: 'Seeds',
    fertilizers: 'Fertilizers',
    pesticides: 'Pesticides',
    vet: 'Vet Drugs',
    equipment: 'Equipment',
    feed: 'Animal Feed'
  };
  const requestedCategory = new URLSearchParams(window.location.search).get('cat')?.toLowerCase();
  const categoryName = categoryAliases[requestedCategory];
  if (categoryName) {
    items.forEach(item => item.classList.toggle('active', item.dataset.category === categoryName));
  }
  applyFilters();
}

/* ---- Price Filter ---- */
function applyPriceFilter() {
  const minInput = document.getElementById('min-price');
  const maxInput = document.getElementById('max-price');
  const minValue = parseInt(minInput?.value, 10);
  const maxValue = parseInt(maxInput?.value, 10);
  const min = Number.isFinite(minValue) ? Math.max(0, minValue) : 0;
  const max = Number.isFinite(maxValue) ? Math.max(min, maxValue) : 999999;
  if (minInput) minInput.value = min;
  if (maxInput) maxInput.value = max;
  const cards = document.querySelectorAll('.product-card[data-price]');
  const activeItem = document.querySelector('.category-filter-item.active');
  const cat = activeItem?.dataset.category || 'all';
  const query = new URLSearchParams(window.location.search).get('q')?.trim().toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const price = parseInt(card.dataset.price || 0);
    const categoryMatch = cat === 'all' || card.dataset.category === cat;
    const searchMatch = !query || (card.dataset.name || '').toLowerCase().includes(query) ||
      (card.dataset.category || '').toLowerCase().includes(query);
    const show = price >= min && price <= max && categoryMatch && searchMatch;
    card.style.display = show ? '' : 'none';
    if (show) visible++;
  });
  showToast(`<i class="fas fa-filter"></i> Showing ${visible} products in price range`, 'success');
}

/* ---- Sort ---- */
function initSort() {
  const sel = document.querySelector('.sort-select');
  if (!sel) return;
  sel.addEventListener('change', () => {
    const grid = document.querySelector('.shop-products-grid');
    if (!grid) return;
    const cards = [...grid.querySelectorAll('.product-card')];
    cards.sort((a, b) => {
      const ap = parseInt(a.dataset.price || 0), bp = parseInt(b.dataset.price || 0);
      const an = (a.dataset.name || '').toLowerCase(), bn = (b.dataset.name || '').toLowerCase();
      if (sel.value === 'price-low') return ap - bp;
      if (sel.value === 'price-high') return bp - ap;
      if (sel.value === 'name-az') return an.localeCompare(bn);
      if (sel.value === 'name-za') return bn.localeCompare(an);
      return 0;
    });
    cards.forEach(c => grid.appendChild(c));
  });
}

/* ---- Product Images ---- */
function initProductImages() {
  document.querySelectorAll('.product-card').forEach(card => {
    const detailLink = card.querySelector('a[href*="product-detail.html"]');
    let id = '';
    if (detailLink) {
      id = new URL(detailLink.href, window.location.href).searchParams.get('id') || '';
      if (!id.startsWith('p')) id = `p${id}`;
    }
    if (!productImageById[id]) {
      const addButton = card.querySelector('[onclick*="addToCart"]');
      const match = addButton?.getAttribute('onclick')?.match(/addToCart\('(p\d+)'/);
      if (match) id = match[1];
    }
    const image = card.querySelector('.product-img-wrap img');
    if (image && productImageById[id]) {
      image.src = productImageById[id];
      image.loading = 'lazy';
      image.decoding = 'async';
    }
  });
}

/* ---- Header Search ---- */
function initSearch() {
  document.querySelectorAll('.search-form').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const input = form.querySelector('input[type="text"]');
      const query = input?.value.trim();
      if (!query) {
        showToast('<i class="fas fa-exclamation-circle"></i> Enter a product name to search.', 'error');
        input?.focus();
        return;
      }
      window.location.href = `shop.html?q=${encodeURIComponent(query)}`;
    });

    const button = form.querySelector('button');
    if (button) button.type = 'submit';
  });

  const query = new URLSearchParams(window.location.search).get('q');
  if (query) {
    const cards = document.querySelectorAll('.product-card[data-name]');
    const needle = query.toLowerCase();
    let visible = 0;
    cards.forEach(card => {
      const show = (card.dataset.name || '').toLowerCase().includes(needle) ||
        (card.dataset.category || '').toLowerCase().includes(needle);
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    const countEl = document.querySelector('.toolbar-left');
    if (countEl) countEl.textContent = `Found ${visible} product${visible !== 1 ? 's' : ''} for "${query}"`;
  }
}

/* ---- View Toggle ---- */
function initViewToggle() {
  const grid = document.querySelector('.shop-products-grid');
  const buttons = document.querySelectorAll('.view-btn');
  if (!grid || !buttons.length) return;
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      buttons.forEach(item => item.classList.remove('active'));
      button.classList.add('active');
      grid.classList.toggle('list-view', index === 1);
    });
  });
}

/* ---- Product Gallery ---- */
function initProductGallery() {
  const thumbs = document.querySelectorAll('.gallery-thumb');
  const mainImg = document.getElementById('gallery-main-img');
  if (!thumbs.length || !mainImg) return;
  thumbs.forEach(thumb => {
    thumb.addEventListener('click', () => {
      thumbs.forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
      mainImg.src = thumb.querySelector('img').src;
    });
  });
}

/* ---- Quantity Controls ---- */
function initQtyControls() {
  document.querySelectorAll('.qty-decrease').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = btn.parentElement.querySelector('.qty-input');
      if (inp) inp.value = Math.max(1, (parseInt(inp.value, 10) || 1) - 1);
    });
  });
  document.querySelectorAll('.qty-increase').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = btn.parentElement.querySelector('.qty-input');
      if (inp) inp.value = (parseInt(inp.value, 10) || 1) + 1;
    });
  });
}

/* ---- Product Tabs ---- */
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab)?.classList.add('active');
    });
  });
}

/* ---- Contact Form ---- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    const formData = new FormData(form);
    const message = [
      'Hello Tulin Agrovet!',
      `Name: ${formData.get('first_name')} ${formData.get('last_name')}`,
      `Email: ${formData.get('email')}`,
      `Phone: ${formData.get('phone') || 'Not provided'}`,
      `Subject: ${formData.get('subject')}`,
      '',
      `Message: ${formData.get('message')}`
    ].join('\n');
    window.open(`https://wa.me/254714443999?text=${encodeURIComponent(message)}`, '_blank');
  });
}

/* ---- Newsletter ---- */
function initNewsletter() {
  document.querySelectorAll('.newsletter-form').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const inp = form.querySelector('input');
      if (inp?.value) {
        showToast('<i class="fas fa-check-circle"></i> Subscribed! Welcome to Tulin Agrovet.', 'success');
        inp.value = '';
      } else {
        showToast('<i class="fas fa-exclamation-circle"></i> Please enter your email address.', 'error');
      }
    });
  });
}

/* ---- Toast ---- */
function showToast(msg, type = '') {
  let toast = document.getElementById('site-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'site-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.className = `toast ${type}`;
  toast.innerHTML = msg;
  void toast.offsetWidth;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3500);
}

/* ---- Add to Cart from detail page ---- */
function addDetailToCart() {
  const qty = Math.max(1, parseInt(document.getElementById('detail-qty')?.value, 10) || 1);
  const id = document.getElementById('detail-id')?.value;
  const name = document.getElementById('detail-name')?.value;
  const price = parseInt(document.getElementById('detail-price')?.value || 0, 10);
  const category = document.getElementById('detail-category')?.value;
  const img = document.getElementById('gallery-main-img')?.src || '';
  if (!id) return;
  const existing = cart.find(x => x.id === id);
  if (existing) existing.qty += qty;
  else cart.push({ id, name, price, category, img, qty });
  saveCart();
  showToast(`<i class="fas fa-check-circle"></i> "${name}" added to cart!`, 'success');
}

/* ---- Animate on scroll (simple) ---- */
function initScrollReveal() {
  const els = document.querySelectorAll('.product-card, .category-card, .mv-card, .testimonial-card, .team-card');
  if (!('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.style.animationPlayState = 'running'; obs.unobserve(entry.target); }
    });
  }, { threshold: 0.1 });
  els.forEach(el => { el.style.opacity = '0'; el.style.transform = 'translateY(20px)'; el.style.transition = 'opacity 0.5s ease, transform 0.5s ease'; obs.observe(el); });
  const obsReveal = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.style.opacity = '1'; entry.target.style.transform = 'translateY(0)'; }
    });
  }, { threshold: 0.1 });
  els.forEach(el => obsReveal.observe(el));
}

/* ---- Product Detail URL ---- */
function initProductDetail() {
  const detailId = document.getElementById('detail-id');
  if (!detailId) return;
  const products = {
    1: ['p1','DH04 Hybrid Maize Seeds 2kg',680,'Seeds','Maize Seeds','Certified hybrid maize seed for high-altitude North Rift farms. It offers strong standability and good yield under recommended agronomic practices.','TA-SEED-DH04-2KG','2 kg','Plant at onset of rains at 75 cm x 25 cm; use 1 seed per hole.','https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=85'],
    2: ['p2','DAP Fertilizer 50kg',3800,'Fertilizers','Planting Fertilizer','Diammonium phosphate fertilizer supplying nitrogen and available phosphorus for strong early rooting and plant establishment.','TA-FERT-DAP-50','50 kg','Apply according to soil test and crop recommendation, placing fertilizer safely away from direct seed contact.','https://images.unsplash.com/photo-1592982537447-6f2a6a0c7f1c?auto=format&fit=crop&w=900&q=85'],
    3: ['p3','Roundup Herbicide 1L',1200,'Pesticides','Herbicides','Broad-spectrum systemic weed control product for field preparation and approved uses. Follow the label and wear suitable protective equipment.','TA-CRP-RND-1L','1 litre','Do not spray on desired crops. Mix the label-listed rate for the target weed and application method.','https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?auto=format&fit=crop&w=900&q=85'],
    4: ['p4','Oxytetracycline Injection 100ml',450,'Vet Drugs','Antibiotics','Long-acting veterinary antibiotic supplied for use under professional diagnosis and with the withdrawal periods shown on the label.','TA-VET-OXY-100','100 ml','Administer only to livestock according to veterinary prescription and approved dosage.','https://images.unsplash.com/photo-1560800459-feb56ea59af3?auto=format&fit=crop&w=900&q=85'],
    5: ['p5','Rio Grande Tomato Seeds 10g',850,'Seeds','Vegetable Seeds','Determinate tomato variety suitable for open-field and protected production, with good fruit size and disease tolerance.','TA-SEED-RIO-10G','10 g','Raise healthy seedlings in a nursery, then transplant after hardening at appropriate spacing.','https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=85'],
    6: ['p6','15L Knapsack Sprayer',2800,'Equipment','Crop Protection Equipment','Durable manual 15-litre sprayer for accurate application of approved crop protection products, fertilizers and foliar feeds.','TA-EQP-SPR-15','15 litres','Calibrate nozzle output, pressure and walking speed before spraying.','https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85'],
    7: ['p7','CAN Fertilizer 50kg',2500,'Fertilizers','Top-dressing Fertilizer','Calcium ammonium nitrate top-dressing fertilizer for nitrogen supply and improved crop vigour in approved crops.','TA-FERT-CAN-50','50 kg','Apply at the crop stage and rate recommended by a soil or agronomy program.','https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85'],
    8: ['p8','Broiler Starter Mash 70kg',3200,'Animal Feed','Poultry Feed','Balanced starter feed for broiler chicks, supporting early growth, feed conversion and flock uniformity.','TA-FEED-BST-70','70 kg','Provide clean water and starter mash as directed, with a warm, dry and hygienic brooder.','https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=85'],
    9: ['p9','H614D Hybrid Maize Seeds 2kg',580,'Seeds','Maize Seeds','High-yield hybrid maize seed selected for suitable Kenyan maize growing zones and dependable field performance.','TA-SEED-H614-2KG','2 kg','Plant at 75 cm x 25 cm after timely land preparation and in seasonally appropriate rains.','https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=85'],
    10: ['p10','NPK 17-17-17 Fertilizer 50kg',3200,'Fertilizers','Compound Fertilizer','Balanced compound fertilizer supplying nitrogen, phosphorus and potassium for crop establishment and vegetative growth.','TA-FERT-NPK1717-50','50 kg','Use only at the crop-specific rate advised by soil test or agronomist guidance.','https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85'],
    11: ['p11','Confidor Insecticide 100ml',650,'Pesticides','Insecticides','Contact and systemic insecticide for approved sucking-pest control. Use according to crop label, PPE requirements and pre-harvest interval.','TA-CRP-CON-100','100 ml','Apply the labelled rate with calibrated spray equipment and follow resistance-management guidance.','https://images.unsplash.com/photo-1530836176759-5101a0ad3a05?auto=format&fit=crop&w=900&q=85'],
    12: ['p12','Ridomil Gold Fungicide 100g',850,'Pesticides','Fungicides','Registered fungicide used for labelled control of oomycete diseases under correct crop, dose and timing instructions.','TA-CRP-RID-100','100 g','Mix and apply exactly as directed on the registered product label.','https://images.unsplash.com/photo-1530836176759-5101a0ad3a05?auto=format&fit=crop&w=900&q=85'],
    13: ['p13','Ivermectin Injection 50ml',520,'Vet Drugs','Antiparasitic','Veterinary antiparasitic injection for labelled internal parasite and external parasite control in approved livestock species.','TA-VET-IVM-50','50 ml','Use only under veterinary guidance, with correct species, weight and withdrawal-period compliance.','https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=900&q=85'],
    14: ['p14','Layer Mash 70kg',2900,'Animal Feed','Poultry Feed','Complete laying-hen mash formulated to support egg production and shell quality where used as the sole ration.','TA-FEED-LYR-70','70 kg','Provide ad libitum with clean water and adequate calcium and shell grit.','https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=85'],
    15: ['p15','Red Creole Onion Seeds 100g',450,'Seeds','Vegetable Seeds','Open-pollinated red onion seed suited to nursery raising and transplanting for bulb production.','TA-SEED-ONION-100','100 g','Raise in a nursery, harden seedlings, then transplant on level or raised beds.','https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?auto=format&fit=crop&w=900&q=85'],
    16: ['p16','8L Hand Sprayer',1200,'Equipment','Farm Equipment','Compact hand-operated 8-litre sprayer for small farms, gardens and spot application work.','TA-EQP-SPR-8','8 litres','Inspect seals, calibrate nozzle output and use clean, properly labelled chemicals only.','https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85'],
    17: ['p17','Multivitamin Injection 50ml',380,'Vet Drugs','Animal Health Supplement','Veterinary multivitamin preparation for use in supportive therapy or deficiency prevention when diagnosed by a professional.','TA-VET-MVIT-50','50 ml','Administer according to veterinary prescription and the approved species-specific label.','https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=900&q=85'],
    18: ['p18','Mavuno Planting Fertilizer 50kg',3500,'Fertilizers','Planting Fertilizer','Crop-nutrition fertilizer formulated for planting-stage supply. Follow the crop and application recommendation on the pack.','TA-FERT-MAVUNO-50','50 kg','Apply in planting bands or holes as directed, without direct excessive seed contact.','https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85']
  };
  const requestedId = new URLSearchParams(window.location.search).get('id');
  const product = products[requestedId] || products[1];
  const [id, name, price, category, subcategory, description, sku, packageSize, usage, imageUrl] = product;
  const productImage = productImageById[id] || imageUrl;
  const nameEl = document.querySelector('.product-detail-info h1');
  const categoryEl = document.querySelector('.product-detail-info .product-category');
  const priceEl = document.querySelector('.detail-price .current');
  const breadcrumbEl = document.querySelector('.breadcrumb .current');
  const mainImage = document.getElementById('gallery-main-img');
  const descriptionEl = document.getElementById('detail-description');
  const metaEl = document.getElementById('detail-meta');
  document.getElementById('detail-name').value = name;
  document.getElementById('detail-price').value = price;
  document.getElementById('detail-category').value = category;
  detailId.value = id;
  if (nameEl) nameEl.textContent = name;
  if (categoryEl) categoryEl.innerHTML = `<i class="fas fa-tag"></i> ${category} / ${subcategory}`;
  if (priceEl) priceEl.textContent = `KES ${price.toLocaleString()}`;
  if (breadcrumbEl) breadcrumbEl.textContent = name;
  if (descriptionEl) descriptionEl.textContent = description;
  if (metaEl) {
    metaEl.innerHTML = `
      <div class="product-meta-row"><span class="meta-label">Availability:</span><span class="meta-value in-stock"><i class="fas fa-check-circle"></i> In Stock</span></div>
      <div class="product-meta-row"><span class="meta-label">SKU:</span><span class="meta-value">${sku}</span></div>
      <div class="product-meta-row"><span class="meta-label">Category:</span><span class="meta-value">${category}</span></div>
      <div class="product-meta-row"><span class="meta-label">Package:</span><span class="meta-value">${packageSize}</span></div>
      <div class="product-meta-row"><span class="meta-label">Usage:</span><span class="meta-value">${usage}</span></div>`;
  }
  const inquiryLink = document.querySelector('.detail-actions a[href*="wa.me"]');
  if (inquiryLink) {
    inquiryLink.textContent = '';
    inquiryLink.innerHTML = '<i class="fab fa-whatsapp"></i> Ask an Agronomist/Vet';
    inquiryLink.href = `https://wa.me/254714443999?text=${encodeURIComponent(`Hello Tulin Agrovet! I have a question about ${name} (${price.toLocaleString()} KES). Please advise me.`)}`;
  }
  if (mainImage) {
    mainImage.src = productImage;
    mainImage.alt = name;
  }
  document.querySelectorAll('.gallery-thumb img').forEach((thumb, index) => {
    thumb.src = productImage.replace('w=900', `w=${720 + index * 40}`);
    thumb.alt = `${name} - view ${index + 1}`;
  });
  const tabDescription = document.getElementById('tab-description');
  if (tabDescription) {
    tabDescription.innerHTML = `<h3 style="color:var(--primary);margin-bottom:14px;">About ${name}</h3><p>${description}</p><h4 style="color:var(--primary);margin:16px 0 8px;">Product Information</h4><ul><li>Package size: ${packageSize}</li><li>Category: ${category}</li><li>Availability: In stock</li><li>For safe, effective use, follow the package label and ask our team for guidance.</li></ul>`;
  }
  const tabSpecs = document.getElementById('tab-specs');
  if (tabSpecs) {
    tabSpecs.innerHTML = `<h3 style="color:var(--primary);margin-bottom:14px;">Technical Specifications</h3><table><tr><th>Specification</th><th>Details</th></tr><tr><td>Product</td><td>${name}</td></tr><tr><td>Category</td><td>${category}</td></tr><tr><td>Package</td><td>${packageSize}</td></tr><tr><td>SKU</td><td>${sku}</td></tr><tr><td>Stock Status</td><td>In Stock</td></tr></table>`;
  }
  const tabUsage = document.getElementById('tab-usage');
  if (tabUsage) {
    tabUsage.innerHTML = `<h3 style="color:var(--primary);margin-bottom:14px;">Usage Guidance</h3><p>${usage}</p><p><strong>Need help?</strong> Ask our agronomist or veterinarian through the WhatsApp button before use, especially for veterinary medicines and crop chemicals.</p>`;
  }
}

/* ---- Init ---- */
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  const careerFeedback = document.getElementById('career-form-feedback');
  const careerStatus = new URLSearchParams(window.location.search).get('career');
  const careerMessages = {
    submitted: ['Application received. Thank you for your interest in Tulin Agrovet.', 'success'],
    invalid: ['Please check the required details, consent, and attached file, then submit again.', 'error'],
    'invalid-file': ['Attach a valid PDF, DOC, or DOCX file.', 'error'],
    'file-too-large': ['Your attachment is larger than 5 MB. Please choose a smaller file.', 'error'],
    'rate-limited': ['Too many application attempts. Please try again later.', 'error']
  };
  if (careerFeedback && careerMessages[careerStatus]) {
    careerFeedback.textContent = careerMessages[careerStatus][0];
    careerFeedback.classList.add(careerMessages[careerStatus][1]);
  }
  initProductImages();
  initSlider();
  initStickyHeader();
  initMobileMenu();
  initScrollTop();
  initShopFilters();
  initSearch();
  initViewToggle();
  initSort();
  initProductGallery();
  initQtyControls();
  initTabs();
  initContactForm();
  initProductDetail();
  initNewsletter();
  renderCart();
  initScrollReveal();
});
