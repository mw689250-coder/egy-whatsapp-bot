import 'dotenv/config';
import path from 'path';

function parseList(value) {
  return (value || '')
    .split(',')
    .map((s) => s.replace(/[^\d]/g, '').trim())
    .filter(Boolean);
}

function parseBool(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
}

const rawPrefix = process.env.BOT_PREFIX || process.env.PREFIX || '.';
const safePrefix = rawPrefix.includes('/') || rawPrefix.length > 5 ? '.' : rawPrefix;

export const config = {
  botName: process.env.BOT_NAME || 'صاصا بوت',
  prefix: safePrefix,
  ownerNumbers: parseList(process.env.OWNER_NUMBERS || '201000000000'),
  maxSessions: Math.max(1, Number.parseInt(process.env.MAX_SESSIONS || '3100', 10) || 3100),
  mainBotPhone: (process.env.MAIN_BOT_PHONE || '').replace(/[^\d]/g, ''),
  defaultVoice: process.env.DEFAULT_VOICE || 'ar-EG-SalmaNeural',
  viewOnceOwnerOnly: parseBool(process.env.VIEW_ONCE_OWNER_ONLY, false),
  allowPublicPairing: parseBool(process.env.ALLOW_PUBLIC_PAIRING, true),
  elevenLabsApiKey: process.env.ELEVENLABS_API_KEY || '',
  elevenLabsDefaultVoiceId: process.env.ELEVENLABS_DEFAULT_VOICE_ID || '',
  sessionsDir: path.resolve(process.env.SESSIONS_DIR || './sessions'),
  dataDir: path.resolve(process.env.DATA_DIR || './data'),
  tmpDir: path.resolve('./tmp'),
  stickerPack: process.env.STICKER_PACK || 'صاصا بوت',
  stickerAuthor: process.env.STICKER_AUTHOR || (process.env.BOT_NAME || 'صاصا بوت'),
  ffmpegPath: process.env.FFMPEG_PATH || 'ffmpeg',
  logLevel: process.env.LOG_LEVEL || 'warn',
};

export function formatOwnerOnlyMessage() {
  return `◈ هذا الأمر مخصص للمالك فقط\n\nلا يمكنك استخدام هذا الأمر.`;
}
