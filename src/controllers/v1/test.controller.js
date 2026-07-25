import { StatusCodes } from "http-status-codes";

const get = (req, res) => {
    return res.status(StatusCodes.OK).json({
        message: 'Hello World Today!'
    });
};

export default {
    get
};