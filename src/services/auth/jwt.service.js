import { jwtConfig } from "../../config/index.js";
import jwt from 'jsonwebtoken';

export const generateAccessToken = ({ id, email }) => {
    return jwt.sign(
        {sub:id, email: email},
        jwtConfig.accessToken.secret,
        { expiresIn: jwtConfig.accessToken.expiresIn }
    );
}

export const generateRefreshToken = ({id}) => {
    return jwt.sign(
        {sub: id},
        jwtConfig.refreshToken.secret,
        { expiresIn: jwtConfig.refreshToken.expiresIn }
    );
}

export const verifyAccessToken = (token) => {
    return jwt.verify(token, jwtConfig.accessToken.secret);
}

export const verifyRefreshToken = (token) => {
    return jwt.verify(token, jwtConfig.refreshToken.secret);
}
