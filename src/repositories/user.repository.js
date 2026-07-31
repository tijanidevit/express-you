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

export const update = async (email, data) => {
    return await prisma.user.update({
        where: { email: email },
        data: data
    })
}

export async function findById(id) {
    return await prisma.user.findUnique({
        where: {
            id: id,
        },
    });
}
    