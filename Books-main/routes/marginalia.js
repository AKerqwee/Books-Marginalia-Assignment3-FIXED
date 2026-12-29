import express from 'express';
import * as api from '../controllers/marginalia.js';
import { failure } from '../middleware/errors.js';
const router=express.Router();
router.get('/',api.list).post('/',api.create);
router.get('/:id',api.detail).put('/:id',api.update).patch('/:id',api.update).delete('/:id',api.remove);
router.all('/{*splat}', (req,res,next)=>next(failure(405,'Method not allowed')));
export default router;
