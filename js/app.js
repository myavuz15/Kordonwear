// Shared logic: storage, navigation, currency, products, cart
const $ = s => document.querySelector(s);
const load = (k, d) => JSON.parse(localStorage.getItem(k)) ?? d;
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const API = 'https://dummyjson.com/products';
// Only clothing categories are sold in this store
const CATS = {'mens-shirts':'Men’s shirts', 'mens-shoes':'Men’s shoes', tops:'Women’s tops', 'womens-dresses':'Dresses', 'womens-shoes':'Women’s shoes'};
const clothing = async () => (await (await fetch(`${API}?limit=0`)).json()).products.filter(p => CATS[p.category]);
const user = load('session', null);
let currency = load('currency', 'USD'), rate = 1;
const money = usd => new Intl.NumberFormat('en-US', {style:'currency', currency}).format(usd * rate);

// Header: navigation, currency selector, dark mode
function header() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const links = [['index','Home'],['shop','Shop'],['cart','Cart'],['about','About Us'],['login', user ? 'Account' : 'Login']];
  const count = load('cart', []).reduce((n, i) => n + i.qty, 0);
  $('#header').innerHTML = `<nav><a class="logo" href="index.html">Kordon Wear</a>${links.map(([f,t]) =>
    `<a href="${f}.html" class="${page === f+'.html' ? 'on' : ''}">${t}${f === 'cart' ? ` (<b id="count">${count}</b>)` : ''}</a>`).join('')}
    <select id="cur" aria-label="Currency">${['USD','EUR','TRY'].map(c => `<option ${c === currency ? 'selected' : ''}>${c}</option>`).join('')}</select>
    <button id="theme">Dark / light</button></nav>`;
  $('#cur').onchange = e => { save('currency', e.target.value); location.reload(); };
  $('#theme').onclick = () => save('dark', document.documentElement.classList.toggle('dark'));
}

// Second external API: live exchange rates (Frankfurter)
async function loadRate() {
  if (currency === 'USD') return;
  try {
    const data = await (await fetch(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${currency}`)).json();
    rate = data.rates[currency];
    if (!rate) throw new Error('No rate');
  } catch { currency = 'USD'; rate = 1; }
}

function addToCart(p) {
  const cart = load('cart', []), item = cart.find(i => i.id === p.id);
  item ? item.qty++ : cart.push({id:p.id, title:p.title, price:p.price, qty:1});
  save('cart', cart); header();
}

// Draw product cards with rating and wishlist
function render(el, items) {
  const wish = load('wish', []);
  el.innerHTML = items.length ? items.map(p => `<article class="card">
    <a href="product-detail.html?id=${p.id}"><img src="${p.thumbnail}" alt="${esc(p.title)}" loading="lazy"><h3>${esc(p.title)}</h3></a>
    <span class="stars">${'★'.repeat(Math.round(p.rating))}${'☆'.repeat(5 - Math.round(p.rating))} ${p.rating}</span>
    <strong>${money(p.price)}</strong>
    <button data-wish="${p.id}">${wish.includes(p.id) ? '♥ In wishlist' : '♡ Add to wishlist'}</button>
    <button class="btn" data-add="${p.id}">Add to Cart</button></article>`).join('') : '<p>No products match. Try changing the filters.</p>';
  el.onclick = e => {
    const {add, wish: w} = e.target.dataset;
    if (add) { addToCart(items.find(p => p.id == add)); e.target.textContent = 'Added'; }
    if (w) {
      let list = load('wish', []); const id = Number(w), has = list.includes(id);
      save('wish', has ? list.filter(x => x !== id) : [...list, id]);
      e.target.textContent = has ? '♡ Add to wishlist' : '♥ In wishlist';
    }
  };
}

function cartPage() {
  const cart = load('cart', []), box = $('#cart');
  if (!cart.length) { box.innerHTML = '<p>Your cart is empty. <a class="btn" href="shop.html">Shop now</a></p>'; return; }
  box.innerHTML = cart.map(i => `<div class="row"><b>${esc(i.title)}</b><span>${money(i.price)}</span>
    <input type="number" min="1" value="${i.qty}" data-id="${i.id}" aria-label="Quantity"><span>${money(i.price * i.qty)}</span>
    <button data-remove="${i.id}">Remove</button></div>`).join('') + `<h2>Total: ${money(cart.reduce((s,i) => s + i.price * i.qty, 0))}</h2>`;
  box.onchange = e => { cart.find(i => i.id == e.target.dataset.id).qty = Math.max(1, parseInt(e.target.value) || 1); save('cart', cart); header(); cartPage(); };
  box.onclick = e => { const id = e.target.dataset.remove; if (id) { save('cart', cart.filter(i => i.id != id)); header(); cartPage(); } };
}

// Load products without refreshing the page
async function products() {
  if ($('#featured')) {
    const items = (await clothing()).sort((x, y) => y.rating - x.rating);
    render($('#featured'), items.slice(0, 8));
  }
  if ($('#list')) {
    const products = await clothing();
    [...new Set(products.map(p => p.category))].forEach(c => $('#cat').add(new Option(CATS[c], c)));
    const filter = () => render($('#list'), products.filter(p =>
      p.title.toLowerCase().includes($('#q').value.trim().toLowerCase()) &&
      (!$('#cat').value || p.category === $('#cat').value) &&
      (!$('#max').value || p.price * rate <= Number($('#max').value)) &&
      (!$('#wishOnly').checked || load('wish', []).includes(p.id))));
    $('.filters').oninput = filter; filter();
  }
  if ($('#detail')) {
    const id = Number(new URLSearchParams(location.search).get('id')) || 83;
    const res = await fetch(`${API}/${id}`); if (!res.ok) throw new Error('Not found');
    const p = await res.json();
    $('#detail').innerHTML = `<div class="cols"><img src="${p.images[0]}" alt="${esc(p.title)}" style="width:100%"><div>
      <h1>${esc(p.title)}</h1><p>${esc(p.description)}</p><p class="stars">★ ${p.rating} / 5</p><h2>${money(p.price)}</h2><button class="btn" id="add">Add to Cart</button></div></div>`;
    $('#add').onclick = e => { addToCart(p); e.target.textContent = 'Added'; };
    const rel = await (await fetch(`${API}/category/${p.category}`)).json();
    render($('#related'), rel.products.filter(x => x.id !== p.id).slice(0, 4));
  }
}

// Form validation helper (also used by auth.js)
function valid(form) {
  const bad = [...form.querySelectorAll('input,textarea')].find(i => !i.checkValidity() || (i.required && !i.value.trim()));
  form.querySelector('.msg').textContent = bad ? `Check the “${bad.name}” field: ${bad.validationMessage || 'it cannot be blank.'}` : '';
  bad?.focus(); return !bad;
}

if (load('dark', false)) document.documentElement.classList.add('dark');
header();
if (user && $('#greet')) $('#greet').textContent = `Welcome, ${user.name}!`;
const contact = $('#contact');
if (contact) contact.onsubmit = e => {
  e.preventDefault(); if (!valid(contact)) return;
  save('messages', [...load('messages', []), Object.fromEntries(new FormData(contact))]);
  contact.reset(); contact.querySelector('.msg').textContent = 'Message saved on this device (demo form).';
};
loadRate().then(() => { header(); if ($('#cart')) cartPage(); return products(); })
  .catch(() => { const el = $('#featured') || $('#list') || $('#detail'); if (el) el.textContent = 'Products could not be loaded. Check your connection and refresh.'; });
