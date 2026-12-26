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

function formatDateShort(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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
    return { text: `Expired ${escapeHtml(expiresAt)}`, className: 'expiry-expired', isExpired: true };
  }
  if (diffDays === 0) {
    return { text: 'Expires today', className: 'expiry-soon', isExpired: false };
  }
  if (diffDays <= 7) {
    return { text: `Expires in ${diffDays}d`, className: 'expiry-soon', isExpired: false };
  }

  return { text: `Ends ${escapeHtml(expiresAt)}`, className: '', isExpired: false };
}

function buildEntryHtml(deal) {
  const expiry = formatExpiry(deal.expiresAt);
  const idLabel = `#${String(deal.id).padStart(2, '0')}`;
  const addedText = formatDateShort(deal.createdAt);

  const kickerParts = [
    `<span class="kicker-type kicker-type-${escapeHtml(deal.type)}">${escapeHtml(deal.type)}</span>`,
    `<span>${escapeHtml(deal.category)}</span>`,
    `<span>${escapeHtml(deal.organizer)}</span>`,
    `<span>${escapeHtml(deal.sourceType)}</span>`,
  ];

  if (deal.verified) {
    kickerParts.push('<span class="kicker-verified">verified</span>');
  }
  if (!deal.isActive) {
    kickerParts.push('<span class="kicker-muted">paused</span>');
  }
  if (expiry.isExpired) {
    kickerParts.push('<span class="kicker-flag">expired</span>');
  }

  const discountHtml = deal.discountPercent > 0
    ? `<div class="discount-figure"><span class="discount-num">${deal.discountPercent}%</span><span class="discount-sub">off</span></div>`
    : '<div></div>';

  const promoHtml = deal.promoCode
    ? `<button type="button" class="promo-stub" data-action="copy-promo" data-code="${escapeHtml(deal.promoCode)}"><span>${escapeHtml(deal.promoCode)}</span><span class="promo-stub-hint">Copy</span></button>`
    : '';

  const expiryHtml = expiry.text
    ? `<span class="${expiry.className}">${expiry.text}</span>`
    : '';

  const toggleLabel = deal.isActive ? 'Pause' : 'Activate';
  const isConfirming = pendingDeleteId === deal.id;
  const deleteClass = isConfirming ? 'action-link action-link-confirm' : 'action-link action-link-danger';
  const deleteText = isConfirming ? 'Confirm?' : 'Delete';

  return `
    <article class="entry ${deal.isActive ? '' : 'inactive'}">
      <div class="entry-main">
        <div class="entry-kicker">${kickerParts.join('<span aria-hidden="true">/</span>')}</div>
        <h3 class="entry-title">${escapeHtml(deal.title)}</h3>
        ${deal.description ? `<p class="entry-description">${escapeHtml(deal.description)}</p>` : ''}
        <div class="entry-foot">
          <span>${idLabel}</span>
          ${addedText ? `<span>Added ${addedText}</span>` : ''}
          ${expiryHtml}
          ${promoHtml}
        </div>
      </div>
      <div class="entry-aside">
        ${discountHtml}
        <div class="entry-actions">
          <button type="button" class="action-link" data-action="toggle-active" data-id="${deal.id}" data-active="${deal.isActive}">${toggleLabel}</button>
          <button type="button" class="action-link" data-action="edit" data-id="${deal.id}">Edit</button>
          <button type="button" class="${deleteClass}" data-action="delete" data-id="${deal.id}">${deleteText}</button>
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
  promoLabelText.textContent = isPromo ? 'Promo code *' : 'Promo code';
  fieldPromo.placeholder = isPromo ? 'Required for promo' : 'Optional';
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
      <span>Direct lookup &middot; #${String(deal.id).padStart(2, '0')} &middot; ${statusLabel}</span>
      <button type="button" id="close-lookup" class="btn btn-text">Close</button>
    </div>
    ${buildEntryHtml(deal)}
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
  const activeButtons = document.querySelectorAll('button.action-link-confirm[data-action="delete"]');
  for (const btn of activeButtons) {
    btn.textContent = 'Delete';
    btn.className = 'action-link action-link-danger';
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
      dealsCount.textContent = '0 entries';
      showBanner(`HTTP ${res.status}`, data?.error || 'Request failed', 'error');
      return;
    }

    updateStats(data);
    dealsCount.textContent = `${data.length} ${data.length === 1 ? 'entry' : 'entries'}`;

    if (data.length === 0) {
      dealsList.innerHTML = '<div class="empty-state">No dispatches match the current filters.</div>';
      return;
    }

    dealsList.innerHTML = data.map(buildEntryHtml).join('');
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
  formHeading.textContent = 'Submit Dispatch';
  submitBtn.textContent = 'Publish Dispatch';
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

    formHeading.textContent = `Edit Entry #${String(data.id).padStart(2, '0')}`;
    submitBtn.textContent = 'Save Changes';
    formModeBadge.classList.remove('hidden');
    formPanel.classList.add('editing');
    cancelEditBtn.classList.remove('hidden');
    updatePromoHint();
    hideBanner();

    formPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    fieldTitle.focus();
  } catch {
    showBanner('NETWORK', 'Could not reach the server to load this entry.', 'error');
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
      renderLookupCard(data, 'HTTP 200');
    }
    if (editingId === id) {
      fieldActive.checked = Boolean(data.isActive);
    }

    const stateWord = data.isActive ? 'activated' : 'paused';
    showBanner('HTTP 200', `Entry #${id} ${stateWord}`, 'success');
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

    showBanner('HTTP 204', `Removed entry #${id}`, 'success');
    await loadDeals();
  } catch {
    showBanner('NETWORK', 'Could not reach the server to delete this entry.', 'error');
  }
}

async function copyPromoCode(button, code) {
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      throw new Error('Clipboard unavailable');
    }
    await navigator.clipboard.writeText(code);
    button.classList.add('copied');
    const hint = button.querySelector('.promo-stub-hint');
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
    showBanner('CLIPBOARD', `Copy unavailable. Code: ${code}`, 'error');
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
      renderLookupCard(data, 'HTTP 200');
    }

    const codeLabel = isEditing ? 'HTTP 200' : 'HTTP 201';
    const message = isEditing ? `Updated entry #${data.id}` : `Published entry #${data.id}`;
    resetForm();
    showBanner(codeLabel, message, 'success');
    await loadDeals();
  } catch {
    showBanner('NETWORK', 'Could not reach the server. Changes were not saved.', 'error');
  } finally {
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = editingId !== null ? 'Save Changes' : 'Publish Dispatch';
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
    renderLookupCard(data, 'HTTP 200');
  } catch {
    clearLookupResult();
    showBanner('NETWORK', 'Could not reach the server for lookup.', 'error');
  } finally {
    lookupBtn.disabled = false;
  }
});

function handleEntryClick(event) {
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
      button.className = 'action-link action-link-confirm';
      deleteTimer = setTimeout(() => {
        if (pendingDeleteId === id) {
          pendingDeleteId = null;
          button.textContent = 'Delete';
          button.className = 'action-link action-link-danger';
        }
      }, 3000);
    }
  }
}

dealsList.addEventListener('click', handleEntryClick);
lookupResult.addEventListener('click', handleEntryClick);

updatePromoHint();
loadDeals();
