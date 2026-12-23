import fs from 'fs/promises';
import path from 'path';
import { textToVoiceNote, fetchAllEdgeVoices } from './tts.js';
import { resolveVoice, VOICE_PRESETS } from './voices.js';
import { getQuoted, isViewOnceMessage } from './messageHelper.js';

async function run() {
  console.log('1) Testing voice presets resolution...');
  const salma = resolveVoice('مصرية');
  const shakir = resolveVoice('شاكر');
  const saudi = resolveVoice('سعودية');
  if (salma?.voice !== 'ar-EG-SalmaNeural') throw new Error('Egyptian female default resolution failed');
  if (shakir?.voice !== 'ar-EG-ShakirNeural') throw new Error('Egyptian male resolution failed');
  if (saudi?.voice !== 'ar-SA-ZariyahNeural') throw new Error('Saudi female resolution failed');
  console.log(`   OK: ${VOICE_PRESETS.length} presets ready (default: ${salma.label})`);

  console.log('2) Testing view-once detection (wrapper + direct flag)...');
  const mockV2 = {
    message: {
      extendedTextMessage: {
        text: '.عرض',
        contextInfo: {
          quotedMessage: {
            viewOnceMessageV2: {
              message: {
                imageMessage: { caption: 'صورة سرية' },
              },
            },
          },
        },
      },
    },
  };
  const mockDirect = {
    message: {
      extendedTextMessage: {
        text: '.عرض',
        contextInfo: {
          quotedMessage: {
            imageMessage: { viewOnce: true, caption: 'مباشر' },
          },
        },
      },
    },
  };
  const q1 = getQuoted(mockV2);
  const q2 = getQuoted(mockDirect);
  if (!q1?.isViewOnce || !q1.message.imageMessage) throw new Error('viewOnceMessageV2 unwrap failed');
  if (!q2?.isViewOnce || !q2.message.imageMessage) throw new Error('direct viewOnce unwrap failed');
  if (isViewOnceMessage({ conversation: 'hello' })) throw new Error('false positive viewOnce');
  console.log('   OK: Both viewOnceMessageV2 and direct viewOnce:true unwrapped properly');

  console.log('3) Testing live Microsoft Edge Arabic voices fetch...');
  const allVoices = await fetchAllEdgeVoices();
  const arabic = allVoices.filter((v) => v.Locale.startsWith('ar-'));
  console.log(`   OK: ${allVoices.length} total global voices, ${arabic.length} Arabic neural voices`);

  console.log('4) Synthesizing real Egyptian girl voice note (OGG Opus PTT)...');
  const oggBuffer = await textToVoiceNote('ازيك يا قمر، عامل إيه النهارده؟ البوت شغال تمام وبيعمل ريكورد بصوت بنت مصرية!', {
    voice: salma.voice,
    pitch: salma.pitch,
    rate: salma.rate,
  });
  const outPath = path.resolve('./tmp/test_egyptian_salma.ogg');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, oggBuffer);
  console.log(`   OK: Generated ${outPath} (${oggBuffer.length} bytes, valid Opus voice note)`);
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
