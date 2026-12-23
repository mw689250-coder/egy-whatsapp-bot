import { config } from './config.js';
import { SessionManager } from './sessionManager.js';

async function main() {
  console.log(`🚀 تشغيل ${config.botName}...`);
  console.log(`📌 البادئة: ${config.prefix} | الحد الأقصى للجلسات: ${config.maxSessions}`);
  console.log(`🎙️ الصوت الافتراضي: ${config.defaultVoice} (بنت مصرية 100%)`);

  const manager = new SessionManager();
  await manager.init();
  await manager.startMainSession();
  await manager.restoreSubSessions();
}

process.on('unhandledRejection', (err) => {
  console.error('[Unhandled Rejection]:', err);
});

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]:', err);
});

main().catch((err) => {
  console.error('❌ فشل تشغيل البوت:', err);
  process.exit(1);
});
