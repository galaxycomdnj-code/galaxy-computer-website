const $ = (id) => document.getElementById(id);
const menuButton = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

// Bind category controls immediately so a later, unrelated script error cannot
// leave the mobile and desktop category triggers inactive.
const categoryDrawer = $('categoryDrawer');
const categoryOverlay = $('categoryOverlay');
if (categoryDrawer) categoryDrawer.inert = true;
function openCategoryMenu() {
  if (!categoryDrawer) return;
  categoryDrawer.inert = false;
  categoryDrawer.classList.add('active');
  categoryOverlay?.classList.add('active');
  categoryDrawer.setAttribute('aria-hidden', 'false');
  document.querySelectorAll('#openCategories, #openCategoriesMobile').forEach(button => button.setAttribute('aria-expanded', 'true'));
  menuButton?.setAttribute('aria-expanded', 'true');
  menuButton?.setAttribute('aria-label', 'Close categories');
  $('categorySearch')?.focus();
}
function closeCategoryMenu() {
  if (!categoryDrawer) return;
  const wasOpen = categoryDrawer.classList.contains('active');
  categoryDrawer.classList.remove('active');
  categoryOverlay?.classList.remove('active');
  categoryDrawer.setAttribute('aria-hidden', 'true');
  categoryDrawer.inert = true;
  document.querySelectorAll('#openCategories, #openCategoriesMobile').forEach(button => button.setAttribute('aria-expanded', 'false'));
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Open categories');
  if (wasOpen) {
    const mobileTrigger = $('openCategoriesMobile');
    const desktopTrigger = $('openCategories');
    const visibleTrigger = mobileTrigger?.getClientRects().length ? mobileTrigger : desktopTrigger;
    visibleTrigger?.focus();
  }
}
$('openCategories')?.addEventListener('click', openCategoryMenu);
$('openCategoriesMobile')?.addEventListener('click', event => {
  event.preventDefault();
  event.stopPropagation();
  if (categoryDrawer?.classList.contains('active')) closeCategoryMenu();
  else openCategoryMenu();
});
$('closeCategories')?.addEventListener('click', closeCategoryMenu);
categoryOverlay?.addEventListener('click', closeCategoryMenu);
document.getElementById('mobileMenuOpen')?.addEventListener('click', () => menuButton?.click());

function closeMainMenu() {
  navLinks?.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Open menu');
}
menuButton?.addEventListener('click', () => {
  if (typeof openCategoryMenu === 'function') {
    if (categoryDrawer?.classList.contains('active')) closeCategoryMenu();
    else openCategoryMenu();
  }
});
document.querySelectorAll('.nav-links a').forEach(link => link.addEventListener('click', closeMainMenu));

let english = true;
function applySiteLanguage(refreshProducts = true) {
  document.documentElement.lang = english ? 'en' : 'bn';
  document.querySelectorAll('[data-bn][data-en]').forEach(element => {
    element.textContent = english ? element.dataset.en : element.dataset.bn;
  });
  if ($('languageBtn')) $('languageBtn').textContent = english ? 'বাংলা' : 'EN';
  const search = $('productSearch');
  if (search) search.placeholder = english ? 'Search products...' : 'পণ্য খুঁজুন...';
  if (refreshProducts && typeof productsCache !== 'undefined') { populateCategoryFilter(); filterProducts(search?.value || ''); }
}
applySiteLanguage(false);
// English is the default language on every section; the language button switches to Bengali.
$('languageBtn')?.addEventListener('click', () => {
  english = !english;
  applySiteLanguage();
});
if ($('year')) $('year').textContent = new Date().getFullYear();

// Cart: stores the shopper's cart locally; website checkout submits orders to Supabase.
const CART_STORAGE_KEY = 'galaxy-computer-cart-v1';
let cartItems = [];
let orderSubmitted = false;
try {
  const savedCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
  cartItems = Array.isArray(savedCart) ? savedCart.filter(item => item && item.id && item.name && Number.isInteger(item.quantity) && item.quantity > 0) : [];
} catch { cartItems = []; }

function saveCart() {
  try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems)); }
  catch (error) { console.warn('Cart could not be saved on this device.', error); }
  renderCart();
}
function formatBDT(value) {
  return '৳ ' + Number(value || 0).toLocaleString('en-BD');
}
function getActiveSalePrice(product) {
  const regular = Number(product?.price), sale = Number(product?.flash_sale_price);
  const end = product?.flash_sale_end_at ? Date.parse(product.flash_sale_end_at) : null;
  return product?.flash_sale_enabled === true && Number.isFinite(regular) && Number.isFinite(sale) && sale > 0 && sale < regular && (!end || end > Date.now()) ? sale : null;
}
function getEffectiveProductPrice(product) {
  const sale = getActiveSalePrice(product);
  return sale !== null ? sale : (product?.price !== null && product?.price !== undefined && product?.price !== '' && Number.isFinite(Number(product.price)) ? Number(product.price) : null);
}
function addToCart(product) {
  const id = String(product.id || product.name), currentPrice = getEffectiveProductPrice(product);
  const existing = cartItems.find(item => String(item.id) === id);
  if (existing) { existing.quantity += 1; existing.price = currentPrice; }
  else cartItems.push({
    id, name: product.name || 'Product', price: currentPrice,
    image_url: product.image_url || '', quantity: 1
  });
  saveCart();
  const dialog = $('cartDialog');
  if (dialog && !dialog.open) dialog.showModal();
}
function changeCartQuantity(id, change) {
  const item = cartItems.find(entry => String(entry.id) === String(id));
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) cartItems = cartItems.filter(entry => String(entry.id) !== String(id));
  saveCart();
}
function removeCartItem(id) {
  cartItems = cartItems.filter(entry => String(entry.id) !== String(id));
  saveCart();
}
function renderCart() {
  const count = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  if ($('cartCount')) $('cartCount').textContent = String(count);
  const list = $('cartItems');
  if (!list) return;
  list.replaceChildren();
  if (!cartItems.length) {
    const empty = document.createElement('p');
    empty.className = 'cart-empty';
    empty.textContent = english ? 'Your cart is empty.' : 'আপনার কার্ট এখনো খালি।';
    list.append(empty);
  }
  cartItems.forEach(item => {
    const row = document.createElement('article');
    row.className = 'cart-item';
    const name = document.createElement('strong');
    name.textContent = item.name;
    const price = document.createElement('span');
    price.className = 'cart-item-price';
    price.textContent = item.price === null ? (english ? 'Price on request' : 'দাম জানতে যোগাযোগ করুন') : formatBDT(item.price * item.quantity);
    const controls = document.createElement('div');
    controls.className = 'cart-quantity';
    const minus = document.createElement('button');
    minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'Decrease quantity');
    minus.disabled = orderSubmitted;
    minus.addEventListener('click', () => changeCartQuantity(item.id, -1));
    const qty = document.createElement('span'); qty.textContent = String(item.quantity);
    const plus = document.createElement('button');
    plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Increase quantity');
    plus.disabled = orderSubmitted;
    plus.addEventListener('click', () => changeCartQuantity(item.id, 1));
    const remove = document.createElement('button');
    remove.type = 'button'; remove.className = 'cart-remove'; remove.textContent = english ? 'Remove' : 'বাদ দিন';
    remove.disabled = orderSubmitted;
    remove.addEventListener('click', () => removeCartItem(item.id));
    controls.append(minus, qty, plus, remove);
    row.append(name, price, controls);
    list.append(row);
  });
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price === null ? 0 : item.price * item.quantity), 0);
  if ($('cartSubtotal')) $('cartSubtotal').textContent = formatBDT(subtotal);
  const checkout = $('checkoutForm');
  if (checkout) {
    const disabled = cartItems.length === 0 || orderSubmitted;
    checkout.querySelectorAll('input,textarea,button').forEach(control => control.disabled = disabled);
  }
}
$('openCart')?.addEventListener('click', () => { renderCart(); $('cartDialog')?.showModal(); });
$('closeCart')?.addEventListener('click', () => $('cartDialog')?.close());
$('cartDialog')?.addEventListener('close', () => {
  if (!orderSubmitted) return;
  orderSubmitted = false;
  cartItems = [];
  saveCart();
  $('checkoutForm').hidden = false;
  $('orderSuccess').hidden = true;
  $('customerOrderId').textContent = '';
  $('orderCopyMessage').textContent = '';
});
$('copyOrderId')?.addEventListener('click', async () => {
  const orderId = $('customerOrderId')?.textContent || '';
  if (!orderId) return;
  try {
    await navigator.clipboard.writeText(orderId);
    $('orderCopyMessage').textContent = english ? 'Order ID copied.' : 'Order ID কপি হয়েছে।';
  } catch {
    $('orderCopyMessage').textContent = english ? 'Please select and copy the Order ID above.' : 'উপরের Order ID সিলেক্ট করে কপি করুন।';
  }
});
$('checkoutForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!cartItems.length) return;
  const form = $('checkoutForm');
  const submit = form.querySelector('button[type="submit"]');
  const name = $('customerName').value.trim();
  const phone = $('customerPhone').value.trim();
  const address = $('customerAddress').value.trim();
  const note = $('customerNote').value.trim();
  if (!name || !phone || !address) return;
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price === null ? 0 : item.price * item.quantity), 0);
  const payload = {
    customer_name: name,
    customer_phone: phone,
    delivery_address: address,
    customer_note: note || null,
    payment_method: $('paymentMethod').value,
    payment_status: 'unpaid',
    final_price: null,
    items: cartItems.map(item => ({id:String(item.id),name:String(item.name),price:item.price===null?null:Number(item.price),quantity:Number(item.quantity)})),
    subtotal: Number(subtotal.toFixed(2)),
    status: 'Pending'
  };
  submit.disabled = true;
  submit.textContent = english ? 'Submitting order…' : 'অর্ডার জমা হচ্ছে…';
  let feedback = $('checkoutMessage');
  if (!feedback) {
    feedback = document.createElement('p');
    feedback.id = 'checkoutMessage';
    feedback.className = 'cart-note';
    feedback.setAttribute('role','status');
    form.append(feedback);
  }
  feedback.textContent = '';
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_customer_order`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_order: payload })
    });
    if (!response.ok) {
      let detail = '';
      try { const result = await response.json(); detail = result.message || result.details || result.hint || ''; } catch {}
      throw new Error(detail || `Order submission failed (${response.status})`);
    }
    const publicOrderId = await response.json();
    orderSubmitted = true;
    form.reset();
    const hasUnpricedItems = cartItems.some(item => item.price === null);
    const orderTotalText = formatBDT(subtotal);
    form.hidden = true;
    $('orderSuccess').hidden = false;
    $('customerOrderId').textContent = publicOrderId;
    const selectedPayment = payload.payment_method === 'bkash' ? 'bKash' : payload.payment_method === 'nagad' ? 'Nagad' : 'Cash on Delivery';
    $('orderSuccessSummary').textContent = english
      ? `Subtotal: ${orderTotalText}${hasUnpricedItems ? ' (some item prices will be confirmed by Galaxy Computer).' : ''} Preferred payment: ${selectedPayment}. We will confirm stock, final price and delivery charge before asking for payment.`
      : `সাবটোটাল: ${orderTotalText}${hasUnpricedItems ? ' (কিছু পণ্যের দাম Galaxy Computer থেকে নিশ্চিত করা হবে)।' : ''} পেমেন্ট পদ্ধতি: ${payload.payment_method === 'cod' ? 'ক্যাশ অন ডেলিভারি' : selectedPayment}। পেমেন্টের আগে স্টক, চূড়ান্ত দাম ও ডেলিভারি চার্জ নিশ্চিত করা হবে।`;
    $('orderCopyMessage').textContent = '';
  } catch (error) {
    feedback.textContent = (english ? 'Order could not be submitted: ' : 'অর্ডার জমা হয়নি: ') + error.message;
    feedback.style.color = '#b42318';
  } finally {
    submit.disabled = cartItems.length === 0 || orderSubmitted;
    submit.textContent = english ? 'Place Order' : 'অর্ডার জমা দিন';
    renderCart();
  }
});
renderCart();

// Supabase public read access; write access remains in the protected Admin Panel.
const SUPABASE_URL = 'https://wfuvzfiwnpbgbzzeygei.supabase.co';
const SUPABASE_KEY = 'sb_publishable_FMsWzO2LqaTzM8tem94M2w_i3HhnWHR';
const productGrid = $('productGrid');
const featuredProductsGrid = $('featuredProductsGrid');
let productsCache = [];
let allProductsCache = [];
let selectedSpecificationFilters = {};
let selectedBrandFilters = [];
let selectedPlatformFilters = [];

function showProductMessage(message, className = 'product-empty', targetGrid = productGrid) {
  if (!targetGrid) return;
  targetGrid.replaceChildren();
  targetGrid.setAttribute('aria-busy', 'false');
  const messageBox = document.createElement('div');
  messageBox.className = className;
  messageBox.textContent = message;
  targetGrid.append(messageBox);
}


let compareSelectedProducts = [];
function getCompareProduct(id) {
  return [...allProductsCache, ...productsCache].find(item => String(item.id) === String(id));
}
function ensureCompareUI() {
  if (!document.getElementById('compareDock')) {
    const dock = document.createElement('div');
    dock.id = 'compareDock'; dock.className = 'compare-dock'; dock.hidden = true;
    dock.innerHTML = '<div class="compare-dock-inner"><div><strong>Compare Products</strong><span id="compareSelectedCount">0/4 selected</span></div><div class="compare-dock-actions"><button type="button" id="clearCompare">Clear</button><button type="button" id="openCompare" disabled>Compare Now</button></div></div>';
    document.body.append(dock);
    dock.querySelector('#clearCompare').addEventListener('click', () => { compareSelectedProducts=[]; updateCompareUI(); });
    dock.querySelector('#openCompare').addEventListener('click', showProductComparison);
  }
  if (!document.getElementById('compareDialog')) {
    const dialog = document.createElement('div');
    dialog.id='compareDialog'; dialog.className='compare-dialog'; dialog.hidden=true;
    dialog.innerHTML='<div class="compare-dialog-backdrop" data-close-compare></div><section class="compare-dialog-panel" role="dialog" aria-modal="true" aria-labelledby="compareDialogTitle"><div class="compare-dialog-head"><h2 id="compareDialogTitle">Product Comparison</h2><button type="button" aria-label="Close comparison" data-close-compare>×</button></div><div id="compareTableWrap" class="compare-table-wrap"></div></section>';
    document.body.append(dialog);
    dialog.querySelectorAll('[data-close-compare]').forEach(el=>el.addEventListener('click',()=>{dialog.hidden=true;}));
  }
}
function updateCompareUI() {
  ensureCompareUI();
  const dock=document.getElementById('compareDock');
  dock.hidden=compareSelectedProducts.length===0;
  document.getElementById('compareSelectedCount').textContent=compareSelectedProducts.length+'/4 selected';
  document.getElementById('openCompare').disabled=compareSelectedProducts.length<2;
  document.querySelectorAll('.compare-product-btn').forEach(btn=>{
    const selected=compareSelectedProducts.includes(String(btn.dataset.productId));
    btn.classList.toggle('is-selected',selected);
    btn.textContent=selected?'✓ Added to Compare':'⇄ Compare';
  });
}
function toggleProductCompare(product) {
  const id=String(product.id);
  if(compareSelectedProducts.includes(id)) compareSelectedProducts=compareSelectedProducts.filter(item=>item!==id);
  else if(compareSelectedProducts.length>=4) { alert('You can compare up to 4 products at a time.'); return; }
  else compareSelectedProducts.push(id);
  updateCompareUI();
}
function getComparisonSpecs(product) {
  const specs={};
  const structured=product.specifications_data&&typeof product.specifications_data==='object'?product.specifications_data:{};
  Object.entries(structured).forEach(([key,value])=>{const cleanKey=String(key).replace(/^\\s*[-–—]\\s*/,'').trim();specs[cleanKey]=Array.isArray(value)?value.join(', '):String(value??'');});
  String(product.specifications||'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).forEach(line=>{
    const at=line.indexOf(':'); if(at>0){const key=line.slice(0,at).replace(/^\\s*[-–—]\\s*/,'').trim();if(!specs[key])specs[key]=line.slice(at+1).trim();}
  });
  return specs;
}
function getProductCardShortSpecs(product) {
  const specs = getComparisonSpecs(product);
  const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const fields = [
    { label: 'CPU Socket', aliases: ['cpu socket', 'cpu sockets', 'processor socket', 'socket'] },
    { label: 'RAM Type', aliases: ['ram type', 'memory type', 'memory technology', 'ram technology'] },
    { label: 'Form Factor', aliases: ['form factor', 'motherboard form factor', 'formfactor'] },
    { label: 'Special Features', aliases: ['special features', 'special feature', 'specialfeature', 'features'] }
  ];
  const entries = Object.entries(specs);
  return fields.map(field => {
    const aliases = field.aliases.map(normalize);
    const match = entries.find(([key, value]) => aliases.includes(normalize(key)) && String(value).trim());
    return match ? [field.label, String(match[1]).trim()] : null;
  }).filter(Boolean);
}

function showProductComparison() {
  const selected=compareSelectedProducts.map(getCompareProduct).filter(Boolean);
  if(selected.length<2)return;
  const keys=[...new Set(selected.flatMap(getComparisonSpecs).flatMap(spec=>Object.keys(spec)))].sort((a,b)=>a.localeCompare(b));
  const wrap=document.getElementById('compareTableWrap');wrap.replaceChildren();
  const table=document.createElement('table');table.className='compare-table';
  const head=document.createElement('tr');const first=document.createElement('th');first.textContent='Specification';head.append(first);
  selected.forEach(product=>{const th=document.createElement('th');th.textContent=product.name||'Product';head.append(th);});
  const thead=document.createElement('thead');thead.append(head);table.append(thead);
  const body=document.createElement('tbody');
  const addRow=(label,values)=>{const tr=document.createElement('tr');const th=document.createElement('th');th.textContent=label;tr.append(th);values.forEach(value=>{const td=document.createElement('td');td.textContent=value||'—';tr.append(td);});body.append(tr);};
  addRow('Price',selected.map(p=>p.price===null||p.price===undefined||p.price===''?'Contact for Price':'৳ '+Number(p.price).toLocaleString('en-BD')));
  addRow('Availability',selected.map(p=>({available_on_order:'Available on Order',out_of_stock:'Out of Stock',price_on_request:'Price on Request'}[p.stock_status||'available_on_order']||'Available on Order')));
  keys.forEach(key=>addRow(key,selected.map(p=>getComparisonSpecs(p)[key]||'')));
  table.append(body);wrap.append(table);
  document.getElementById('compareDialog').hidden=false;
}

function renderProducts(products, targetGrid = productGrid, countTarget = $('productCount'), emptyMessage = null) {
  if (!targetGrid) return;
  targetGrid.replaceChildren();
  targetGrid.setAttribute('aria-busy', 'false');
  if (!products.length) {
    showProductMessage(emptyMessage || (english ? 'No matching products found. Contact us and we will help you find it.' : 'কোনো পণ্য পাওয়া যায়নি। পণ্য খুঁজে পেতে আমাদের সঙ্গে যোগাযোগ করুন।'), 'product-empty', targetGrid);
    if (countTarget) countTarget.textContent = english ? '0 products' : '০টি পণ্য';
    return;
  }

  if (countTarget) countTarget.textContent = english ? `${products.length} product${products.length === 1 ? '' : 's'}` : `${products.length}টি পণ্য`;
  products.forEach(product => {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.dataset.search = [product.name, product.description, product.category, product.subcategory].filter(Boolean).join(' ').toLowerCase();

    const productUrl = `product.html?id=${encodeURIComponent(product.id)}`;
    const productLink = document.createElement('a');
    productLink.className = 'product-main-link';
    productLink.href = productUrl;
    productLink.setAttribute('aria-label', `View ${product.name || 'product'} details`);

    const imageWrap = document.createElement('div');
    imageWrap.className = 'product-image-wrap';
    if (product.image_url) {
      const image = document.createElement('img');
      image.src = product.image_url;
      image.alt = product.name || 'Galaxy Computer product';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.onerror = () => {
        image.remove();
        const fallback = document.createElement('span');
        fallback.className = 'product-placeholder';
        fallback.textContent = '▣';
        imageWrap.append(fallback);
      };
      imageWrap.append(image);
    } else {
      const fallback = document.createElement('span');
      fallback.className = 'product-placeholder';
      fallback.textContent = '▣';
      imageWrap.append(fallback);
    }

    const title = document.createElement('h3');
    title.textContent = product.name || 'Product';
    // Keep featured cards compact; show only a few key specifications in the main catalogue.
    productLink.append(imageWrap, title);
    if (targetGrid === productGrid) {
      const shortSpecs = getProductCardShortSpecs(product);
      if (shortSpecs.length) {
        const specList = document.createElement('ul');
        specList.className = 'product-card-specs';
        shortSpecs.forEach(([key, value]) => {
          const item = document.createElement('li');
          const specText = `${key}: ${value}`;
          item.textContent = specText.length > 105 ? specText.slice(0, 102).trimEnd() + '…' : specText;
          specList.append(item);
        });
        productLink.append(specList);
      }
    }

    if (product.stock_status !== 'price_on_request' && product.price !== null && product.price !== undefined && product.price !== '') {
      const price = document.createElement('div'), salePrice = getActiveSalePrice(product);
      price.className = salePrice !== null ? 'product-price product-price-sale' : 'product-price';
      if (salePrice !== null) {
        const current = document.createElement('strong'); current.textContent = `৳ ${salePrice.toLocaleString('en-BD')}`;
        const regular = document.createElement('del'); regular.textContent = `৳ ${Number(product.price).toLocaleString('en-BD')}`;
        const badge = document.createElement('span'); badge.className = 'sale-price-badge'; badge.textContent = 'FLASH SALE';
        price.append(current, regular, badge);
      } else price.textContent = `৳ ${Number(product.price).toLocaleString('en-BD')}`;
      productLink.append(price);
    }
    card.append(productLink);

    const stockStatus = product.stock_status || 'available_on_order';
    const stockLabels = { available_on_order: english ? 'Available on Order' : 'অর্ডার করা যাবে', out_of_stock: english ? 'Out of Stock' : 'স্টক শেষ', price_on_request: english ? 'Price on Request' : 'দাম জানতে' };
    const stockBadge = document.createElement('span');
    stockBadge.className = 'product-stock-status ' + stockStatus;
    stockBadge.textContent = stockLabels[stockStatus] || stockLabels.available_on_order;
    card.append(stockBadge);

    const cartButton = document.createElement('button');
    cartButton.type = 'button';
    cartButton.className = 'cart-add-btn';
    cartButton.textContent = stockStatus === 'out_of_stock' ? (english ? 'Out of Stock' : 'স্টক শেষ') : stockStatus === 'price_on_request' ? (english ? 'Contact for Price' : 'দাম জানতে যোগাযোগ') : (english ? 'Add to Cart' : 'কার্টে যোগ করুন');
    cartButton.disabled = stockStatus === 'out_of_stock' || stockStatus === 'price_on_request';
    cartButton.addEventListener('click', () => addToCart(product));

    const detailsButton = document.createElement('button');
    detailsButton.type = 'button';
    detailsButton.className = 'product-details-btn';
    detailsButton.textContent = english ? 'View Details' : 'বিস্তারিত দেখুন';
    detailsButton.addEventListener('click', () => { window.location.href = productUrl; });

    card.append(cartButton, detailsButton);
    targetGrid.append(card);
  });
  updateCompareUI();
}


let activeCategoryTerms = [];
let activeSubcategory = '';
let activeBrandTerm = '';
let activeCategoryLabel = '';
let activeCategoryParent = '';
let selectedRamGeneration = '';
const normalizeCategoryText = value => String(value || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
function productSpeakerSubcategory(product){
 const sub=normalizeCategoryText(product.subcategory), name=normalizeCategoryText(product.name);
 const identity=' '+sub+' '+name+' ';
 if(/\b(headphone|headphones|headset|earphone|earphones|earbud|earbuds|airpod|airpods|neckband|gaming headset)\b/.test(identity))return '';
 if(/\b(home theater|home theatre)\b/.test(sub))return 'Home Theater';
 if(/\bsoundbar\b/.test(sub))return 'Soundbar';
 if(/\bsubwoofer\b/.test(sub))return 'Subwoofer';
 if(/\bportable speaker\b/.test(sub)||(/\bportable\b/.test(name)&&/\b(speaker|speakers)\b/.test(name)))return 'Portable Speaker';
 if(/\bbluetooth speaker\b/.test(sub)||/\b(speaker|speakers)\b/.test(identity))return 'Bluetooth Speaker';
 return '';
}
function productIsSpeaker(product){return Boolean(productSpeakerSubcategory(product));}
function audioAccessoryCanonicalType(requested){
 const key=normalizeCategoryText(requested);
 const aliases={headphone:['headphone','headphones'],earphone:['earphone','earphones'],earbuds:['earbud','earbuds','airpod','airpods'],headset:['headset','headsets','gaming headset'],neckband:['neckband','neckbands']};
 return Object.keys(aliases).find(type=>aliases[type].some(alias=>normalizeCategoryText(alias)===key))||'';
}
function productAudioAccessoryType(product){
 const sub=' '+normalizeCategoryText(product.subcategory)+' ';
 const name=' '+normalizeCategoryText(product.name)+' ';
 const checks=[['neckband',/\bneckbands?\b/],['headset',/\bheadsets?\b/],['headphone',/\bheadphones?\b/],['earphone',/\bearphones?\b/],['earbuds',/\b(earbuds?|airpods?)\b/]];
 for(const [type,pattern] of checks){if(pattern.test(name))return type;}
 for(const [type,pattern] of checks){if(pattern.test(sub))return type;}
 return '';
}
function productMatchesAudioSubcategory(product,requested){
 const canonical=audioAccessoryCanonicalType(requested);
 return Boolean(canonical)&&productAudioAccessoryType(product)===canonical;
}
function productIsHeadphoneAccessory(product){return Boolean(productAudioAccessoryType(product));}
function productIsPowerBank(product){
 const text=' '+normalizeCategoryText([product.subcategory,product.name,product.description].filter(Boolean).join(' '))+' ';
 return /\b(power bank|powerbank|portable charger)\b/.test(text);
}
function productMatchesParentCategory(product,parent){
 const key=normalizeCategoryText(parent);if(!key)return true;
 const category=normalizeCategoryText(product.category||'');
 const sub=normalizeCategoryText(product.subcategory||'');
 const name=normalizeCategoryText([product.name,product.description].filter(Boolean).join(' '));
 const isSpeaker=productIsSpeaker(product);
 const isHeadphone=productIsHeadphoneAccessory(product);
 const isPowerBank=productIsPowerBank(product);
 const productText=' '+sub+' '+name+' ';
 const isGamingHeadset=/\b(gaming headset|gaming headphone|gaming headphones)\b/.test(productText);
 const isCasing=/\b(casing|pc case|computer case)\b/.test(productText);
 const isCable=/\b(hdmi cable|displayport cable|vga cable|usb cable|type c cable|type-c cable|lan cable|ethernet cable|cable|converter|adapter)\b/.test(productText);
 const brand=normalizeCategoryText(product.brand||'');
 const subcategory=normalizeCategoryText(product.subcategory||'');
 const isBlissbond=brand==='blissbond'||subcategory==='blissbond'||/\bblissbond\b/.test(productText);
 const isMonitor=category==='monitor'||category==='monitors'||subcategory==='monitor'||subcategory==='monitors';
 // Each subcategory has one parent: gaming headsets belong to Gaming; casing belongs to Components.
 if(key==='gadget')return category!=='gaming'&&!isSpeaker&&!isGamingHeadset&&!isCasing&&(isHeadphone||isPowerBank||category==='gadget'||/\b(smart watch|smartwatch|fitness band|charger|webcam|usb hub|card reader|bluetooth adapter|gaming gadget|smart home|smart plug|smart bulb|streaming device|tv box|portable ssd|mini projector|action camera|tripod|gimbal)\b/.test(productText));
 if(key==='gaming')return category==='gaming'||isGamingHeadset;
 if(key==='components')return category==='components'||isCasing||['ram','storage'].includes(category);
 if(['power','power and ups','power ups'].includes(key))return !isPowerBank&&!isCasing&&!isBlissbond&&(category==='power'||category==='power and ups'||category==='power ups'||/\b(ups|ips|power supply|voltage stabilizer|avr)\b/.test(productText));
 if(key==='accessories')return (category==='accessories'||subcategory==='accessories'||category==='accessory')&&!isCable&&!/\b(laptop bag|laptop charger|laptop battery|laptop keyboard|laptop display|laptop stand|laptop speaker|laptop cooler|cooling pad)\b/.test(productText);
 if(['phone and tab','phone tab','phone & tab'].includes(key))return ['phone','phones','mobile','mobile phone','smartphone','tablet','tab','phone and tab','phone tab'].includes(category)||/\b(used phone|pre owned phone|pre-owned phone|new phone|feature phone|smartphone|tablet)\b/.test(productText);
 if(key==='laptop')return ['laptop','notebook'].includes(category)||/\b(laptop bag|laptop charger|laptop battery|laptop keyboard|laptop display|laptop stand|laptop speaker|laptop cooler|cooling pad)\b/.test(productText);
 if(key==='monitor'||key==='monitors')return isMonitor;
 if(key==='tv sound'||key==='tv and sound')return isSpeaker;
 const aliases={
  desktop:['desktop','branded desktop','custom pc','gaming pc','pc'],
  laptop:['laptop','notebook','new laptop','used laptop','gaming laptop','laptop accessories','laptop bag','laptop charger','laptop battery','laptop keyboard','laptop display','laptop stand','laptop speaker','laptop cooler','cooling pad'],
   'phone and tab':['phone','phones','mobile','mobile phone','smartphone','tablet','tab','phone and tab','phone tab','used phone','pre owned phone','new phone','feature phone'],
  components:['components','ram','storage'],
  'printer and office':['printer','printer office','printer and office','office'],
  printer:['printer','printer office','printer and office','office'],
  'cables and converters':['cables and converters','cables converter','cable','converter'],
  cables:['cables and converters','cables converter','cable','converter']
 };
 if(['cables','cables and converters'].includes(key)&&/\b(casing|pc case|computer case|mouse|wired earphone|wired earphones|wired headphone|wired headphones|wired headset)\b/.test(' '+sub+' '+name+' '))return false;
 const allowed=aliases[key]||[key];
 if(allowed.includes(category))return true;
 const text=' '+sub+' '+name+' ';
 if(key==='printer'||key==='printer and office')return ['pos terminal','pos'].includes(category)||/\b(printer|scanner|projector|toner|ink cartridge|drum unit|pos terminal|barcode scanner|barcode printer|cash drawer|weight scale|inventory scanner|pos accessories|pos hardware accessories)\b/.test(text);
 if(key==='cables'||key==='cables and converters')return /\b(cable|converter|adapter|docking station|usb hub)\b/.test(text);
 return false;
}
function categoryDisplayName(){const value=activeSubcategory||activeCategoryLabel||activeCategoryTerms.join(' / ')||($('productCategoryFilter')?.value||'');return normalizeCategoryText(value)==='monitors'||normalizeCategoryText(value)==='monitor display'?'Monitor':value;}
function productSpecMap(product){const out={};const data=product.specifications_data&&typeof product.specifications_data==='object'?product.specifications_data:{};Object.entries(data).forEach(([k,v])=>out[normalizeCategoryText(k)]=String(Array.isArray(v)?v.join(', '):v??''));String(product.specifications||'').split(/\\r?\\n/).forEach(line=>{const i=line.indexOf(':');if(i>0){const key=normalizeCategoryText(line.slice(0,i));if(!out[key])out[key]=line.slice(i+1).trim();}});return out;}
function productMotherboardPlatform(product){
 const raw=String(product.platform||'').trim().toLowerCase();
 if(raw.includes('intel'))return 'Intel';
 if(raw.includes('amd'))return 'AMD';
 const details=normalizeCategoryText([product.platform,product.name,product.description,product.subcategory,JSON.stringify(product.specifications_data||{}),product.specifications||''].join(' '));
 if(/\b(am4|am5|a320|a520|b350|b450|b550|x370|x470|x570|x670|b650|x870|amd)\b/.test(details))return 'AMD';
 if(/\b(lga ?(1150|1151|1155|1200|1700|1851)|h110|h310|h410|h510|h610|b150|b250|b360|b365|b460|b560|b660|b760|z170|z270|z370|z390|z490|z590|z690|z790|intel)\b/.test(details))return 'Intel';
 return '';
}
function productRamGeneration(product){const specs=productSpecMap(product);const value=Object.entries(specs).filter(([key])=>['ram type','memory type','memory technology','ram technology'].includes(key)).map(([,v])=>v).join(' ');const text=[product.name,product.description,product.specifications,value].filter(Boolean).join(' ');const match=text.match(/\bDDR\\s*[- ]?([345])\b/i);return match?'DDR'+match[1]:'';}
function isDesktopRamProduct(product){const specs=productSpecMap(product);const form=Object.entries(specs).filter(([key])=>['form factor','memory form factor'].includes(key)).map(([,v])=>v).join(' ');const text=normalizeCategoryText([product.name,product.description,product.specifications,form].filter(Boolean).join(' '));if(/\b(sodimm|so dimm|laptop|notebook)\b/.test(text))return false;return /\b(desktop|dimm|udimm|rdimm)\b/.test(text)||normalizeCategoryText(product.subcategory)==='ram desktop';}
function categoryBaseProducts(){
 const selected=($('productCategoryFilter')?.value||'').trim().toLowerCase();
 return productsCache.filter(p=>{
  const parentMatch=productMatchesParentCategory(p,activeCategoryParent);
  const categoryMatches=!selected||String(p.category||'').trim().toLowerCase()===selected;
  // Products classified as Gadget in the database can still belong to TV & Sound
  // when their speaker identity is detected from subcategory/name/description.
  const cat=parentMatch&&(categoryMatches||(normalizeCategoryText(activeCategoryParent)==='tv sound'&&productIsSpeaker(p)));
  const subKey=normalizeCategoryText(activeSubcategory);
  const actualSub=normalizeCategoryText(p.subcategory);
  const subAliases={'smart watch':['smart watch','smartwatch','watch']};
  const allowedSubs=subAliases[subKey]||[subKey];
  let sub=true;
  if(activeSubcategory){
   if(['ram desktop','desktop ram'].includes(subKey)){
    sub=actualSub==='ram'&&isDesktopRamProduct(p);
   }else if(['ram laptop','laptop ram'].includes(subKey)){
    sub=actualSub==='ram'&&!isDesktopRamProduct(p);
   }else if(audioAccessoryCanonicalType(subKey)){
    sub=productMatchesAudioSubcategory(p,subKey);
   }else if(subKey==='bluetooth speaker'||subKey==='portable speaker'||subKey==='subwoofer'||subKey==='soundbar'||subKey==='home theater'){
    sub=productIsSpeaker(p)&&normalizeCategoryText(productSpeakerSubcategory(p))===subKey;
   }else{
    const searchableName=' '+normalizeCategoryText([p.name,p.description].filter(Boolean).join(' '))+' ';
    sub=allowedSubs.includes(actualSub)||allowedSubs.some(term=>searchableName.includes(' '+term+' '));
   }
  }
  const classification=normalizeCategoryText([p.category,p.subcategory,p.name,p.description].filter(Boolean).join(' '));
  const match=!activeCategoryTerms.length||activeCategoryTerms.some(w=>{
   const t=normalizeCategoryText(w);
   return t&&(' '+classification+' ').includes(' '+t+' ');
  });
  return cat&&sub&&match;
 });
}
function renderCategoryLanding(){
 const landing=$('categoryLanding'),help=$('categoryHelp');if(!landing)return;const selected=($('productCategoryFilter')?.value||'').trim();const active=Boolean(activeCategoryLabel||activeCategoryTerms.length||activeSubcategory||activeBrandTerm||selected);
 document.body.classList.toggle('category-page-mode',active);landing.hidden=!active;if(help)help.hidden=!active;if(!active)return;
 const title=categoryDisplayName()||selected||'Products';$('categoryLandingTitle').textContent=title+' Price in Bangladesh';
 const crumb=$('categoryBreadcrumb');if(crumb){
  crumb.replaceChildren();
  const addCrumb=(label,href,current=false,onClick=null)=>{if(crumb.childElementCount){const sep=document.createElement('span');sep.textContent='/';sep.className='category-breadcrumb-separator';crumb.append(sep);}if(current){const strong=document.createElement('strong');strong.textContent=label;crumb.append(strong);}else{const a=document.createElement('a');a.href=href;a.textContent=label;if(onClick)a.addEventListener('click',event=>{event.preventDefault();onClick();});crumb.append(a);}};
  addCrumb('Home','index.html#home',false,()=>resetCategoryLanding());addCrumb('Products','index.html#products',false,()=>resetCategoryLanding());
  const isComponents=normalizeCategoryText(activeCategoryParent)==='components'||['motherboard','processor','ram desktop','ram laptop'].includes(normalizeCategoryText(activeSubcategory));
  const isComponentsLanding=isComponents&&normalizeCategoryText(title)==='components';
  if(isComponents&&!isComponentsLanding)addCrumb('Components','#products',false,()=>setCategoryLanding('components','Components'));
  const ramCategory=['ram desktop','desktop ram','ram laptop','laptop ram'].includes(normalizeCategoryText(activeSubcategory));
  const platform=selectedPlatformFilters.length?selectedPlatformFilters[0].split('|').pop():'';
  if(ramCategory&&selectedRamGeneration)addCrumb(selectedRamGeneration,'#products');
  if(activeBrandTerm){addCrumb(title,'#products',false,()=>selectSubcategory(activeSubcategory,activeCategoryParent));addCrumb(activeBrandTerm+(platform?' ('+platform+')':''),'#products',true);}
  else if(isComponentsLanding)addCrumb('Components','#products',true);
  else addCrumb(title,'#products',true);
 }
 const platformSwitch=$('categoryPlatformSwitch');if(platformSwitch){
  platformSwitch.replaceChildren();
  if(normalizeCategoryText(activeSubcategory)==='motherboard'&&activeBrandTerm){
   ['Intel','AMD'].forEach(platform=>{const a=document.createElement('a');a.href='#products';a.className='category-platform-link'+(selectedPlatformFilters.some(v=>v.endsWith('|'+platform))?' active':'');a.textContent=activeBrandTerm+' ('+platform+')';a.addEventListener('click',e=>{e.preventDefault();selectedPlatformFilters=[activeBrandTerm+'|'+platform];renderDynamicSpecFilters();filterProducts($('productSearch')?.value||'');});platformSwitch.append(a);});
   platformSwitch.hidden=false;
  }else platformSwitch.hidden=true;
 }
 const descriptions={monitor:'Explore monitors for office work, gaming, design and everyday use. Compare brands, display sizes, resolution and refresh rates to find the right display.',laptop:'Explore laptops for study, office work, business and gaming. Compare trusted brands, performance and features before choosing.',desktop:'Find desktop computers for home, office, business and gaming. Compare available systems and choose according to your workload.',components:'Explore essential PC components including processors, motherboards, RAM, storage, graphics cards, power supplies and cooling.',accessories:'Browse computer accessories including keyboards, mice, headsets, webcams and everyday productivity essentials.','phone and tab':'Browse new, used, pre-owned and feature phones, plus tablets from available brands.','phone and tab':'Browse new, used, pre-owned and feature phones, plus tablets from available brands.','phone and tab':'Browse new, used, pre-owned and feature phones, plus tablets from available brands.',casing:'Explore PC casings in different sizes and designs. Check motherboard compatibility, airflow and cooling support before buying.',ssd:'Compare SSD storage options by capacity, form factor and interface for faster boot times and file access.',ram:'Find compatible memory for desktop and laptop upgrades. Check RAM generation, capacity and supported speed.',processor:'Compare processors for everyday computing, productivity and gaming. Check socket and platform compatibility.',graphics:'Explore graphics cards for gaming, creative workloads and professional applications.'};
 const keys=activeCategoryTerms.map(normalizeCategoryText);const dk=activeSubcategory?normalizeCategoryText(activeSubcategory):keys.find(k=>descriptions[k])||normalizeCategoryText(title);
 $('categoryLandingDescription').textContent=descriptions[dk]||('Browse '+title+' products at Galaxy Computer. Compare available brands, prices and product specifications to choose the right option for your needs.');
 const ramCategory=['ram desktop','desktop ram','ram laptop','laptop ram'].includes(normalizeCategoryText(activeSubcategory));const baseProducts=categoryBaseProducts();const chips=$('categoryBrandChips');chips.replaceChildren();chips.hidden=true;
 const isComponentsOverview=normalizeCategoryText(activeCategoryParent)==='components'&&!activeSubcategory;
 if(isComponentsOverview){
  const componentTypes=[...new Set(productsCache.filter(p=>normalizeCategoryText(p.category)==='components').map(p=>String(p.subcategory||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const preferred=['Motherboard','Processor','RAM','SSD','Graphics Card','Power Supply','CPU Cooler','Liquid Cooler','Casing'];
  const ordered=[...preferred.filter(name=>componentTypes.some(type=>normalizeCategoryText(type)===normalizeCategoryText(name))),...componentTypes.filter(type=>!preferred.some(name=>normalizeCategoryText(type)===normalizeCategoryText(name)))];
  const label=document.createElement('span');label.className='brand-chip-label';label.textContent='Components:';chips.append(label);
  ordered.forEach(type=>{const b=document.createElement('button');b.type='button';b.className='brand-chip';b.textContent=type;b.onclick=()=>{selectSubcategory(type,'Components');};chips.append(b);});
  if(productsCache.some(p=>normalizeCategoryText(p.category)==='monitor')){const b=document.createElement('button');b.type='button';b.className='brand-chip';b.textContent='Monitor';b.onclick=()=>setCategoryLanding('monitor','Monitor');chips.append(b);}
  chips.hidden=false;
 }
 if(ramCategory){const generations=[...new Set(baseProducts.map(product=>productRamGeneration(product)).filter(Boolean))].sort();chips.hidden=false;generations.forEach(generation=>{const b=document.createElement('button');b.type='button';b.className='brand-chip'+(selectedRamGeneration===generation?' active':'');b.textContent=generation;b.onclick=()=>{selectedRamGeneration=generation;activeBrandTerm='';renderDynamicSpecFilters();filterProducts($('productSearch')?.value||'');};chips.append(b);});}
 if(!isComponentsOverview&&!ramCategory)chips.hidden=true;
 if(normalizeCategoryText(activeSubcategory)==='components'){chips.hidden=true;}
 $('categoryGuideTitle').textContent=title+' Buying Guide';$('categoryGuideIntro').textContent='পণ্য কেনার আগে প্রয়োজন, ব্যবহার, সামঞ্জস্য এবং বাজেট বিবেচনা করুন।';const cards=$('categoryGuideCards');cards.replaceChildren();
 [['আপনার প্রয়োজন বুঝুন','কাজের ধরন অনুযায়ী প্রয়োজনীয় ফিচার ও পারফরম্যান্স নির্বাচন করুন।'],['সামঞ্জস্য যাচাই করুন','আপনার বর্তমান ডিভাইস বা সেটআপের সঙ্গে পণ্যটি compatible কি না নিশ্চিত করুন।'],['দাম ও স্পেসিফিকেশন তুলনা করুন','একই ধরনের কয়েকটি পণ্যের স্পেসিফিকেশন ও দাম মিলিয়ে সিদ্ধান্ত নিন।']].forEach(([h,t])=>{const card=document.createElement('article');card.className='category-guide-card';const hd=document.createElement('h3');hd.textContent=h;const p=document.createElement('p');p.textContent=t;card.append(hd,p);cards.append(card);});
 const faq=$('categoryFaq');faq.replaceChildren();const fh=document.createElement('h2');fh.textContent='কেনার আগে সাধারণ প্রশ্ন';faq.append(fh);[['কোন পণ্যটি আমার জন্য উপযুক্ত?','আপনার ব্যবহার, প্রয়োজনীয় ফিচার ও বাজেট অনুযায়ী পণ্য বেছে নিন। প্রয়োজনে Galaxy Computer-এর সঙ্গে যোগাযোগ করুন।'],['পণ্যের দাম ও স্টক কি নিশ্চিত?','ওয়েবসাইটে দেখানো দাম ও স্টক পরিবর্তিত হতে পারে। অর্ডারের আগে আমাদের টিমের কাছ থেকে চূড়ান্ত দাম ও প্রাপ্যতা নিশ্চিত করুন।'],['সঠিক মডেল বাছাই করতে সাহায্য পাব কি?','হ্যাঁ। পণ্যের নাম বা Product Code উল্লেখ করে ফোন বা WhatsApp-এ পরামর্শ নিতে পারেন।']].forEach(([q,a])=>{const d=document.createElement('details'),sm=document.createElement('summary'),p=document.createElement('p');sm.textContent=q;p.textContent=a;d.append(sm,p);faq.append(d);});
 const rel=$('categoryRelated');rel.replaceChildren();const rh=document.createElement('h2');rh.textContent='আরও পণ্য খুঁজুন';rel.append(rh);[['Laptop','laptop'],['Desktop','desktop'],['Monitor','monitor'],['Components','components'],['Accessories','accessories'],['Gaming','gaming']].filter(([,k])=>!keys.includes(k)&&k!==dk).forEach(([n,k])=>{const a=document.createElement('a');a.href='#products';a.className='related-category-link';a.textContent=n;a.onclick=e=>{e.preventDefault();setCategoryLanding(k,n);};rel.append(a);});
}
function resetCategoryLanding(){
 activeCategoryTerms=[];activeSubcategory='';activeBrandTerm='';activeCategoryLabel='';activeCategoryParent='';selectedSpecificationFilters={};selectedBrandFilters=[];selectedRamGeneration='';
 if($('productSearch'))$('productSearch').value='';
 if($('productCategoryFilter'))$('productCategoryFilter').value='';
 if($('filterMinPrice'))$('filterMinPrice').value='';
 if($('filterMaxPrice'))$('filterMaxPrice').value='';
 document.querySelectorAll('.stock-filter').forEach(input=>input.checked=false);
 renderDynamicSpecFilters();filterProducts('');
}
document.querySelectorAll('a[href="#home"]').forEach(link=>link.addEventListener('click',()=>resetCategoryLanding()));
function setCategoryLanding(key,label,parentCategory){const categoryNames={laptop:'Laptop',desktop:'Desktop',monitor:'Monitor',components:'Components',ram:'RAM',storage:'Storage',accessories:'Accessories',networking:'Networking',printer:'Printer & Office',power:'Power & UPS','power ups':'Power & UPS',gaming:'Gaming',software:'Software',cctv:'CCTV & Security',cables:'Cables & Converters',tv:'TV & Sound',gadget:'Gadget','home appliances':'Home Appliances','phone and tab':'Phone & Tab'};const aliases={laptop:['laptop','notebook'],desktop:['desktop','pc'],monitor:['monitor'],processor:['processor','cpu'],ram:['ram','memory'],ssd:['ssd','solid state'],graphics:['graphics','gpu','vga'],accessories:['accessory','accessories','keyboard','mouse','headphone'],software:['software','operating system'],components:['components','motherboard','processor','graphics','ram','ssd','casing'],gaming:['gaming'],networking:['network','router','switch'],printer:['printer','scanner'],power:['ups','power supply'],'power ups':['ups','power supply'],cctv:['cctv','security'],cables:['cable','converter'],tv:['tv','sound'],gadget:['gadget','smart watch','earbuds'],'home appliances':['home appliances','appliances'],'printer':['printer','scanner','projector','pos terminal','pos','barcode scanner','barcode printer','cash drawer','weight scale','inventory scanner','pos accessories'],'phone and tab':['phone','phones','mobile','smartphone','tablet','tab']};setMobileFilterOpen(false);activeCategoryLabel=label||key;activeCategoryParent=parentCategory||categoryNames[key]||'';activeCategoryTerms=[];activeSubcategory='';activeBrandTerm='';selectedSpecificationFilters={};selectedBrandFilters=[];selectedRamGeneration='';if($('productSearch'))$('productSearch').value='';if($('productCategoryFilter'))$('productCategoryFilter').value='';renderDynamicSpecFilters();filterProducts('');$('products')?.scrollIntoView({behavior:'smooth',block:'start'});}
function selectSubcategory(term,parentCategory) {
  setMobileFilterOpen(false);
  activeSubcategory = String(term || '').trim();
  if(parentCategory) activeCategoryParent=parentCategory;
  activeCategoryLabel = activeSubcategory;
  activeCategoryTerms=[];activeBrandTerm='';selectedSpecificationFilters={};selectedRamGeneration='';
  if ($('productSearch')) $('productSearch').value = '';
  if ($('productCategoryFilter')) $('productCategoryFilter').value = '';
  renderDynamicSpecFilters();filterProducts('');
  $('products')?.scrollIntoView({ behavior: 'smooth' });
}
function populateCategoryFilter() {
  const select = $('productCategoryFilter');
  if (!select) return;
  const current = select.value;
  const categories = [...new Set(productsCache.map(product => String(product.category || '').trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b));
  select.replaceChildren();
  const all = document.createElement('option'); all.value = ''; all.textContent = english ? 'All categories' : 'সব ক্যাটাগরি'; select.append(all);
  categories.forEach(category => { const option = document.createElement('option'); option.value = category; option.textContent = category; select.append(option); });
  select.value = categories.includes(current) ? current : '';
}
function renderDynamicSpecFilters(){
 const specHost=$('dynamicSpecFilters'),brandHost=$('dynamicBrandFilters');
 if(specHost)specHost.replaceChildren();
 if(brandHost)brandHost.replaceChildren();
 const base=categoryBaseProducts();
 const brands=[...new Set(base.map(product=>String(product.brand||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'}));
 const baseCategory=normalizeCategoryText(activeSubcategory||activeCategoryLabel);
 const isMotherboard=baseCategory==='motherboard';
 const isProcessor=baseCategory==='processor'||baseCategory==='cpu';
 const isRam=['ram desktop','desktop ram','ram laptop','laptop ram'].includes(baseCategory);
 if(brandHost&&isRam){
  const generations=[...new Set(base.map(product=>productRamGeneration(product)).filter(Boolean))].sort();
  const group=document.createElement('details');group.className='filter-group ram-generation-filter';group.open=true;
  const heading=document.createElement('summary');heading.textContent='RAM Generation';group.append(heading);
  generations.forEach(generation=>{const label=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name='ramGeneration';input.value=generation;input.checked=selectedRamGeneration===generation;input.addEventListener('change',()=>{selectedRamGeneration=generation;activeBrandTerm='';renderDynamicSpecFilters();filterProducts($('productSearch')?.value||'');});label.append(input,document.createTextNode(' '+generation));group.append(label);});
  const clear=document.createElement('button');clear.type='button';clear.className='clear-filter';clear.textContent='All generations';clear.addEventListener('click',()=>{selectedRamGeneration='';activeBrandTerm='';renderDynamicSpecFilters();filterProducts($('productSearch')?.value||'');});group.append(clear);brandHost.append(group);
  if(selectedRamGeneration){const filteredBrands=[...new Set(base.filter(product=>productRamGeneration(product)===selectedRamGeneration).map(product=>String(product.brand||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));if(filteredBrands.length){const brandGroup=document.createElement('details');brandGroup.className='filter-group';brandGroup.open=true;const brandHeading=document.createElement('summary');brandHeading.textContent='Brand';brandGroup.append(brandHeading);filteredBrands.forEach(brand=>{const label=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name='ramBrand';input.value=brand;input.checked=normalizeCategoryText(activeBrandTerm)===normalizeCategoryText(brand);input.addEventListener('change',()=>{activeBrandTerm=brand;filterProducts($('productSearch')?.value||'');});label.append(input,document.createTextNode(' '+brand));brandGroup.append(label);});brandHost.append(brandGroup);}}
 }else if(brandHost&&isMotherboard){
  brands.forEach(brand=>{
   const brandProducts=base.filter(product=>normalizeCategoryText(product.brand)===normalizeCategoryText(brand));
   const platforms=[...new Set(brandProducts.map(productMotherboardPlatform).filter(Boolean))].sort();
   if(!platforms.length)return;
   const nested=document.createElement('details');nested.className='filter-group platform-brand-group';
   const summary=document.createElement('summary');summary.textContent=brand;nested.append(summary);
   platforms.forEach(platform=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.value=brand+'|'+platform;input.checked=selectedPlatformFilters.includes(input.value);
    input.addEventListener('change',()=>{
     selectedPlatformFilters=input.checked?[...selectedPlatformFilters,input.value]:selectedPlatformFilters.filter(value=>value!==input.value);
     filterProducts($('productSearch')?.value||'');
    });
    label.append(input,document.createTextNode(' '+platform));nested.append(label);
   });
   brandHost.append(nested);
  });
 }else if(brandHost&&isProcessor){
  const platforms=[...new Set(base.map(product=>String(product.platform||product.brand||'').trim()).filter(value=>['Intel','AMD'].includes(value)))].sort();
  if(platforms.length){
   const group=document.createElement('details');group.className='filter-group';group.open=true;
   const heading=document.createElement('summary');heading.textContent='Platform';group.append(heading);
   platforms.forEach(platform=>{
    const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=platform;input.checked=selectedPlatformFilters.includes(platform);
    input.addEventListener('change',()=>{
     selectedPlatformFilters=input.checked?[...selectedPlatformFilters,platform]:selectedPlatformFilters.filter(value=>value!==platform);
     filterProducts($('productSearch')?.value||'');
    });
    label.append(input,document.createTextNode(' '+platform));group.append(label);
   });
   brandHost.append(group);
  }
 }else if(brandHost&&brands.length){
  const group=document.createElement('details');group.className='filter-group';group.open=true;
  const heading=document.createElement('summary');heading.textContent='Brands';group.append(heading);
  brands.forEach(brand=>{
   const label=document.createElement('label'),input=document.createElement('input');
   input.type='checkbox';input.value=brand;input.checked=selectedBrandFilters.includes(brand);
   input.addEventListener('change',()=>{
    selectedBrandFilters=input.checked?[...selectedBrandFilters,brand]:selectedBrandFilters.filter(value=>value!==brand);
    filterProducts($('productSearch')?.value||'');
   });
   label.append(input,document.createTextNode(' '+brand));group.append(label);
  });
  brandHost.append(group);
 }
 if(!specHost)return;
 const preferred=[
  {label:'CPU Socket',aliases:['cpu socket','cpu sockets','processor socket','socket']},
  {label:'RAM Type',aliases:['ram type','memory type','memory technology','ram technology']},
  {label:'Form Factor',aliases:['form factor','motherboard form factor','formfactor']},
  {label:'Special Features',aliases:['special features','special feature','specialfeature','features']}
 ];
 const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const groups=[];
 preferred.forEach(field=>{
  const values=new Set();
  base.forEach(product=>{
   Object.entries(getComparisonSpecs(product)).forEach(([key,raw])=>{
    if(field.aliases.map(normalize).includes(normalize(key)))
     String(raw).split(',').map(value=>value.trim()).filter(Boolean).forEach(value=>values.add(value));
   });
  });
  if(values.size)groups.push({key:field.label,values:[...values]});
 });
 const preferredAliases=new Set(preferred.flatMap(field=>field.aliases.map(normalize)));
 const otherFacets=new Map();
 base.forEach(product=>{
  Object.entries(getComparisonSpecs(product)).forEach(([key,raw])=>{
   if(preferredAliases.has(normalize(key)))return;
   const values=String(raw).split(',').map(value=>value.trim()).filter(Boolean);
   if(!otherFacets.has(key))otherFacets.set(key,new Set());
   values.forEach(value=>otherFacets.get(key).add(value));
  });
 });
 [...otherFacets.entries()].sort(([a],[b])=>a.localeCompare(b)).forEach(([key,values])=>groups.push({key,values:[...values]}));
 groups.forEach(({key,values})=>{
  const group=document.createElement('details');group.className='filter-group';
  const heading=document.createElement('summary');heading.textContent=key;group.append(heading);
  values.sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'})).forEach(value=>{
   const label=document.createElement('label'),input=document.createElement('input');
   input.type='checkbox';input.value=value;input.dataset.specKey=key;input.checked=(selectedSpecificationFilters[key]||[]).includes(value);
   input.addEventListener('change',()=>{
    const chosen=new Set(selectedSpecificationFilters[key]||[]);
    if(input.checked)chosen.add(value);else chosen.delete(value);
    selectedSpecificationFilters[key]=[...chosen];
    if(!selectedSpecificationFilters[key].length)delete selectedSpecificationFilters[key];
    filterProducts($('productSearch')?.value||'');
   });
   label.append(input,document.createTextNode(' '+value));group.append(label);
  });
  specHost.append(group);
 });
}
function filterProducts(term) {
  const catalogLayout = document.querySelector('.catalog-layout');
  const hasCategoryContext = Boolean(
    activeCategoryTerms.length || activeSubcategory || activeBrandTerm || activeCategoryLabel ||
    ($('productCategoryFilter')?.value || '').trim()
  );
  catalogLayout?.classList.toggle('has-category-context', hasCategoryContext);
  renderCategoryLanding();
  const componentsOverview = normalizeCategoryText(activeCategoryParent)==='components' && !activeSubcategory;
  const hideCatalogFilters = !hasCategoryContext || componentsOverview;
  document.body.classList.toggle('category-filters-hidden', hideCatalogFilters);
  if(hideCatalogFilters) setMobileFilterOpen(false);
  document.querySelector('#products.products-section')?.classList.toggle('has-category-context', hasCategoryContext);
  document.querySelector('.featured-products-section')?.classList.toggle('is-hidden-for-category', hasCategoryContext);
  const query = (term || '').trim().toLowerCase();
  const selectedCategory = ($('productCategoryFilter')?.value || '').trim().toLowerCase();
  const collection = new URLSearchParams(window.location.search).get('collection');
  if (collection) { $('products')?.removeAttribute('hidden'); if ($('productLimit')) $('productLimit').value = 'all'; }
  const collectionHeading = document.querySelector('#products .section-heading h2');
  if (collectionHeading) collectionHeading.textContent = ({featured:'Featured Products',latest:'Latest Products','flash-sale':'Flash Sale'})[collection] || 'All Products';
  let collectionProducts = productsCache;
  if (collection === 'featured') collectionProducts = collectionProducts.filter(product => product.is_featured === true);
  else if (collection === 'latest') {
    const latestCutoff = Date.now() - 24 * 60 * 60 * 1000;
    collectionProducts = collectionProducts.filter(product => {
      const uploadedAt = Date.parse(product.created_at || '');
      return Number.isFinite(uploadedAt) && uploadedAt >= latestCutoff;
    });
  }
  else if (collection === 'flash-sale') collectionProducts = collectionProducts.filter(product => getActiveSalePrice(product) !== null);
  let filtered = collectionProducts.filter(product => {
    const searchable = [product.name, product.description, product.category, product.subcategory].filter(Boolean).join(' ').toLowerCase();
    const matchesQuery = !query || searchable.includes(query);
    const matchesCategory = !selectedCategory || String(product.category || '').toLowerCase() === selectedCategory;
    const categoryClassification = normalizeCategoryText([product.category, product.subcategory].filter(Boolean).join(' '));
    const matchesParentCategory = productMatchesParentCategory(product, activeCategoryParent);
    const matchesShortcut = !activeCategoryTerms.length || activeCategoryTerms.some(word => {
      const term = normalizeCategoryText(word);
      return term && (' ' + categoryClassification + ' ').includes(' ' + term + ' ');
    });
    const normalizedFilter = normalizeCategoryText(activeSubcategory);
    const productType = normalizeCategoryText(product.subcategory || '');
    const productCategory = normalizeCategoryText(product.category || '');
    const ramDesktopFilter=['ram desktop','desktop ram'].includes(normalizedFilter),ramLaptopFilter=['ram laptop','laptop ram'].includes(normalizedFilter);
     const speakerFilters=['bluetooth speaker','portable speaker','subwoofer','soundbar','home theater'];
     const subcategoryAliases={'smart watch':['smart watch','smartwatch','watch']};
     const allowedTypes=subcategoryAliases[normalizedFilter]||[normalizedFilter];
     const productText=' '+normalizeCategoryText([product.name,product.description].filter(Boolean).join(' '))+' ';
     const isAudioAccessoryFilter=Boolean(audioAccessoryCanonicalType(normalizedFilter));
     let matchesSubcategory=!activeSubcategory;
     if(activeSubcategory){
      if(ramDesktopFilter)matchesSubcategory=productType==='ram'&&isDesktopRamProduct(product);
      else if(ramLaptopFilter)matchesSubcategory=productType==='ram'&&!isDesktopRamProduct(product);
      else if(isAudioAccessoryFilter)matchesSubcategory=productMatchesAudioSubcategory(product,normalizedFilter);
      else if(speakerFilters.includes(normalizedFilter))matchesSubcategory=productIsSpeaker(product)&&normalizeCategoryText(productSpeakerSubcategory(product))===normalizedFilter;
      else matchesSubcategory=allowedTypes.includes(productType)||allowedTypes.some(type=>productText.includes(' '+type+' '));
     }
     const brandSearchable = normalizeCategoryText([product.brand, product.name].filter(Boolean).join(' '));
    const normalizedBrand = normalizeCategoryText(activeBrandTerm);

    const matchesBrand = (!activeBrandTerm || normalizeCategoryText(product.brand) === normalizedBrand) && (!selectedBrandFilters.length || selectedBrandFilters.some(brand => normalizeCategoryText(product.brand) === normalizeCategoryText(brand)));
    const productPlatform=normalizeCategoryText(productMotherboardPlatform(product)||(['Intel','AMD'].includes(String(product.brand||''))?product.brand:''));
    const matchesPlatform=!selectedPlatformFilters.length||selectedPlatformFilters.some(value=>{const [brand,platform]=value.includes('|')?value.split('|'):['',value];return (!brand||normalizeCategoryText(product.brand)===normalizeCategoryText(brand))&&productPlatform===normalizeCategoryText(platform);});const matchesRamGeneration=!selectedRamGeneration||productRamGeneration(product)===selectedRamGeneration;
    const price=product.price===null||product.price===undefined||product.price===''?null:Number(product.price);
    const minText=$('filterMinPrice')?.value.trim()||'',maxText=$('filterMaxPrice')?.value.trim()||'';
    const matchesMin=!minText||(price!==null&&Number.isFinite(price)&&price>=Number(minText));
    const matchesMax=!maxText||(price!==null&&Number.isFinite(price)&&price<=Number(maxText));
    const chosenStock=[...document.querySelectorAll('.stock-filter:checked')].map(input=>input.value);
    const matchesStock=!chosenStock.length||chosenStock.includes(product.stock_status||'available_on_order');
    const specs=Object.entries(getComparisonSpecs(product));
    const normalizeSpec=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const aliasesByFilter={
      'CPU Socket':['cpu socket','cpu sockets','processor socket','socket'],
      'RAM Type':['ram type','memory type','memory technology','ram technology'],
      'Form Factor':['form factor','motherboard form factor','formfactor'],
      'Special Features':['special features','special feature','specialfeature','features']
    };
    const matchesSpecs=Object.entries(selectedSpecificationFilters).every(([key,values])=>{
      const aliases=(aliasesByFilter[key]||[key]).map(normalizeSpec);
      const productValues=specs.filter(([specKey])=>aliases.includes(normalizeSpec(specKey))).flatMap(([,raw])=>String(raw).split(',').map(value=>value.trim()));
      return values.some(value=>productValues.includes(value));
    });
    return matchesQuery && matchesCategory && matchesParentCategory && matchesShortcut && matchesSubcategory && matchesBrand && matchesPlatform && matchesRamGeneration && matchesMin && matchesMax && matchesStock && matchesSpecs;
  });
  const sort = $('productSort')?.value || 'newest';
  const getPrice = product => {
    if (product.price === null || product.price === undefined || String(product.price).trim() === '') return null;
    const price = Number(product.price);
    return Number.isFinite(price) ? price : null;
  };
  const comparePrice = (a, b, direction) => {
    const priceA = getPrice(a);
    const priceB = getPrice(b);
    if (priceA === null && priceB === null) return 0;
    if (priceA === null) return 1;
    if (priceB === null) return -1;
    return (priceA - priceB) * direction;
  };
  if (collection === 'featured') filtered.sort((a,b) => Number(a.featured_order || 1) - Number(b.featured_order || 1) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
  else if (collection === 'flash-sale') filtered.sort((a,b) => Number(a.flash_sale_order || 1) - Number(b.flash_sale_order || 1) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
  else if (sort === 'price-asc') filtered.sort((a, b) => comparePrice(a, b, 1));
  else if (sort === 'price-desc') filtered.sort((a, b) => comparePrice(a, b, -1));
  else if (sort === 'name-asc') filtered.sort((a,b) => String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' }));
  else filtered.sort((a,b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

  const total=filtered.length;
  const limit=$('productLimit')?.value||'20';
  const visible=limit==='all'?filtered:filtered.slice(0,Number(limit)||20);
  renderProducts(visible);
  if ($('productCount')) {
    const categoryTitle = activeBrandTerm || activeSubcategory || categoryDisplayName() || selectedCategory;
    $('productCount').textContent = hasCategoryContext && categoryTitle
      ? categoryTitle
      : (english ? (total+' product'+(total===1?'':'s')) : (total+'টি পণ্য'));
  }
  $('clearProductSearch').hidden = !(query || activeBrandTerm || $('filterMinPrice')?.value || $('filterMaxPrice')?.value || selectedBrandFilters.length || selectedPlatformFilters.length || Object.keys(selectedSpecificationFilters).length || document.querySelector('.stock-filter:checked'));
}

async function loadProducts() {
  if (!productGrid && !featuredProductsGrid) return;
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/products?select=id,name,brand,model,platform,description,price,image_url,category,subcategory,stock_status,created_at,is_featured,featured_order,specifications_data,flash_sale_enabled,flash_sale_price,flash_sale_end_at,flash_sale_order,is_published&is_published=eq.true&order=created_at.desc`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
    );
    if (!response.ok) throw new Error(`Product request failed (${response.status})`);
    const products = await response.json();
    productsCache = Array.isArray(products) ? products : [];
    allProductsCache = productsCache;
    setupPriceRangeSliders();
    const featuredProducts = productsCache
      .filter(product => product.is_featured === true)
      .sort((a, b) => Number(a.featured_order || 1) - Number(b.featured_order || 1) || String(b.created_at || '').localeCompare(String(a.created_at || '')))
      .slice(0, 8);
    renderProducts(featuredProducts, featuredProductsGrid, null, english ? 'No featured products selected yet.' : 'এখনো কোনো Featured Product নির্বাচন করা হয়নি।');
    populateDynamicCategorySubmenus();
    populateCategoryFilter();
    const routeParams=new URLSearchParams(window.location.search);
    const routeCategory=routeParams.get('category'),routeSubcategory=routeParams.get('subcategory'),routeBrand=routeParams.get('brand');
    if(routeCategory){
      activeCategoryParent=routeCategory;activeCategoryLabel=routeSubcategory||routeCategory;
      activeSubcategory=routeSubcategory||'';activeBrandTerm=routeBrand||'';
      activeCategoryTerms=[];selectedPlatformFilters=[];selectedRamGeneration=routeParams.get('generation')||'';
      const categorySelect=$('productCategoryFilter');
      if(categorySelect){const option=[...categorySelect.options].find(item=>normalizeCategoryText(item.value)===normalizeCategoryText(routeCategory));if(option)categorySelect.value=option.value;}
      $('products')?.removeAttribute('hidden');
    }
    renderDynamicSpecFilters();
    filterProducts($('productSearch')?.value || '');
    if(routeCategory)setTimeout(()=>$('products')?.scrollIntoView({behavior:'smooth',block:'start'}),100);
  } catch (error) {
    console.error('Could not load products:', error);
    showProductMessage(english ? 'Products could not be loaded right now. Please contact us on WhatsApp.' : 'এই মুহূর্তে পণ্য লোড করা যায়নি। WhatsApp-এ যোগাযোগ করুন।');
    showProductMessage(english ? 'Featured products could not be loaded.' : 'Featured পণ্য লোড করা যায়নি।', 'product-empty', featuredProductsGrid);
    if ($('productCount')) $('productCount').textContent = english ? 'Products unavailable' : 'পণ্য লোড হয়নি';
  }
}

$('productSearchForm')?.addEventListener('submit', event => {
  event.preventDefault();
  $('products')?.removeAttribute('hidden');
  filterProducts($('productSearch').value);
  $('products').scrollIntoView({ behavior: 'smooth' });
});
$('productSearch')?.addEventListener('input', event => { activeCategoryTerms = []; activeSubcategory = ''; activeBrandTerm = ''; activeCategoryParent='';activeCategoryLabel='';renderDynamicSpecFilters();filterProducts(event.target.value); });
$('productCategoryFilter')?.addEventListener('change', () => { activeCategoryTerms = []; activeSubcategory = ''; activeBrandTerm = ''; activeCategoryParent='';activeCategoryLabel=''; selectedSpecificationFilters={};renderDynamicSpecFilters();filterProducts($('productSearch')?.value || ''); });
$('productSort')?.addEventListener('change', () => filterProducts($('productSearch')?.value || ''));
$('clearProductSearch')?.addEventListener('click', event => {
  event.preventDefault();
  event.stopPropagation();

  // Keep the category navigation state separate from removable filters.
  const categoryState = {
    terms: [...activeCategoryTerms],
    subcategory: activeSubcategory,
    label: activeCategoryLabel,
    categorySelect: $('productCategoryFilter')?.value || ''
  };

  $('productSearch').value = '';
  $('filterMinPrice').value = '';
  $('filterMaxPrice').value = '';
  document.querySelectorAll('.stock-filter').forEach(input => { input.checked = false; });
  selectedSpecificationFilters = {};
  selectedBrandFilters = [];
  selectedPlatformFilters = [];
  activeBrandTerm = '';

  // Restore category context before rebuilding facets and products.
  activeCategoryTerms = categoryState.terms;
  activeSubcategory = categoryState.subcategory;
  activeCategoryLabel = categoryState.label;
  if ($('productCategoryFilter')) $('productCategoryFilter').value = categoryState.categorySelect;

  renderDynamicSpecFilters();
  filterProducts('');
});
document.addEventListener('click', event => {
  if (event.target.closest('.nav-links a[href="#products"], .category-tile, .category-drawer a[href="#products"]')) $('products')?.removeAttribute('hidden');
}, true);
document.querySelectorAll('.category-tile').forEach(tile => {
  tile.addEventListener('click', () => {
    $('products')?.removeAttribute('hidden');
    const category = tile.dataset.category || '';
    setCategoryLanding(category,tile.querySelector('b')?.textContent.trim()||category);
    const aliases = {
      laptop: ['laptop', 'notebook'],
      desktop: ['desktop', 'pc'],
      monitor: ['monitor', 'display'],
      processor: ['processor', 'cpu'],
      ram: ['ram', 'memory'],
      ssd: ['ssd', 'solid state'],
      graphics: ['graphics', 'gpu', 'vga'],
      accessories: ['accessory', 'accessories', 'keyboard', 'mouse', 'headphone'],
      software: ['software', 'operating system']
    };
    activeSubcategory = '';
    activeBrandTerm = '';
    activeCategoryTerms = aliases[category] || [category];
    $('productSearch').value = '';
    $('productCategoryFilter').value = '';

    selectedSpecificationFilters={};renderDynamicSpecFilters();filterProducts('');
    $('products')?.scrollIntoView({behavior:'smooth',block:'start'});
  });
});
function setupPriceRangeSliders() {
 const minRange=$('filterMinRange'), maxRange=$('filterMaxRange');
 const minInput=$('filterMinPrice'), maxInput=$('filterMaxPrice');
 const minLabel=$('filterMinRangeValue'), maxLabel=$('filterMaxRangeValue');
 if(!minRange||!maxRange||!minInput||!maxInput)return;
 const prices=productsCache.map(p=>Number(p.price)).filter(p=>Number.isFinite(p)&&p>=0);
 const floor=prices.length?Math.floor(Math.min(...prices)/100)*100:0;
 const ceiling=prices.length?Math.ceil(Math.max(...prices)/100)*100:200000;
 [minRange,maxRange].forEach(range=>{range.min=String(floor);range.max=String(Math.max(ceiling,floor+100));});
 minRange.step=maxRange.step='100';
 minRange.value=String(floor);maxRange.value=String(Math.max(ceiling,floor+100));
 const refresh=changed=>{
  let low=Number(minRange.value),high=Number(maxRange.value);
  if(low>high){if(changed==='min')minRange.value=String(high);else maxRange.value=String(low);low=Number(minRange.value);high=Number(maxRange.value);}
  minInput.value=low<=floor?'':String(low);
  maxInput.value=high>=Number(maxRange.max)?'':String(high);
  minLabel.textContent='৳ '+low.toLocaleString('en-BD');
  maxLabel.textContent='৳ '+high.toLocaleString('en-BD');
  filterProducts($('productSearch')?.value||'');
 };
 minRange.addEventListener('input',()=>refresh('min'));
 maxRange.addEventListener('input',()=>refresh('max'));
 minInput.addEventListener('input',()=>{
  const value=minInput.value===''?floor:Math.min(Number(minInput.value),Number(maxRange.value));
  minRange.value=String(Math.max(floor,value));
  minLabel.textContent='৳ '+Number(minRange.value).toLocaleString('en-BD');
  filterProducts($('productSearch')?.value||'');
 });
 maxInput.addEventListener('input',()=>{
  const value=maxInput.value===''?Number(maxRange.max):Math.max(Number(maxInput.value),Number(minRange.value));
  maxRange.value=String(Math.min(Number(maxRange.max),value));
  maxLabel.textContent='৳ '+Number(maxRange.value).toLocaleString('en-BD');
  filterProducts($('productSearch')?.value||'');
 });
}
['filterMinPrice','filterMaxPrice'].forEach(id=>$(id)?.addEventListener('change',()=>filterProducts($('productSearch')?.value||'')));

document.querySelectorAll('.stock-filter').forEach(input=>input.addEventListener('change',()=>filterProducts($('productSearch')?.value||'')));
$('productLimit')?.addEventListener('change',()=>filterProducts($('productSearch')?.value||''));
function setMobileFilterOpen(open){const body=$('catalogFilterBody'),panel=document.querySelector('.catalog-filters');body?.classList.toggle('is-open',open);panel?.classList.toggle('mobile-filter-open',open);$('mobileFilterToggle')?.setAttribute('aria-expanded',String(open));$('mobileFilterOpen')?.setAttribute('aria-expanded',String(open));document.body.classList.toggle('filter-drawer-open',open);}
$('mobileFilterToggle')?.addEventListener('click',()=>setMobileFilterOpen(false));
$('mobileFilterOpen')?.addEventListener('click',()=>setMobileFilterOpen(!$('mobileFilterOpen')?.getAttribute('aria-expanded')||$('mobileFilterOpen')?.getAttribute('aria-expanded')!=='true'));
loadProducts();

function addServiceReadMore(grid) {
  if (!grid) return;
  grid.querySelectorAll('.service-card p').forEach(description => {
    if (description.dataset.readMoreReady) return;
    description.dataset.readMoreReady = 'true';
    if ((description.textContent || '').trim().length <= 90) return;
    description.classList.add('service-description-collapsed');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'service-read-more';
    button.textContent = 'আরও পড়ুন';
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
      const expanded = description.classList.toggle('service-description-expanded');
      description.classList.toggle('service-description-collapsed', !expanded);
      button.textContent = expanded ? 'কম দেখুন' : 'আরও পড়ুন';
      button.setAttribute('aria-expanded', String(expanded));
    });
    description.after(button);
  });
}

async function loadManagedServices() {
  const grid = $('serviceGrid');
  if (!grid) return;
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/services?select=name,description,image_url`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
    });
    if (!response.ok) throw new Error(`Service request failed (${response.status})`);
    const services = await response.json();
    if (!Array.isArray(services) || services.length === 0) { addServiceReadMore(grid); return; } // Keep built-in service highlights as a fallback.
    grid.replaceChildren();
    services.forEach(service => {
      const card = document.createElement('article');
      card.className = 'service-card';
      if (service.image_url) {
        const image = document.createElement('img');
        image.src = service.image_url;
        image.alt = service.name || 'Galaxy Computer service';
        image.loading = 'lazy';
        image.className = 'managed-service-image';
        card.append(image);
      } else {
        const icon = document.createElement('span');
        icon.className = 'service-icon';
        icon.textContent = '⚙';
        card.append(icon);
      }
      const title = document.createElement('h3');
      title.textContent = service.name || 'Computer Service';
      const description = document.createElement('p');
      description.textContent = service.description || '';
      card.append(title, description);
      grid.append(card);
    });

    // Keep the Dhaka home-service booking option visible alongside Supabase-managed services.
    const homeCard = document.createElement('article');
    homeCard.className = 'service-card service-home-booking';
    const homeIcon = document.createElement('span');
    homeIcon.className = 'service-icon';
    homeIcon.setAttribute('aria-hidden', 'true');
    homeIcon.textContent = '⌂';
    const homeTitle = document.createElement('h3');
    homeTitle.textContent = 'Home Service In Dhaka City';
    const homeDescription = document.createElement('p');
    homeDescription.textContent = 'Get computer support at your doorstep in Dhaka. Book a technician visit via WhatsApp.';
    const homeLink = document.createElement('a');
    homeLink.className = 'service-home-booking-link';
    homeLink.href = 'https://wa.me/8801621422327?text=আসসালামু%20আলাইকুম,%20আমি%20ঢাকায়%20হোম%20সার্ভিস%20বুক%20করতে%20চাই';
    homeLink.target = '_blank';
    homeLink.rel = 'noopener';
    homeLink.textContent = 'Book via WhatsApp ↗';
    homeCard.append(homeIcon, homeTitle, homeDescription, homeLink);
    grid.append(homeCard);

    addServiceReadMore(grid);
  } catch (error) {
    console.warn('Managed services could not be loaded; showing default services.', error);
  }
}
loadManagedServices();


/* Build category menus from the catalogue so new Admin categories appear automatically. */
function refreshDesktopCategoryDropdowns(){
  const nav=document.querySelector('.nav-links'),list=$('categoryList');
  if(!nav||!list)return;
  [...list.querySelectorAll('.category-group')].forEach(group=>{
    const label=group.querySelector('.category-item')?.textContent.replace(/[+−]/g,'').trim()||'',submenu=group.querySelector('.category-submenu');
    if(!label||!submenu)return;
    const link=[...nav.querySelectorAll('a[data-nav-category]')].find(a=>normalizeCategoryText(a.dataset.navCategory)===normalizeCategoryText(label)||normalizeCategoryText(a.textContent)===normalizeCategoryText(label));
    if(!link)return;
    if(!link.dataset.categoryDropdownClickBound){
      link.dataset.categoryDropdownClickBound='true';
      link.setAttribute('aria-haspopup','true');
      link.setAttribute('aria-expanded','false');
      link.addEventListener('click',event=>{
        event.preventDefault();
        wrapper.classList.remove('selection-complete');
        if(!wrapper.querySelector(':scope > .nav-category-dropdown')?.children.length){
          setCategoryLanding(normalizeCategoryText(label),label);
          return;
        }
        const opened=!wrapper.classList.contains('is-open');
        nav.querySelectorAll('.nav-category.is-open').forEach(other=>{
          if(other!==wrapper){
            other.classList.remove('is-open');
            other.querySelector(':scope > a')?.setAttribute('aria-expanded','false');
          }
        });
        wrapper.classList.toggle('is-open',opened);
        link.setAttribute('aria-expanded',String(opened));
      });
    }
    let wrapper=link.closest('.nav-category');
    if(!wrapper){wrapper=document.createElement('div');wrapper.className='nav-category';link.parentNode.insertBefore(wrapper,link);wrapper.append(link);}
    let dropdown=wrapper.querySelector('.nav-category-dropdown');
    if(!dropdown){dropdown=document.createElement('div');dropdown.className='nav-category-dropdown';wrapper.append(dropdown);}

    dropdown.replaceChildren();dropdown.setAttribute('aria-label',label+' subcategories');
    [...submenu.querySelectorAll(':scope > a, :scope > .category-nested-group')].forEach(item=>{
      if(item.classList.contains('category-nested-group')){
        const typeButton=item.querySelector(':scope > .category-item'),brandMenu=item.querySelector(':scope > .category-submenu');
        const type=(typeButton?.childNodes[0]?.textContent||typeButton?.textContent||'').replace(/[+−]/g,'').trim();if(!type)return;
        const nested=document.createElement('div');nested.className='nav-category-nested';
        const option=document.createElement('a');option.href='#products';option.className='nav-category-type-link';option.textContent=type;
        option.addEventListener('click',event=>{event.preventDefault();selectSubcategory(type,label);dropdown.querySelectorAll('.nav-category-nested.is-open').forEach(other=>other.classList.remove('is-open'));closeCategoryMenu();});
        if(normalizeCategoryText(type)==='pos terminal'){
          nested.classList.add('nav-category-pos-terminal');
          const items=document.createElement('div');items.className='nav-category-brand-dropdown';
          [...(brandMenu?.querySelectorAll(':scope > a')||[])].forEach(child=>{
            const a=document.createElement('a');a.href='#products';a.textContent=child.textContent.trim();
            a.addEventListener('click',event=>{event.preventDefault();selectSubcategory(a.textContent.trim(),label);closeCategoryMenu();});
            items.append(a);
          });
          nested.append(option,items);dropdown.append(nested);return;
        }
        if(normalizeCategoryText(type)==='laptop accessories'){
          nested.classList.add('nav-category-laptop-accessories');
          const items=document.createElement('div');items.className='nav-category-brand-dropdown';
          [...(brandMenu?.querySelectorAll(':scope > a')||[])].forEach(child=>{
            const a=document.createElement('a');a.href='#products';a.textContent=child.textContent.trim();
            a.addEventListener('click',event=>{event.preventDefault();selectSubcategory(a.textContent.trim(),label);closeCategoryMenu();});
            items.append(a);
          });
          nested.append(option,items);dropdown.append(nested);return;
        }
        nested.append(option);
        if(brandMenu){
          const brands=document.createElement('div');brands.className='nav-category-brand-dropdown';brands.setAttribute('aria-label',type+' brands');
          const isBoard=normalizeCategoryText(type)==='motherboard';
          const addBrand=(name,platform='')=>{const a=document.createElement('a');a.href='#products';a.textContent=name;a.addEventListener('click',event=>{event.preventDefault();activeSubcategory=type;activeCategoryParent=label;activeCategoryLabel=type;activeBrandTerm=name;selectedPlatformFilters=platform?[name+'|'+platform]:[];activeCategoryTerms=[];selectedRamGeneration='';if($('productSearch'))$('productSearch').value='';if($('productCategoryFilter'))$('productCategoryFilter').value='';renderDynamicSpecFilters();filterProducts('');$('products')?.scrollIntoView({behavior:'smooth'});});return a;};
          if(isBoard){['Intel','AMD'].forEach(platform=>{const group=document.createElement('div');group.className='nav-category-platform-group';const heading=document.createElement('strong');heading.textContent=platform;group.append(heading);const list=document.createElement('div');list.className='nav-category-platform-brands';[...brandMenu.querySelectorAll('.category-brand-platform-group')].forEach(entry=>{const name=entry.querySelector('.category-brand-platform-title')?.textContent.trim(),has=[...entry.querySelectorAll('a[data-platform]')].some(a=>a.dataset.platform===platform);if(name&&has)list.append(addBrand(name,platform));});if(list.childElementCount){group.append(list);brands.append(group);}});}
          else if(['ram desktop','ram laptop'].includes(normalizeCategoryText(type))){const ram=productsCache.filter(product=>productMatchesParentCategory(product,label)&&normalizeCategoryText(product.subcategory)==='ram'&&(normalizeCategoryText(type)==='ram desktop'?isDesktopRamProduct(product):!isDesktopRamProduct(product)));[...new Set(ram.map(product=>productRamGeneration(product)).filter(Boolean))].sort().forEach(generation=>{const group=document.createElement('div');group.className='nav-category-platform-group';const a=document.createElement('a');a.href='#products';a.textContent=generation;a.addEventListener('click',event=>{event.preventDefault();activeSubcategory=type;activeCategoryParent=label;activeCategoryLabel=type;activeBrandTerm='';selectedRamGeneration=generation;selectedPlatformFilters=[];selectedSpecificationFilters={};activeCategoryTerms=[];renderDynamicSpecFilters();filterProducts('');$('products')?.scrollIntoView({behavior:'smooth'});});group.append(a);const list=document.createElement('div');list.className='nav-category-platform-brands';[...new Set(ram.filter(product=>productRamGeneration(product)===generation).map(product=>String(product.brand||'').trim()).filter(Boolean))].sort().forEach(name=>list.append(addBrand(name)));group.append(list);brands.append(group);});}
          else [...brandMenu.querySelectorAll(':scope > a')].forEach(a=>brands.append(addBrand((a.dataset.filter||a.textContent||'').trim(),a.dataset.platform||'')));
          if(brands.childElementCount)nested.append(brands);
        }
        dropdown.append(nested);
      }else{
        const value=item.textContent.trim();
        if(['blisbond','blissbond'].includes(normalizeCategoryText(value)))return;
        const typeKey=normalizeCategoryText(value),parentKey=normalizeCategoryText(label);
        const parentAliases={
          networking:['networking','network'], 'printer and office':['printer and office','printer office','printer'],
          'power and ups':['power and ups','power ups','power'], gaming:['gaming'],
          'cctv and security':['cctv and security','cctv security','cctv'],
          'cables and converters':['cables and converters','cables converter','cables'],
          'tv and sound':['tv and sound','tv sound','tv'], gadget:['gadget']
        };
        const acceptedParents=parentAliases[parentKey]||[parentKey];
        const speakerFilters=['bluetooth speaker','portable speaker','subwoofer','soundbar','home theater'];
         const subAliases={'smart watch':['smart watch','smartwatch','watch'],'headphone':['headphone','headphones','headset'],'earphone':['earphone','earphones'],'earbuds':['earbuds','earbud','airpods','airpod']};
         const acceptedSubs=subAliases[typeKey]||[typeKey];
         const matchingProducts=productsCache.filter(product=>{
           const categoryKey=normalizeCategoryText(product.category);
           const parentMatch=productMatchesParentCategory(product,label)||acceptedParents.includes(categoryKey);
           const actualSub=normalizeCategoryText(product.subcategory);
           const nameKey=normalizeCategoryText([product.name,product.description].filter(Boolean).join(' '));
           const subMatch=speakerFilters.includes(typeKey)
             ? productIsSpeaker(product)&&normalizeCategoryText(productSpeakerSubcategory(product))===typeKey
             : audioAccessoryCanonicalType(typeKey)
               ? productMatchesAudioSubcategory(product,typeKey)
               : acceptedSubs.includes(actualSub)||acceptedSubs.some(sub=>(' '+nameKey+' ').includes(' '+sub+' '));
           return parentMatch&&subMatch&&String(product.brand||'').trim();
         });
         const brands=[...new Set(matchingProducts.map(product=>String(product.brand).trim()).filter(brand=>!['blisbond','blissbond'].includes(normalizeCategoryText(brand))))].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'}));
        if(!brands.length){
          const a=document.createElement('a');a.href='#products';a.textContent=value;
          a.addEventListener('click',event=>{event.preventDefault();selectSubcategory(value,label);closeCategoryMenu();});
          dropdown.append(a);return;
        }
        const nested=document.createElement('div');nested.className='nav-category-nested nav-category-dynamic-brands';
        const option=document.createElement('a');option.href='#products';option.className='nav-category-type-link';option.textContent=value;
        option.addEventListener('click',event=>{event.preventDefault();selectSubcategory(value,label);closeCategoryMenu();});
        const brandMenu=document.createElement('div');brandMenu.className='nav-category-brand-dropdown';brandMenu.setAttribute('aria-label',value+' brands');
        brands.forEach(brand=>{
          const a=document.createElement('a');a.href='#products';a.textContent=brand;
          a.addEventListener('click',event=>{
            event.preventDefault();activeSubcategory=value;activeCategoryParent=label;activeCategoryLabel=value;activeBrandTerm=brand;
            selectedPlatformFilters=[];selectedRamGeneration='';selectedSpecificationFilters={};activeCategoryTerms=[];
            if($('productSearch'))$('productSearch').value='';if($('productCategoryFilter'))$('productCategoryFilter').value='';
            renderDynamicSpecFilters();filterProducts('');$('products')?.scrollIntoView({behavior:'smooth'});
            nested.classList.add('brand-selection-made');nested.classList.remove('is-open');closeCategoryMenu();
          });
          brandMenu.append(a);
        });
        nested.append(option,brandMenu);dropdown.append(nested);
      }
    });
    dropdown.classList.toggle('has-many-items',dropdown.children.length>=8);
    dropdown.querySelectorAll('.nav-category-brand-dropdown').forEach(brands=>{
      const nested=brands.closest('.nav-category-nested');
      const type=normalizeCategoryText(nested?.querySelector(':scope > .nav-category-type-link')?.textContent||'');
      if(type==='monitor')brands.querySelectorAll('a').forEach(a=>{if(normalizeCategoryText(a.textContent)==='valutio')a.remove();});
      brands.classList.toggle('has-many-brands',brands.querySelectorAll('a').length>=8);
    });
    dropdown.querySelectorAll('.nav-category-nested').forEach(nested=>{
      const placeFlyout=()=>{
        const flyout=nested.querySelector(':scope > .nav-category-brand-dropdown');
        if(!flyout)return;
        requestAnimationFrame(()=>{
          const parentRect=nested.getBoundingClientRect();
          const oldDisplay=flyout.style.display;
          const oldVisibility=flyout.style.visibility;
          if(getComputedStyle(flyout).display==='none'){
            flyout.style.visibility='hidden';
            flyout.style.display=flyout.classList.contains('has-many-brands')?'grid':'flex';
          }
          const flyoutRect=flyout.getBoundingClientRect();
          const cssWidth=parseFloat(getComputedStyle(flyout).width)||0;
          const flyoutWidth=Math.max(flyoutRect.width,flyout.offsetWidth,flyout.scrollWidth,cssWidth,220);
          flyout.style.display=oldDisplay;
          flyout.style.visibility=oldVisibility;
          const openLeft=parentRect.right+flyoutWidth+12>document.documentElement.clientWidth;
          flyout.classList.toggle('opens-left',openLeft);
        });
      };
      nested.addEventListener('mouseenter',placeFlyout);
      nested.addEventListener('focusin',placeFlyout);
      nested.addEventListener('mouseleave',()=>nested.classList.remove('brand-selection-made'));
      nested.addEventListener('focusout',event=>{if(!nested.contains(event.relatedTarget))nested.classList.remove('brand-selection-made');});
    });
    const alignCategoryDropdown=()=>{
      const rect=wrapper.getBoundingClientRect();
      const viewportWidth=document.documentElement.clientWidth;
      const menuWidth=Math.min(Math.max(dropdown.offsetWidth,dropdown.scrollWidth,260),viewportWidth-16);
      wrapper.classList.toggle('menu-align-right',rect.left+menuWidth>viewportWidth-8);
    };
    wrapper.addEventListener('mouseenter',alignCategoryDropdown);
    wrapper.addEventListener('focusin',alignCategoryDropdown);
  });
}
const categoryBrandNames=new Set([
 'blissbond','blisbond','hikvision','value top','valutop','dahua','casaing','intel','amd','asus','gigabyte','msi','asrock','biostar','colorful','maxsun','nzxt','supermicro','evga','zotac','sapphire','powercolor','xfx','palit','gainward','inno3d','pny','galax','corsair','cooler master','deepcool','antec','thermaltake','fsp','xpg','silverstone','seasonic','gamdias','lian li','noctua','arctic','id cooling','golden field','kingston','adata','teamgroup','g skill','transcend','lexar','samsung','crucial','apacer','twinmos','western digital','wd','seagate','toshiba','dell','hp','lenovo','apple','microsoft','huawei','acer','razer','logitech','a4tech','rapoo','fantech','redragon','aula','dareu','steelseries','hyperx','baseus','ugreen','anker','orico','vention','xtreme','tp link','tenda','d link','netis','mercusys','mikrotik','ubiquiti','cudy','canon','epson','brother','pantum','xerox','apc','prolink','maxgreen','power guard','kstar','santak','luminous','vertiv','xiaomi','lg','aoc','viewsonic','benq','philips','jbl','sony','edifier','f and d','cp plus','uniview'
].map(value=>normalizeCategoryText(value)));
function populateDynamicCategorySubmenus(){
  const list=$('categoryList');
  if(!list) return;
  const groups=[...list.querySelectorAll(':scope > .category-group')];
  const groupByKey=new Map(groups.map(group=>{
    const label=group.querySelector(':scope > .category-item')?.textContent.replace(/[+−]/g,'').trim()||'';
    return [normalizeCategoryText(label),group];
  }));
  const hiddenLegacyCategories=new Set(['ram','storage','pos terminal','pos']);
  [...new Set(allProductsCache.map(product=>String(product.category||'').trim()).filter(Boolean))]
    .sort((a,b)=>a.localeCompare(b)).forEach(label=>{
      const key=normalizeCategoryText(label);
      if(groupByKey.has(key)||hiddenLegacyCategories.has(key)) return;
      const group=document.createElement('div');group.className='category-group';
      const button=document.createElement('button');button.type='button';button.className='category-item';button.textContent=label;
      const symbol=document.createElement('span');symbol.textContent='+';button.append(symbol);
      const submenu=document.createElement('div');submenu.className='category-submenu';
      group.append(button,submenu);list.append(group);groupByKey.set(key,group);
    });
  groupByKey.forEach((group,key)=>{
    const submenu=group.querySelector(':scope > .category-submenu');
    if(!submenu) return;
    const nestedGroups=[...submenu.querySelectorAll(':scope > .category-nested-group')];
    if(nestedGroups.length){
      nestedGroups.forEach(nested=>{
        const typeButton=nested.querySelector(':scope > .category-item');
        const type=(typeButton?.childNodes[0]?.textContent||typeButton?.textContent||'').replace(/[+−]/g,'').trim();
        const brandMenu=nested.querySelector(':scope > .category-submenu');
        if(!brandMenu||!type)return;
        const isLaptopAccessories=normalizeCategoryText(type)==='laptop accessories';
        if(isLaptopAccessories){brandMenu.querySelectorAll(':scope > a').forEach(a=>{a.addEventListener('click',event=>{event.preventDefault();selectSubcategory(a.textContent.trim(),'Laptop');closeCategoryMenu();});});return;}
        const isProcessor=normalizeCategoryText(type)==='processor';
        const isMotherboard=normalizeCategoryText(type)==='motherboard';
        const isMonitorType=normalizeCategoryText(type)==='monitor';
        let brands=isProcessor?['Intel','AMD']:[...new Set(allProductsCache
          .filter(product=>
            productMatchesParentCategory(product,group.querySelector(':scope > .category-item')?.textContent.replace(/[+−]/g,'').trim()||key) &&
            (isMonitorType
              ? (['monitor','monitors'].includes(normalizeCategoryText(product.category))||['monitor','monitors'].includes(normalizeCategoryText(product.subcategory)))
              : normalizeCategoryText(product.subcategory)===normalizeCategoryText(type)) &&
            String(product.brand||'').trim()
          )
          .map(product=>String(product.brand).trim())
        )].sort((a,b)=>a.localeCompare(b));
        if(isMonitorType)brands=[...new Set([...brands,'Samsung','LG','Dell','HP','ASUS','Acer','MSI','AOC','ViewSonic','BenQ','Philips','Gigabyte','Value-Top','Hikvision','Dahua','Aptech'])].filter(brand=>!['blisbond','blissbond'].includes(normalizeCategoryText(brand))).sort((a,b)=>a.localeCompare(b));
        brandMenu.replaceChildren();
        brands.forEach(brand=>{
          if(isMotherboard){
            const platformGroup=document.createElement('div');
            platformGroup.className='category-brand-platform-group';
            const brandHeading=document.createElement('div');
            brandHeading.className='category-brand-platform-title';
            brandHeading.textContent=brand;
            platformGroup.append(brandHeading);
            ['Intel','AMD'].forEach(platform=>{
              const anchor=document.createElement('a');
              anchor.href='#products';
              anchor.dataset.filter=brand;
              anchor.dataset.platform=platform;
              anchor.textContent=platform;
              platformGroup.append(anchor);
            });
            brandMenu.append(platformGroup);
          }else{
            const anchor=document.createElement('a');
            anchor.href='#products';anchor.dataset.filter=brand;anchor.textContent=brand;
            if(isProcessor)anchor.dataset.platform=brand;
            brandMenu.append(anchor);
          }
        });
      });
      const knownTypes=new Set(nestedGroups.map(nested=>{
        const button=nested.querySelector(':scope > .category-item');
        return normalizeCategoryText((button?.childNodes[0]?.textContent||button?.textContent||'').replace(/[+−]/g,'').trim());
      }));
      const parentLabel=group.querySelector(':scope > .category-item')?.textContent.replace(/[+−]/g,'').trim()||'';
      const extraTypes=[...new Set(allProductsCache
        .filter(product=>productMatchesParentCategory(product,parentLabel))
        .map(product=>String(product.subcategory||'').trim())
        .filter(value=>{
          const valueKey=normalizeCategoryText(value);
          if(!value||knownTypes.has(valueKey)||categoryBrandNames.has(valueKey))return false;
          if(['power','power and ups','power ups'].includes(key)&&['power supply','power bank','portable charger','blissbond','blisbond'].includes(valueKey))return false;
          return true;
        })
      )].sort((a,b)=>a.localeCompare(b));
      extraTypes.forEach(value=>{
        const anchor=document.createElement('a');anchor.href='#products';anchor.className='category-dynamic-subcategory';anchor.textContent=value;
        anchor.addEventListener('click',event=>{event.preventDefault();selectSubcategory(value,parentLabel);closeCategoryMenu();});
        submenu.append(anchor);
      });
      return;
    }
    const values=new Map();
    const allowedValue=value=>{
      const valueKey=normalizeCategoryText(value);
      if(categoryBrandNames.has(valueKey))return false;
      if(key==='gadget')return !['speaker','bluetooth speaker','portable speaker','home theater','home theatre','soundbar','subwoofer','charger'].includes(valueKey);
      if(key==='tv sound'||key==='tv and sound')return ['speaker','speakers','bluetooth speaker','portable speaker','home theater','home theatre','soundbar','subwoofer'].includes(valueKey);
      if(key.includes('cables')&&key.includes('converters'))return !['power supply','power supplies'].includes(valueKey);
      if(['power','power and ups','power ups'].includes(key))return !['power bank','powerbank','portable charger','power supply','blissbond','blisbond'].includes(valueKey);
      return true;
    };
    submenu.querySelectorAll(':scope > a').forEach(anchor=>{const value=anchor.textContent.trim();if(value&&allowedValue(value))values.set(normalizeCategoryText(value),value);});
    allProductsCache.forEach(product=>{
      if(key==='tv sound'||key==='tv and sound'){
        if(!productIsSpeaker(product))return;
        const value=productSpeakerSubcategory(product);
        values.set(normalizeCategoryText(value),value);
        return;
      }
      if(!productMatchesParentCategory(product,key))return;
      const value=String(product.subcategory||'').trim();
      if(value&&allowedValue(value)&&!values.has(normalizeCategoryText(value)))values.set(normalizeCategoryText(value),value);
      if(key==='gadget'&&productIsPowerBank(product)&&!values.has('power bank'))values.set('power bank','Power Bank');
    });
    submenu.replaceChildren();
    [...values.values()].sort((a,b)=>a.localeCompare(b)).forEach(value=>{
      const anchor=document.createElement('a');anchor.href='#products';anchor.textContent=value;
      anchor.addEventListener('click',event=>{event.preventDefault();selectSubcategory(value,key==='tv sound'?'TV & Sound':key==='tv and sound'?'TV & Sound':key==='power'?'Power':['power and ups','power ups'].includes(key)?'Power & UPS':key==='gadget'?'Gadget':undefined);closeCategoryMenu();});
      submenu.append(anchor);
    });
  });
  refreshDesktopCategoryDropdowns();
}
refreshDesktopCategoryDropdowns();

// Close the full desktop category popup after selecting a subcategory or brand.
// Keep it closed until the pointer leaves the menu's original footprint. A mouseleave
// handler on the wrapper is unreliable here because hiding the flyout itself fires mouseleave.
document.addEventListener('click',event=>{
 const selectedLink=event.target.closest('.nav-category-dropdown a');
 if(!selectedLink)return;
 const wrapper=selectedLink.closest('.nav-category');
 if(!wrapper)return;
 const wrapperRect=wrapper.getBoundingClientRect();
 const dropdownRect=wrapper.querySelector(':scope > .nav-category-dropdown')?.getBoundingClientRect();
 const bounds={
  left:Math.min(wrapperRect.left,dropdownRect?.left??wrapperRect.left),
  right:Math.max(wrapperRect.right,dropdownRect?.right??wrapperRect.right),
  top:Math.min(wrapperRect.top,dropdownRect?.top??wrapperRect.top),
  bottom:Math.max(wrapperRect.bottom,dropdownRect?.bottom??wrapperRect.bottom)
 };
 wrapper.classList.add('selection-complete');
 wrapper.classList.remove('is-open');
 wrapper.querySelectorAll('.nav-category-nested.is-open').forEach(item=>item.classList.remove('is-open'));
 wrapper.querySelector(':scope > a')?.setAttribute('aria-expanded','false');
 closeCategoryMenu();
 const clearAfterPointerLeaves=moveEvent=>{
  const {clientX:x,clientY:y}=moveEvent;
  if(x>=bounds.left&&x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom)return;
  wrapper.classList.remove('selection-complete');
  document.removeEventListener('pointermove',clearAfterPointerLeaves,true);
 };
 document.removeEventListener('pointermove',clearAfterPointerLeaves,true);
 document.addEventListener('pointermove',clearAfterPointerLeaves,true);
});

document.addEventListener('click',event=>{
 const nav=document.querySelector('.main-nav .nav-links');
 if(!nav||event.target.closest('.nav-category'))return;
 nav.querySelectorAll('.nav-category.is-open').forEach(wrapper=>{
  wrapper.classList.remove('is-open');
  wrapper.querySelector(':scope > a')?.setAttribute('aria-expanded','false');
 });
});

// Keep Gadget and TV & Sound categories discoverable even when product labels vary.
// Category drawer
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeMainMenu();
    closeCategoryMenu();
    return;
  }
  if (event.key === 'Tab' && categoryDrawer?.classList.contains('active')) {
    const focusable = [...categoryDrawer.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]')]
      .filter(element => element.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
categoryDrawer?.addEventListener('click',event=>{
  const button=event.target.closest('.category-item');
  if(button&&categoryDrawer.contains(button)){
    const target=button.nextElementSibling;
    if(target?.classList.contains('category-submenu')){
      const parentLabel=button.textContent.replace(/[+−]/g,'').trim();
      if(['home appliances','pos terminal'].includes(normalizeCategoryText(parentLabel)))setCategoryLanding(normalizeCategoryText(parentLabel),parentLabel);
      if(button.classList.contains('category-nested-item')){
        const nestedGroup=button.closest('.category-nested-group');
        const type=(button.childNodes[0]?.textContent||button.textContent||'').replace(/[+−]/g,'').trim();
        const parent=nestedGroup?.closest('.category-group')?.querySelector(':scope > .category-item')?.textContent.replace(/[+−]/g,'').trim();
        if(type&&parent)selectSubcategory(type,parent);
      }
      const opened=target.classList.toggle('open');
      button.setAttribute('aria-expanded',String(opened));
      const symbol=button.querySelector('span');if(symbol)symbol.textContent=opened?'−':'+';
    }
    return;
  }
  const link=event.target.closest('.category-submenu a');
  if(link&&categoryDrawer.contains(link)){
    event.preventDefault();
    const nestedGroup = link.closest('.category-nested-group');
    if (nestedGroup) {
      const typeButton = nestedGroup.querySelector(':scope > .category-item');
      activeSubcategory = (typeButton?.childNodes[0]?.textContent || typeButton?.textContent || '').replace(/[+−]/g,'').trim();
      activeCategoryParent = nestedGroup.closest('.category-group')?.querySelector(':scope > .category-item')?.textContent.replace(/[+−]/g,'').trim() || activeCategoryParent;
      activeBrandTerm = (link.dataset.filter || link.textContent || '').trim();
      selectedRamGeneration = '';
      selectedPlatformFilters = link.dataset.platform
        ? [normalizeCategoryText(activeSubcategory)==='motherboard'
            ? activeBrandTerm+'|'+link.dataset.platform
            : link.dataset.platform]
        : [];
      activeCategoryTerms = [];selectedSpecificationFilters={};
      if ($('productSearch')) $('productSearch').value = '';
      if ($('productCategoryFilter')) $('productCategoryFilter').value = '';
      renderDynamicSpecFilters();filterProducts('');
      $('products')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      activeBrandTerm = '';
      selectSubcategory(link.dataset.filter||link.textContent.trim(),link.closest('.category-group')?.querySelector(':scope > .category-item')?.textContent.replace(/[+−]/g,'').trim());
    }
    closeCategoryMenu();
  }
});
$('categorySearch')?.addEventListener('input',event=>{
  const query=event.target.value.toLowerCase().trim();
  document.querySelectorAll('.category-group').forEach(group=>{
    group.style.display=group.textContent.toLowerCase().includes(query)?'':'none';
  });
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Service worker registration failed:', error)));
}


// Open the cart automatically when a shopper chooses Buy Now from a product page.
if (new URLSearchParams(window.location.search).get('buyNow') === '1') {
  renderCart();
  const cartDialog = $('cartDialog');
  if (cartDialog && !cartDialog.open) cartDialog.showModal();
  // Consume the one-time Buy Now flag so Home navigation and reload do not reopen checkout.
  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete('buyNow');
  window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
}


function clearCatalogSidebarFilters(){
  ['filterMinPrice','filterMaxPrice'].forEach(id=>{const input=$(id);if(input)input.value='';});
  const minRange=$('filterMinRange'),maxRange=$('filterMaxRange');
  if(minRange&&maxRange){minRange.value=minRange.min;maxRange.value=maxRange.max;}
  document.querySelectorAll('.stock-filter').forEach(input=>input.checked=false);
  selectedBrandFilters=[];selectedPlatformFilters=[];selectedSpecificationFilters={};selectedRamGeneration='';
  activeBrandTerm='';
  if($('filterMinRangeValue')&&minRange)$('filterMinRangeValue').textContent='৳ '+Number(minRange.value).toLocaleString('en-BD');
  if($('filterMaxRangeValue')&&maxRange)$('filterMaxRangeValue').textContent='৳ '+Number(maxRange.value).toLocaleString('en-BD');
  renderDynamicSpecFilters();
  filterProducts($('productSearch')?.value||'');
}
['filterClearAll','filterClearAllBottom'].forEach(id=>$(id)?.addEventListener('click',clearCatalogSidebarFilters));
