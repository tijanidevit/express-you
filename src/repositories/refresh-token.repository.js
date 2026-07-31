import prisma from "../prisma/client";

export const create = (data, db = prisma) => {
    return db.refreshToken.create(data);
}

export const fetchByUserId = (userId) => {
    return prisma.refreshToken.findUnique({
        where: {
            userId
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