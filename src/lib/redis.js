import IORedis from 'ioredis';
import queueConfig from '../config/queue.js';

export const redisConnection = new IORedis({
    host: queueConfig.redis.host,
    port: queueConfig.redis.port,
    password: queueConfig.redis.password,
    maxRetriesPerRequest: null,
});