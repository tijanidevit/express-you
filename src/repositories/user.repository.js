import prisma from "../prisma/client.js";

export const create = async (data, db = prisma) => {
    return await db.user.create({
        data,
        select: {
            id: true,
            email: true,
            name: true,
            role: true,
        }
    })
}

export const findByEmail = async (email) => {
    return await prisma.user.findUnique({
        where: { email: email }
    })
}

export async function findAuthUserByEmail(email) {
    return prisma.user.findUnique({
        where: {
            email,
        },
        select: {
            id: true,
            email: true,
            password: true,
        },
    });
}

export const updateById = async (id, data, db = prisma) => {
    return await db.user.update({
        where: { id: id },
        data: data
    })
}

export async function findById(id) {
    return await prisma.user.findUnique({
        where: {
            id: id,
        },
        select: {
            id: true,
            email: true,
            name: true,
            role: true,
            emailVerifiedAt: true,
            suspendedAt: true,
        },
    });
}
    