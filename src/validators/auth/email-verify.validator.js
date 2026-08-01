import { body } from 'express-validator';

export const emailVerifyValidator = [
    body('token')
        .notEmpty()
        .withMessage('Token is required.')
        .trim()
        .isLength({ min: 6, max: 6 })
        .withMessage('Token must be 6 digits.')
];