import { Router } from 'express';

import * as authController from '../../controllers/v1/auth/auth.controller.js';

import { registerValidator } from '../../validators/auth/register.validator.js';
import { loginValidator } from '../../validators/auth/login.validator.js';
import { emailVerifyValidator } from '../../validators/auth/email-verify.validator.js';
import { authenticate as auth } from '../../middlewares/auth.middleware.js';
import validate from '../../middlewares/validation.middleware.js';
import { tokenRefreshValidator } from '../../validators/auth/token-refresh.validator.js';

const router = Router();

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);

router.post('/token/refresh', tokenRefreshValidator, validate, authController.refreshAuthToken);

router.use('/email', auth);
router.post('/email/verify', emailVerifyValidator, validate, authController.verifyEmail);
router.post('/email/resend', authController.resendEmailToken);

router.post('/logout', auth, authController.logout);

export default router;