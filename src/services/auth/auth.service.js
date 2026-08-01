import { StatusCodes } from 'http-status-codes';
import * as userRepository from '../../repositories/user.repository.js';
import * as emailVerificationTokenRepository from '../../repositories/email-verification-token.repository.js';
import * as refreshTokenRepository from '../../repositories/refresh-token.repository.js';
import { AppError } from '../../utils/index.js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { jwtService } from '../index.js';
import prisma from '../../prisma/client.js';
import { sha256 } from '../../utils/hash.js';
import jwtConfig from '../../config/jwt.js';
import ms from "ms";
import { emailQueue } from '../../queues/email.queue.js';
import { serverConfig } from '../../config/index.js';

const generateAccessAndRefreshTokens = async(user, tx) => {
    const accessToken = jwtService.generateAccessToken(user);
    const refreshToken = jwtService.generateRefreshToken(user);

    await refreshTokenRepository.create({data:{
        userId: user.id,
        token: sha256(refreshToken),
        expiresAt: new Date(Date.now() + ms(jwtConfig.refreshToken.expiresIn))
    }}, tx);
    return { accessToken, refreshToken };
}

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

        const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user, tx);

        return {user, accessToken, refreshToken};
    });

    emailQueue.add(
        'verify-email',
        {
            to: email,
            subject: 'Email Verification',
            html: `<a href="${serverConfig.APP_URL}/verify-email?token=${emailToken}">Verify Email</a>`,
        },
        {
            delay: 10000,
            attempts: 3,
        }
    );
    return response;
}


export const login = async(data) => {
    const {email, password} = data;

    const errorMessage = 'Invalid login credentials. Please try again.';

    const user = await userRepository.findAuthUserByEmail(email);

    if(!user){
        throw new AppError(errorMessage, StatusCodes.UNAUTHORIZED);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if(!isPasswordValid){
        throw new AppError(errorMessage, StatusCodes.UNAUTHORIZED);
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user, prisma);

    return { user, accessToken, refreshToken };
}