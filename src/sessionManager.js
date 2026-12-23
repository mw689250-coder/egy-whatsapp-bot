import fs from 'fs/promises';
import path from 'path';
import pino from 'pino';
import qrcodeTerminal from 'qrcode-terminal';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import { config } from './config.js';
import { handleIncomingMessage } from './handler.js';
import { cacheIncomingMessage } from './messageStore.js';

/**
 * Multi-session Baileys manager:
 * - Main session (`main`)
 * - Sub-sessions created via `.تنصيب [phone]` using Pairing Codes
 * - Honors `config.maxSessions` limit just like the screenshot
 */
export class SessionManager {
  constructor() {
    this.sessions = new Map(); // id -> { sock, connected, isMain, dir }
    this.logger = pino({ level: config.logLevel });
    this.waVersion = null;
  }

  async init() {
    await fs.mkdir(config.sessionsDir, { recursive: true });
    await fs.mkdir(config.dataDir, { recursive: true });
    try {
      const { version } = await fetchLatestBaileysVersion();
      this.waVersion = version;
    } catch {
      this.waVersion = undefined;
    }
  }

  getActiveCount() {
    let count = 0;
    for (const s of this.sessions.values()) {
      if (s.connected) count += 1;
    }
    return count;
  }

  listSessions() {
    return [...this.sessions.entries()].map(([id, info]) => ({
      id,
      connected: info.connected,
      isMain: info.isMain,
    }));
  }

  async startMainSession() {
    const dir = path.join(config.sessionsDir, 'main');
    await fs.mkdir(dir, { recursive: true });
    return this._startSocket('main', dir, {
      isMain: true,
      pairingPhone: config.mainBotPhone || null,
      printQR: !config.mainBotPhone,
    });
  }

  /**
   * Restore previously paired sub-sessions saved under sessions/sub_<phone>.
   */
  async restoreSubSessions() {
    const entries = await fs.readdir(config.sessionsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name === 'main') continue;
      if (!entry.name.startsWith('sub_')) continue;
      const phone = entry.name.replace('sub_', '');
      const dir = path.join(config.sessionsDir, entry.name);
      const credsPath = path.join(dir, 'creds.json');
      try {
        await fs.access(credsPath);
        await this._startSocket(phone, dir, { isMain: false, printQR: false });
      } catch {
        // Incomplete/abandoned pairing folder — ignore
      }
    }
  }

  /**
   * Create a new pairing session via `.تنصيب` and return the 8-char WhatsApp pairing code.
   */
  async createPairingSession(phone, { notifyChat, notifySock } = {}) {
    const cleanPhone = String(phone).replace(/[^\d]/g, '');
    if (this.sessions.has(cleanPhone)) {
      const existing = this.sessions.get(cleanPhone);
      if (existing.connected) {
        throw new Error(`الرقم +${cleanPhone} مربوط وشغّال بالفعل!`);
      }
      try {
        existing.sock.end(new Error('re-pair'));
      } catch {
        // ignore
      }
      this.sessions.delete(cleanPhone);
    }

    const dir = path.join(config.sessionsDir, `sub_${cleanPhone}`);
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    await fs.mkdir(dir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(dir);
    const sock = makeWASocket({
      version: this.waVersion,
      auth: state,
      logger: this.logger,
      printQRInTerminal: false,
      browser: Browsers.ubuntu('Chrome'),
      syncFullHistory: false,
      markOnlineOnConnect: true,
    });

    const record = { sock, connected: false, isMain: false, dir };
    this.sessions.set(cleanPhone, record);
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const msg of messages) {
        if (!msg.message) continue;
        cacheIncomingMessage(msg).catch(() => {});
        await handleIncomingMessage(sock, msg, this);
      }
    });

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update;
      if (connection === 'open') {
        record.connected = true;
        console.log(`✅ [جلسة +${cleanPhone}] تم الاتصال بنجاح!`);
        if (notifySock && notifyChat) {
          await notifySock
            .sendMessage(notifyChat, {
              text: `🎉 تم ربط الرقم *+${cleanPhone}* بنجاح! البوت شغّال عليه الآن ✅\nاكتب *${config.prefix}اوامر* عشان تشوف كل الأوامر.`,
            })
            .catch(() => {});
        }
      } else if (connection === 'close') {
        record.connected = false;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        if (loggedOut) {
          console.log(`🚪 [جلسة +${cleanPhone}] تم تسجيل الخروج — حذف البيانات.`);
          this.sessions.delete(cleanPhone);
          await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
        } else if (this.sessions.has(cleanPhone)) {
          console.log(`🔄 [جلسة +${cleanPhone}] انقطاع مؤقت (${statusCode}) — إعادة الاتصال...`);
          setTimeout(() => {
            if (this.sessions.has(cleanPhone)) {
              this._startSocket(cleanPhone, dir, {
                isMain: false,
                printQR: false,
                notifyChat: record.connected ? null : notifyChat,
                notifySock: record.connected ? null : notifySock,
              }).catch(() => {});
            }
          }, 4000);
        }
      }
    });

    // Give socket a moment to initialize before requesting pairing code
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const code = await sock.requestPairingCode(cleanPhone);
    return code;
  }

  async _startSocket(
    id,
    dir,
    { isMain = false, pairingPhone = null, printQR = false, notifyChat = null, notifySock = null } = {}
  ) {
    const { state, saveCreds } = await useMultiFileAuthState(dir);
    const sock = makeWASocket({
      version: this.waVersion,
      auth: state,
      logger: this.logger,
      printQRInTerminal: false,
      browser: Browsers.ubuntu('Chrome'),
      syncFullHistory: false,
      markOnlineOnConnect: true,
    });

    const record = { sock, connected: false, isMain, dir };
    this.sessions.set(id, record);
    sock.ev.on('creds.update', saveCreds);

    // Optional pairing code login for main bot
    if (isMain && pairingPhone && !state.creds.registered) {
      setTimeout(async () => {
        try {
          const code = await sock.requestPairingCode(pairingPhone);
          const formatted = code.match(/.{1,4}/g)?.join('-') || code;
          console.log(`\n🔑 كود ربط البوت الرئيسي (+${pairingPhone}): ${formatted}\n`);
        } catch (err) {
          console.error('❌ فشل توليد كود الربط للبوت الرئيسي:', err.message);
        }
      }, 2500);
    }

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const msg of messages) {
        if (!msg.message) continue;
        cacheIncomingMessage(msg).catch(() => {});
        await handleIncomingMessage(sock, msg, this);
      }
    });

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr && printQR && isMain) {
        console.log('\n📱 امسح رمز QR ده من واتساب (الأجهزة المرتبطة):\n');
        qrcodeTerminal.generate(qr, { small: true });
      }

      if (connection === 'open') {
        record.connected = true;
        console.log(`✅ [${isMain ? 'البوت الرئيسي' : `جلسة +${id}`}] متصل وشغّال!`);
        if (notifySock && notifyChat) {
          const targetChat = notifyChat;
          const senderSock = notifySock;
          notifyChat = null;
          notifySock = null;
          await senderSock
            .sendMessage(targetChat, {
              text: `🎉 تم ربط الرقم *+${id}* بنجاح! البوت شغّال عليه الآن ✅\nاكتب *${config.prefix}اوامر* عشان تشوف كل الأوامر.`,
            })
            .catch(() => {});
        }
      } else if (connection === 'close') {
        record.connected = false;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;

        if (loggedOut) {
          console.log(`🚪 [${isMain ? 'البوت الرئيسي' : `جلسة +${id}`}] تم تسجيل الخروج.`);
          this.sessions.delete(id);
          await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
          if (isMain) {
            console.log('⚠️ امسح مجلد sessions/main وأعد التشغيل للربط من جديد.');
          }
        } else {
          console.log(
            `🔄 [${isMain ? 'البوت الرئيسي' : `جلسة +${id}`}] إعادة الاتصال خلال 4 ثوانٍ... (كود: ${statusCode})`
          );
          setTimeout(() => {
            this._startSocket(id, dir, { isMain, pairingPhone: null, printQR }).catch(() => {});
          }, 4000);
        }
      }
    });

    return sock;
  }

  async deleteSession(id) {
    const cleanId = String(id).replace(/[^\d]/g, '');
    const record = this.sessions.get(cleanId);
    const dir = path.join(config.sessionsDir, `sub_${cleanId}`);
    if (record) {
      try {
        await record.sock.logout();
      } catch {
        // ignore
      }
      try {
        record.sock.end(new Error('deleted'));
      } catch {
        // ignore
      }
      this.sessions.delete(cleanId);
    }
    try {
      await fs.access(dir);
      await fs.rm(dir, { recursive: true, force: true });
      return true;
    } catch {
      return Boolean(record);
    }
  }
}
