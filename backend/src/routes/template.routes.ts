import { Router } from 'express';
import { getTemplates, createTemplate, updateTemplate, deleteTemplate } from '../controllers/templateController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();
router.use(authenticateToken);

// @ts-ignore
router.get('/', getTemplates);
// @ts-ignore
router.post('/', createTemplate);
// @ts-ignore
router.put('/:id', updateTemplate);
// @ts-ignore
router.delete('/:id', deleteTemplate);

export default router;
