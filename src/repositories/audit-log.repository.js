import prisma from '../prisma/db.js';


export const create = (data) => {
    return prisma.auditLog.create({
        data
    });
}

export const findByUserId = (userId) => {
    return prisma.auditLog.findMany({
        where: {
            userId
        }
    });
}

export const findByAction = (action) => {
    return prisma.auditLog.findMany({
        where: {
            action
        }
    });
}

export const findByDateRange = (startDate, endDate) => {
    return prisma.auditLog.findMany({
        where: {
            createdAt: {
                gte: startDate,
                lte: endDate
            }
        }
    });
}
    