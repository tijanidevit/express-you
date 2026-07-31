import { Router } from 'express';

import * as authController from '../../controllers/v1/auth/auth.controller.js';

import { registerValidator } from '../../validators/auth/register.validator.js';
import { loginValidator } from '../../validators/auth/login.validator.js';
import validate from '../../middlewares/validation.middleware.js';

const router = Router();

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);

export default router;