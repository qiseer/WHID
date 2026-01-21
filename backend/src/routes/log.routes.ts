import { Router } from 'express';
import { createLog, getLogs, updateLog, deleteLog, exportLogs, batchDeleteLogs } from '../controllers/logController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();
router.use(authenticateToken);

// @ts-ignore
router.get('/', getLogs);
// @ts-ignore
router.get('/export', exportLogs);
// @ts-ignore
router.post('/', createLog);
// @ts-ignore
router.put('/:id', updateLog);
router.delete('/batch', batchDeleteLogs);
// @ts-ignore
router.delete('/:id', deleteLog);

export default router;
