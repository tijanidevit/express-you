export default class AppError extends Error {
    constructor(message, statusCode, errors = null) {
        super(message);

        this.statusCode = statusCode;
        this.name = this.constructor.name;

        this.errors = errors;

        this.isOperational = true;

        Error.captureStackTrace(this, this.constructor);
    }
}