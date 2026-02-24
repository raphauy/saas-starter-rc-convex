"use node";

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { internal } from "./_generated/api";
import SuperadminInvitationEmail from "../src/components/emails/superadmin-invitation-email";
import ClientUserInvitationEmail from "../src/components/emails/client-user-invitation-email";

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY no configurada");
  }
  return new Resend(apiKey);
}

function getFromEmail(): string {
  const appName = process.env.APP_NAME ?? "SaaS App";
  const email = process.env.EMAIL_FROM ?? "noreply@example.com";
  return `${appName} <${email}>`;
}

function getBaseUrl(): string {
  return process.env.SITE_URL ?? "http://localhost:3000";
}

export const sendSuperadminInvitationEmail = internalAction({
  args: {
    to: v.string(),
    inviterName: v.string(),
    token: v.string(),
    expiresInDays: v.float64(),
  },
  handler: async (_ctx, args) => {
    const acceptUrl = `${getBaseUrl()}/invite/${args.token}`;
    const appName = process.env.APP_NAME ?? "SaaS App";

    try {
      const resend = getResendClient();

      const html = await render(
        SuperadminInvitationEmail({
          invitedUserEmail: args.to,
          inviterName: args.inviterName,
          acceptUrl,
          appName,
          expiresInDays: args.expiresInDays,
        })
      );

      const text = [
        `${args.inviterName} te ha invitado a ser Superadmin en ${appName}.`,
        "",
        `Aceptar la invitación: ${acceptUrl}`,
        "",
        `Esta invitación expira en ${args.expiresInDays} días.`,
      ].join("\n");

      const result = await resend.emails.send({
        from: getFromEmail(),
        to: args.to,
        subject: `Has sido invitado como Superadmin en ${appName}`,
        html,
        text,
      });

      if (result.error) {
        console.error("Error al enviar correo de invitación superadmin:", result.error);
      }
    } catch (error) {
      console.error("Error al enviar correo de invitación superadmin:", error);
    }
  },
});

export const sendClientUserInvitationEmail = internalAction({
  args: {
    to: v.string(),
    inviterName: v.string(),
    clientName: v.string(),
    clientImage: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("operator")),
    token: v.string(),
    expiresInDays: v.float64(),
  },
  handler: async (_ctx, args) => {
    const acceptUrl = `${getBaseUrl()}/invite/client/${args.token}`;
    const appName = process.env.APP_NAME ?? "SaaS App";
    const roleLabel = args.role === "admin" ? "Administrador" : "Operador";

    try {
      const resend = getResendClient();

      const html = await render(
        ClientUserInvitationEmail({
          invitedUserEmail: args.to,
          inviterName: args.inviterName,
          clientName: args.clientName,
          clientImage: args.clientImage ?? null,
          role: roleLabel,
          acceptUrl,
          appName,
          expiresInDays: args.expiresInDays,
        })
      );

      const text = [
        `${args.inviterName} te ha invitado a unirte a ${args.clientName} como ${roleLabel} en ${appName}.`,
        "",
        `Aceptar la invitación: ${acceptUrl}`,
        "",
        `Esta invitación expira en ${args.expiresInDays} días.`,
      ].join("\n");

      const result = await resend.emails.send({
        from: getFromEmail(),
        to: args.to,
        subject: `Has sido invitado a ${args.clientName} en ${appName}`,
        html,
        text,
      });

      if (result.error) {
        console.error("Error al enviar correo de invitación de cliente:", result.error);
      }
    } catch (error) {
      console.error("Error al enviar correo de invitación de cliente:", error);
    }
  },
});

export const sendWhatsappDisconnectionEmail = internalAction({
  args: {
    clientName: v.string(),
    instanceName: v.string(),
    instanceDisplayName: v.string(),
    phoneNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const superadmins = await ctx.runQuery(
      internal.emailHelpers.getSuperadminEmails,
      {}
    );

    if (superadmins.length === 0) {
      console.warn("No hay superadmins activos para notificar desconexión WhatsApp");
      return;
    }

    try {
      const resend = getResendClient();
      const result = await resend.emails.send({
        from: getFromEmail(),
        to: superadmins,
        subject: `[Alerta] WhatsApp desconectado: ${args.instanceDisplayName} - ${args.clientName}`,
        text: [
          `La instancia de WhatsApp "${args.instanceDisplayName}" (${args.instanceName}) del cliente "${args.clientName}" se ha desconectado.`,
          "",
          `Teléfono: ${args.phoneNumber ?? "N/D"}`,
          `Fecha: ${new Date().toISOString()}`,
        ].join("\n"),
      });

      if (result.error) {
        console.error("Error al enviar correo de desconexión WhatsApp:", result.error);
      }
    } catch (error) {
      console.error("Error al enviar correo de desconexión WhatsApp:", error);
    }
  },
});

export const sendWhatsappConnectionEmail = internalAction({
  args: {
    clientName: v.string(),
    instanceName: v.string(),
    instanceDisplayName: v.string(),
    phoneNumber: v.optional(v.string()),
    profileName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const superadmins = await ctx.runQuery(
      internal.emailHelpers.getSuperadminEmails,
      {}
    );

    if (superadmins.length === 0) {
      console.warn("No hay superadmins activos para notificar conexión WhatsApp");
      return;
    }

    try {
      const resend = getResendClient();
      const result = await resend.emails.send({
        from: getFromEmail(),
        to: superadmins,
        subject: `WhatsApp conectado: ${args.instanceDisplayName} - ${args.clientName}`,
        text: [
          `La instancia de WhatsApp "${args.instanceDisplayName}" (${args.instanceName}) del cliente "${args.clientName}" se ha conectado.`,
          "",
          `Teléfono: ${args.phoneNumber ?? "N/D"}`,
          `Perfil: ${args.profileName ?? "N/D"}`,
          `Fecha: ${new Date().toISOString()}`,
        ].join("\n"),
      });

      if (result.error) {
        console.error("Error al enviar correo de conexión WhatsApp:", result.error);
      }
    } catch (error) {
      console.error("Error al enviar correo de conexión WhatsApp:", error);
    }
  },
});
