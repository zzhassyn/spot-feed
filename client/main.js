const API_BASE = '/api/deals';

const dealsList = document.getElementById('deals-list');
const dealsCount = document.getElementById('deals-count');
const statusBanner = document.getElementById('status-banner');
const lookupResult = document.getElementById('lookup-result');

const filterForm = document.getElementById('filter-form');
const filterSearch = document.getElementById('filter-search');
const filterType = document.getElementById('filter-type');
const filterCategory = document.getElementById('filter-category');
const filterActive = document.getElementById('filter-active');
const filterLimit = document.getElementById('filter-limit');
const filterReset = document.getElementById('filter-reset');

const lookupForm = document.getElementById('lookup-form');
const lookupIdInput = document.getElementById('lookup-id');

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
const fieldDescription = document.getElementById('field-description');
const fieldExpires = document.getElementById('field-expires');
const fieldSource = document.getElementById('field-source');
const fieldActive = document.getElementById('field-active');
const fieldVerified = document.getElementById('field-verified');

let editingId = null;

function showBanner(message, kind) {
  statusBanner.textContent = message;
  statusBanner.className = `banner ${kind}`;
}

function hideBanner() {
  statusBanner.textContent = '';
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

function buildCardHtml(deal) {
  const discountText = deal.discountPercent > 0 ? `${deal.discountPercent}% off` : 'No percentage discount';
  const promoHtml = deal.promoCode
    ? `<span>Code: <span class="promo-pill">${escapeHtml(deal.promoCode)}</span></span>`
    : '';
  const expiresText = deal.expiresAt ? `Expires: ${escapeHtml(deal.expiresAt)}` : 'No expiry date';
  const verifiedBadge = deal.verified ? '<span class="badge badge-verified">verified</span>' : '';
  const inactiveBadge = deal.isActive ? '' : '<span class="badge badge-inactive">inactive</span>';

  return `
    <article class="card ${deal.isActive ? '' : 'inactive'}">
      <div class="card-top">
        <div>
          <h3 class="card-title">${escapeHtml(deal.title)}</h3>
          <p class="card-meta">#${deal.id} &middot; ${escapeHtml(deal.organizer)} &middot; ${escapeHtml(deal.category)} &middot; ${escapeHtml(deal.sourceType)}</p>
        </div>
        <div class="badges">
          <span class="badge badge-${escapeHtml(deal.type)}">${escapeHtml(deal.type)}</span>
          ${verifiedBadge}
          ${inactiveBadge}
        </div>
      </div>
      ${deal.description ? `<p class="card-description">${escapeHtml(deal.description)}</p>` : ''}
      <div class="card-details">
        <span>${discountText}</span>
        ${promoHtml}
        <span>${expiresText}</span>
      </div>
      <div class="card-footer">
        <span class="card-meta">Added ${new Date(deal.createdAt).toLocaleDateString()}</span>
        <div class="card-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${deal.id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${deal.id}">Delete</button>
        </div>
      </div>
    </article>
  `;
}

function buildFilterQuery() {
  const params = new URLSearchParams();
  if (filterSearch.value.trim()) params.set('search', filterSearch.value.trim());
  if (filterType.value) params.set('type', filterType.value);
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
  const res = await fetch(buildFilterQuery());
  const data = await parseJsonSafe(res);

  if (!res.ok) {
    showBanner(`Error ${res.status}: ${data?.error || 'Request failed'}`, 'error');
    return;
  }

  dealsCount.textContent = `${data.length} ${data.length === 1 ? 'deal' : 'deals'}`;

  if (data.length === 0) {
    dealsList.innerHTML = '<div class="empty-state">No deals match your filters.</div>';
    return;
  }

  dealsList.innerHTML = data.map(buildCardHtml).join('');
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
  cancelEditBtn.classList.add('hidden');
}

async function startEdit(id) {
  const res = await fetch(`${API_BASE}/${id}`);
  const data = await parseJsonSafe(res);

  if (!res.ok) {
    showBanner(`Error ${res.status}: ${data?.error || 'Could not load deal'}`, 'error');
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
  cancelEditBtn.classList.remove('hidden');
  hideBanner();
}

async function deleteDeal(id) {
  const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });

  if (!res.ok) {
    const data = await parseJsonSafe(res);
    showBanner(`Error ${res.status}: ${data?.error || 'Delete failed'}`, 'error');
    return;
  }

  if (editingId === id) {
    resetForm();
  }

  lookupResult.classList.add('hidden');
  showBanner(`Deleted deal #${id} (204 No Content)`, 'success');
  await loadDeals();
}

dealForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = collectFormPayload();
  const isEditing = editingId !== null;
  const url = isEditing ? `${API_BASE}/${editingId}` : API_BASE;
  const method = isEditing ? 'PATCH' : 'POST';

  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    showBanner(`Error ${res.status}: ${data?.error || 'Request failed'}`, 'error');
    return;
  }

  const label = isEditing ? `Updated deal #${data.id} (200 OK)` : `Created deal #${data.id} (201 Created)`;
  resetForm();
  showBanner(label, 'success');
  await loadDeals();
});

cancelEditBtn.addEventListener('click', () => {
  resetForm();
  hideBanner();
});

filterForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideBanner();
  await loadDeals();
});

filterReset.addEventListener('click', async () => {
  filterForm.reset();
  hideBanner();
  await loadDeals();
});

lookupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const rawId = lookupIdInput.value.trim();
  if (!rawId) {
    lookupResult.classList.add('hidden');
    showBanner('Enter a deal ID to look up', 'error');
    return;
  }
  const res = await fetch(`${API_BASE}/${encodeURIComponent(rawId)}`);
  const data = await parseJsonSafe(res);

  if (!res.ok) {
    lookupResult.classList.add('hidden');
    showBanner(`Error ${res.status}: ${data?.error || 'Lookup failed'}`, 'error');
    return;
  }

  hideBanner();
  lookupResult.classList.remove('hidden');
  lookupResult.innerHTML = `
    <div class="lookup-result-head">
      <span>Lookup result for ID ${data.id} (200 OK)</span>
      <button type="button" id="close-lookup" class="btn btn-ghost btn-sm">Close</button>
    </div>
    ${buildCardHtml(data)}
  `;
});

function handleCardClick(event) {
  if (event.target.id === 'close-lookup') {
    lookupResult.classList.add('hidden');
    return;
  }

  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const id = Number(button.dataset.id);
  if (button.dataset.action === 'edit') {
    startEdit(id);
  } else if (button.dataset.action === 'delete') {
    deleteDeal(id);
  }
}

dealsList.addEventListener('click', handleCardClick);
lookupResult.addEventListener('click', handleCardClick);

loadDeals();
