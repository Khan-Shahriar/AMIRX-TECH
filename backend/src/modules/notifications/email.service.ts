import { Injectable, Logger } from '@nestjs/common';
import { loadEnv } from '../../config/env';

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly env = loadEnv();

  async send(input: SendEmailInput): Promise<{ delivered: boolean; mode: string }> {
    if (!this.env.EMAIL_API_KEY) {
      if (this.env.NODE_ENV === 'production') {
        throw new Error('EMAIL_API_KEY is required in production');
      }
      this.logger.warn(
        `[EMAIL SANDBOX] EMAIL_API_KEY not configured. Email to=${input.to} subject="${input.subject}" logged only.`
      );
      return { delivered: false, mode: 'sandbox-log' };
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.env.EMAIL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.env.EMAIL_FROM,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      this.logger.error(`Email delivery failed (${res.status}): ${body}`);
      throw new Error(`Email delivery failed with status ${res.status}`);
    }

    return { delivered: true, mode: 'resend' };
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verifyUrl = `${this.env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}`;
    await this.send({
      to: email,
      subject: 'Verify your AMRIX Tech email address',
      text: `Verify your AMRIX Tech account by visiting: ${verifyUrl}`,
      html: `<p>Welcome to AMRIX Tech.</p><p><a href="${verifyUrl}">Verify your email address</a></p>`,
    });
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${this.env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;
    await this.send({
      to: email,
      subject: 'Reset your AMRIX Tech password',
      text: `Reset your AMRIX Tech password by visiting: ${resetUrl}`,
      html: `<p>A password reset was requested for your AMRIX Tech account.</p><p><a href="${resetUrl}">Reset your password</a></p>`,
    });
  }
}
