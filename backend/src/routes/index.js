import { Router } from 'express';
import repoRoutes from './repo.routes.js';
import chatRoutes from './chat.routes.js';
import docsRoutes from './docs.routes.js';
import { isDatabaseConnected } from '../config/db.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'RepoMind API',
    database: isDatabaseConnected() ? 'mongodb' : 'local-json-fallback',
    timestamp: new Date().toISOString(),
  });
});

router.use('/repos', repoRoutes);
router.use('/chat', chatRoutes);
router.use('/docs', docsRoutes);

export default router;
