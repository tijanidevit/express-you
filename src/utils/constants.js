export const UserRoles = Object.freeze({
    CUSTOMER: "CUSTOMER",
    PROVIDER: "PROVIDER",
    COURIER: "COURIER",
    ADMIN: "ADMIN",
});

export const UserRoleValues = Object.values(UserRoles);

export const TaskStatus = Object.freeze({
    CREATED: "CREATED",
    PAYMENT_CONFIRMED: "PAYMENT_CONFIRMED",
    WAITING_FOR_DISPATCH: "WAITING_FOR_DISPATCH",
    MATCHING: "MATCHING",
    ASSIGNED: "ASSIGNED",
    ACCEPTED: "ACCEPTED",
    ARRIVED_AT_PICKUP: "ARRIVED_AT_PICKUP",
    READY_FOR_PICKUP: "READY_FOR_PICKUP",
    PICKED_UP: "PICKED_UP",
    IN_TRANSIT: "IN_TRANSIT",
    DELIVERED: "DELIVERED",
    COMPLETED: "COMPLETED",
    CANCELLED: "CANCELLED",
    REJECTED: "REJECTED",
    EXPIRED: "EXPIRED",
    FAILED: "FAILED",
});

export const TaskStatusValues = Object.values(TaskStatus);
    
