import prisma from "../prisma/client";

export const create = (data, db = prisma) => {
    return db.refreshToken.create(data);
}

export const fetchByUserId = (userId) => {
    return prisma.refreshToken.findMany({
        where: {
            userId,
            revokedAt: null,
            expiresAt: {
                gte: new Date(),
            },
        },
        orderBy: {
            createdAt: 'desc',
        },
    })
}

export const fetchByToken = (token) => {
    return prisma.refreshToken.findUnique({
        where: {
            token
        }
    })
}