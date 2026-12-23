import { downloadMediaBuffer, isViewOnceMessage, unwrapMessage } from './messageHelper.js';

const MAX_MESSAGES = 500;
const MAX_VIEW_ONCE_ITEMS = 25;
const MAX_VIEW_ONCE_BYTES = 15 * 1024 * 1024; // 15 MB cap per cached view-once item

// id -> raw message object (keeps full url / directPath / mediaKey before WhatsApp strips them on reply)
const messageCache = new Map();

// id -> { type: 'image'|'video'|'audio', buffer: Buffer, caption: string, mimetype: string, ptt: boolean }
const viewOnceCache = new Map();

function trimMap(map, limit) {
  while (map.size > limit) {
    const oldestKey = map.keys().next().value;
    map.delete(oldestKey);
  }
}

/**
 * Cache an incoming WhatsApp message so `.عرض` can retrieve the original
 * unstripped media metadata (and pre-downloaded buffer for view-once messages).
 */
export async function cacheIncomingMessage(msg) {
  const id = msg?.key?.id;
  if (!id || !msg?.message) return;

  messageCache.set(id, msg.message);
  trimMap(messageCache, MAX_MESSAGES);

  // For view-once media, pre-download immediately so `.عرض` works instantaneously
  // even after WhatsApp strips url/directPath/mediaKey from quotedMessage replies.
  if (!isViewOnceMessage(msg.message)) return;
  if (viewOnceCache.has(id)) return;

  const inner = unwrapMessage(msg.message);
  if (!inner) return;

  const mediaSpec = inner.imageMessage
    ? { type: 'image', media: inner.imageMessage, caption: inner.imageMessage.caption || '', mimetype: inner.imageMessage.mimetype || 'image/jpeg', ptt: false }
    : inner.videoMessage
      ? { type: 'video', media: inner.videoMessage, caption: inner.videoMessage.caption || '', mimetype: inner.videoMessage.mimetype || 'video/mp4', ptt: false }
      : inner.audioMessage
        ? { type: 'audio', media: inner.audioMessage, caption: '', mimetype: inner.audioMessage.mimetype || 'audio/ogg; codecs=opus', ptt: Boolean(inner.audioMessage.ptt) }
        : null;

  if (!mediaSpec) return;

  const fileLen = Number(mediaSpec.media.fileLength?.low ?? mediaSpec.media.fileLength ?? 0);
  if (fileLen > MAX_VIEW_ONCE_BYTES) return;
  if (!mediaSpec.media.url && !mediaSpec.media.directPath) return;

  try {
    const buffer = await downloadMediaBuffer(mediaSpec.media, mediaSpec.type);
    if (buffer?.length && buffer.length <= MAX_VIEW_ONCE_BYTES) {
      viewOnceCache.set(id, {
        type: mediaSpec.type,
        buffer,
        caption: mediaSpec.caption,
        mimetype: mediaSpec.mimetype,
        ptt: mediaSpec.ptt,
      });
      trimMap(viewOnceCache, MAX_VIEW_ONCE_ITEMS);
    }
  } catch {
    // Fallback will still try messageCache when `.عرض` is invoked
  }
}

export function getCachedMessage(stanzaId) {
  if (!stanzaId) return null;
  return messageCache.get(stanzaId) || null;
}

export function getCachedViewOnce(stanzaId) {
  if (!stanzaId) return null;
  return viewOnceCache.get(stanzaId) || null;
}
