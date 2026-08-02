import { StatusCodes } from 'http-status-codes';
import * as userRepository from '../../repositories/user.repository.js';
import * as emailVerificationTokenRepository from '../../repositories/email-verification-token.repository.js';
import * as refreshTokenRepository from '../../repositories/refresh-token.repository.js';
import * as revokedTokenRepository from '../../repositories/revoked-token.repository.js';
import { AppError } from '../../utils/index.js';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { jwtService } from '../index.js';
import prisma from '../../prisma/client.js';
import { sha256 } from '../../utils/hash.js';
import jwtConfig from '../../config/jwt.js';
import ms from "ms";
import { emailQueue } from '../../queues/email.queue.js';

export const register = async (data) => {
    const { email, password } = data;

    const userExists = await userRepository.findByEmail(email);

    if (userExists) {
        throw new AppError('User already exists.', StatusCodes.UNPROCESSABLE_ENTITY);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const response = await prisma.$transaction(async (tx) => {
        const user = await userRepository.create({ ...data, password: hashedPassword }, tx);
        const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user, tx);
        return { user, accessToken, refreshToken };
    });

    await generateAndSendEmailToken(response.user);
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

export const logout = async (userId, accessToken) => {
    const decoded = jwtService.verifyAccessToken(accessToken);
    const expiresAt = new Date(decoded.exp * 1000);

    await Promise.all([
        revokedTokenRepository.create({ token: sha256(accessToken), expiresAt }),
        refreshTokenRepository.revokeByUserId(userId),
    ]);
}


export const verifyEmail = async(userId, token) => {
    const user = await userRepository.findById(userId)
    
    if (user.emailVerifiedAt) 
        throw new AppError('Email already verified', StatusCodes.UNPROCESSABLE_ENTITY);

    const emailVerificationToken = await emailVerificationTokenRepository.findByUserIdAndToken(userId, sha256(token));

    if(!emailVerificationToken){
        throw new AppError('Invalid or expired email verification code.', StatusCodes.UNAUTHORIZED);
    }

    if(emailVerificationToken.expiresAt < new Date()){
        await emailVerificationTokenRepository.deleteByToken(emailVerificationToken.token);
        throw new AppError('Invalid or expired email verification code.', StatusCodes.UNAUTHORIZED);
    }

    await prisma.$transaction(async (tx) => {
        await userRepository.updateById(userId, { emailVerifiedAt: new Date() }, tx);
        await emailVerificationTokenRepository.deleteByToken(emailVerificationToken.token, tx);
    });
}

export const resendEmailVerificationToken = async (userId) => {
    const user = await userRepository.findById(userId);

    if(user.emailVerifiedAt){
        throw new AppError('Email already verified.', StatusCodes.UNAUTHORIZED);
    }

    const existingToken = await emailVerificationTokenRepository.findByUserId(userId);
    if(existingToken){
        await emailVerificationTokenRepository.deleteByToken(existingToken.token);
    }

    await generateAndSendEmailToken(user);
}

export const refreshAuthToken = async (token) => {
    const existingToken = await refreshTokenRepository.fetchByToken(sha256(token));

    if (!existingToken) {
        throw new AppError('Invalid refresh token.', StatusCodes.UNAUTHORIZED);
    }

    if (existingToken.expiresAt < new Date()) {
        await refreshTokenRepository.deleteByToken(existingToken.token);
        throw new AppError('Invalid refresh token.', StatusCodes.UNAUTHORIZED);
    }

    const user = await userRepository.findById(existingToken.userId);

    if (!user) {
        await refreshTokenRepository.deleteByToken(existingToken.token);
        throw new AppError('Invalid refresh token.', StatusCodes.UNAUTHORIZED);
    }

    await refreshTokenRepository.deleteByToken(existingToken.token);

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user, prisma);

    return { accessToken, refreshToken }; 
}

async function generateAndSendEmailToken(user) {
    const emailToken = crypto.randomInt(100000, 999999).toString();
    await emailVerificationTokenRepository.create({
        userId: user.id,
        token: sha256(emailToken),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
    });
    emailQueue.add(
        'verify-email',
        {
            to: user.email,
            subject: 'Email Verification',
            html: `<p>Your verification code is: <strong>${emailToken}</strong></p><p>Expires in 30 minutes.</p>`,
        },
        {
            delay: 3000,
            attempts: 3,
        }
    );
}

async function generateAccessAndRefreshTokens(user, tx) {
    const accessToken = jwtService.generateAccessToken(user);
    const refreshToken = jwtService.generateRefreshToken(user);

    await refreshTokenRepository.create({data:{
        userId: user.id,
        token: sha256(refreshToken),
        expiresAt: new Date(Date.now() + ms(jwtConfig.refreshToken.expiresIn))
    }}, tx);
    return { accessToken, refreshToken };
}