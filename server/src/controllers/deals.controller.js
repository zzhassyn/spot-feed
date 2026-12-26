import * as dealModel from '../models/deal.model.js';

const validTypes = ['discount', 'promo', 'event', 'news'];
const validSourceTypes = ['community', 'partner'];

export function list(req, res) {
  const { search, type, category, active, limit } = req.query;
  let parsedLimit;

  if (limit !== undefined && limit !== '') {
    parsedLimit = Number(limit);
    if (!Number.isInteger(parsedLimit) || parsedLimit <= 0) {
      return res.status(400).json({ error: 'limit must be a positive integer' });
    }
  }

  if (active !== undefined && active !== '' && active !== 'true' && active !== 'false') {
    return res.status(400).json({ error: 'active must be true or false' });
  }

  const items = dealModel.findAll({
    search,
    type,
    category,
    active,
    limit: parsedLimit,
  });

  return res.status(200).json(items);
}

export function getOne(req, res) {
  const deal = dealModel.findById(req.dealId);

  if (!deal) {
    return res.status(404).json({ error: 'Deal not found' });
  }

  return res.status(200).json(deal);
}

export function create(req, res) {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  if (typeof body.title !== 'string' || body.title.trim().length === 0) {
    return res.status(400).json({ error: 'title must be a non-empty string' });
  }

  if (!validTypes.includes(body.type)) {
    return res.status(400).json({ error: 'type must be one of: discount, promo, event, news' });
  }

  if (typeof body.category !== 'string' || body.category.trim().length === 0) {
    return res.status(400).json({ error: 'category must be a non-empty string' });
  }

  if (typeof body.organizer !== 'string' || body.organizer.trim().length === 0) {
    return res.status(400).json({ error: 'organizer must be a non-empty string' });
  }

  if (
    typeof body.discountPercent !== 'number' ||
    Number.isNaN(body.discountPercent) ||
    body.discountPercent < 0 ||
    body.discountPercent > 100
  ) {
    return res.status(400).json({ error: 'discountPercent must be a number between 0 and 100' });
  }

  if (body.promoCode !== undefined && body.promoCode !== null && typeof body.promoCode !== 'string') {
    return res.status(400).json({ error: 'promoCode must be a string or null' });
  }

  const promoCode = typeof body.promoCode === 'string' && body.promoCode.trim() ? body.promoCode.trim() : null;

  if (body.type === 'promo' && !promoCode) {
    return res.status(400).json({ error: 'promoCode is required when type is promo' });
  }

  if (body.description !== undefined && typeof body.description !== 'string') {
    return res.status(400).json({ error: 'description must be a string' });
  }

  if (body.expiresAt !== undefined && body.expiresAt !== null && typeof body.expiresAt !== 'string') {
    return res.status(400).json({ error: 'expiresAt must be a string or null' });
  }

  if (body.isActive !== undefined && typeof body.isActive !== 'boolean') {
    return res.status(400).json({ error: 'isActive must be a boolean' });
  }

  if (body.sourceType !== undefined && !validSourceTypes.includes(body.sourceType)) {
    return res.status(400).json({ error: 'sourceType must be community or partner' });
  }

  if (body.verified !== undefined && typeof body.verified !== 'boolean') {
    return res.status(400).json({ error: 'verified must be a boolean' });
  }

  const expiresAt = typeof body.expiresAt === 'string' && body.expiresAt.trim() ? body.expiresAt.trim() : null;

  const created = dealModel.create({
    title: body.title.trim(),
    type: body.type,
    category: body.category.trim(),
    organizer: body.organizer.trim(),
    discountPercent: body.discountPercent,
    promoCode,
    description: body.description !== undefined ? body.description.trim() : '',
    expiresAt,
    isActive: body.isActive,
    sourceType: body.sourceType,
    verified: body.verified,
  });

  return res.status(201).json(created);
}

export function update(req, res) {
  const existing = dealModel.findById(req.dealId);

  if (!existing) {
    return res.status(404).json({ error: 'Deal not found' });
  }

  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object' });
  }

  const updates = {};

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      return res.status(400).json({ error: 'title must be a non-empty string' });
    }
    updates.title = body.title.trim();
  }

  if (body.type !== undefined) {
    if (!validTypes.includes(body.type)) {
      return res.status(400).json({ error: 'type must be one of: discount, promo, event, news' });
    }
    updates.type = body.type;
  }

  if (body.category !== undefined) {
    if (typeof body.category !== 'string' || body.category.trim().length === 0) {
      return res.status(400).json({ error: 'category must be a non-empty string' });
    }
    updates.category = body.category.trim();
  }

  if (body.organizer !== undefined) {
    if (typeof body.organizer !== 'string' || body.organizer.trim().length === 0) {
      return res.status(400).json({ error: 'organizer must be a non-empty string' });
    }
    updates.organizer = body.organizer.trim();
  }

  if (body.discountPercent !== undefined) {
    if (
      typeof body.discountPercent !== 'number' ||
      Number.isNaN(body.discountPercent) ||
      body.discountPercent < 0 ||
      body.discountPercent > 100
    ) {
      return res.status(400).json({ error: 'discountPercent must be a number between 0 and 100' });
    }
    updates.discountPercent = body.discountPercent;
  }

  if (body.promoCode !== undefined) {
    if (body.promoCode !== null && typeof body.promoCode !== 'string') {
      return res.status(400).json({ error: 'promoCode must be a string or null' });
    }
    updates.promoCode = typeof body.promoCode === 'string' && body.promoCode.trim() ? body.promoCode.trim() : null;
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return res.status(400).json({ error: 'description must be a string' });
    }
    updates.description = body.description.trim();
  }

  if (body.expiresAt !== undefined) {
    if (body.expiresAt !== null && typeof body.expiresAt !== 'string') {
      return res.status(400).json({ error: 'expiresAt must be a string or null' });
    }
    updates.expiresAt = typeof body.expiresAt === 'string' && body.expiresAt.trim() ? body.expiresAt.trim() : null;
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive must be a boolean' });
    }
    updates.isActive = body.isActive;
  }

  if (body.sourceType !== undefined) {
    if (!validSourceTypes.includes(body.sourceType)) {
      return res.status(400).json({ error: 'sourceType must be community or partner' });
    }
    updates.sourceType = body.sourceType;
  }

  if (body.verified !== undefined) {
    if (typeof body.verified !== 'boolean') {
      return res.status(400).json({ error: 'verified must be a boolean' });
    }
    updates.verified = body.verified;
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'At least one valid field is required for update' });
  }

  const finalType = updates.type !== undefined ? updates.type : existing.type;
  const finalPromoCode = updates.promoCode !== undefined ? updates.promoCode : existing.promoCode;

  if (finalType === 'promo' && !finalPromoCode) {
    return res.status(400).json({ error: 'promoCode is required when type is promo' });
  }

  const updated = dealModel.updateById(req.dealId, updates);
  return res.status(200).json(updated);
}

export function remove(req, res) {
  const deleted = dealModel.removeById(req.dealId);

  if (!deleted) {
    return res.status(404).json({ error: 'Deal not found' });
  }

  return res.sendStatus(204);
}
