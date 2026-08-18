import "server-only";

/**
 * Interfaz de notificaciones desacoplada.
 *
 * En desarrollo NOTIFICATION_PROVIDER="log" imprime el contenido en consola
 * (nunca envía correos reales). Para producción se configura "smtp" y las
 * variables SMTP_*. La misma interfaz se ampliará a WhatsApp/SMS (docs/ARCHITECTURE.md).
 */

export interface NotificationProvider {
  sendEmail(input: { to: string; subject: string; html: string }): Promise<void>;
}

class LogProvider implements NotificationProvider {
  async sendEmail({ to, subject, html }: { to: string; subject: string; html: string }): Promise<void> {
    console.log(
      `[notifications:log] 📧 Para: ${to}\n  Asunto: ${subject}\n  Contenido: ${html.replace(/<[^>]+>/g, " ").slice(0, 300)}`,
    );
  }
}

class SmtpProvider implements NotificationProvider {
  async sendEmail(input: { to: string; subject: string; html: string }): Promise<void> {
    const nodemailer = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: Number(process.env.SMTP_PORT ?? 587) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
      to: input.to,
      subject: input.subject,
      html: input.html,
    });
  }
}

function getProvider(): NotificationProvider {
  const provider = process.env.NOTIFICATION_PROVIDER ?? "log";
  if (provider === "smtp") return new SmtpProvider();
  return new LogProvider();
}

export async function sendEmail(input: { to: string; subject: string; html: string }): Promise<void> {
  await getProvider().sendEmail(input);
}

export function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}
