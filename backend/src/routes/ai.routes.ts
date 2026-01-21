import { Router } from 'express';
import { generateSummary } from '../controllers/aiController';

const router = Router();

router.post('/generate', generateSummary);

export default router;
