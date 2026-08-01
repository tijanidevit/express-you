import nodemailer from 'nodemailer';
import mailConfig from '../../config/mail.js';

const transporter = nodemailer.createTransport({
    host: mailConfig.host,
    port: mailConfig.port,
    auth: {
        user: mailConfig.user,
        pass: mailConfig.pass,
    },
});


export const sendMail = async (options) => {
    const { to, subject, html } = options;

    await transporter.sendMail({
        from: mailConfig.from,
        to,
        subject,
        html,
    });
}