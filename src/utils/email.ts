import nodemailer from 'nodemailer';
import pug from 'pug';
import { convert } from 'html-to-text';
import { IUser } from '../schemas/users';

// Create a test account for development
const createTestAccount = async () => {
  return await nodemailer.createTestAccount();
};

// Create a transporter
const createTransporter = async () => {
  if (process.env.NODE_ENV === 'production') {
    return nodemailer.createTransport({
      service: 'SendGrid',
      auth: {
        user: process.env.SENDGRID_USERNAME,
        pass: process.env.SENDGRID_PASSWORD,
      },
    });
  }

  const testAccount = await createTestAccount();
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
};

// Email template
const emailTemplate = (template: string, data: any) => {
  const templatePath = `${__dirname}/../views/emails/${template}.pug`;
  const html = pug.renderFile(templatePath, data);
  return html;
};

// Send email
interface EmailOptions {
  email: string;
  subject: string;
  template: string;
  data?: any;
  message?: string;
}

export const sendEmail = async (options: EmailOptions) => {
  // 1) Create a transporter
  const transporter = await createTransporter();

  // 2) Define the email options
  const mailOptions = {
    from: `"${process.env.EMAIL_FROM_NAME}" <${process.env.EMAIL_FROM}>`,
    to: options.email,
    subject: options.subject,
    text: options.message || '',
    html: options.template ? emailTemplate(options.template, options.data) : undefined,
  };

  // 3) Actually send the email
  await transporter.sendMail(mailOptions);
};

// Send welcome email
export const sendWelcomeEmail = async (user: IUser) => {
  await sendEmail({
    email: user.email,
    subject: 'Welcome to Task Management System!',
    template: 'welcome',
    data: {
      name: user.name,
    },
  });
};

// Send password reset email
export const sendPasswordResetEmail = async (user: IUser, resetToken: string) => {
  const resetURL = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  
  await sendEmail({
    email: user.email,
    subject: 'Your password reset token (valid for 10 minutes)',
    template: 'passwordReset',
    data: {
      name: user.name,
      resetURL,
    },
  });
};
