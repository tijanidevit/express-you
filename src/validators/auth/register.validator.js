import { body } from 'express-validator';

export const registerValidator = [
    body('name')
        .notEmpty()
        .withMessage('Name is required.')
        .trim()
        .isLength({ min: 3 })
        .withMessage('Name must be at least 3 characters.'),

    body('email')
        .notEmpty()
        .withMessage('Email is required.')
        .trim()
        .isEmail()
        .withMessage('Invalid email address.'),

    body('password')
        .notEmpty()
        .withMessage('Password is required.')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters.'),
];