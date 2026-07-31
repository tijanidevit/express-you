import { StatusCodes } from "http-status-codes";

export const get = (req, res) => {
    return res.status(StatusCodes.OK).json({
        message: 'Hello World Today!'
    });
};
