import { getContextInfo, getGroupAdminStatus, getSenderJid, isOwner } from '../messageHelper.js';

function ensureGroup(from) {
  return from.endsWith('@g.us');
}

function getTargetJids(msg) {
  const ctx = getContextInfo(msg.message);
  const targets = new Set(ctx?.mentionedJid || []);
  if (ctx?.participant) targets.add(ctx.participant);
  return [...targets];
}

/**
 * `.منشن [رسالة]` — Tag all members in the group.
 */
export async function handleMentionAll({ sock, msg, from, argsText }) {
  if (!ensureGroup(from)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للجروبات فقط.' }, { quoted: msg });
    return;
  }
  const senderJid = getSenderJid(msg);
  const { metadata, isSenderAdmin } = await getGroupAdminStatus(sock, from, senderJid);
  if (!isSenderAdmin && !isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للمشرفين فقط.' }, { quoted: msg });
    return;
  }

  const mentions = metadata.participants.map((p) => p.id);
  const header = argsText.trim() ? `📢 *${argsText.trim()}*\n\n` : `📢 *منشن جماعي (${mentions.length})*\n\n`;
  const tags = mentions.map((id) => `@${id.split('@')[0]}`).join(' ');
  await sock.sendMessage(from, { text: header + tags, mentions }, { quoted: msg });
}

/**
 * `.طرد` — Remove mentioned or replied member (admin + bot admin required).
 */
export async function handleKick({ sock, msg, from }) {
  if (!ensureGroup(from)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للجروبات فقط.' }, { quoted: msg });
    return;
  }
  const senderJid = getSenderJid(msg);
  const { isSenderAdmin, isBotAdmin } = await getGroupAdminStatus(sock, from, senderJid);
  if (!isSenderAdmin && !isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للمشرفين فقط.' }, { quoted: msg });
    return;
  }
  if (!isBotAdmin) {
    await sock.sendMessage(from, { text: '⚠️ لازم تخليني مشرف (Admin) الأول.' }, { quoted: msg });
    return;
  }

  const targets = getTargetJids(msg);
  if (!targets.length) {
    await sock.sendMessage(from, { text: '⚠️ اعمل منشن أو رد على الشخص اللي عايز تطرده.' }, { quoted: msg });
    return;
  }

  await sock.groupParticipantsUpdate(from, targets, 'remove');
  await sock.sendMessage(from, { text: '✅ تم الطرد بنجاح.' }, { quoted: msg });
}

/**
 * `.ترقية` / `.تنزيل` — Promote or demote a member.
 */
export async function handleAdminRole({ sock, msg, from }, action) {
  if (!ensureGroup(from)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للجروبات فقط.' }, { quoted: msg });
    return;
  }
  const senderJid = getSenderJid(msg);
  const { isSenderAdmin, isBotAdmin } = await getGroupAdminStatus(sock, from, senderJid);
  if (!isSenderAdmin && !isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للمشرفين فقط.' }, { quoted: msg });
    return;
  }
  if (!isBotAdmin) {
    await sock.sendMessage(from, { text: '⚠️ لازم تخليني مشرف (Admin) الأول.' }, { quoted: msg });
    return;
  }

  const targets = getTargetJids(msg);
  if (!targets.length) {
    await sock.sendMessage(from, { text: '⚠️ اعمل منشن أو رد على العضو الأول.' }, { quoted: msg });
    return;
  }

  await sock.groupParticipantsUpdate(from, targets, action);
  await sock.sendMessage(
    from,
    { text: action === 'promote' ? '✅ تمت الترقية لإشراف.' : '✅ تم تنزيل المشرف.' },
    { quoted: msg }
  );
}

/**
 * `.قفل` / `.فتح` — Close or open group messaging (admins only / everyone).
 */
export async function handleGroupLock({ sock, msg, from }, lock) {
  if (!ensureGroup(from)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للجروبات فقط.' }, { quoted: msg });
    return;
  }
  const senderJid = getSenderJid(msg);
  const { isSenderAdmin, isBotAdmin } = await getGroupAdminStatus(sock, from, senderJid);
  if (!isSenderAdmin && !isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للمشرفين فقط.' }, { quoted: msg });
    return;
  }
  if (!isBotAdmin) {
    await sock.sendMessage(from, { text: '⚠️ لازم تخليني مشرف (Admin) الأول.' }, { quoted: msg });
    return;
  }

  await sock.groupSettingUpdate(from, lock ? 'announcement' : 'not_announcement');
  await sock.sendMessage(
    from,
    { text: lock ? '🔒 تم قفل الجروب (للمشرفين فقط).' : '🔓 تم فتح الجروب للجميع.' },
    { quoted: msg }
  );
}

/**
 * `.رابط` — Fetch group invite link.
 */
export async function handleGroupLink({ sock, msg, from }) {
  if (!ensureGroup(from)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للجروبات فقط.' }, { quoted: msg });
    return;
  }
  const senderJid = getSenderJid(msg);
  const { isBotAdmin } = await getGroupAdminStatus(sock, from, senderJid);
  if (!isBotAdmin) {
    await sock.sendMessage(from, { text: '⚠️ لازم تخليني مشرف (Admin) عشان أجيب الرابط.' }, { quoted: msg });
    return;
  }
  const code = await sock.groupInviteCode(from);
  await sock.sendMessage(from, { text: `🔗 *رابط الجروب:*\nhttps://chat.whatsapp.com/${code}` }, { quoted: msg });
}

/**
 * `.اسم_الجروب <اسم>` — Change group subject.
 */
export async function handleRenameGroup({ sock, msg, from, argsText }) {
  if (!ensureGroup(from)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للجروبات فقط.' }, { quoted: msg });
    return;
  }
  const senderJid = getSenderJid(msg);
  const { isSenderAdmin, isBotAdmin } = await getGroupAdminStatus(sock, from, senderJid);
  if (!isSenderAdmin && !isOwner(msg, sock)) {
    await sock.sendMessage(from, { text: '⚠️ الأمر ده للمشرفين فقط.' }, { quoted: msg });
    return;
  }
  if (!isBotAdmin) {
    await sock.sendMessage(from, { text: '⚠️ لازم تخليني مشرف (Admin) الأول.' }, { quoted: msg });
    return;
  }
  if (!argsText.trim()) {
    await sock.sendMessage(from, { text: '⚠️ اكتب اسم الجروب الجديد بعد الأمر.' }, { quoted: msg });
    return;
  }
  await sock.groupUpdateSubject(from, argsText.trim());
  await sock.sendMessage(from, { text: `✅ تم تغيير اسم الجروب إلى: *${argsText.trim()}*` }, { quoted: msg });
}
