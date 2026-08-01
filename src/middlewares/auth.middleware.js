import { AppError } from "../utils/index.js";
import { jwtService } from "../services/index.js";
import { StatusCodes } from "http-status-codes";

export const authenticate = (req, res, next) =>{
    const authHeader = req.headers['authorization'];
    if(!authHeader) 
        throw new AppError('Unauthorized', StatusCodes.UNAUTHORIZED);
    
    const token = authHeader.split(' ')[1];
    if (!token) {
        throw new AppError('Unauthorized', StatusCodes.UNAUTHORIZED);
    }
    
    try {
        const decodedToken = jwtService.verifyAccessToken(token);
        req.user = decodedToken;
        next();
    } catch (error) {
        next(new AppError('Unauthorized', StatusCodes.UNAUTHORIZED));
    }
}