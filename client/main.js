const API_BASE = '/api/deals';

const dealsList = document.getElementById('deals-list');
const dealsCount = document.getElementById('deals-count');
const statusBanner = document.getElementById('status-banner');
const bannerCode = document.getElementById('banner-code');
const bannerText = document.getElementById('banner-text');
const bannerClose = document.getElementById('banner-close');
const lookupResult = document.getElementById('lookup-result');

const typeTabs = document.getElementById('type-tabs');
const statTotal = document.getElementById('stat-total');
const statActive = document.getElementById('stat-active');
const statPromos = document.getElementById('stat-promos');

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
const formModeBadge = document.getElementById('form-mode-badge');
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
const promoFieldLabel = document.getElementById('promo-field-label');
const promoLabelText = document.getElementById('promo-label-text');
const fieldDescription = document.getElementById('field-description');
const fieldExpires = document.getElementById('field-expires');
const fieldSource = document.getElementById('field-source');
const fieldActive = document.getElementById('field-active');
const fieldVerified = document.getElementById('field-verified');

let activeType = '';
let editingId = null;
let currentLookupId = null;
let pendingDeleteId = null;
let deleteTimer = null;
let searchTimer = null;
let isSubmitting = false;

function showBanner(codeLabel, message, kind) {
  bannerCode.textContent = codeLabel;
  bannerText.textContent = message;
  statusBanner.className = `banner ${kind}`;
}

function hideBanner() {
  bannerCode.textContent = '';
  bannerText.textContent = '';
  statusBanner.className = 'banner hidden';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatExpiry(expiresAt) {
  if (!expiresAt) {
    return { text: '', className: '', isExpired: false };
  }

  const target = new Date(`${expiresAt}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return { text: `Expires ${escapeHtml(expiresAt)}`, className: '', isExpired: false };
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target - today) / 86400000);

  if (diffDays < 0) {
    return { text: `Expired (${escapeHtml(expiresAt)})`, className: 'expiry-expired', isExpired: true };
  }
  if (diffDays === 0) {
    return { text: 'Expires today', className: 'expiry-soon', isExpired: false };
  }
  if (diffDays <= 7) {
    return { text: `Expires in ${diffDays} ${diffDays === 1 ? 'day' : 'days'}`, className: 'expiry-soon', isExpired: false };
  }

  return { text: `Expires ${escapeHtml(expiresAt)}`, className: '', isExpired: false };
}

function buildCardHtml(deal) {
  const expiry = formatExpiry(deal.expiresAt);
  const discountTag = deal.discountPercent > 0
    ? `<span class="discount-tag">-${deal.discountPercent}%</span>`
    : '';
  const promoHtml = deal.promoCode
    ? `<button type="button" class="promo-copy-btn" data-action="copy-promo" data-code="${escapeHtml(deal.promoCode)}"><span>${escapeHtml(deal.promoCode)}</span><span class="promo-copy-hint">Copy</span></button>`
    : '';
  const expiryHtml = expiry.text
    ? `<span class="${expiry.className}">${expiry.text}</span>`
    : '';
  const verifiedBadge = deal.verified ? '<span class="badge badge-verified">verified</span>' : '';
  const inactiveBadge = deal.isActive ? '' : '<span class="badge badge-inactive">inactive</span>';
  const expiredBadge = expiry.isExpired ? '<span class="badge badge-expired">expired</span>' : '';
  const toggleLabel = deal.isActive ? 'Pause' : 'Activate';
  const isConfirmingDelete = pendingDeleteId === deal.id;
  const deleteBtnClass = isConfirmingDelete ? 'btn btn-danger-confirm btn-sm' : 'btn btn-danger btn-sm';
  const deleteBtnText = isConfirmingDelete ? 'Confirm?' : 'Delete';

  const detailsParts = [promoHtml, expiryHtml].filter(Boolean);
  const detailsHtml = detailsParts.length > 0
    ? `<div class="card-details">${detailsParts.join('')}</div>`
    : '';

  return `
    <article class="card card-type-${escapeHtml(deal.type)} ${deal.isActive ? '' : 'inactive'}">
      <div class="card-top">
        <div class="card-heading">
          <h3 class="card-title">${escapeHtml(deal.title)}</h3>
          <p class="card-meta">#${deal.id} &middot; ${escapeHtml(deal.organizer)} &middot; ${escapeHtml(deal.category)} &middot; ${escapeHtml(deal.sourceType)}</p>
        </div>
        <div class="card-right">
          ${discountTag}
          <div class="badges">
            <span class="badge badge-${escapeHtml(deal.type)}">${escapeHtml(deal.type)}</span>
            ${verifiedBadge}
            ${inactiveBadge}
            ${expiredBadge}
          </div>
        </div>
      </div>
      ${deal.description ? `<p class="card-description">${escapeHtml(deal.description)}</p>` : ''}
      ${detailsHtml}
      <div class="card-footer">
        <span class="card-meta">Added ${new Date(deal.createdAt).toLocaleDateString()}</span>
        <div class="card-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="toggle-active" data-id="${deal.id}" data-active="${deal.isActive}">${toggleLabel}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${deal.id}">Edit</button>
          <button type="button" class="${deleteBtnClass}" data-action="delete" data-id="${deal.id}">${deleteBtnText}</button>
        </div>
      </div>
    </article>
  `;
}

function updateStats(deals) {
  const activeCount = deals.filter((deal) => deal.isActive).length;
  const promoCount = deals.filter((deal) => deal.type === 'promo').length;
  statTotal.textContent = String(deals.length);
  statActive.textContent = String(activeCount);
  statPromos.textContent = String(promoCount);
}

function updatePromoHint() {
  const isPromo = fieldType.value === 'promo';
  promoFieldLabel.classList.toggle('promo-required-hint', isPromo);
  promoLabelText.textContent = isPromo ? 'Promo code (required)' : 'Promo code';
  fieldPromo.placeholder = isPromo ? 'e.g. SAVE20' : 'Optional';
}

function syncActiveTab() {
  const buttons = typeTabs.querySelectorAll('.tab');
  for (const btn of buttons) {
    const isSelected = btn.dataset.type === activeType;
    btn.classList.toggle('active', isSelected);
    btn.setAttribute('aria-selected', String(isSelected));
  }
}

function renderLookupCard(deal, statusLabel) {
  currentLookupId = deal.id;
  lookupResult.classList.remove('hidden');
  lookupResult.innerHTML = `
    <div class="lookup-result-head">
      <span>Lookup result for ID #${deal.id} (${statusLabel})</span>
      <button type="button" id="close-lookup" class="btn btn-ghost btn-sm">Close</button>
    </div>
    ${buildCardHtml(deal)}
  `;
}

function clearLookupResult() {
  currentLookupId = null;
  lookupResult.classList.add('hidden');
  lookupResult.innerHTML = '';
}

function clearPendingDelete() {
  pendingDeleteId = null;
  if (deleteTimer) {
    clearTimeout(deleteTimer);
    deleteTimer = null;
  }
  const activeButtons = document.querySelectorAll('button.btn-danger-confirm[data-action="delete"]');
  for (const btn of activeButtons) {
    btn.textContent = 'Delete';
    btn.className = 'btn btn-danger btn-sm';
  }
}

function buildFilterQuery() {
  const params = new URLSearchParams();
  if (filterSearch.value.trim()) params.set('search', filterSearch.value.trim());
  if (activeType) params.set('type', activeType);
  if (filterCategory.value) params.set('category', filterCategory.value);
  if (filterActive.value) params.set('active', filterActive.value);
  if (filterLimit.value.trim()) params.set('limit', filterLimit.value.trim());
  const qs = params.toString();
  return qs ? `${API_BASE}?${qs}` : API_BASE;
}

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function loadDeals() {
  dealsCount.textContent = 'Loading...';

  try {
    const res = await fetch(buildFilterQuery());
    const data = await parseJsonSafe(res);

    if (!res.ok) {
      dealsCount.textContent = '0 deals';
      showBanner(`HTTP ${res.status}`, data?.error || 'Request failed', 'error');
      return;
    }

    updateStats(data);
    dealsCount.textContent = `${data.length} ${data.length === 1 ? 'deal' : 'deals'}`;

    if (data.length === 0) {
      dealsList.innerHTML = '<div class="empty-state">No deals match your filters.</div>';
      return;
    }

    dealsList.innerHTML = data.map(buildCardHtml).join('');
  } catch {
    dealsCount.textContent = 'Offline';
    showBanner('NETWORK', 'Could not reach the server. Check that it is running.', 'error');
  }
}

function parseDiscountInput(raw) {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return '';
  }
  const num = Number(trimmed);
  return Number.isNaN(num) ? trimmed : num;
}

function collectFormPayload() {
  return {
    title: fieldTitle.value,
    type: fieldType.value,
    category: fieldCategory.value,
    organizer: fieldOrganizer.value,
    discountPercent: parseDiscountInput(fieldDiscount.value),
    promoCode: fieldPromo.value.trim() ? fieldPromo.value.trim() : null,
    description: fieldDescription.value,
    expiresAt: fieldExpires.value ? fieldExpires.value : null,
    sourceType: fieldSource.value,
    isActive: fieldActive.checked,
    verified: fieldVerified.checked,
  };
}

function resetForm() {
  editingId = null;
  dealForm.reset();
  fieldDiscount.value = '0';
  fieldActive.checked = true;
  fieldVerified.checked = false;
  formHeading.textContent = 'New Deal';
  submitBtn.textContent = 'Publish Deal';
  formModeBadge.classList.add('hidden');
  formPanel.classList.remove('editing');
  cancelEditBtn.classList.add('hidden');
  updatePromoHint();
}

async function startEdit(id) {
  try {
    const res = await fetch(`${API_BASE}/${id}`);
    const data = await parseJsonSafe(res);

    if (!res.ok) {
      showBanner(`HTTP ${res.status}`, data?.error || 'Could not load deal', 'error');
      return;
    }

    editingId = data.id;
    fieldTitle.value = data.title;
    fieldType.value = data.type;
    fieldCategory.value = data.category;
    fieldOrganizer.value = data.organizer;
    fieldDiscount.value = String(data.discountPercent);
    fieldPromo.value = data.promoCode || '';
    fieldDescription.value = data.description || '';
    fieldExpires.value = data.expiresAt || '';
    fieldSource.value = data.sourceType || 'community';
    fieldActive.checked = Boolean(data.isActive);
    fieldVerified.checked = Boolean(data.verified);

    formHeading.textContent = `Edit Deal #${data.id}`;
    submitBtn.textContent = 'Save Changes';
    formModeBadge.classList.remove('hidden');
    formPanel.classList.add('editing');
    cancelEditBtn.classList.remove('hidden');
    updatePromoHint();
    hideBanner();

    formPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    fieldTitle.focus();
  } catch {
    showBanner('NETWORK', 'Could not reach the server to load this deal.', 'error');
  }
}

async function toggleActive(id, currentlyActive) {
  try {
    const res = await fetch(`${API_BASE}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !currentlyActive }),
    });
    const data = await parseJsonSafe(res);

    if (!res.ok) {
      showBanner(`HTTP ${res.status}`, data?.error || 'Could not update status', 'error');
      return;
    }

    if (currentLookupId === id) {
      renderLookupCard(data, '200 OK');
    }
    if (editingId === id) {
      fieldActive.checked = Boolean(data.isActive);
    }

    const stateWord = data.isActive ? 'activated' : 'paused';
    showBanner('HTTP 200', `Deal #${id} ${stateWord}`, 'success');
    await loadDeals();
  } catch {
    showBanner('NETWORK', 'Could not reach the server to update status.', 'error');
  }
}

async function deleteDeal(id) {
  clearPendingDelete();

  try {
    const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });

    if (!res.ok) {
      const data = await parseJsonSafe(res);
      showBanner(`HTTP ${res.status}`, data?.error || 'Delete failed', 'error');
      return;
    }

    if (editingId === id) {
      resetForm();
    }
    if (currentLookupId === id) {
      clearLookupResult();
    }

    showBanner('HTTP 204', `Deleted deal #${id}`, 'success');
    await loadDeals();
  } catch {
    showBanner('NETWORK', 'Could not reach the server to delete this deal.', 'error');
  }
}

async function copyPromoCode(button, code) {
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      throw new Error('Clipboard unavailable');
    }
    await navigator.clipboard.writeText(code);
    button.classList.add('copied');
    const hint = button.querySelector('.promo-copy-hint');
    if (hint) {
      hint.textContent = 'Copied';
    }
    setTimeout(() => {
      button.classList.remove('copied');
      if (hint) {
        hint.textContent = 'Copy';
      }
    }, 1500);
  } catch {
    showBanner('CLIPBOARD', `Copy failed. Promo code: ${code}`, 'error');
  }
}

dealForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isSubmitting) return;

  isSubmitting = true;
  const isEditing = editingId !== null;
  submitBtn.disabled = true;
  submitBtn.textContent = isEditing ? 'Saving...' : 'Publishing...';

  try {
    const payload = collectFormPayload();
    const url = isEditing ? `${API_BASE}/${editingId}` : API_BASE;
    const method = isEditing ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await parseJsonSafe(res);

    if (!res.ok) {
      showBanner(`HTTP ${res.status}`, data?.error || 'Request failed', 'error');
      return;
    }

    if (isEditing && currentLookupId === data.id) {
      renderLookupCard(data, '200 OK');
    }

    const codeLabel = isEditing ? 'HTTP 200' : 'HTTP 201';
    const message = isEditing ? `Updated deal #${data.id}` : `Created deal #${data.id}`;
    resetForm();
    showBanner(codeLabel, message, 'success');
    await loadDeals();
  } catch {
    showBanner('NETWORK', 'Could not reach the server. Your changes were not saved.', 'error');
  } finally {
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = editingId !== null ? 'Save Changes' : 'Publish Deal';
  }
});

cancelEditBtn.addEventListener('click', () => {
  resetForm();
  hideBanner();
});

bannerClose.addEventListener('click', hideBanner);

fieldType.addEventListener('change', updatePromoHint);

typeTabs.addEventListener('click', (event) => {
  const tab = event.target.closest('button[data-type]');
  if (!tab) return;
  activeType = tab.dataset.type;
  syncActiveTab();
  hideBanner();
  loadDeals();
});

filterForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideBanner();
  await loadDeals();
});

filterCategory.addEventListener('change', () => {
  hideBanner();
  loadDeals();
});

filterActive.addEventListener('change', () => {
  hideBanner();
  loadDeals();
});

filterSearch.addEventListener('input', () => {
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(() => {
    hideBanner();
    loadDeals();
  }, 250);
});

filterReset.addEventListener('click', async () => {
  filterForm.reset();
  activeType = '';
  syncActiveTab();
  hideBanner();
  await loadDeals();
});

lookupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const rawId = lookupIdInput.value.trim();
  if (!rawId) {
    clearLookupResult();
    showBanner('INPUT', 'Enter a deal ID to look up', 'error');
    return;
  }

  lookupBtn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(rawId)}`);
    const data = await parseJsonSafe(res);

    if (!res.ok) {
      clearLookupResult();
      showBanner(`HTTP ${res.status}`, data?.error || 'Lookup failed', 'error');
      return;
    }

    hideBanner();
    renderLookupCard(data, '200 OK');
  } catch {
    clearLookupResult();
    showBanner('NETWORK', 'Could not reach the server for lookup.', 'error');
  } finally {
    lookupBtn.disabled = false;
  }
});

function handleCardClick(event) {
  if (event.target.id === 'close-lookup') {
    clearLookupResult();
    return;
  }

  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const action = button.dataset.action;

  if (action === 'copy-promo') {
    copyPromoCode(button, button.dataset.code || '');
    return;
  }

  const id = Number(button.dataset.id);

  if (action === 'toggle-active') {
    toggleActive(id, button.dataset.active === 'true');
  } else if (action === 'edit') {
    clearPendingDelete();
    startEdit(id);
  } else if (action === 'delete') {
    if (pendingDeleteId === id) {
      deleteDeal(id);
    } else {
      clearPendingDelete();
      pendingDeleteId = id;
      button.textContent = 'Confirm?';
      button.className = 'btn btn-danger-confirm btn-sm';
      deleteTimer = setTimeout(() => {
        if (pendingDeleteId === id) {
          pendingDeleteId = null;
          button.textContent = 'Delete';
          button.className = 'btn btn-danger btn-sm';
        }
      }, 3000);
    }
  }
}

dealsList.addEventListener('click', handleCardClick);
lookupResult.addEventListener('click', handleCardClick);

updatePromoHint();
loadDeals();
