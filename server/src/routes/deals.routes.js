import { Router } from 'express';
import * as dealsController from '../controllers/deals.controller.js';
import validateId from '../middleware/validateId.js';

const router = Router();

router.get('/', dealsController.list);
router.get('/:id', validateId, dealsController.getOne);
router.post('/', dealsController.create);
router.patch('/:id', validateId, dealsController.update);
router.delete('/:id', validateId, dealsController.remove);

export default router;
