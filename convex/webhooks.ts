"use node";

import { v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import { internal, api } from "./_generated/api";

// =====================
// TIPOS
// =====================

interface ConnectionUpdateData {
  state?: string;
  statusReason?: number;
}

interface MessageData {
  key: {
    remoteJid: string;
    fromMe: boolean;
    id: string;
  };
  pushName?: string;
  message?: {
    conversation?: string;
    extendedTextMessage?: { text?: string };
    imageMessage?: { caption?: string; mimetype?: string };
    videoMessage?: { caption?: string; mimetype?: string };
    audioMessage?: { mimetype?: string; seconds?: number };
    documentMessage?: { fileName?: string; mimetype?: string };
    stickerMessage?: unknown;
    contactMessage?: { displayName?: string };
    locationMessage?: {
      degreesLatitude?: number;
      degreesLongitude?: number;
    };
    reactionMessage?: { text?: string };
  };
  messageType?: string;
  messageTimestamp?: number;
}

type MessagePartType = "TEXT" | "IMAGE" | "AUDIO" | "VIDEO" | "DOCUMENT";

// =====================
// PHONE NORMALIZATION
// =====================

function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (!cleaned.startsWith("+")) {
    return `+${cleaned}`;
  }
  return cleaned;
}

function extractPhoneFromJid(jid: string): string {
  return jid.split("@")[0];
}

// =====================
// MESSAGE CONTENT EXTRACTION
// =====================

function extractMessageContent(message: MessageData["message"]): string {
  if (!message) return "(sin contenido)";
  if (message.conversation) return message.conversation;
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
  if (message.imageMessage)
    return message.imageMessage.caption
      ? `[Imagen] ${message.imageMessage.caption}`
      : "[Imagen]";
  if (message.videoMessage)
    return message.videoMessage.caption
      ? `[Video] ${message.videoMessage.caption}`
      : "[Video]";
  if (message.audioMessage) return `[Audio ${message.audioMessage.seconds || 0}s]`;
  if (message.documentMessage) return `[Documento] ${message.documentMessage.fileName || "archivo"}`;
  if (message.stickerMessage) return "[Sticker]";
  if (message.contactMessage)
    return `[Contacto] ${message.contactMessage.displayName || "sin nombre"}`;
  if (message.locationMessage)
    return `[Ubicación] ${message.locationMessage.degreesLatitude}, ${message.locationMessage.degreesLongitude}`;
  if (message.reactionMessage) return `[Reacción] ${message.reactionMessage.text || ""}`;
  return "(tipo no soportado)";
}

// =====================
// MESSAGE PARTS PROCESSING
// =====================

function extractMessageParts(
  data: MessageData
): Array<{
  type: MessagePartType;
  content: Record<string, unknown>;
  order: number;
  mimeType?: string;
  fileName?: string;
}> {
  const message = data.message;
  const parts: Array<{
    type: MessagePartType;
    content: Record<string, unknown>;
    order: number;
    mimeType?: string;
    fileName?: string;
  }> = [];

  if (!message) return parts;

  if (message.conversation) {
    parts.push({ type: "TEXT", content: { text: message.conversation }, order: 0 });
  }
  if (message.extendedTextMessage?.text) {
    parts.push({
      type: "TEXT",
      content: { text: message.extendedTextMessage.text },
      order: 0,
    });
  }
  if (message.imageMessage) {
    parts.push({
      type: "IMAGE",
      content: { caption: message.imageMessage.caption },
      order: 0,
      mimeType: message.imageMessage.mimetype || "image/jpeg",
    });
  }
  if (message.videoMessage) {
    parts.push({
      type: "VIDEO",
      content: { caption: message.videoMessage.caption },
      order: 0,
      mimeType: message.videoMessage.mimetype || "video/mp4",
    });
  }
  if (message.audioMessage) {
    parts.push({
      type: "AUDIO",
      content: { duration: message.audioMessage.seconds },
      order: 0,
      mimeType: message.audioMessage.mimetype || "audio/ogg",
    });
  }
  if (message.documentMessage) {
    parts.push({
      type: "DOCUMENT",
      content: {},
      order: 0,
      mimeType: message.documentMessage.mimetype || "application/octet-stream",
      fileName: message.documentMessage.fileName,
    });
  }
  if (message.stickerMessage) {
    parts.push({
      type: "IMAGE",
      content: {},
      order: 0,
      mimeType: "image/webp",
    });
  }
  if (message.contactMessage) {
    parts.push({
      type: "TEXT",
      content: {
        text: `[Contacto compartido] ${message.contactMessage.displayName || "Sin nombre"}`,
      },
      order: 0,
    });
  }
  if (message.locationMessage) {
    const lat = message.locationMessage.degreesLatitude || 0;
    const lng = message.locationMessage.degreesLongitude || 0;
    parts.push({
      type: "TEXT",
      content: { text: `[Ubicación] https://www.google.com/maps?q=${lat},${lng}` },
      order: 0,
    });
  }

  return parts;
}

// =====================
// PUBLIC ACTIONS (called from Next.js API route)
// =====================

export const processWebhookEvent = action({
  args: {
    instanceName: v.string(),
    event: v.string(),
    data: v.any(),
  },
  handler: async (ctx, { instanceName, event, data }) => {
    // Get instance with relations
    const instance = await ctx.runQuery(
      api.whatsappInstances.getByInstanceName,
      { instanceName }
    );

    if (!instance) {
      console.log(`Instance not found: ${instanceName}`);
      return;
    }

    switch (event) {
      case "connection.update":
        await handleConnectionUpdate(ctx, instance, data as ConnectionUpdateData);
        break;
      case "messages.upsert":
        await handleMessageUpsert(ctx, instance, data as MessageData);
        break;
      case "messages.update":
        console.log(`MESSAGE UPDATE for ${instanceName}:`, JSON.stringify(data));
        break;
      case "qrcode.updated":
        console.log(`QR CODE UPDATED for ${instanceName}`);
        break;
      default:
        console.log(`Unhandled event ${event} for ${instanceName}`);
    }
  },
});

// =====================
// INTERNAL HANDLERS
// =====================

async function handleConnectionUpdate(
  ctx: { runMutation: any; runQuery: any; runAction: any },
  instance: any,
  data: ConnectionUpdateData
) {
  const state = data.state;
  console.log(`Connection update for ${instance.instanceName}: ${state}`);

  if (state === "open") {
    // TODO: Update profile info from Evolution API
    console.log(`Instance ${instance.instanceName} connected`);
  }

  if (state === "close") {
    // Clear profile info
    await ctx.runMutation(api.whatsappInstances.update, {
      instanceId: instance._id,
      phoneNumber: "",
      profileName: "",
      profilePictureUrl: "",
    });
    console.log(`Instance ${instance.instanceName} disconnected`);
  }
}

async function handleMessageUpsert(
  ctx: { runMutation: any; runQuery: any; runAction: any },
  instance: any,
  data: MessageData
) {
  const rawPhone = extractPhoneFromJid(data.key.remoteJid);
  const phone = normalizePhone(rawPhone);
  const contentPreview = extractMessageContent(data.message);

  console.log(
    `MESSAGE: ${instance.instanceName} | ${phone} | fromMe:${data.key.fromMe} | ${contentPreview}`
  );

  // Check for duplicate
  const existing = await ctx.runQuery(api.messages.getByEvolutionMessageId, {
    evolutionMessageId: data.key.id,
  });
  if (existing) {
    console.log("Mensaje ya procesado:", data.key.id);
    return;
  }

  // Get or create contact
  const contact = await ctx.runMutation(api.contacts.getOrCreateByPhone, {
    clientId: instance.clientId,
    phone,
    firstName: data.key.fromMe
      ? phone
      : data.pushName?.trim().split(/\s+/)[0] || "Contacto WhatsApp",
    lastName: data.key.fromMe
      ? undefined
      : (data.pushName?.trim().split(/\s+/).slice(1).join(" ") || undefined),
  });

  // Process message parts
  const parts = extractMessageParts(data);
  if (parts.length === 0) {
    console.log(`Tipo de mensaje no soportado`);
    return;
  }

  // Get or create conversation
  const conversation = await ctx.runMutation(api.conversations.getOrCreate, {
    clientId: instance.clientId,
    contactId: contact._id,
    whatsappInstanceId: instance._id,
  });

  // Create message with parts
  const timestamp = data.messageTimestamp
    ? data.messageTimestamp * 1000
    : Date.now();

  await ctx.runMutation(api.messages.createFromWebhook, {
    conversationId: conversation._id,
    role: data.key.fromMe ? "assistant" : "user",
    type: data.key.fromMe ? "EXTERNAL" : "INBOUND",
    evolutionMessageId: data.key.id,
    parts: parts.map((p) => ({
      type: p.type,
      content: p.content,
      order: p.order,
      mimeType: p.mimeType,
      fileName: p.fileName,
    })),
    metadata: data.key.fromMe ? {} : { pushName: data.pushName },
    clientId: instance.clientId,
  });

  console.log(`Mensaje ${data.key.fromMe ? "externo" : "entrante"} guardado`);
}
