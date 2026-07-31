import { StatusCodes } from 'http-status-codes';

export const successResponse = (
    res,
    {
        statusCode = StatusCodes.OK,
        message = 'Request successful.',
        data = null,
        meta = null,
    } = {}
) => {
    const response = {
        success: true,
        message,
        data,
    };

    if (meta) {
        response.meta = meta;
    }

    return res.status(statusCode).json(response);
}

export const errorResponse = (
    res,
    {
        statusCode = StatusCodes.INTERNAL_SERVER_ERROR,
        message = 'Request failed.',
        errors = null,
    } = {}
) => {
    const response = {
        success: false,
        message,
        errors,
    };

    if (errors) {
        response.errors = errors;
    }

    return res.status(statusCode).json(response);
}