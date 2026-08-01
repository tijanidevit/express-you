import { Worker } from "bullmq";
import { redisConnection } from "../lib/redis.js";
import { sendMail } from "../services/mail/mail.service.js";

export const emailWorker = new Worker(
    'email',
    async job => {
        try {
            const { to, subject, html } = job.data;
            console.log('Sending email to', to);
            await sendMail({ to, subject, html });
        } catch (err) {
            console.error('Email job failed:', err.message);
            throw err;
        }
    }, 
    { connection: redisConnection }
);