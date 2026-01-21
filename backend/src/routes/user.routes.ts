import { Router } from 'express';
import { updateSettings, getSettings } from '../controllers/userController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();
router.use(authenticateToken);

// @ts-ignore
router.get('/settings', getSettings);
// @ts-ignore
router.put('/settings', updateSettings);

export default router;
