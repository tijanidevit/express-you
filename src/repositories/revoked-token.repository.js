import prisma from "../prisma/client.js";

export const create = ({ token, expiresAt }) => {
    return prisma.revokedToken.create({
        data: { token, expiresAt },
    });
};

export const existsByToken = (token) => {
    return prisma.revokedToken.findUnique({
        where: { token },
    });
};

/** Housekeeping — call from a scheduled job to keep the table small. */
export const deleteExpired = () => {
    return prisma.revokedToken.deleteMany({
        where: {
            expiresAt: { lt: new Date() },
        },
    });
};
