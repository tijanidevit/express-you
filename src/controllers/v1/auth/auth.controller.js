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