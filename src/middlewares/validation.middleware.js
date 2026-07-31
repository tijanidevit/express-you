import { validationResult } from 'express-validator';
import { errorResponse } from '../utils/response.js';
import { StatusCodes } from 'http-status-codes';

const validate = (req, res, next) => {
    const result = validationResult(req);

    if (result.isEmpty()) {
        return next();
    }

    const errors = result.array().map(error => ({
        field: error.path,
        message: error.msg,
    }));

    return errorResponse(res, {
        statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
        message: 'Validation failed.',
        errors: errors,
    });
};

export default validate;