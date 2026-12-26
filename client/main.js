const API_BASE = '/api/deals';

const dealsList = document.getElementById('deals-list');
const statusBanner = document.getElementById('status-banner');
const bannerText = document.getElementById('banner-text');
const bannerClose = document.getElementById('banner-close');
const lookupResult = document.getElementById('lookup-result');

const typeTabs = document.getElementById('type-tabs');

const filterForm = document.getElementById('filter-form');
const filterSearch = document.getElementById('filter-search');
const filterCategory = document.getElementById('filter-category');
const filterActive = document.getElementById('filter-active');
const filterLimit = document.getElementById('filter-limit');
const filterReset = document.getElementById('filter-reset');

const lookupForm = document.getElementById('lookup-form');
const lookupIdInput = document.getElementById('lookup-id');
const lookupBtn = document.getElementById('lookup-btn');

const formPanel = document.getElementById('form-panel');
const dealForm = document.getElementById('deal-form');
const formHeading = document.getElementById('form-heading');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

const fieldTitle = document.getElementById('field-title');
const fieldType = document.getElementById('field-type');
const fieldCategory = document.getElementById('field-category');
const fieldOrganizer = document.getElementById('field-organizer');
const fieldDiscount = document.getElementById('field-discount');
const fieldPromo = document.getElementById('field-promo');
const promoLabelText = document.getElementById('promo-label-text');
const fieldDescription = document.getElementById('field-description');
const fieldExpires = document.getElementById('field-expires');
const fieldSource = document.getElementById('field-source');
const fieldActive = document.getElementById('field-active');
const fieldVerified = document.getElementById('field-verified');

const filterDialog = document.getElementById('filter-dialog');
const detail = document.getElementById('detail');
const searchForm = document.getElementById('search-form');
const savedButton = document.getElementById('saved');
const pageTitle = document.getElementById('page-title');
const summary = document.getElementById('summary');
const postTypes = { discount: 'Discount', promo: 'Promo', event: 'Event', news: 'News' };

let activeType = '';
let editingId = null;
let currentPost = null;
let savedOnly = false;
let filters = {};
let feedRequest = 0;
let detailRequest = 0;
let searchTimer;
let bannerTimer;
let savedPosts = new Set();

try {
  savedPosts = new Set(JSON.parse(localStorage.getItem('spotfeed.saved') || '[]'));
} catch {
  // Storage may be unavailable in private browsing.
}

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#${name}"></use></svg>`;
}

for (const element of document.querySelectorAll('[data-icon]')) {
  element.innerHTML = icon(element.dataset.icon);
}

function hideBanner() {
  clearTimeout(bannerTimer);
  statusBanner.hidden = true;
}

function showBanner(message) {
  hideBanner();
  bannerText.textContent = message;
  statusBanner.hidden = false;
  bannerTimer = setTimeout(hideBanner, 4000);
}

function showError(error) {
  const panel = document.querySelector('dialog[open]');
  if (panel) {
    const message = panel.querySelector('[role="alert"]');
    if (message) {
      message.textContent = error.message;
      message.hidden = false;
      message.scrollIntoView({ block: 'nearest' });
      return;
    }
  }
  showBanner(error.message);
}

async function request(path, method = 'GET', payload) {
  const options = { method };
  if (payload) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(payload);
  }
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('Could not connect to SpotFeed. Please try again.');
  }
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status} · ${data.error || 'Request failed'}`);
  return data;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readableDate(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function expiryText(value) {
  if (!value) return 'No expiry';
  const target = new Date(`${value}T00:00:00`);
  if (Number.isNaN(target.getTime())) return escapeHtml(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((target - today) / 86400000);
  if (days < 0) return `Expired ${readableDate(target)}`;
  if (days === 0) return 'Ends today';
  if (days === 1) return 'Ends tomorrow';
  if (days <= 7) return `Ends in ${days} days`;
  return `Ends ${readableDate(target)}`;
}

function savedKey(deal) {
  // The in-memory server can reuse IDs after a restart.
  return `${deal.id}-${deal.createdAt}`;
}

function artwork(deal) {
  const subject = (deal.title + ' ' + deal.organizer).toLowerCase();
  if (/pastry|croissant|bakery/.test(subject)) return 'pastry';
  if (/coffee|cafe|espresso/.test(subject)) return 'coffee';
  if (/headphone|audio|soundbox/.test(subject)) return 'audio';
  if (/jacket|streetwear|puffer/.test(subject)) return 'fashion';
  if (/film|cinema|movie/.test(subject)) return 'film';
  if (/bike|bicycle|cycling/.test(subject)) return 'bike';
  return 'abstract';
}

function buildCardHtml(deal, detailed = false) {
  const type = postTypes[deal.type];
  const title = escapeHtml(deal.title);
  const key = savedKey(deal);
  const saved = savedPosts.has(key);
  const promo = deal.promoCode ? `
    <button class="promo" data-action="copy" data-code="${escapeHtml(deal.promoCode)}" aria-label="Copy code ${escapeHtml(deal.promoCode)}">
      <span>${escapeHtml(deal.promoCode)}</span>${icon('copy')}
    </button>` : '';
  const discount = deal.discountPercent > 0 ? `<strong class="saving">${deal.discountPercent}% off</strong>` : '';
  const actions = detailed ? `
    <div class="post-info">
      <span>#${deal.id} · ${escapeHtml(deal.sourceType)} · Posted ${readableDate(new Date(deal.createdAt))}</span>
      ${promo ? discount : ''}
    </div>
    <div class="post-actions">
      <button data-action="edit">${icon('edit')}Edit</button>
      <button data-action="toggle">${deal.isActive ? icon('pause') + 'Pause' : icon('play') + 'Activate'}</button>
      <button data-action="delete">${icon('delete')}Delete</button>
    </div>` : '';
  return `
    <article class="card type-${deal.type}" data-id="${deal.id}">
      <div class="cover">
        <div class="art ${artwork(deal)}"></div>
        <span class="type-label">${icon(deal.type)}${type}</span>
        ${detailed ? '' : `<button class="bookmark" aria-label="Save ${title}" aria-pressed="${saved}" data-action="save" data-key="${key}">${icon('bookmark')}</button>`}
        ${deal.isActive ? '' : '<span class="paused">Paused</span>'}
      </div>
      <div class="card-body">
        <div class="meta">
          <span class="organizer">${escapeHtml(deal.organizer)}</span>
          ${deal.verified ? `<span title="Verified" aria-label="Verified">${icon('verified')}</span>` : ''}
          <span class="category">${escapeHtml(deal.category)}</span>
          ${detailed ? '' : `<button class="more" data-action="open" aria-label="Manage ${title}">${icon('more')}</button>`}
        </div>
        <h2>${detailed ? title : `<button class="open-post" data-action="open">${title}</button>`}</h2>
        <p class="description">${escapeHtml(deal.description)}</p>
        <div class="card-footer">
          <span class="expiry">${icon('clock')}${expiryText(deal.expiresAt)}</span>
          ${promo || discount}
        </div>
        ${actions}
      </div>
    </article>`;
}

function updateSummary(posts) {
  const active = posts.filter((post) => post.isActive).length;
  const promos = posts.filter((post) => post.type === 'promo').length;
  summary.textContent = `${posts.length} ${posts.length === 1 ? 'post' : 'posts'} · ${active} active · ${promos} ${promos === 1 ? 'promo' : 'promos'}`;
  document.getElementById('filter-stats').textContent = 'Showing ' + summary.textContent;
}

function emptyState(message, label, action) {
  dealsList.innerHTML = `<div class="empty"><h2>${message}</h2><button class="button secondary" data-action="${action}">${label}</button></div>`;
}

async function loadDeals() {
  const requestId = ++feedRequest;
  const { category, active, limit } = filters;
  const params = new URLSearchParams();
  if (filterSearch.value.trim()) params.set('search', filterSearch.value.trim());
  if (activeType) params.set('type', activeType);
  if (category) params.set('category', category);
  if (active) params.set('active', active);
  if (limit && !savedOnly) params.set('limit', limit);
  dealsList.setAttribute('aria-busy', 'true');
  try {
    let posts = await request(`${API_BASE}?${params}`);
    if (requestId !== feedRequest) return;
    if (savedOnly) {
      posts = posts.filter((post) => savedPosts.has(savedKey(post)));
      if (limit) posts = posts.slice(0, Number(limit));
    }
    updateSummary(posts);
    if (!posts.length) {
      if (savedOnly && !params.size) emptyState('No saved posts yet', 'Explore posts', 'explore');
      else emptyState('No matching posts', 'Clear filters', 'reset');
      return;
    }
    dealsList.innerHTML = posts.map((post) => buildCardHtml(post)).join('');
  } catch (error) {
    if (requestId !== feedRequest) return;
    updateSummary([]);
    emptyState('Could not load posts', 'Try again', 'retry');
    showError(error);
  } finally {
    if (requestId === feedRequest) dealsList.setAttribute('aria-busy', 'false');
  }
}

function setType(type) {
  activeType = type;
  for (const tab of typeTabs.querySelectorAll('.tab')) {
    const selected = tab.dataset.type === type;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-pressed', selected);
  }
}

function clearFilters() {
  filters = {};
  filterSearch.value = '';
  document.getElementById('filter-count').hidden = true;
  setType('');
  hideBanner();
}

function setSavedView(enabled) {
  savedOnly = enabled;
  savedButton.setAttribute('aria-pressed', enabled);
  pageTitle.textContent = enabled ? 'Saved' : 'Explore';
  clearFilters();
  return loadDeals();
}

function toggleBookmark(button) {
  const key = button.dataset.key;
  if (savedPosts.has(key)) savedPosts.delete(key);
  else savedPosts.add(key);
  button.setAttribute('aria-pressed', savedPosts.has(key));
  try {
    localStorage.setItem('spotfeed.saved', JSON.stringify([...savedPosts]));
  } catch {
    showBanner('Bookmarks will last until you reload this page.');
  }
  if (savedOnly) loadDeals();
}

function showDetail(deal) {
  currentPost = deal;
  document.getElementById('detail-error').hidden = true;
  lookupResult.innerHTML = buildCardHtml(deal, true);
  if (!detail.open) detail.showModal();
}

async function openPost(id) {
  const requestId = ++detailRequest;
  try {
    const deal = await request(`${API_BASE}/${encodeURIComponent(id)}`);
    if (requestId === detailRequest && !document.querySelector('dialog[open]')) showDetail(deal);
  } catch (error) {
    if (requestId === detailRequest) showError(error);
  }
}

function updatePromoHint() {
  const isPromo = fieldType.value === 'promo';
  fieldPromo.required = isPromo;
  promoLabelText.textContent = isPromo ? 'Promo code *' : 'Promo code';
  fieldPromo.placeholder = isPromo ? 'e.g. SAVE20' : 'Optional';
}

function collectFormPayload() {
  return {
    title: fieldTitle.value,
    type: fieldType.value,
    category: fieldCategory.value,
    organizer: fieldOrganizer.value,
    discountPercent: fieldDiscount.valueAsNumber,
    promoCode: fieldPromo.value.trim() || null,
    description: fieldDescription.value,
    expiresAt: fieldExpires.value || null,
    sourceType: fieldSource.value,
    isActive: fieldActive.checked,
    verified: fieldVerified.checked,
  };
}

function openEditor(deal) {
  detail.close();
  dealForm.reset();
  editingId = deal?.id ?? null;
  if (deal) {
    for (const field of dealForm.elements) {
      if (!field.name) continue;
      const value = deal[field.name];
      if (field.type === 'checkbox') field.checked = Boolean(value);
      else field.value = value ?? '';
    }
  }
  formHeading.textContent = deal ? `Edit post #${deal.id}` : 'New post';
  submitBtn.textContent = deal ? 'Save changes' : 'Publish post';
  document.getElementById('form-error').hidden = true;
  updatePromoHint();
  formPanel.showModal();
  formPanel.scrollTop = 0;
}

dealForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitBtn.disabled) return;
  submitBtn.disabled = true;
  formPanel.inert = true;
  const editing = editingId !== null;
  try {
    const url = editing ? `${API_BASE}/${editingId}` : API_BASE;
    const post = await request(url, editing ? 'PATCH' : 'POST', collectFormPayload());
    formPanel.close();
    if (editing) await loadDeals();
    else await setSavedView(false);
    showBanner(editing ? 'Changes saved' : `Published post #${post.id}`);
    if (!editing) dealsList.querySelector(`[data-id="${post.id}"]`)?.scrollIntoView({ block: 'nearest' });
  } catch (error) {
    showError(error);
  } finally {
    submitBtn.disabled = false;
    formPanel.inert = false;
  }
});

async function copyPromoCode(button) {
  const code = button.dataset.code;
  try {
    await navigator.clipboard.writeText(code);
    button.querySelector('span').textContent = 'Copied!';
    button.classList.add('copied');
    setTimeout(() => {
      button.querySelector('span').textContent = code;
      button.classList.remove('copied');
    }, 1500);
  } catch {
    showError(new Error(`Copy unavailable. Promo code: ${code}`));
  }
}

async function managePost(button) {
  const action = button.dataset.action;
  const post = currentPost;
  if (action === 'edit') return openEditor(post);
  if (action === 'delete' && !button.classList.contains('confirm')) {
    button.classList.add('confirm');
    button.textContent = 'Confirm delete';
    return;
  }
  const controls = detail.querySelector('.post-actions');
  controls.inert = true;
  try {
    const url = `${API_BASE}/${post.id}`;
    if (action === 'toggle') {
      const updated = await request(url, 'PATCH', { isActive: !post.isActive });
      if (detail.open && post === currentPost) showDetail(updated);
    } else if (action === 'delete') {
      await request(url, 'DELETE');
      if (post === currentPost) detail.close();
      showBanner('Post deleted');
    }
    await loadDeals();
  } catch (error) {
    showError(error);
  } finally {
    controls.inert = false;
  }
}

function handleCardClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  switch (button.dataset.action) {
    case 'open': return openPost(button.closest('article').dataset.id);
    case 'save': return toggleBookmark(button);
    case 'copy': return copyPromoCode(button);
    case 'explore': return setSavedView(false);
    case 'reset': clearFilters(); break;
    case 'retry': break;
    default: return managePost(button);
  }
  loadDeals();
}

dealsList.addEventListener('click', handleCardClick);
lookupResult.addEventListener('click', handleCardClick);
savedButton.addEventListener('click', () => setSavedView(!savedOnly));
document.getElementById('new-post').addEventListener('click', () => openEditor());
fieldType.addEventListener('change', updatePromoHint);
bannerClose.addEventListener('click', hideBanner);
cancelEditBtn.addEventListener('click', () => formPanel.close());
formPanel.addEventListener('cancel', (event) => {
  if (submitBtn.disabled) event.preventDefault();
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (event) => {
    if (dialog.inert) return;
    if (event.target.closest('[data-close]')) dialog.close();
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

typeTabs.addEventListener('click', (event) => {
  const tab = event.target.closest('.tab');
  if (!tab || activeType === tab.dataset.type) return;
  setType(tab.dataset.type);
  loadDeals();
});

document.getElementById('filters').addEventListener('click', () => {
  filterCategory.value = filters.category || '';
  filterActive.value = filters.active || '';
  filterLimit.value = filters.limit || '';
  filterDialog.showModal();
});

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  filters = { category: filterCategory.value, active: filterActive.value, limit: filterLimit.value };
  const count = Object.values(filters).filter(Boolean).length;
  const counter = document.getElementById('filter-count');
  counter.hidden = count === 0;
  counter.textContent = count;
  filterDialog.close();
  loadDeals();
});

filterReset.addEventListener('click', () => {
  clearFilters();
  filterDialog.close();
  loadDeals();
});

const viewButtons = document.querySelectorAll('.view-switch button');
for (const button of viewButtons) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    for (const control of viewButtons) control.setAttribute('aria-pressed', control === button);
    const updateLayout = () => dealsList.classList.toggle('list-view', button.id === 'list-view');
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(updateLayout);
    } else {
      updateLayout();
    }
  });
}

filterSearch.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadDeals, 220);
});
searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  clearTimeout(searchTimer);
  loadDeals();
});

function setLookupMode(enabled) {
  detailRequest++;
  searchForm.hidden = enabled;
  lookupForm.hidden = !enabled;
  if (enabled && filterSearch.value) {
    filterSearch.value = '';
    loadDeals();
  }
  (enabled ? lookupIdInput : filterSearch).focus();
}

document.getElementById('lookup-mode').addEventListener('click', () => setLookupMode(true));
document.getElementById('lookup-close').addEventListener('click', () => setLookupMode(false));
lookupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = lookupIdInput.value.trim();
  if (!id || id === '.' || id === '..') return showBanner('Enter a post ID');
  lookupBtn.disabled = true;
  await openPost(id);
  lookupBtn.disabled = false;
});

loadDeals();
