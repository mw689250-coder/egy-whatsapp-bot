import { config } from '../config.js';
import { downloadMediaBuffer, getQuoted } from '../messageHelper.js';
import {
  VOICE_FILTERS,
  convertToVoiceNoteOgg,
  fetchAllEdgeVoices,
  resolveVoiceFilter,
  textToVoiceNote,
} from '../tts.js';
import { VOICE_PRESETS, formatVoicesList, resolveVoice } from '../voices.js';

/**
 * `.تحويل` — Smart converter:
 * 1) `.تحويل <نص>` -> ريكورد بصوت بنت مصرية 100% (سلمى)
 * 2) `.تحويل <اسم_الصوت> <نص>` -> ريكورد بأي صوت من القائمة (عربي/مصري/خليجي/شامي/مغربي/عالمي)
 * 3) Reply على رسالة نصية بـ `.تحويل` أو `.تحويل <اسم_الصوت>` -> يحولها لريكورد
 * 4) Reply على ريكورد/صوت بـ `.تحويل` (أو `.تحويل بنت` / `.تحويل طفل` / `.تحويل عميق` / إلخ) -> يغيّر طبقة الصوت ويرسله ريكورد
 */
export async function handleConvert({ sock, msg, from, argsText }) {
  const quoted = getQuoted(msg);
  const tokens = argsText ? argsText.split(/\s+/).filter(Boolean) : [];

  // Case A: Replied to audio/voice note -> apply voice effect filter (default: بنت)
  if (quoted?.type === 'audioMessage' && (!tokens.length || tokens.length === 1)) {
    const requestedFilter = tokens[0] || 'بنت';
    const filterInfo = resolveVoiceFilter(requestedFilter);
    if (!filterInfo) {
      await sock.sendMessage(
        from,
        {
          text:
            `⚠️ الفلتر ده مش موجود.\n` +
            `الفلاتر المتاحة للريكوردات:\n` +
            Object.entries(VOICE_FILTERS)
              .map(([k, v]) => `• *${k}* — ${v.label}`)
              .join('\n') +
            `\n\nمثال: اعمل رد على ريكورد واكتب *${config.prefix}تحويل بنت*`,
        },
        { quoted: msg }
      );
      return;
    }

    await sock.sendMessage(from, { react: { text: '🎙️', key: msg.key } }).catch(() => {});
    const rawAudio = await downloadMediaBuffer(quoted.message.audioMessage, 'audio');
    const outOgg = await convertToVoiceNoteOgg(rawAudio, 'ogg', filterInfo.filter);
    await sock.sendMessage(
      from,
      { audio: outOgg, mimetype: 'audio/ogg; codecs=opus', ptt: true },
      { quoted: msg }
    );
    await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {});
    return;
  }

  // Case B: Text-to-Speech (TTS) -> Egyptian girl voice by default!
  let selectedVoice = resolveVoice(config.defaultVoice) || VOICE_PRESETS[0];
  let speechText = argsText.trim();

  if (tokens.length > 0) {
    const maybeVoice = resolveVoice(tokens[0]);
    if (maybeVoice) {
      selectedVoice = maybeVoice;
      speechText = argsText.slice(tokens[0].length).trim();
    }
  }

  // If no text given inline, fallback to replied text message
  if (!speechText && quoted?.text) {
    speechText = quoted.text.trim();
  }

  if (!speechText) {
    await sock.sendMessage(
      from,
      {
        text:
          `🎙️ *أمر تحويل النص لريكورد (صوت بنت مصرية + كل الأصوات)*\n\n` +
          `*أمثلة سريعة:*\n` +
          `• ${config.prefix}تحويل ازيك يا قمر عامل ايه *(بنت مصرية 100%)*\n` +
          `• ${config.prefix}تحويل شاكر صباح الفل عليك\n` +
          `• ${config.prefix}تحويل سعودية هلا والله\n` +
          `• ${config.prefix}تحويل طفلة ماما عايزة اكل\n` +
          `• أو اعمل *رد (Reply)* على أي رسالة نصية واكتب ${config.prefix}تحويل\n` +
          `• أو اعمل *رد* على ريكورد واكتب ${config.prefix}تحويل بنت\n\n` +
          `📋 لعرض كل الأصوات: *${config.prefix}الاصوات*`,
      },
      { quoted: msg }
    );
    return;
  }

  if (speechText.length > 1500) {
    await sock.sendMessage(
      from,
      { text: '⚠️ النص طويل أوي! الحد الأقصى 1500 حرف في الريكورد الواحد.' },
      { quoted: msg }
    );
    return;
  }

  await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }).catch(() => {});
  await sock.sendPresenceUpdate('recording', from).catch(() => {});

  const useEleven =
    selectedVoice.id === 'سلمى' &&
    Boolean(config.elevenLabsApiKey && config.elevenLabsDefaultVoiceId);

  const oggBuffer = await textToVoiceNote(speechText, {
    voice: selectedVoice.voice,
    pitch: selectedVoice.pitch || '+0Hz',
    rate: selectedVoice.rate || '+0%',
    useElevenLabs: useEleven,
    humanize: !useEleven,
  });

  await sock.sendMessage(
    from,
    {
      audio: oggBuffer,
      mimetype: 'audio/ogg; codecs=opus',
      ptt: true,
    },
    { quoted: msg }
  );

  await sock.sendPresenceUpdate('paused', from).catch(() => {});
  await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {});
}

/**
 * `.الاصوات` — List curated Arabic/Egyptian/World voices, or `.الاصوات الكل` / `.الاصوات <بحث>`.
 */
export async function handleListVoices({ sock, msg, from, argsText }) {
  const query = argsText.trim().toLowerCase();

  if (!query) {
    await sock.sendMessage(from, { text: formatVoicesList(config.prefix) }, { quoted: msg });
    return;
  }

  const allVoices = await fetchAllEdgeVoices();
  let filtered;
  if (query === 'الكل' || query === 'all' || query === 'كل') {
    filtered = allVoices.filter((v) => v.Locale.startsWith('ar-'));
    const header =
      `🌐 *كل الأصوات العربية الرسمية (${filtered.length} صوت)*\n` +
      `_(وكمان متاح ${allVoices.length} صوت عالمي — ابحث بـ ${config.prefix}الاصوات en أو fr أو tr)_\n\n`;
    const body = filtered
      .map((v) => `• \`${v.ShortName}\` — ${v.Gender === 'Female' ? 'أنثى' : 'ذكر'}`)
      .join('\n');
    await sock.sendMessage(
      from,
      {
        text:
          header +
          body +
          `\n\nمثال استخدام:\n${config.prefix}تحويل ar-EG-SalmaNeural ازيك عامل ايه`,
      },
      { quoted: msg }
    );
    return;
  }

  filtered = allVoices.filter(
    (v) =>
      v.ShortName.toLowerCase().includes(query) ||
      v.Locale.toLowerCase().includes(query) ||
      v.FriendlyName.toLowerCase().includes(query)
  );

  if (!filtered.length) {
    await sock.sendMessage(
      from,
      { text: `❌ ملقتش أصوات مطابقة لـ "${argsText.trim()}".` },
      { quoted: msg }
    );
    return;
  }

  const shown = filtered.slice(0, 40);
  const text =
    `🔍 *نتائج البحث عن "${argsText.trim()}" (${filtered.length} صوت):*\n\n` +
    shown
      .map((v) => `• \`${v.ShortName}\` (${v.Gender === 'Female' ? 'أنثى' : 'ذكر'})`)
      .join('\n') +
    (filtered.length > 40 ? `\n\n_...معروض أول 40 نتيجة_` : '') +
    `\n\nاستخدمه كده:\n${config.prefix}تحويل ${shown[0].ShortName} النص بتاعك`;

  await sock.sendMessage(from, { text }, { quoted: msg });
}

/**
 * `.تعديل_صوت` — Apply ffmpeg voice effects to a replied audio/voice note.
 */
export async function handleVoiceEffect({ sock, msg, from, argsText }) {
  const quoted = getQuoted(msg);
  if (!quoted || quoted.type !== 'audioMessage') {
    const list = Object.entries(VOICE_FILTERS)
      .map(([k, v]) => `• *${k}* — ${v.label}`)
      .join('\n');
    await sock.sendMessage(
      from,
      {
        text:
          `🎚️ *أمر تعديل الصوت (Voice Changer)*\n\n` +
          `اعمل *رد (Reply)* على ريكورد أو ملف صوتي واكتب:\n` +
          `*${config.prefix}تعديل_صوت بنت*\n\n` +
          `*التأثيرات المتاحة:*\n${list}`,
      },
      { quoted: msg }
    );
    return;
  }

  const filterInfo = resolveVoiceFilter(argsText.trim() || 'بنت');
  if (!filterInfo) {
    await sock.sendMessage(
      from,
      {
        text:
          `⚠️ التأثير ده مش موجود.\nالمتاح: ${Object.keys(VOICE_FILTERS).join(' ، ')}`,
      },
      { quoted: msg }
    );
    return;
  }

  await sock.sendMessage(from, { react: { text: '🎚️', key: msg.key } }).catch(() => {});
  const raw = await downloadMediaBuffer(quoted.message.audioMessage, 'audio');
  const outOgg = await convertToVoiceNoteOgg(raw, 'ogg', filterInfo.filter);
  await sock.sendMessage(
    from,
    { audio: outOgg, mimetype: 'audio/ogg; codecs=opus', ptt: true },
    { quoted: msg }
  );
  await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {});
}
