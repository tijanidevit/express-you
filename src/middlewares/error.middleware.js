import { StatusCodes } from 'http-status-codes';
import { Logger } from '../config/index.js';

export default function errorHandler(err, req, res, next) {
    console.error(err);
    Logger.error({
        message: err.message,
        stack: err.stack,
        path: req.originalUrl,
        method: req.method,
    });

    if (err.isOperational) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
    }

    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Something went wrong. Please try again later.',
    });
}