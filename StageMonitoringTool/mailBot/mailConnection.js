// A4 Secrets management: the mail login comes from the environment, never from the code
import 'dotenv/config'; // load .env before MAIL_USER and MAIL_PASS are read
import nodemailer from 'nodemailer';

const missing = ['MAIL_USER', 'MAIL_PASS'].filter((name) => !process.env[name]?.trim());

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true, // TLS from the start of the connection
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

// Without a mail configuration every send fails with a clear error, it never "succeeds"
if (missing.length > 0) {
  const message = `E-mail is not configured. Set ${missing.join(' and ')} in .env.`;
  console.error(message);
  transporter.sendMail = async () => {
    const error = new Error(message);
    error.code = 'MAIL_NOT_CONFIGURED';
    throw error;
  };
}

export default transporter;
