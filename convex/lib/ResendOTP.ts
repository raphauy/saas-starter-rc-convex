import { Email } from "@convex-dev/auth/providers/Email";
import { alphabet, generateRandomString } from "oslo/crypto";
import { Resend as ResendAPI } from "resend";
import { render } from "@react-email/render";
import OtpEmail from "../../src/components/emails/otp-email";

export const ResendOTP = Email({
  id: "resend-otp",
  apiKey: process.env.RESEND_API_KEY,
  maxAge: 60 * 10, // 10 minutes
  async generateVerificationToken() {
    return generateRandomString(6, alphabet("0-9"));
  },
  async sendVerificationRequest({ identifier: email, provider, token }) {
    const resend = new ResendAPI(provider.apiKey);
    const appName = process.env.APP_NAME ?? "SaaS App";
    const fromEmail = process.env.EMAIL_FROM ?? "noreply@example.com";

    const html = await render(
      OtpEmail({
        otp: token,
        appName,
      })
    );

    const { error } = await resend.emails.send({
      from: `${appName} <${fromEmail}>`,
      to: [email],
      subject: `Tu código de verificación de ${appName}`,
      html,
      text: `Tu código de verificación es: ${token}\n\nEste código expira en 10 minutos.`,
    });

    if (error) {
      throw new Error(JSON.stringify(error));
    }
  },
});
