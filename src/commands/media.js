import { config, formatOwnerOnlyMessage } from '../config.js';
import {
  downloadMediaBuffer,
  getQuoted,
  isOwner,
  unwrapMessage,
} from '../messageHelper.js';
import { getCachedMessage, getCachedViewOnce, isServerBlockedViewOnce } from '../messageStore.js';
import {
  convertToMp3,
  convertToStickerWebp,
  convertToVoiceNoteOgg,
  convertWebpToPng,
} from '../tts.js';

/**
 * `.عرض` (و `.كشف`) — Reveal a view-once photo, video, or voice note immediately!
 * Handles WhatsApp's stripped `quotedMessage` metadata by using our in-memory
 * view-once cache (`messageStore.js`) captured when the message arrived.
 */
export async function handleRevealViewOnce({ sock, msg, from }) {
  if (config.viewOnceOwnerOnly && !isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: formatOwnerOnlyMessage() }, { quoted: msg });
    return;
  }

  const quoted = getQuoted(msg);
  if (!quoted) {
    await sock.sendMessage(
      from,
      {
        text: `👁️ اعمل *رد (Reply)* على الصورة أو الفيديو أو الريكورد اللي "مرة واحدة" واكتب *${config.prefix}عرض*`,
      },
      { quoted: msg }
    );
    return;
  }

  // 1) Fast path: pre-downloaded view-once buffer cached when the message first arrived
  const cachedVo = await getCachedViewOnce(quoted.stanzaId);
  if (cachedVo?.buffer?.length) {
    await sock.sendMessage(from, { react: { text: '👁️', key: msg.key } }).catch(() => {});
    if (cachedVo.type === 'image') {
      const caption = cachedVo.caption ? `👁️ *تم كشف الصورة:*\n${cachedVo.caption}` : '👁️ *تم كشف الصورة*';
      await sock.sendMessage(from, { image: cachedVo.buffer, caption }, { quoted: msg });
    } else if (cachedVo.type === 'video') {
      const caption = cachedVo.caption ? `👁️ *تم كشف الفيديو:*\n${cachedVo.caption}` : '👁️ *تم كشف الفيديو*';
      await sock.sendMessage(from, { video: cachedVo.buffer, caption }, { quoted: msg });
    } else if (cachedVo.type === 'audio') {
      await sock.sendMessage(
        from,
        { audio: cachedVo.buffer, mimetype: cachedVo.mimetype, ptt: cachedVo.ptt },
        { quoted: msg }
      );
    }
    await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {});
    return;
  }

  // 2) Fallback: check full unstripped message stored in messageCache, else quoted.message
  const cachedRaw = getCachedMessage(quoted.stanzaId);
  const inner = (cachedRaw ? unwrapMessage(cachedRaw) : null) || quoted.message;
  const imgMsg = inner?.imageMessage;
  const vidMsg = inner?.videoMessage;
  const audMsg = inner?.audioMessage;
  const mediaObj = imgMsg || vidMsg || audMsg;

  if (!mediaObj) {
    await sock.sendMessage(
      from,
      { text: '⚠️ الرسالة دي مش صورة ولا فيديو ولا ريكورد! اعمل رد على رسالة ميديا.' },
      { quoted: msg }
    );
    return;
  }

  // If WhatsApp server intentionally withheld view-once media from linked devices
  if (!mediaObj.url && !mediaObj.directPath) {
    const blocked = isServerBlockedViewOnce(quoted.stanzaId);
    const reason = blocked
      ? '🔒 *واتساب نفسه منع وصول بيانات صورة "المرة الواحدة" للأجهزة المرتبطة (Linked Devices / Web).*\n\nدي حماية أمنية جديدة من سيرفرات واتساب نفسها (مش خطأ في البوت)، علشان كده أي بوت مرتبط بواتساب ويب/Baileys مش يقدر يحمّلها لما واتساب يحجب بياناتها.'
      : '⚠️ واتساب ما بعتش بيانات الصورة مع الرسالة دي (ممكن تكون اتبعتت قبل تشغيل البوت أو واتساب حجبها عن الأجهزة المرتبطة).';
    await sock.sendMessage(from, { text: reason }, { quoted: msg });
    return;
  }

  await sock.sendMessage(from, { react: { text: '👁️', key: msg.key } }).catch(() => {});

  if (imgMsg) {
    const buffer = await downloadMediaBuffer(imgMsg, 'image');
    const caption = imgMsg.caption ? `👁️ *تم كشف الصورة:*\n${imgMsg.caption}` : '👁️ *تم كشف الصورة*';
    await sock.sendMessage(from, { image: buffer, caption }, { quoted: msg });
  } else if (vidMsg) {
    const buffer = await downloadMediaBuffer(vidMsg, 'video');
    const caption = vidMsg.caption ? `👁️ *تم كشف الفيديو:*\n${vidMsg.caption}` : '👁️ *تم كشف الفيديو*';
    await sock.sendMessage(from, { video: buffer, caption }, { quoted: msg });
  } else if (audMsg) {
    const buffer = await downloadMediaBuffer(audMsg, 'audio');
    await sock.sendMessage(
      from,
      {
        audio: buffer,
        mimetype: audMsg.mimetype || 'audio/ogg; codecs=opus',
        ptt: Boolean(audMsg.ptt),
      },
      { quoted: msg }
    );
  }

  await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {});
}

/**
 * `.ستيكر` / `.ملصق` — Convert image or short video to WhatsApp WebP sticker.
 */
export async function handleSticker({ sock, msg, from }) {
  const current = unwrapMessage(msg.message);
  const quoted = getQuoted(msg);

  const imgMsg = current?.imageMessage || quoted?.message?.imageMessage;
  const vidMsg = current?.videoMessage || quoted?.message?.videoMessage;

  if (!imgMsg && !vidMsg) {
    await sock.sendMessage(
      from,
      { text: `📌 ابعت صورة/فيديو قصير مع *${config.prefix}ستيكر* أو اعمل رد عليها بالأمر.` },
      { quoted: msg }
    );
    return;
  }

  await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }).catch(() => {});
  const isVideo = Boolean(!imgMsg && vidMsg);
  const buffer = await downloadMediaBuffer(imgMsg || vidMsg, isVideo ? 'video' : 'image');
  const webp = await convertToStickerWebp(buffer, isVideo);
  await sock.sendMessage(from, { sticker: webp }, { quoted: msg });
  await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {});
}

/**
 * `.لصورة` — Convert sticker back to PNG image.
 */
export async function handleStickerToImage({ sock, msg, from }) {
  const quoted = getQuoted(msg);
  const stickerMsg = quoted?.message?.stickerMessage;
  if (!stickerMsg) {
    await sock.sendMessage(
      from,
      { text: `📌 اعمل رد على ستيكر واكتب *${config.prefix}لصورة*` },
      { quoted: msg }
    );
    return;
  }

  await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }).catch(() => {});
  const buffer = await downloadMediaBuffer(stickerMsg, 'sticker');
  const png = await convertWebpToPng(buffer);
  await sock.sendMessage(from, { image: png, caption: '✅ تم تحويل الستيكر لصورة' }, { quoted: msg });
}

/**
 * `.لصوت` — Extract MP3 audio from a video or voice note.
 */
export async function handleToAudio({ sock, msg, from }) {
  const current = unwrapMessage(msg.message);
  const quoted = getQuoted(msg);
  const vidMsg = current?.videoMessage || quoted?.message?.videoMessage;
  const audMsg = quoted?.message?.audioMessage;

  if (!vidMsg && !audMsg) {
    await sock.sendMessage(
      from,
      { text: `📌 اعمل رد على فيديو أو ريكورد واكتب *${config.prefix}لصوت*` },
      { quoted: msg }
    );
    return;
  }

  await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }).catch(() => {});
  const media = vidMsg || audMsg;
  const type = vidMsg ? 'video' : 'audio';
  const raw = await downloadMediaBuffer(media, type);
  const mp3 = await convertToMp3(raw, vidMsg ? 'mp4' : 'ogg');
  await sock.sendMessage(
    from,
    { audio: mp3, mimetype: 'audio/mpeg', ptt: false },
    { quoted: msg }
  );
}

/**
 * `.لريكورد` — Convert any video or audio file into a WhatsApp PTT voice note.
 */
export async function handleToVoiceNote({ sock, msg, from }) {
  const current = unwrapMessage(msg.message);
  const quoted = getQuoted(msg);
  const vidMsg = current?.videoMessage || quoted?.message?.videoMessage;
  const audMsg = quoted?.message?.audioMessage;

  if (!vidMsg && !audMsg) {
    await sock.sendMessage(
      from,
      { text: `📌 اعمل رد على فيديو أو صوت واكتب *${config.prefix}لريكورد*` },
      { quoted: msg }
    );
    return;
  }

  await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }).catch(() => {});
  const raw = await downloadMediaBuffer(vidMsg || audMsg, vidMsg ? 'video' : 'audio');
  const ogg = await convertToVoiceNoteOgg(raw, vidMsg ? 'mp4' : 'mp3');
  await sock.sendMessage(
    from,
    { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true },
    { quoted: msg }
  );
}
