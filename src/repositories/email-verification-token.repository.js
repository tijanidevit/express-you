import prisma from "../prisma/client";

export const create = (data, db = prisma) => {
    return db.emailVerificationToken.create({
        data
    });
}

export const findByToken = (token) => {
    return prisma.emailVerificationToken.findUnique({
        where: {
            token
        }
    });
}

export const findByUserId = (userId) => {
    return prisma.emailVerificationToken.findUnique({
        where: {
            userId
        }
    });
}

export const deleteByToken = (token) => {
    return prisma.emailVerificationToken.delete({
        where: {
            token
        }
    });
}

export const deleteByUserId = (userId) => {
    return prisma.emailVerificationToken.deleteMany({
        where: {
            userId
        }
    });
}