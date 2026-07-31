import { StatusCodes } from 'http-status-codes';
import * as userRepository from '../../repositories/user.repository.js';
import * as emailVerificationTokenRepository from '../../repositories/email-verification-token.repository.js';
import * as refreshTokenRepository from '../../repositories/refresh-token.repository.js';
import { AppError } from '../../utils/index.js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { jtwService } from '../index.js';
import prisma from '../../prisma/client.js';
import { sha256 } from '../../utils/hash.js';



export const register = async (data) => {
    const { email, password } = data;

    const userExists = await userRepository.findByEmail(email);

    if (userExists) {
        throw new AppError('User already exists.', StatusCodes.UNPROCESSABLE_ENTITY);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const emailToken =  crypto.randomBytes(32).toString('hex');

    const response = await prisma.$transaction(async (tx) => {
        const user = await userRepository.create({ ...data, password: hashedPassword }, tx);

        await emailVerificationTokenRepository.create({
            userId: user.id,
            token: emailToken,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        }, tx);

        const accessToken = jtwService.generateAccessToken(user);
        const refreshToken = jtwService.generateRefreshToken(user);

        await refreshTokenRepository.create({
            userId: user.id,
            token: sha256(refreshToken),
            expiresAt: new Date(Date.now() + 24 + 7 * 3600 * 1000) // 7 days
        })

        return {user, accessToken, refreshToken};
    });


    // TODO:  send email verification 
    return response;
}


export const login = async(data) => {
    const {email, password} = data;

    const user = await userRepository.findAuthUserByEmail(email);

    const errorMessage = 'Invalid login credentials. Please try again.';

    if(!user){
        throw new AppError(errorMessage, StatusCodes.UNAUTHORIZED);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if(!isPasswordValid){
        throw new AppError(errorMessage, StatusCodes.UNAUTHORIZED);
    }

    const accessToken = jtwService.generateAccessToken(user);
    const refreshToken = jtwService.generateRefreshToken(user);

    return { user, accessToken, refreshToken };
}