import { config } from './config.js';
import { getMessageText } from './messageHelper.js';
import { handleConvert, handleListVoices, handleVoiceEffect } from './commands/voice.js';
import {
  handleRevealViewOnce,
  handleSticker,
  handleStickerToImage,
  handleToAudio,
  handleToVoiceNote,
} from './commands/media.js';
import {
  handleBroadcast,
  handleDeleteSession,
  handleListSessions,
  handlePair,
  handleProfile,
} from './commands/owner.js';
import {
  handleAdminRole,
  handleGroupLink,
  handleGroupLock,
  handleKick,
  handleMentionAll,
  handleRenameGroup,
} from './commands/group.js';
import {
  handleCalc,
  handleDecorate,
  handleJoke,
  handleMenu,
  handlePick,
  handlePing,
  handleQrCode,
  handleQuestion,
  handleQuote,
  handleSay,
  handleTime,
  handleTranslate,
} from './commands/general.js';

function normalizeCommand(cmd) {
  return cmd
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

const COMMANDS = {
  // === الأوامر العامة ===
  اوامر: handleMenu,
  الاوامر: handleMenu,
  مساعده: handleMenu,
  قائمه: handleMenu,
  القائمه: handleMenu,
  menu: handleMenu,
  help: handleMenu,

  بينج: handlePing,
  سرعه: handlePing,
  ping: handlePing,

  وقت: handleTime,
  الساعه: handleTime,
  تاريخ: handleTime,

  ترجمه: handleTranslate,
  translate: handleTranslate,
  tr: handleTranslate,

  زخرفه: handleDecorate,
  كود: handleQrCode,
  qr: handleQrCode,
  حساب: handleCalc,
  calc: handleCalc,
  نكته: handleJoke,
  حكمه: handleQuote,
  سؤال: handleQuestion,
  قرعه: handlePick,
  قول: handleSay,

  // === الأصوات والريكوردات (بنت مصرية 100% + كل الأصوات) ===
  تحويل: handleConvert,
  صوت: handleConvert,
  ريكورد: handleConvert,
  tts: handleConvert,

  الاصوات: handleListVoices,
  اصوات: handleListVoices,
  voices: handleListVoices,

  تعديل_صوت: handleVoiceEffect,
  تغيير_صوت: handleVoiceEffect,
  فلتر: handleVoiceEffect,

  // === الميديا وكشف صور المرة الواحدة ===
  عرض: handleRevealViewOnce,
  كشف: handleRevealViewOnce,
  فتح_مره: handleRevealViewOnce,
  vv: handleRevealViewOnce,

  ستيكر: handleSticker,
  ملصق: handleSticker,
  sticker: handleSticker,
  s: handleSticker,

  لصوره: handleStickerToImage,
  toimg: handleStickerToImage,

  لصوت: handleToAudio,
  tomp3: handleToAudio,

  لريكورد: handleToVoiceNote,
  toptt: handleToVoiceNote,

  // === الإدارة والربط (نفس أسلوب الصورة) ===
  بروفايل: handleProfile,
  profile: handleProfile,

  تنصيب: handlePair,
  ربط: handlePair,
  pair: handlePair,

  الجلسات: handleListSessions,
  جلسات: handleListSessions,

  حذف_جلسه: handleDeleteSession,
  اذاعه: handleBroadcast,

  // === إدارة الجروبات ===
  منشن: handleMentionAll,
  تاج: handleMentionAll,
  طرد: handleKick,
  ترقيه: (ctx) => handleAdminRole(ctx, 'promote'),
  تنزيل: (ctx) => handleAdminRole(ctx, 'demote'),
  قفل: (ctx) => handleGroupLock(ctx, true),
  فتح: (ctx) => handleGroupLock(ctx, false),
  رابط: handleGroupLink,
  اسم_الجروب: handleRenameGroup,
};

/**
 * Parse and dispatch an incoming WhatsApp message.
 */
export async function handleIncomingMessage(sock, msg, sessionManager) {
  try {
    if (!msg?.message) return;
    const from = msg.key.remoteJid;
    if (!from || from === 'status@broadcast') return;

    const text = getMessageText(msg.message);
    if (!text) return;

    const prefix = config.prefix;
    if (!text.startsWith(prefix)) return;

    const withoutPrefix = text.slice(prefix.length).trim();
    if (!withoutPrefix) return;

    const firstSpace = withoutPrefix.search(/\s/);
    const rawCmd = firstSpace === -1 ? withoutPrefix : withoutPrefix.slice(0, firstSpace);
    const argsText = firstSpace === -1 ? '' : withoutPrefix.slice(firstSpace + 1).trim();

    const handler = COMMANDS[normalizeCommand(rawCmd)];
    if (!handler) return;

    await handler({ sock, msg, from, argsText, rawCmd, sessionManager });
  } catch (err) {
    console.error('[Handler Error]:', err);
    const from = msg?.key?.remoteJid;
    if (from) {
      await sock
        .sendMessage(
          from,
          { text: `❌ حصل خطأ أثناء تنفيذ الأمر:\n${err.message || 'خطأ غير متوقع'}` },
          { quoted: msg }
        )
        .catch(() => {});
    }
  }
}
