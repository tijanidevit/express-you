import { authService } from '../../../services/index.js';
import { successResponse } from '../../../utils/response.js';

export async function register(req, res, next) {
    const response = await authService.register(req.body);

    return successResponse(res, {
        statusCode: 201,
        message: 'User registered successfully',
        data: response
    });
}

export async function login(req, res, next) {
    const response = await authService.login(req.body);

    return successResponse(res, {
        statusCode: 200,
        message: 'User logged in successfully',
        data: response
    });
}

export async function verifyEmail(req, res, next) {
    const userId = req.user.id;
    const { token } = req.body;

    const response = await authService.verifyEmail(userId, token);

    return successResponse(res, {
        statusCode: 200,
        message: 'Email verified successfully',
        data: response
    });
}

export async function logout(req, res, next) {
    const userId = req.user.id;
    const accessToken = req.headers['authorization'].split(' ')[1];

    const response = await authService.logout(userId, accessToken);

    return successResponse(res, {
        statusCode: 200,
        message: 'Logged out successfully',
        data: response
    });
}

export async function resendEmailToken(req, res, next) {
    const userId = req.user.id;
    const response = await authService.resendEmailVerificationToken(userId);

    return successResponse(res, {
        statusCode: 200,
        message: 'Email verification token resent successfully',
        data: response
    });
}

export async function refreshAuthToken(req, res, next) {
    const { refreshToken } = req.body;
    const response = await authService.refreshAuthToken(refreshToken);

    return successResponse(res, {
        statusCode: 200,
        message: 'Token refreshed successfully',
        data: response
    });
}