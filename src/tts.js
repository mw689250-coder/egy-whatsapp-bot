import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { config } from './config.js';

let cachedAllVoices = null;

/**
 * Ensure tmp directory exists.
 */
async function ensureTmp() {
  await fs.mkdir(config.tmpDir, { recursive: true });
}

/**
 * Run ffmpeg with arguments array (safe against shell injection).
 */
export function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(config.ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    proc.on('error', (err) => reject(new Error(`ffmpeg error: ${err.message}`)));
    proc.on('close', (code) => {
      if (code === 0) return resolve();
      reject(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-400)}`));
    });
  });
}

/**
 * Synthesize text using ElevenLabs (optional, when ELEVENLABS_API_KEY is set).
 */
async function synthesizeElevenLabs(text, voiceId) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
    method: 'POST',
    headers: {
      'xi-api-key': config.elevenLabsApiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: 0.45,
        similarity_boost: 0.8,
        style: 0.35,
        use_speaker_boost: true,
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

/**
 * Synthesize speech to MP3 buffer using free Microsoft Edge Neural TTS.
 */
export async function synthesizeMp3(text, options = {}) {
  const voice = options.voice || config.defaultVoice || 'ar-EG-SalmaNeural';
  const pitch = options.pitch || '+0Hz';
  const rate = options.rate || '+0%';
  const volume = options.volume || '+0%';

  if (options.useElevenLabs && config.elevenLabsApiKey && config.elevenLabsDefaultVoiceId) {
    try {
      return await synthesizeElevenLabs(text, options.elevenLabsVoiceId || config.elevenLabsDefaultVoiceId);
    } catch (err) {
      console.warn('[TTS] ElevenLabs failed, falling back to Edge Neural TTS:', err.message);
    }
  }

  const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 45000 });
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { pitch, rate, volume });
    const chunks = [];
    await new Promise((resolve, reject) => {
      audioStream.on('data', (chunk) => chunks.push(chunk));
      audioStream.on('end', resolve);
      audioStream.on('error', reject);
    });
    const buffer = Buffer.concat(chunks);
    if (!buffer.length) {
      throw new Error('لم يتم إرجاع أي بيانات صوتية من الخادم.');
    }
    return buffer;
  } finally {
    tts.close();
  }
}

/**
 * Subtle vocal warmth & phone-mic EQ so Neural TTS sounds closer to a natural
 * WhatsApp voice note instead of flat, overly crisp synthetic studio audio.
 */
const NATURAL_WHATSAPP_FILTER =
  'highpass=f=85,lowpass=f=9500,equalizer=f=240:width_type=q:width=1.2:g=2.2,equalizer=f=3200:width_type=q:width=1.5:g=-1.8,acompressor=threshold=-20dB:ratio=2.5:attack=15:release=180,loudnorm=I=-16:TP=-1.5:LRA=9';

/**
 * Convert any audio/video buffer into WhatsApp Voice Note (OGG Opus, mono, 48kHz).
 */
export async function convertToVoiceNoteOgg(inputBuffer, inputExt = 'mp3', audioFilter = null) {
  await ensureTmp();
  const id = crypto.randomBytes(6).toString('hex');
  const inPath = path.join(config.tmpDir, `in_${id}.${inputExt}`);
  const outPath = path.join(config.tmpDir, `out_${id}.ogg`);

  try {
    await fs.writeFile(inPath, inputBuffer);
    const args = ['-y', '-i', inPath, '-vn'];
    if (audioFilter) {
      args.push('-af', audioFilter);
    }
    args.push(
      '-c:a', 'libopus',
      '-b:a', '48k',
      '-vbr', 'on',
      '-compression_level', '10',
      '-ac', '1',
      '-ar', '48000',
      outPath
    );
    await runFfmpeg(args);
    return await fs.readFile(outPath);
  } finally {
    await fs.rm(inPath, { force: true }).catch(() => {});
    await fs.rm(outPath, { force: true }).catch(() => {});
  }
}

/**
 * Full TTS pipeline: Text -> Neural Voice (default Egyptian female Salma or ElevenLabs) -> WhatsApp PTT OGG Opus.
 */
export async function textToVoiceNote(text, options = {}) {
  const mp3 = await synthesizeMp3(text, options);
  const filter = options.audioFilter || (options.humanize ? NATURAL_WHATSAPP_FILTER : null);
  const ogg = await convertToVoiceNoteOgg(mp3, 'mp3', filter);
  return ogg;
}

/**
 * Convert video/audio buffer to MP3.
 */
export async function convertToMp3(inputBuffer, inputExt = 'mp4') {
  await ensureTmp();
  const id = crypto.randomBytes(6).toString('hex');
  const inPath = path.join(config.tmpDir, `vid_${id}.${inputExt}`);
  const outPath = path.join(config.tmpDir, `aud_${id}.mp3`);

  try {
    await fs.writeFile(inPath, inputBuffer);
    await runFfmpeg(['-y', '-i', inPath, '-vn', '-c:a', 'libmp3lame', '-b:a', '128k', outPath]);
    return await fs.readFile(outPath);
  } finally {
    await fs.rm(inPath, { force: true }).catch(() => {});
    await fs.rm(outPath, { force: true }).catch(() => {});
  }
}

/**
 * Convert image or short video buffer into WhatsApp WebP sticker (512x512).
 */
export async function convertToStickerWebp(inputBuffer, isVideo = false) {
  await ensureTmp();
  const id = crypto.randomBytes(6).toString('hex');
  const inPath = path.join(config.tmpDir, `stk_in_${id}.${isVideo ? 'mp4' : 'jpg'}`);
  const outPath = path.join(config.tmpDir, `stk_out_${id}.webp`);

  try {
    await fs.writeFile(inPath, inputBuffer);
    const vf =
      'scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000';
    const args = isVideo
      ? [
          '-y', '-i', inPath, '-t', '6',
          '-vf', `${vf},fps=12`,
          '-loop', '0', '-an', '-vsync', '0',
          '-c:v', 'libwebp', '-q:v', '55',
          outPath,
        ]
      : [
          '-y', '-i', inPath,
          '-vf', vf,
          '-c:v', 'libwebp', '-q:v', '75',
          outPath,
        ];
    await runFfmpeg(args);
    return await fs.readFile(outPath);
  } finally {
    await fs.rm(inPath, { force: true }).catch(() => {});
    await fs.rm(outPath, { force: true }).catch(() => {});
  }
}

/**
 * Convert WebP sticker to PNG image buffer.
 */
export async function convertWebpToPng(inputBuffer) {
  await ensureTmp();
  const id = crypto.randomBytes(6).toString('hex');
  const inPath = path.join(config.tmpDir, `w2p_in_${id}.webp`);
  const outPath = path.join(config.tmpDir, `w2p_out_${id}.png`);
  try {
    await fs.writeFile(inPath, inputBuffer);
    await runFfmpeg(['-y', '-i', inPath, outPath]);
    return await fs.readFile(outPath);
  } finally {
    await fs.rm(inPath, { force: true }).catch(() => {});
    await fs.rm(outPath, { force: true }).catch(() => {});
  }
}

/**
 * Fetch all live Microsoft Edge TTS voices (300+ voices globally), cached in memory.
 */
export async function fetchAllEdgeVoices() {
  if (cachedAllVoices) return cachedAllVoices;
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000 });
  try {
    const voices = await tts.getVoices();
    cachedAllVoices = voices;
    return voices;
  } finally {
    tts.close();
  }
}

/**
 * ffmpeg voice effect presets for converting existing voice notes/audio!
 */
export const VOICE_FILTERS = {
  بنت: {
    aliases: ['انثى', 'ناعم', 'ناعمة', 'girl', 'female'],
    label: 'تحويل لصوت بنت (ناعم/أعلى نبرة)',
    filter: 'asetrate=48000*1.22,aresample=48000,atempo=0.82',
  },
  طفل: {
    aliases: ['طفلة', 'سنجاب', 'chipmunk', 'kid', 'صغير'],
    label: 'صوت طفل / سنجاب',
    filter: 'asetrate=48000*1.42,aresample=48000,atempo=0.72',
  },
  عميق: {
    aliases: ['رجالي', 'فخم', 'ضخم', 'تقيل', 'deep', 'bass'],
    label: 'صوت عميق / رجالي ضخم',
    filter: 'asetrate=48000*0.78,aresample=48000,atempo=1.24',
  },
  سريع: {
    aliases: ['fast', 'سرعة'],
    label: 'تسريع الصوت',
    filter: 'atempo=1.45',
  },
  بطيء: {
    aliases: ['بطئ', 'slow'],
    label: 'تبطيء الصوت',
    filter: 'atempo=0.72',
  },
  صدى: {
    aliases: ['ايكو', 'echo', 'مغارة'],
    label: 'تأثير صدى (Echo)',
    filter: 'aecho=0.8:0.88:600:0.45',
  },
  روبوت: {
    aliases: ['robot', 'آلي', 'الي'],
    label: 'صوت روبوت',
    filter: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
  },
  راديو: {
    aliases: ['تليفون', 'هاتف', 'radio', 'phone'],
    label: 'صوت راديو / مكالمة قديمة',
    filter: 'highpass=f=400,lowpass=f=2800,acrusher=level_in=1:level_out=1:bits=8:mode=log:aa=1',
  },
};

export function resolveVoiceFilter(query) {
  if (!query) return null;
  const q = String(query).trim().toLowerCase();
  for (const [key, value] of Object.entries(VOICE_FILTERS)) {
    if (key === q || value.aliases.includes(q)) return { key, ...value };
  }
  return null;
}
