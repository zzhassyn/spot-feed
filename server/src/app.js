import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import logger from './middleware/logger.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import dealsRouter from './routes/deals.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDir = path.join(__dirname, '..', '..', 'client');

const app = express();

app.use(express.json());
app.use(logger);
app.use(express.static(clientDir));
app.use('/api/deals', dealsRouter);
app.use(notFound);
app.use(errorHandler);

export default app;
