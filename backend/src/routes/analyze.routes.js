import { Router } from 'express';
import { analyzeController } from '../controllers/analyze.controller.js';
import { upcomingMatchesController } from '../controllers/upcomingMatches.controller.js';
const router = Router();

router.post('/analyze', analyzeController);
router.get('/upcoming-matches', upcomingMatchesController);

export default router;