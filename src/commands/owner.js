import os from 'os';
import { config, formatOwnerOnlyMessage } from '../config.js';
import { formatUptime, getSenderJid, isOwner, jidToPhone } from '../messageHelper.js';

/**
 * `.بروفايل` — Owner-only bot profile/status (matching the exact style from the screenshot!).
 */
export async function handleProfile({ sock, msg, from, sessionManager }) {
  if (!isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: formatOwnerOnlyMessage() }, { quoted: msg });
    return;
  }

  const memUsedMb = Math.round(process.memoryUsage().rss / 1024 / 1024);
  const totalRamMb = Math.round(os.totalmem() / 1024 / 1024);
  const activeCount = sessionManager.getActiveCount();
  const uptime = formatUptime(process.uptime() * 1000);
  const botPhone = jidToPhone(sock.user?.id || '');

  const voiceLabel =
    config.elevenLabsApiKey && config.elevenLabsDefaultVoiceId
      ? 'ElevenLabs (حقيقي 100%)'
      : 'سلمى (مصرية - مجاني)';

  const text =
    `╭───「 *${config.botName}* 」───\n` +
    `│ ◈ *الحالة:* متصل وشغّال ✅\n` +
    `│ ◈ *الرقم:* +${botPhone || 'غير معروف'}\n` +
    `│ ◈ *الجلسات الشغالة:* ${activeCount} / ${config.maxSessions}\n` +
    `│ ◈ *وقت التشغيل:* ${uptime}\n` +
    `│ ◈ *استهلاك الرام:* ${memUsedMb}MB / ${totalRamMb}MB\n` +
    `│ ◈ *الصوت الافتراضي:* ${voiceLabel}\n` +
    `│ ◈ *البادئة:* \`${config.prefix}\`\n` +
    `╰────────────────────`;

  await sock.sendMessage(from, { text }, { quoted: msg });
}

/**
 * `.تنصيب` — Multi-session pairing code setup (exactly like the screenshot!).
 * Example: `.تنصيب` (uses sender's phone) or `.تنصيب 201012345678`
 */
export async function handlePair({ sock, msg, from, argsText, sessionManager }) {
  if (!config.allowPublicPairing && !isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: formatOwnerOnlyMessage() }, { quoted: msg });
    return;
  }

  await sock.sendMessage(
    from,
    {
      text: `⏳ جاري تهيئة الاتصال وتوليد كود الربط...\nالرجاء الانتظار.`,
    },
    { quoted: msg }
  );

  // Check max sessions limit — exact message matching the screenshot!
  const activeCount = sessionManager.getActiveCount();
  if (activeCount >= config.maxSessions) {
    await sock.sendMessage(
      from,
      {
        text:
          `🚫 السيرفر وصل للحد الأقصى من الأرقام الشغالة (${config.maxSessions}).\n\n` +
          `الربط متوقف مؤقتاً — جرّب تاني بعد شوية.`,
      },
      { quoted: msg }
    );
    return;
  }

  // Resolve target phone number
  let phone = argsText.replace(/[^\d]/g, '');
  if (!phone) {
    const senderJid = getSenderJid(msg);
    phone = jidToPhone(senderJid);
    // In some LID chats, participantAlt holds the real phone number
    if ((!phone || phone.length > 15) && msg.key.participantAlt) {
      phone = jidToPhone(msg.key.participantAlt);
    }
    if ((!phone || phone.length > 15) && msg.key.remoteJidAlt) {
      phone = jidToPhone(msg.key.remoteJidAlt);
    }
  }

  if (!phone || phone.length < 10 || phone.length > 15) {
    await sock.sendMessage(
      from,
      {
        text:
          `⚠️ اكتب رقمك بصيغة دولية بعد الأمر!\n` +
          `مثال:\n*${config.prefix}تنصيب 201012345678*`,
      },
      { quoted: msg }
    );
    return;
  }

  try {
    const code = await sessionManager.createPairingSession(phone, {
      notifyChat: from,
      notifySock: sock,
    });
    const formatted = code.match(/.{1,4}/g)?.join('-') || code;
    await sock.sendMessage(
      from,
      {
        text:
          `✅ *تم توليد كود الربط بنجاح!*\n\n` +
          `📱 *الرقم:* +${phone}\n` +
          `🔑 *الكود:* \`${formatted}\`\n\n` +
          `*خطوات الربط:*\n` +
          `1️⃣ افتح واتساب ← الأجهزة المرتبطة\n` +
          `2️⃣ اضغط ربط جهاز ← الربط برقم الهاتف\n` +
          `3️⃣ أدخل الكود اللي فوق\n\n` +
          `⏱️ الكود صالح لدقيقة تقريباً.`,
      },
      { quoted: msg }
    );
  } catch (err) {
    await sock.sendMessage(
      from,
      {
        text: `❌ حصل خطأ أثناء توليد كود الربط:\n${err.message}`,
      },
      { quoted: msg }
    );
  }
}

/**
 * `.الجلسات` — Owner-only list of connected sub-sessions.
 */
export async function handleListSessions({ sock, msg, from, sessionManager }) {
  if (!isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: formatOwnerOnlyMessage() }, { quoted: msg });
    return;
  }

  const list = sessionManager.listSessions();
  if (!list.length) {
    await sock.sendMessage(from, { text: 'لا توجد جلسات متصلة حالياً.' }, { quoted: msg });
    return;
  }

  const body = list
    .map((s, i) => `${i + 1}. *${s.id}* — ${s.connected ? 'متصل ✅' : 'غير متصل ⚠️'}`)
    .join('\n');

  await sock.sendMessage(
    from,
    {
      text: `📡 *الجلسات المسجلة (${list.length} / ${config.maxSessions}):*\n\n${body}`,
    },
    { quoted: msg }
  );
}

/**
 * `.حذف_جلسة <رقم>` — Owner-only remove & log out a sub-session.
 */
export async function handleDeleteSession({ sock, msg, from, argsText, sessionManager }) {
  if (!isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: formatOwnerOnlyMessage() }, { quoted: msg });
    return;
  }

  const target = argsText.replace(/[^\d]/g, '').trim();
  if (!target) {
    await sock.sendMessage(
      from,
      { text: `⚠️ اكتب رقم الجلسة: *${config.prefix}حذف_جلسة 201012345678*` },
      { quoted: msg }
    );
    return;
  }

  const ok = await sessionManager.deleteSession(target);
  await sock.sendMessage(
    from,
    { text: ok ? `✅ تم حذف الجلسة *${target}* بنجاح.` : `❌ مفيش جلسة بالرقم *${target}*.` },
    { quoted: msg }
  );
}

/**
 * `.اذاعة <رسالة>` — Owner-only broadcast to participating groups.
 */
export async function handleBroadcast({ sock, msg, from, argsText }) {
  if (!isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: formatOwnerOnlyMessage() }, { quoted: msg });
    return;
  }

  if (!argsText.trim()) {
    await sock.sendMessage(
      from,
      { text: `⚠️ اكتب الرسالة بعد الأمر:\n*${config.prefix}اذاعة السلام عليكم*` },
      { quoted: msg }
    );
    return;
  }

  const groups = await sock.groupFetchAllParticipating();
  const groupIds = Object.keys(groups);
  if (!groupIds.length) {
    await sock.sendMessage(from, { text: 'البوت مش موجود في أي جروبات حالياً.' }, { quoted: msg });
    return;
  }

  let sent = 0;
  for (const gid of groupIds) {
    try {
      await sock.sendMessage(gid, {
        text: `📢 *إذاعة من ${config.botName}:*\n\n${argsText.trim()}`,
      });
      sent += 1;
      await new Promise((r) => setTimeout(r, 800));
    } catch {
      // Skip failing group and continue
    }
  }

  await sock.sendMessage(
    from,
    { text: `✅ تم إرسال الإذاعة إلى *${sent}* من أصل *${groupIds.length}* جروب.` },
    { quoted: msg }
  );
}
