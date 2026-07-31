import express from 'express';
import v1Routes from './v1/index.js';
import { errorMiddleware } from '../middlewares/index.js';

const router = express.Router();

router.use('/v1', v1Routes);

router.use(errorMiddleware)
export default router;