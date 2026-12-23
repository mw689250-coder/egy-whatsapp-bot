import QRCode from 'qrcode';
import { config } from '../config.js';
import { getQuoted } from '../messageHelper.js';

const JOKES = [
  'مرة واحد مصري راح للدكتور قاله يا دكتور عندي فقدان ذاكرة، قاله من إمتى؟ قاله من إمتى إيه؟ 😂',
  'واحد بيقول لصاحبه: نفسي أنام زي الناس، قاله طب ما تطفي النور! قاله أنا بطفي النور بس مخي بيفضل منوّر 😅',
  'مرة اتنين راحوا مطعم، واحد طلب مكرونة والتاني طلب زيه، الجرسون قالهم طب واللي هياكل معاه مين؟ 😂',
  'واحد بخيل اشترى موبايل جديد، حطه في جيبه الخلفي وقعد عليه فسمع صوت "طاخ"! قال يا رب يكون العمود الفقري 😂',
  'مرة واحد بيسأل صاحبه: إنت ليه بتقعد في أول الصف في السينما؟ قاله عشان أشوف الفيلم قبل الناس التانية 🤣',
];

const QUOTES = [
  '«النجاح مش إنك متقعش، النجاح إنك كل ما تقع تقوم أقوى.»',
  '«الرزق بتاع ربنا، إنت بس اسعى وسيب الباقي عليه.»',
  '«الكلمة الطيبة بتفتح أبواب كتير عمر الفلوس ما تفتحها.»',
  '«ابدأ بخطوة صغيرة النهارده، أحسن من خطة مثالية متبدأهاش أبداً.»',
  '«راحة البال أغلى بكتير من أي جدال ملوش لازمة.»',
];

const QUESTIONS = [
  'إيه أكتر أكلة مصرية مبتشبعش منها أبداً؟ 🍽️',
  'لو كسبت مليون جنيه النهارده، أول حاجة هتعملها إيه؟ 💸',
  'إيه أكتر أغنية بتعلق في دماغك اليومين دول؟ 🎵',
  'بتفضل القهوة ولا الشاي بالنعناع؟ ☕',
  'لو تقدر تسافر أي بلد في العالم دلوقتي هتختار إيه؟ ✈️',
];

/**
 * `.اوامر` / `.مساعدة` — Complete organized Arabic command menu.
 */
export async function handleMenu({ sock, msg, from }) {
  const p = config.prefix;
  const text =
    `╭━━━「 *${config.botName}* 」━━━╮\n` +
    `│ أهلاً بيك! دي كل أوامر البوت:\n` +
    `╰━━━━━━━━━━━━━━━━━━╯\n\n` +
    `🎙️ *الأصوات والريكوردات (مصري 100%):*\n` +
    `• \`${p}تحويل <النص>\` — ريكورد بصوت بنت مصرية\n` +
    `• \`${p}تحويل <الصوت> <النص>\` — بأي صوت من القائمة\n` +
    `• \`${p}الاصوات\` — عرض كل الأصوات العربية والعالمية\n` +
    `• \`${p}تعديل_صوت <تأثير>\` — تغيير صوت ريكورد (بنت/طفل/عميق/صدى/روبوت)\n\n` +
    `🖼️ *الميديا وكشف الصور:*\n` +
    `• \`${p}عرض\` — كشف صورة أو فيديو أو ريكورد "مرة واحدة" فوراً 👁️\n` +
    `• \`${p}ستيكر\` — تحويل صورة أو فيديو لستيكر\n` +
    `• \`${p}لصورة\` — تحويل ستيكر لصورة\n` +
    `• \`${p}لصوت\` — تحويل فيديو لملف صوت MP3\n` +
    `• \`${p}لريكورد\` — تحويل فيديو أو صوت لريكورد\n\n` +
    `👥 *إدارة الجروبات:*\n` +
    `• \`${p}منشن\` — منشن جماعي لكل الأعضاء\n` +
    `• \`${p}طرد\` — طرد عضو (بالمنشن أو الرد)\n` +
    `• \`${p}ترقية\` / \`${p}تنزيل\` — رفع/تنزيل مشرف\n` +
    `• \`${p}قفل\` / \`${p}فتح\` — قفل/فتح الشات\n` +
    `• \`${p}رابط\` — جلب رابط الجروب\n` +
    `• \`${p}اسم_الجروب <اسم>\` — تغيير اسم الجروب\n\n` +
    `🧰 *أدوات عامة وترفيه:*\n` +
    `• \`${p}بينج\` — قياس سرعة البوت\n` +
    `• \`${p}ترجمة <لغة> <نص>\` — ترجمة فورية\n` +
    `• \`${p}زخرفة <نص>\` — زخرفة عربي وإنجليزي\n` +
    `• \`${p}كود <نص/رابط>\` — توليد QR Code\n` +
    `• \`${p}حساب <عملية>\` — آلة حاسبة\n` +
    `• \`${p}وقت\` — التاريخ والوقت بتوقيت مصر\n` +
    `• \`${p}نكتة\` / \`${p}حكمة\` / \`${p}سؤال\` / \`${p}قرعة\` / \`${p}قول\`\n\n` +
    `👑 *الإدارة والربط:*\n` +
    `• \`${p}تنصيب [الرقم]\` — ربط رقمك بكود الربط\n` +
    `• \`${p}بروفايل\` — بيانات وحالة البوت _(للمالك)_\n` +
    `• \`${p}الجلسات\` / \`${p}حذف_جلسة\` / \`${p}اذاعة\` _(للمالك)_`;

  await sock.sendMessage(from, { text }, { quoted: msg });
}

/**
 * `.بينج` — Latency check.
 */
export async function handlePing({ sock, msg, from }) {
  const start = Date.now();
  await sock.sendMessage(from, { text: `⚡ *البوت شغّال بسرعة!* (${Date.now() - start} ms)` }, { quoted: msg });
}

/**
 * `.وقت` — Current date & time in Egypt (Africa/Cairo).
 */
export async function handleTime({ sock, msg, from }) {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('ar-EG', {
    timeZone: 'Africa/Cairo',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(now);
  await sock.sendMessage(from, { text: `🕒 *التوقيت الآن (مصر):*\n${formatted}` }, { quoted: msg });
}

/**
 * `.ترجمة <لغة> <نص>` — Free translation via MyMemory API (fallback to Google translate endpoint).
 */
export async function handleTranslate({ sock, msg, from, argsText }) {
  const quoted = getQuoted(msg);
  const tokens = argsText.trim().split(/\s+/).filter(Boolean);
  let targetLang = 'en';
  let textToTranslate = '';

  const langMap = {
    عربي: 'ar',
    انجليزي: 'en',
    فرنسي: 'fr',
    الماني: 'de',
    تركي: 'tr',
    اسباني: 'es',
    ايطالي: 'it',
    روسي: 'ru',
    ياباني: 'ja',
    صيني: 'zh',
  };

  if (tokens.length > 0 && (langMap[tokens[0]] || /^[a-z]{2}$/i.test(tokens[0]))) {
    targetLang = langMap[tokens[0]] || tokens[0].toLowerCase();
    textToTranslate = argsText.trim().slice(tokens[0].length).trim();
  } else {
    textToTranslate = argsText.trim();
  }

  if (!textToTranslate && quoted?.text) {
    textToTranslate = quoted.text;
  }

  if (!textToTranslate) {
    await sock.sendMessage(
      from,
      {
        text:
          `🌍 *أمر الترجمة:*\n` +
          `• ${config.prefix}ترجمة en ازيك عامل ايه\n` +
          `• ${config.prefix}ترجمة عربي Hello my friend\n` +
          `• أو رد على رسالة واكتب ${config.prefix}ترجمة عربي`,
      },
      { quoted: msg }
    );
    return;
  }

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(textToTranslate)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('تعذر الوصول لخدمة الترجمة حالياً.');
  const data = await res.json();
  const translated = (data?.[0] || []).map((part) => part?.[0] || '').join('');
  await sock.sendMessage(
    from,
    { text: `🌍 *الترجمة (${targetLang}):*\n\n${translated}` },
    { quoted: msg }
  );
}

/**
 * `.زخرفة <نص>` — Decorate Arabic/English text.
 */
export async function handleDecorate({ sock, msg, from, argsText }) {
  const txt = argsText.trim();
  if (!txt) {
    await sock.sendMessage(from, { text: `✨ مثال: *${config.prefix}زخرفة يوسف*` }, { quoted: msg });
    return;
  }

  const styles = [
    `『 ${txt} 』`,
    `★彡 ${txt} 彡★`,
    `꧁༺ ${txt} ༻꧂`,
    `╭─❖ ${txt} ❖─╮`,
    `•°¤*( ${txt} )*¤°•`,
    `⫷ ${txt} ⫸`,
    `♛ ${txt} ♛`,
    `✦•┈๑⋅⋯ ${txt} ⋯⋅๑┈•✦`,
  ];

  await sock.sendMessage(
    from,
    { text: `✨ *زخارف جاهزة للنسخ:*\n\n${styles.join('\n')}` },
    { quoted: msg }
  );
}

/**
 * `.كود <نص/رابط>` — Generate QR code image.
 */
export async function handleQrCode({ sock, msg, from, argsText }) {
  const content = argsText.trim() || getQuoted(msg)?.text || '';
  if (!content) {
    await sock.sendMessage(
      from,
      { text: `⚠️ مثال: *${config.prefix}كود https://example.com*` },
      { quoted: msg }
    );
    return;
  }
  const buffer = await QRCode.toBuffer(content, { width: 512, margin: 2 });
  await sock.sendMessage(from, { image: buffer, caption: `📱 QR Code لـ:\n${content}` }, { quoted: msg });
}

/**
 * `.حساب <تعبير>` — Safe arithmetic evaluator (no arbitrary JS eval).
 */
export async function handleCalc({ sock, msg, from, argsText }) {
  const expr = argsText.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!expr || !/^[\d+\-*/().%^]+$/.test(expr)) {
    await sock.sendMessage(
      from,
      { text: `🧮 مثال: *${config.prefix}حساب (15+5)*3*` },
      { quoted: msg }
    );
    return;
  }
  const normalized = expr.replace(/\^/g, '**');
  const result = Function(`"use strict"; return (${normalized});`)();
  if (typeof result !== 'number' || !Number.isFinite(result)) {
    await sock.sendMessage(from, { text: '⚠️ عملية حسابية غير صالحة.' }, { quoted: msg });
    return;
  }
  await sock.sendMessage(from, { text: `🧮 *النتيجة:*\n\`${argsText.trim()}\` = *${result}*` }, { quoted: msg });
}

/**
 * `.نكتة`, `.حكمة`, `.سؤال`, `.قرعة`, `.قول`
 */
export async function handleJoke({ sock, msg, from }) {
  const item = JOKES[Math.floor(Math.random() * JOKES.length)];
  await sock.sendMessage(from, { text: `😂 *نكتة مصرية:*\n\n${item}` }, { quoted: msg });
}

export async function handleQuote({ sock, msg, from }) {
  const item = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  await sock.sendMessage(from, { text: `💡 *حكمة اليوم:*\n\n${item}` }, { quoted: msg });
}

export async function handleQuestion({ sock, msg, from }) {
  const item = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
  await sock.sendMessage(from, { text: `❓ *سؤال للدردشة:*\n\n${item}` }, { quoted: msg });
}

export async function handlePick({ sock, msg, from, argsText }) {
  const options = argsText
    .split(/[,،|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (options.length < 2) {
    await sock.sendMessage(
      from,
      { text: `🎲 اكتب اختيارات مفصولة بفاصلة!\nمثال: *${config.prefix}قرعة كشري، بيتزا، شاورما*` },
      { quoted: msg }
    );
    return;
  }
  const chosen = options[Math.floor(Math.random() * options.length)];
  await sock.sendMessage(from, { text: `🎲 *القرعة اختارت:*\n\n🎯 *${chosen}*` }, { quoted: msg });
}

export async function handleSay({ sock, msg, from, argsText }) {
  if (!argsText.trim()) return;
  await sock.sendMessage(from, { text: argsText.trim() });
}
