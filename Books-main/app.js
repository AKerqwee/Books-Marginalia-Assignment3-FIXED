import express from 'express';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import routes from './routes/marginalia.js';
import catalogRoutes from './routes/catalog.js';
import { attachRequestLogger } from './middleware/logger.js';
import { failure, errorHandler } from './middleware/errors.js';

const app = express();
const root = fileURLToPath(new URL('./public/', import.meta.url));

app.use((req, res, next) => {
  req.requestId = randomUUID();
  res.set('X-Request-Id', req.requestId);
  attachRequestLogger(req, res);
  next();
});
app.use(express.json());
app.use('/api/marginalia', routes);
app.use('/api', catalogRoutes);
app.get('/', (req, res) => res.sendFile('index.html', { root }));
app.use(express.static(root));
app.use((req, res, next) => next(failure(404, 'Route not found')));
app.use(errorHandler);

export default app;
