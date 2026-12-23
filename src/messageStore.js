import { downloadMediaBuffer, isViewOnceMessage, unwrapMessage } from './messageHelper.js';

const MAX_MESSAGES = 500;
const MAX_VIEW_ONCE_ITEMS = 25;
const MAX_VIEW_ONCE_BYTES = 15 * 1024 * 1024; // 15 MB cap per cached view-once item

// id -> raw message object (keeps full url / directPath / mediaKey before WhatsApp strips them on reply)
const messageCache = new Map();

// id -> { type: 'image'|'video'|'audio', buffer: Buffer, caption: string, mimetype: string, ptt: boolean }
const viewOnceCache = new Map();

// id -> Promise while a view-once media download is currently in-flight
const pendingDownloads = new Map();

// id -> true when WhatsApp server explicitly withheld media via <unavailable type="view_once">
const serverBlockedViewOnce = new Set();

function trimMap(map, limit) {
  while (map.size > limit) {
    const oldestKey = map.keys().next().value;
    map.delete(oldestKey);
  }
}

function trimSet(set, limit) {
  while (set.size > limit) {
    const oldest = set.values().next().value;
    set.delete(oldest);
  }
}

/**
 * Cache an incoming WhatsApp message so `.عرض` can retrieve the original
 * unstripped media metadata (and pre-downloaded buffer for view-once messages).
 */
export async function cacheIncomingMessage(msg) {
  const id = msg?.key?.id;
  if (!id) return;

  // Detect WhatsApp server-side view-once block on linked/web devices:
  // Baileys sets `key.isViewOnce = true` when the stanza has `<unavailable type="view_once">`.
  if (msg.key?.isViewOnce && !msg.message) {
    serverBlockedViewOnce.add(id);
    trimSet(serverBlockedViewOnce, MAX_MESSAGES);
    console.log(`[VO] WhatsApp server blocked view-once media on linked device (id=${id}).`);
    return;
  }

  if (!msg.message) return;

  messageCache.set(id, msg.message);
  trimMap(messageCache, MAX_MESSAGES);

  const inner = unwrapMessage(msg.message);
  const flaggedVo = Boolean(msg.key?.isViewOnce) || isViewOnceMessage(msg.message);
  if (!flaggedVo || !inner) return;
  if (viewOnceCache.has(id) || pendingDownloads.has(id)) return;

  const mediaSpec = inner.imageMessage
    ? { type: 'image', media: inner.imageMessage, caption: inner.imageMessage.caption || '', mimetype: inner.imageMessage.mimetype || 'image/jpeg', ptt: false }
    : inner.videoMessage
      ? { type: 'video', media: inner.videoMessage, caption: inner.videoMessage.caption || '', mimetype: inner.videoMessage.mimetype || 'video/mp4', ptt: false }
      : inner.audioMessage
        ? { type: 'audio', media: inner.audioMessage, caption: '', mimetype: inner.audioMessage.mimetype || 'audio/ogg; codecs=opus', ptt: Boolean(inner.audioMessage.ptt) }
        : null;

  if (!mediaSpec) return;

  const hasSource = Boolean(mediaSpec.media.url || mediaSpec.media.directPath);
  if (!hasSource) {
    serverBlockedViewOnce.add(id);
    trimSet(serverBlockedViewOnce, MAX_MESSAGES);
    console.log(`[VO] View-once arrived without url/directPath (id=${id}, type=${mediaSpec.type}).`);
    return;
  }

  const fileLen = Number(mediaSpec.media.fileLength?.low ?? mediaSpec.media.fileLength ?? 0);
  if (fileLen > MAX_VIEW_ONCE_BYTES) return;

  const dlPromise = (async () => {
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
        console.log(`[VO] Cached view-once ${mediaSpec.type} (${buffer.length} bytes, id=${id}).`);
      }
    } catch (err) {
      console.warn(`[VO] Failed to cache view-once ${mediaSpec.type} (id=${id}):`, err.message);
    } finally {
      pendingDownloads.delete(id);
    }
  })();

  pendingDownloads.set(id, dlPromise);
  await dlPromise;
}

export function getCachedMessage(stanzaId) {
  if (!stanzaId) return null;
  return messageCache.get(stanzaId) || null;
}

export async function getCachedViewOnce(stanzaId) {
  if (!stanzaId) return null;
  if (pendingDownloads.has(stanzaId)) {
    await pendingDownloads.get(stanzaId).catch(() => {});
  }
  return viewOnceCache.get(stanzaId) || null;
}

export function isServerBlockedViewOnce(stanzaId) {
  if (!stanzaId) return false;
  return serverBlockedViewOnce.has(stanzaId);
}
