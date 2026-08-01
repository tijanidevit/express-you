import crypto from 'node:crypto';

export const sha256 = (value) => {
    return crypto.hash('sha256', value, 'hex');
}