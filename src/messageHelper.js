import { downloadContentFromMessage, getContentType, jidNormalizedUser } from '@whiskeysockets/baileys';
import { config } from './config.js';

/**
 * Unwrap ephemeral / viewOnce / documentWithCaption wrapper messages.
 */
export function unwrapMessage(message) {
  let msg = message;
  let depth = 0;
  while (msg && depth < 5) {
    depth += 1;
    if (msg.ephemeralMessage?.message) {
      msg = msg.ephemeralMessage.message;
      continue;
    }
    if (msg.viewOnceMessage?.message) {
      msg = msg.viewOnceMessage.message;
      continue;
    }
    if (msg.viewOnceMessageV2?.message) {
      msg = msg.viewOnceMessageV2.message;
      continue;
    }
    if (msg.viewOnceMessageV2Extension?.message) {
      msg = msg.viewOnceMessageV2Extension.message;
      continue;
    }
    if (msg.documentWithCaptionMessage?.message) {
      msg = msg.documentWithCaptionMessage.message;
      continue;
    }
    if (msg.editedMessage?.message?.protocolMessage?.editedMessage) {
      msg = msg.editedMessage.message.protocolMessage.editedMessage;
      continue;
    }
    if (msg.deviceSentMessage?.message) {
      msg = msg.deviceSentMessage.message;
      continue;
    }
    break;
  }
  return msg || null;
}

/**
 * Extract readable text from any WhatsApp message object.
 */
export function getMessageText(message) {
  const msg = unwrapMessage(message);
  if (!msg) return '';
  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    msg.documentMessage?.caption ||
    msg.buttonsResponseMessage?.selectedDisplayText ||
    msg.listResponseMessage?.title ||
    ''
  ).trim();
}

/**
 * Get quoted message context info (works across wrapper types).
 */
export function getContextInfo(message) {
  const msg = unwrapMessage(message);
  if (!msg) return null;
  const type = getContentType(msg);
  if (!type) return null;
  return msg[type]?.contextInfo || null;
}

/**
 * Return the quoted message raw object and unwrapped object + key metadata.
 */
export function getQuoted(msg) {
  const contextInfo = getContextInfo(msg.message);
  const rawQuoted = contextInfo?.quotedMessage;
  if (!rawQuoted) return null;
  const unwrapped = unwrapMessage(rawQuoted);
  if (!unwrapped) return null;
  return {
    raw: rawQuoted,
    message: unwrapped,
    type: getContentType(unwrapped),
    participant: contextInfo.participant || null,
    stanzaId: contextInfo.stanzaId || null,
    text: getMessageText(unwrapped),
    isViewOnce: isViewOnceMessage(rawQuoted),
  };
}

/**
 * Detect whether a raw message (before unwrapping) is view-once media.
 * Handles both wrapper types and WhatsApp's newer direct `viewOnce: true` flag.
 */
export function isViewOnceMessage(rawMessage) {
  if (!rawMessage) return false;
  if (
    rawMessage.viewOnceMessage?.message ||
    rawMessage.viewOnceMessageV2?.message ||
    rawMessage.viewOnceMessageV2Extension?.message
  ) {
    return true;
  }
  const inner = rawMessage.ephemeralMessage?.message || rawMessage;
  if (
    inner.viewOnceMessage?.message ||
    inner.viewOnceMessageV2?.message ||
    inner.viewOnceMessageV2Extension?.message
  ) {
    return true;
  }
  return Boolean(
    inner.imageMessage?.viewOnce ||
    inner.videoMessage?.viewOnce ||
    inner.audioMessage?.viewOnce
  );
}

/**
 * Extract phone digits from a JID.
 */
export function jidToPhone(jid) {
  if (!jid) return '';
  const normalized = jidNormalizedUser(jid);
  return normalized.split('@')[0].split(':')[0].replace(/[^\d]/g, '');
}

/**
 * Get normalized sender JID (supports groups, DMs, and self messages).
 */
export function getSenderJid(msg) {
  const remoteJid = msg.key.remoteJid || '';
  if (remoteJid.endsWith('@g.us')) {
    return jidNormalizedUser(msg.key.participant || msg.participant || '');
  }
  return jidNormalizedUser(remoteJid);
}

/**
 * Check if sender is a bot owner (or the connected account itself).
 */
export function isOwner(msg, sock) {
  if (msg.key.fromMe) return true;
  const senderJid = getSenderJid(msg);
  const senderPhone = jidToPhone(senderJid);
  const altPhone = jidToPhone(msg.key.participantAlt || msg.key.remoteJidAlt || '');
  const botPhone = jidToPhone(sock?.user?.id || '');

  if (senderPhone && botPhone && senderPhone === botPhone) return true;
  if (altPhone && botPhone && altPhone === botPhone) return true;

  return config.ownerNumbers.some((owner) => owner === senderPhone || owner === altPhone);
}

/**
 * Download media message into a Buffer using Baileys streaming helper.
 */
export async function downloadMediaBuffer(mediaMessage, type) {
  const stream = await downloadContentFromMessage(mediaMessage, type);
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * Format uptime milliseconds into readable Arabic duration.
 */
export function formatUptime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts = [];
  if (days > 0) parts.push(`${days} يوم`);
  if (hours > 0) parts.push(`${hours} ساعة`);
  if (minutes > 0) parts.push(`${minutes} دقيقة`);
  parts.push(`${seconds} ثانية`);
  return parts.join(' و ');
}

/**
 * Check if a JID is a group admin.
 */
export async function getGroupAdminStatus(sock, groupJid, senderJid) {
  const metadata = await sock.groupMetadata(groupJid);
  const senderNorm = jidNormalizedUser(senderJid);
  const senderPhone = jidToPhone(senderNorm);
  const botNorm = jidNormalizedUser(sock.user?.id || '');
  const botPhone = jidToPhone(botNorm);

  let isSenderAdmin = false;
  let isBotAdmin = false;

  for (const p of metadata.participants) {
    const pNorm = jidNormalizedUser(p.id);
    const pPhone = jidToPhone(pNorm);
    const admin = p.admin === 'admin' || p.admin === 'superadmin';
    if (!admin) continue;
    if (pNorm === senderNorm || (senderPhone && pPhone === senderPhone)) {
      isSenderAdmin = true;
    }
    if (pNorm === botNorm || (botPhone && pPhone === botPhone)) {
      isBotAdmin = true;
    }
  }

  return { metadata, isSenderAdmin, isBotAdmin };
}
