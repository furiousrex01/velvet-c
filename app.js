import { CONFIG } from './config.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const configured = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);
const supabase = configured ? createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey) : null;
const money = value => `${CONFIG.currencySymbol}${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const starterMenu = [
  { id: 'starter-1', name: 'Velvet Latte', category: 'Coffee', description: 'Silky espresso with softly steamed milk.', price: 190, image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=700&q=80', label: 'A HOUSE FAVOURITE' },
  { id: 'starter-2', name: 'Classic Cappuccino', category: 'Coffee', description: 'A balanced classic with a cloud of milk foam.', price: 170, image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=700&q=80', label: 'THE CLASSIC' },
  { id: 'starter-3', name: 'Iced Mocha', category: 'Cold', description: 'Chilled coffee, chocolate and a little indulgence.', price: 210, image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=700&q=80', label: 'COOL & COMFORTING' },
  { id: 'starter-4', name: 'Butter Croissant', category: 'Bakery', description: 'A golden, flaky pastry for a slow morning.', price: 130, image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80', label: 'BAKED GOODNESS' }
];
let products = [...starterMenu];
let cart = [];
let currentUser = null;
let authMode = 'signin';
let activeCategory = 'All';

function toast(message) {
  const el = $('#toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 3500);
}
function showModal(id) { $('#' + id).classList.add('open'); document.body.classList.add('modal-open'); }
function hideModals() { $$('.modal-backdrop').forEach(el => el.classList.remove('open')); document.body.classList.remove('modal-open'); }
function safeImage(url) { return url || 'assets/velvet-cup-signage.webp'; }

function renderProducts() {
  const visible = activeCategory === 'All' ? products : products.filter(p => p.category === activeCategory);
  $('#menuGrid').innerHTML = visible.length ? visible.map((p, i) => `
    <article class="product-card" style="--card-index:${i}">
      <div class="product-image-wrap"><img src="${safeImage(p.image_url || p.image)}" alt="${escapeHtml(p.name)}" loading="lazy"><span class="product-label">${escapeHtml(p.badge || p.label || p.category)}</span><button class="quick-add" data-add="${escapeHtml(String(p.id))}" aria-label="Add ${escapeHtml(p.name)} to bag">+</button></div>
      <div class="product-info"><div><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description || '')}</p></div><strong>${money(p.price)}</strong></div>
    </article>`).join('') : '<div class="empty-menu">Our menu is being prepared. Please check back soon.</div>';
  $$('#menuTabs button').forEach(button => button.classList.toggle('active', button.dataset.category === activeCategory));
  $$('#menuGrid [data-add]').forEach(button => button.addEventListener('click', () => addToCart(button.dataset.add)));
}
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function productById(id) { return products.find(p => String(p.id) === String(id)); }
function addToCart(id) {
  const product = productById(id); if (!product) return;
  const line = cart.find(item => String(item.id) === String(id));
  if (line) line.quantity += 1; else cart.push({ id: product.id, name: product.name, price: Number(product.price), image: product.image_url || product.image, quantity: 1 });
  renderCart(); toast(`${product.name} added to your bag.`);
}
function updateQuantity(id, delta) {
  const item = cart.find(row => String(row.id) === String(id)); if (!item) return;
  item.quantity += delta; if (item.quantity <= 0) cart = cart.filter(row => String(row.id) !== String(id)); renderCart();
}
function renderCart() {
  const count = cart.reduce((n, item) => n + item.quantity, 0), subtotal = cart.reduce((n, item) => n + item.price * item.quantity, 0);
  $('#cartCount').textContent = count; $('#drawerCount').textContent = `(${count})`; $('#cartSubtotal').textContent = money(subtotal);
  $('#cartItems').innerHTML = cart.length ? cart.map(item => `<div class="cart-line"><img src="${safeImage(item.image)}" alt=""><div class="cart-line-info"><strong>${escapeHtml(item.name)}</strong><span>${money(item.price)}</span><div class="quantity-control"><button data-qty="-1" data-id="${escapeHtml(String(item.id))}" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button data-qty="1" data-id="${escapeHtml(String(item.id))}" aria-label="Increase quantity">+</button></div></div><strong>${money(item.price * item.quantity)}</strong></div>`).join('') : '<p class="empty-cart">Your bag is waiting for something lovely.</p>';
  $$('#cartItems [data-qty]').forEach(button => button.addEventListener('click', () => updateQuantity(button.dataset.id, Number(button.dataset.qty))));
}
function openCart() { $('#cartDrawer').classList.add('open'); $('#cartOverlay').classList.add('show'); $('#cartDrawer').setAttribute('aria-hidden', 'false'); }
function closeCart() { $('#cartDrawer').classList.remove('open'); $('#cartOverlay').classList.remove('show'); $('#cartDrawer').setAttribute('aria-hidden', 'true'); }
function setAuthMode(mode) {
  authMode = mode; $('#authTitle').innerHTML = mode === 'signup' ? 'Join the <em>good side.</em>' : 'Your cup, <em>your account.</em>';
  $('#authSubmit').textContent = mode === 'signup' ? 'Create account' : 'Sign in'; $('#nameField').classList.toggle('hidden', mode !== 'signup');
  $('#switchAuth').textContent = mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account';
}
async function syncUser(session) {
  currentUser = session?.user || null; $('#accountButton').textContent = currentUser ? 'My account' : 'Sign in';
  if (currentUser) $('#accountButton').title = currentUser.email || 'Signed in';
}
async function initAuth() {
  if (!supabase) return;
  const { data: { session } } = await supabase.auth.getSession(); await syncUser(session);
  supabase.auth.onAuthStateChange((_event, newSession) => { syncUser(newSession); });
}
async function loadProducts() {
  if (!supabase) { $('#sampleNotice').classList.add('visible'); $('#menuCaption').textContent = 'Starter menu preview'; renderProducts(); return; }
  const { data, error } = await supabase.from('products').select('id,name,description,price,category,image_url,badge,sort_order').eq('is_available', true).order('sort_order');
  if (error) { $('#sampleNotice').textContent = 'The live menu could not be loaded. Check the Supabase products table and permissions.'; $('#sampleNotice').classList.add('visible'); products = []; }
  else { products = data || []; $('#sampleNotice').classList.remove('visible'); $('#menuCaption').textContent = 'Made for your mood'; }
  renderProducts();
}
async function authSubmit(event) {
  event.preventDefault(); const form = new FormData(event.currentTarget), email = form.get('email').trim(), password = form.get('password');
  if (!supabase) { $('#authStatus').textContent = 'Authentication is not connected yet. Add your Supabase project URL and public anon key in config.js, then configure Auth providers.'; return; }
  $('#authSubmit').disabled = true; $('#authStatus').textContent = 'Please wait…';
  try {
    if (authMode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: form.get('fullName') || '' } } });
      if (error) throw error;
      $('#authStatus').textContent = data.session ? 'Your account is ready.' : 'Check your email for the verification link.';
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error;
      $('#authStatus').textContent = 'You are signed in.'; hideModals(); toast('Welcome back.');
    }
  } catch (error) { $('#authStatus').textContent = error.message || 'Authentication failed.'; }
  finally { $('#authSubmit').disabled = false; }
}
async function oauth(provider) {
  if (!supabase) { $('#authStatus').textContent = 'Connect Supabase first, then enable this provider in Supabase Authentication settings.'; return; }
  if (provider === 'apple' && !CONFIG.appleAuthEnabled) { $('#authStatus').textContent = 'Apple sign-in is not enabled yet. Configure Sign in with Apple in Supabase and set appleAuthEnabled to true.'; return; }
  const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin } });
  if (error) $('#authStatus').textContent = error.message;
}

async function loadAccount() {
  $('#accountEmail').textContent = currentUser?.email || '';
  $('#accountOrders').innerHTML = '<p class="form-note">Loading your recent orders…</p>';
  if (!supabase || !currentUser) { $('#accountOrders').textContent = 'Sign in to view your account.'; return; }
  const { data, error } = await supabase.from('orders').select('id,status,total_amount,fulfillment,created_at,order_items(product_name_snapshot,quantity,line_total)').order('created_at', { ascending: false }).limit(20);
  if (error) { $('#accountOrders').textContent = 'Could not load order history: ' + error.message; return; }
  $('#accountOrders').innerHTML = data?.length ? data.map(order => `<article class="account-order"><div><strong>Order ${escapeHtml(String(order.id).slice(0,8))}</strong><span>${new Date(order.created_at).toLocaleString()} · ${escapeHtml(order.status)}</span><small>${(order.order_items||[]).map(item=>`${escapeHtml(item.product_name_snapshot)} × ${escapeHtml(item.quantity)}`).join(', ')}</small></div><b>${money(order.total_amount)}</b></article>`).join('') : '<p class="form-note">No orders yet. Your first Velvet Cup order will appear here.</p>';
}

async function submitContact(event) {
  event.preventDefault(); const form = new FormData(event.currentTarget), payload = { name: form.get('name').trim(), email: form.get('email').trim(), message: form.get('message').trim() };
  if (!supabase) { $('#contactStatus').textContent = 'The contact form is designed for live delivery. Connect Supabase and configure the contact_messages table before launch.'; toast('Contact form needs backend setup.'); return; }
  const button = $('button[type="submit"]', event.currentTarget); button.disabled = true;
  const { error } = await supabase.from('contact_messages').insert(payload);
  button.disabled = false;
  if (error) { $('#contactStatus').textContent = 'Your message could not be saved: ' + error.message; return; }
  event.currentTarget.reset(); $('#contactStatus').textContent = 'Thank you — your message is saved securely for the café owner. Email alerts can be enabled after the owner configures the mail provider.'; toast('Message saved. Thank you!');
}
async function submitOrder(event) {
  event.preventDefault(); if (!cart.length) return;
  if (!supabase) { $('#checkoutStatus').textContent = 'Orders are not connected yet. Configure Supabase and apply supabase/schema.sql before accepting real orders.'; return; }
  if (!currentUser) { hideModals(); showModal('authModal'); $('#authStatus').textContent = 'Please sign in before placing an order.'; return; }
  const form = new FormData(event.currentTarget); const items = cart.map(item => ({ product_id: item.id, quantity: item.quantity }));
  const button = $('button[type="submit"]', event.currentTarget); button.disabled = true; $('#checkoutStatus').textContent = 'Submitting your order…';
  const { data, error } = await supabase.rpc('place_order', { p_items: items, p_fulfillment: form.get('fulfillment'), p_notes: form.get('notes') || '' });
  button.disabled = false;
  if (error) { $('#checkoutStatus').textContent = 'Order could not be placed: ' + error.message; return; }
  const { error: noticeError } = await supabase.functions.invoke('notify-owner', { body: { type: 'order', recordId: data } });
  cart = []; renderCart(); hideModals(); closeCart();
  toast(`Order request saved. Reference: ${data}`);
  if (noticeError) console.warn('Order saved, but owner email notification is not configured or failed.', noticeError);
  event.currentTarget.reset();
}

$('#year').textContent = new Date().getFullYear();
$('#menuTabs').addEventListener('click', event => { const button = event.target.closest('[data-category]'); if (!button) return; activeCategory = button.dataset.category; renderProducts(); });
$('#openCart').addEventListener('click', openCart); $('#closeCart').addEventListener('click', closeCart); $('#cartOverlay').addEventListener('click', closeCart);
$('#accountButton').addEventListener('click', () => { if (currentUser) { showModal('accountModal'); loadAccount(); return; } setAuthMode('signin'); showModal('authModal'); });
$('#emailAuthForm').addEventListener('submit', authSubmit); $('#switchAuth').addEventListener('click', () => setAuthMode(authMode === 'signin' ? 'signup' : 'signin'));
$('#signOutButton').addEventListener('click', async () => { if (supabase) await supabase.auth.signOut(); hideModals(); toast('You have been signed out.'); });
$('#googleSignIn').addEventListener('click', () => oauth('google')); $('#appleSignIn').addEventListener('click', () => oauth('apple'));
$('#contactForm').addEventListener('submit', submitContact); $('#checkoutForm').addEventListener('submit', submitOrder);
$('#checkoutButton').addEventListener('click', () => { if (!cart.length) { toast('Your bag is empty.'); return; } closeCart(); $('#checkoutSummary').textContent = `${cart.reduce((n, i) => n + i.quantity, 0)} item(s) · ${money(cart.reduce((n, i) => n + i.price * i.quantity, 0))}`; showModal('checkoutModal'); });
$$('[data-close-modal]').forEach(button => button.addEventListener('click', hideModals)); $$('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', event => { if (event.target === backdrop) hideModals(); }));
$('#menuToggle').addEventListener('click', () => { const isOpen = $('#mainNav').classList.toggle('open'); $('#menuToggle').setAttribute('aria-expanded', String(isOpen)); });
$$('#mainNav a').forEach(link => link.addEventListener('click', () => $('#mainNav').classList.remove('open')));
if (CONFIG.ownerEmail) { $('#emailLink').href = `mailto:${CONFIG.ownerEmail}`; }
if (CONFIG.ownerWhatsapp) { $('#whatsappLink').href = `https://wa.me/${CONFIG.ownerWhatsapp}`; $('#whatsappLink').target = '_blank'; $('#whatsappLink').rel = 'noopener'; }
initAuth(); loadProducts(); renderCart();
