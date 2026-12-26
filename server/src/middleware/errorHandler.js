export default function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}
