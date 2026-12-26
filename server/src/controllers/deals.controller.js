import * as dealModel from '../models/deal.model.js';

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
