const deals = [
  {
    id: 1,
    title: 'Morning Coffee 30% Off',
    type: 'discount',
    category: 'food',
    organizer: 'Brew House',
    discountPercent: 30,
    promoCode: null,
    description: '30% discount on all espresso drinks before noon.',
    expiresAt: '2027-01-31',
    isActive: true,
    sourceType: 'partner',
    verified: true,
    createdAt: '2026-12-20T08:00:00.000Z',
  },
  {
    id: 2,
    title: '20% Off Wireless Headphones',
    type: 'promo',
    category: 'tech',
    organizer: 'SoundBox',
    discountPercent: 20,
    promoCode: 'SOUND20',
    description: 'Use this code at checkout for all Bluetooth models.',
    expiresAt: '2027-02-15',
    isActive: true,
    sourceType: 'partner',
    verified: true,
    createdAt: '2026-12-21T10:30:00.000Z',
  },
  {
    id: 3,
    title: 'Free Pastry With Filter Coffee',
    type: 'promo',
    category: 'food',
    organizer: 'Roast Lab',
    discountPercent: 15,
    promoCode: 'ROASTFREE',
    description: 'Enter the promo code on pickup orders.',
    expiresAt: '2027-01-20',
    isActive: true,
    sourceType: 'community',
    verified: false,
    createdAt: '2026-12-22T09:15:00.000Z',
  },
  {
    id: 4,
    title: 'Winter Streetwear Pop-Up',
    type: 'event',
    category: 'fashion',
    organizer: 'North Yard',
    discountPercent: 0,
    promoCode: null,
    description: 'Weekend local brand showcase with sample racks and music.',
    expiresAt: '2027-01-12',
    isActive: true,
    sourceType: 'partner',
    verified: true,
    createdAt: '2026-12-23T12:00:00.000Z',
  },
  {
    id: 5,
    title: 'Indie Film Night Tickets',
    type: 'discount',
    category: 'entertainment',
    organizer: 'Cinema Loft',
    discountPercent: 25,
    promoCode: null,
    description: 'Reduced ticket prices for Thursday evening screenings.',
    expiresAt: '2027-01-25',
    isActive: true,
    sourceType: 'community',
    verified: false,
    createdAt: '2026-12-24T15:45:00.000Z',
  },
  {
    id: 6,
    title: 'New Bike Sharing Stations Opening',
    type: 'news',
    category: 'other',
    organizer: 'City Mobility',
    discountPercent: 0,
    promoCode: null,
    description: 'Twelve new downtown docking stations launch next month.',
    expiresAt: null,
    isActive: false,
    sourceType: 'partner',
    verified: true,
    createdAt: '2026-12-25T11:20:00.000Z',
  },
];

let nextId = 7;

const updatableFields = [
  'title',
  'type',
  'category',
  'organizer',
  'discountPercent',
  'promoCode',
  'description',
  'expiresAt',
  'isActive',
  'sourceType',
  'verified',
];

export function findAll(filters = {}) {
  let result = [...deals];

  if (filters.type) {
    result = result.filter((deal) => deal.type === filters.type);
  }

  if (filters.category) {
    const category = filters.category.toLowerCase();
    result = result.filter((deal) => deal.category.toLowerCase() === category);
  }

  if (filters.active === 'true' || filters.active === 'false') {
    const wantActive = filters.active === 'true';
    result = result.filter((deal) => deal.isActive === wantActive);
  }

  if (filters.search) {
    const query = filters.search.trim().toLowerCase();
    if (query) {
      result = result.filter(
        (deal) =>
          deal.title.toLowerCase().includes(query) ||
          deal.organizer.toLowerCase().includes(query) ||
          deal.description.toLowerCase().includes(query)
      );
    }
  }

  if (filters.limit !== undefined) {
    result = result.slice(0, filters.limit);
  }

  return result;
}

export function findById(id) {
  return deals.find((deal) => deal.id === id);
}

export function create(data) {
  const deal = {
    id: nextId++,
    title: data.title,
    type: data.type,
    category: data.category,
    organizer: data.organizer,
    discountPercent: data.discountPercent,
    promoCode: data.promoCode ?? null,
    description: data.description ?? '',
    expiresAt: data.expiresAt ?? null,
    isActive: data.isActive ?? true,
    sourceType: data.sourceType ?? 'community',
    verified: data.verified ?? false,
    createdAt: new Date().toISOString(),
  };

  deals.push(deal);
  return deal;
}

export function updateById(id, updates) {
  const deal = deals.find((item) => item.id === id);
  if (!deal) {
    return null;
  }

  for (const field of updatableFields) {
    if (updates[field] !== undefined) {
      deal[field] = updates[field];
    }
  }

  return deal;
}

export function removeById(id) {
  const index = deals.findIndex((deal) => deal.id === id);
  if (index === -1) {
    return false;
  }

  deals.splice(index, 1);
  return true;
}
