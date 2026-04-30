import nodemailer from "nodemailer";

export interface EmailPayload {
  to: string;
  subject: string;
  body: string;
}

export class EmailService {
  private readonly transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  async sendEmail(payload: EmailPayload): Promise<{ messageId: string }> {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error("SMTP credentials are missing.");
    }

    const info = await this.transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: payload.to,
      subject: payload.subject,
      text: payload.body
    });

    return { messageId: info.messageId };
  }

  async sendMany(payloads: Array<EmailPayload & { creatorHandle: string }>): Promise<Array<{ creatorHandle: string; email: string; status: "sent" | "failed"; error?: string }>> {
    const results: Array<{ creatorHandle: string; email: string; status: "sent" | "failed"; error?: string }> = [];

    for (const payload of payloads) {
      try {
        await this.sendEmail(payload);
        results.push({ creatorHandle: payload.creatorHandle, email: payload.to, status: "sent" });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to send";
        results.push({ creatorHandle: payload.creatorHandle, email: payload.to, status: "failed", error: message });
      }
    }

    return results;
  }
}
