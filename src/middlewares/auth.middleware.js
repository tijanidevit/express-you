import { AppError } from "../utils/index.js";
import { jwtService } from "../services/index.js";
import { StatusCodes } from "http-status-codes";
import * as userRepository from "../repositories/user.repository.js";
import * as revokedTokenRepository from "../repositories/revoked-token.repository.js";
import { sha256 } from "../utils/hash.js";

export const authenticate = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if(!authHeader) 
        return next(new AppError('Unauthorized', StatusCodes.UNAUTHORIZED));
    
    const token = authHeader.split(' ')[1];
    if (!token) {
        return next(new AppError('Unauthorized', StatusCodes.UNAUTHORIZED));
    }
    
    try {
        const decodedToken = jwtService.verifyAccessToken(token);

        // Reject tokens that were explicitly revoked at logout
        const isRevoked = await revokedTokenRepository.existsByToken(sha256(token));
        if (isRevoked) {
            return next(new AppError('Unauthorized', StatusCodes.UNAUTHORIZED));
        }

        const user = await userRepository.findById(decodedToken.sub);
        if (!user) {
            return next(new AppError('Unauthorized', StatusCodes.UNAUTHORIZED));
        }

        req.user = user;
        next();
    } catch (error) {
        console.log("error", error);
        next(new AppError('Unauthorized', StatusCodes.UNAUTHORIZED));
    }
}