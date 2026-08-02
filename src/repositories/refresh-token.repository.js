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

export const fetchByUserIdAndToken = (userId, token) => {
    return prisma.refreshToken.findFirst({
        where: {
            userId,
            revokedAt: null,
            expiresAt: {
                gte: new Date(),
            },
            token,
        }
    })
}

export const fetchByToken = (token) => {
    return prisma.refreshToken.findUnique({
        where: {
            token
        }
    })
}

export const deleteByToken = (token) => {
    return prisma.refreshToken.delete({
        where: {
            token
        }
    })
}

export const revokeByUserId = (userId) => {
    return prisma.refreshToken.updateMany({
        where: {
            userId,
            revokedAt: null,
        },
        data: {
            revokedAt: new Date(),
        },
    });
}

export const deleteByUserId = (userId, db = prisma) => {
    return db.refreshToken.deleteMany({
        where: {
            userId
        }
    })
}
