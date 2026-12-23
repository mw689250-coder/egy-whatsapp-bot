/**
 * Full catalog of Egyptian, Arab, and international Neural TTS voices
 * powered by Microsoft Edge TTS (100% free, no API key required).
 */
export const VOICE_PRESETS = [
  // ===== مصر (Egyptian Arabic - Default!) =====
  {
    id: 'سلمى',
    aliases: ['مصرية', 'بنت', 'بنت_مصرية', 'مصريه', 'بنت_مصريه', 'salma', 'egy', 'egypt', 'eg', 'سلمي'],
    voice: 'ar-EG-SalmaNeural',
    label: 'سلمى (بنت مصرية طبيعية 100%)',
    category: 'مصر 🇪🇬',
    gender: 'أنثى',
    pitch: '+0Hz',
    rate: '+3%',
  },
  {
    id: 'ناعمة',
    aliases: ['ناعمه', 'دلع', 'مصرية_ناعمة', 'هادية', 'هاديه', 'soft'],
    voice: 'ar-EG-SalmaNeural',
    label: 'سلمى ناعمة وهادية (مصرية)',
    category: 'مصر 🇪🇬',
    gender: 'أنثى',
    pitch: '+4Hz',
    rate: '-8%',
  },
  {
    id: 'طفلة',
    aliases: ['طفله', 'صغيرة', 'صغيره', 'بيبي', 'بنت_صغيرة', 'girl', 'kid'],
    voice: 'ar-EG-SalmaNeural',
    label: 'طفلة مصرية',
    category: 'مصر 🇪🇬',
    gender: 'أنثى',
    pitch: '+38Hz',
    rate: '+8%',
  },
  {
    id: 'مصرية_سريعة',
    aliases: ['سريعة', 'سريعه', 'حماس', 'fast'],
    voice: 'ar-EG-SalmaNeural',
    label: 'بنت مصرية سريعة وحماسية',
    category: 'مصر 🇪🇬',
    gender: 'أنثى',
    pitch: '+6Hz',
    rate: '+18%',
  },
  {
    id: 'شاكر',
    aliases: ['مصري', 'شاب', 'ولد', 'راجل', 'shakir', 'egy_m'],
    voice: 'ar-EG-ShakirNeural',
    label: 'شاكر (شاب مصري طبيعي)',
    category: 'مصر 🇪🇬',
    gender: 'ذكر',
    pitch: '+0Hz',
    rate: '+0%',
  },
  {
    id: 'عميق',
    aliases: ['فخم', 'تقيل', 'رجالي', 'معلق', 'deep'],
    voice: 'ar-EG-ShakirNeural',
    label: 'مصري عميق (معلّق/فخم)',
    category: 'مصر 🇪🇬',
    gender: 'ذكر',
    pitch: '-18Hz',
    rate: '-8%',
  },
  {
    id: 'طفل',
    aliases: ['ولد_صغير', 'boy'],
    voice: 'ar-EG-ShakirNeural',
    label: 'طفل مصري',
    category: 'مصر 🇪🇬',
    gender: 'ذكر',
    pitch: '+42Hz',
    rate: '+10%',
  },

  // ===== الخليج (Gulf) =====
  {
    id: 'سعودية',
    aliases: ['سعوديه', 'زهرية', 'زارية', 'zariyah', 'saudi_f', 'sa_f'],
    voice: 'ar-SA-ZariyahNeural',
    label: 'زارية (بنت سعودية)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'أنثى',
  },
  {
    id: 'سعودي',
    aliases: ['حامد', 'خليجي', 'hamed', 'saudi', 'sa'],
    voice: 'ar-SA-HamedNeural',
    label: 'حامد (رجل سعودي)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'ذكر',
  },
  {
    id: 'اماراتية',
    aliases: ['اماراتيه', 'فاطمة', 'fatima', 'uae_f', 'ae_f'],
    voice: 'ar-AE-FatimaNeural',
    label: 'فاطمة (بنت إماراتية)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'أنثى',
  },
  {
    id: 'اماراتي',
    aliases: ['حمدان', 'hamdan', 'uae', 'ae'],
    voice: 'ar-AE-HamdanNeural',
    label: 'حمدان (رجل إماراتي)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'ذكر',
  },
  {
    id: 'كويتية',
    aliases: ['كويتيه', 'نورة', 'noura', 'kw_f'],
    voice: 'ar-KW-NouraNeural',
    label: 'نورة (بنت كويتية)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'أنثى',
  },
  {
    id: 'كويتي',
    aliases: ['فهد', 'fahed', 'kw'],
    voice: 'ar-KW-FahedNeural',
    label: 'فهد (رجل كويتي)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'ذكر',
  },
  {
    id: 'قطرية',
    aliases: ['قطريه', 'امل', 'أمل', 'amal', 'qa_f'],
    voice: 'ar-QA-AmalNeural',
    label: 'أمل (بنت قطرية)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'أنثى',
  },
  {
    id: 'قطري',
    aliases: ['معاذ', 'moaz', 'qa'],
    voice: 'ar-QA-MoazNeural',
    label: 'معاذ (رجل قطري)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'ذكر',
  },
  {
    id: 'بحرينية',
    aliases: ['بحرينيه', 'ليلى', 'laila', 'bh_f'],
    voice: 'ar-BH-LailaNeural',
    label: 'ليلى (بنت بحرينية)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'أنثى',
  },
  {
    id: 'بحريني',
    aliases: ['علي', 'ali', 'bh'],
    voice: 'ar-BH-AliNeural',
    label: 'علي (رجل بحريني)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'ذكر',
  },
  {
    id: 'عمانية',
    aliases: ['عمانيه', 'عائشة', 'aysha', 'om_f'],
    voice: 'ar-OM-AyshaNeural',
    label: 'عائشة (بنت عمانية)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'أنثى',
  },
  {
    id: 'عماني',
    aliases: ['عبدالله', 'abdullah', 'om'],
    voice: 'ar-OM-AbdullahNeural',
    label: 'عبدالله (رجل عماني)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'ذكر',
  },
  {
    id: 'يمنية',
    aliases: ['يمنيه', 'مريم', 'maryam', 'ye_f'],
    voice: 'ar-YE-MaryamNeural',
    label: 'مريم (بنت يمنية)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'أنثى',
  },
  {
    id: 'يمني',
    aliases: ['صالح', 'saleh', 'ye'],
    voice: 'ar-YE-SalehNeural',
    label: 'صالح (رجل يمني)',
    category: 'الخليج 🇸🇦🇦🇪🇰🇼',
    gender: 'ذكر',
  },

  // ===== الشام والعراق (Levant & Iraq) =====
  {
    id: 'لبنانية',
    aliases: ['لبنانيه', 'شامية', 'شاميه', 'layla', 'lb_f'],
    voice: 'ar-LB-LaylaNeural',
    label: 'ليلى (بنت لبنانية)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'أنثى',
  },
  {
    id: 'لبناني',
    aliases: ['رامي', 'شامي', 'rami', 'lb'],
    voice: 'ar-LB-RamiNeural',
    label: 'رامي (رجل لبناني)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'ذكر',
  },
  {
    id: 'سورية',
    aliases: ['سوريه', 'اماني', 'أماني', 'amany', 'sy_f'],
    voice: 'ar-SY-AmanyNeural',
    label: 'أماني (بنت سورية)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'أنثى',
  },
  {
    id: 'سوري',
    aliases: ['ليث', 'laith', 'sy'],
    voice: 'ar-SY-LaithNeural',
    label: 'ليث (رجل سوري)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'ذكر',
  },
  {
    id: 'اردنية',
    aliases: ['اردنيه', 'سنا', 'sana', 'jo_f'],
    voice: 'ar-JO-SanaNeural',
    label: 'سنا (بنت أردنية)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'أنثى',
  },
  {
    id: 'اردني',
    aliases: ['تيم', 'taim', 'jo'],
    voice: 'ar-JO-TaimNeural',
    label: 'تيم (رجل أردني)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'ذكر',
  },
  {
    id: 'عراقية',
    aliases: ['عراقيه', 'رنا', 'rana', 'iq_f'],
    voice: 'ar-IQ-RanaNeural',
    label: 'رنا (بنت عراقية)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'أنثى',
  },
  {
    id: 'عراقي',
    aliases: ['باسل', 'bassel', 'iq'],
    voice: 'ar-IQ-BasselNeural',
    label: 'باسل (رجل عراقي)',
    category: 'الشام والعراق 🇱🇧🇸🇾🇯🇴🇮🇶',
    gender: 'ذكر',
  },

  // ===== المغرب العربي (North Africa) =====
  {
    id: 'مغربية',
    aliases: ['مغربيه', 'منى', 'مني', 'mouna', 'ma_f'],
    voice: 'ar-MA-MounaNeural',
    label: 'منى (بنت مغربية)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'أنثى',
  },
  {
    id: 'مغربي',
    aliases: ['جمال', 'jamal', 'ma'],
    voice: 'ar-MA-JamalNeural',
    label: 'جمال (رجل مغربي)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'ذكر',
  },
  {
    id: 'جزائرية',
    aliases: ['جزائريه', 'امينة', 'أمينة', 'amina', 'dz_f'],
    voice: 'ar-DZ-AminaNeural',
    label: 'أمينة (بنت جزائرية)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'أنثى',
  },
  {
    id: 'جزائري',
    aliases: ['اسماعيل', 'إسماعيل', 'ismael', 'dz'],
    voice: 'ar-DZ-IsmaelNeural',
    label: 'إسماعيل (رجل جزائري)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'ذكر',
  },
  {
    id: 'تونسية',
    aliases: ['تونسيه', 'ريم', 'reem', 'tn_f'],
    voice: 'ar-TN-ReemNeural',
    label: 'ريم (بنت تونسية)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'أنثى',
  },
  {
    id: 'تونسي',
    aliases: ['هادي', 'hedi', 'tn'],
    voice: 'ar-TN-HediNeural',
    label: 'هادي (رجل تونسي)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'ذكر',
  },
  {
    id: 'ليبية',
    aliases: ['ليبيه', 'ايمان', 'إيمان', 'iman', 'ly_f'],
    voice: 'ar-LY-ImanNeural',
    label: 'إيمان (بنت ليبية)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'أنثى',
  },
  {
    id: 'ليبي',
    aliases: ['عمر', 'omar', 'ly'],
    voice: 'ar-LY-OmarNeural',
    label: 'عمر (رجل ليبي)',
    category: 'المغرب العربي 🇲🇦🇩🇿🇹🇳🇱🇾',
    gender: 'ذكر',
  },

  // ===== لغات عالمية (International) =====
  {
    id: 'انجليزي_بنت',
    aliases: ['en_f', 'en', 'english', 'jenny', 'انجليزي'],
    voice: 'en-US-JennyNeural',
    label: 'Jenny (English US Female)',
    category: 'عالمي 🌍',
    gender: 'أنثى',
  },
  {
    id: 'انجليزي_ولد',
    aliases: ['en_m', 'guy'],
    voice: 'en-US-GuyNeural',
    label: 'Guy (English US Male)',
    category: 'عالمي 🌍',
    gender: 'ذكر',
  },
  {
    id: 'بريطاني',
    aliases: ['uk', 'sonia', 'بريطانية'],
    voice: 'en-GB-SoniaNeural',
    label: 'Sonia (English UK Female)',
    category: 'عالمي 🌍',
    gender: 'أنثى',
  },
  {
    id: 'فرنسي',
    aliases: ['فرنسية', 'fr', 'french', 'denise'],
    voice: 'fr-FR-DeniseNeural',
    label: 'Denise (French Female)',
    category: 'عالمي 🌍',
    gender: 'أنثى',
  },
  {
    id: 'تركي',
    aliases: ['تركية', 'tr', 'turkish', 'emel'],
    voice: 'tr-TR-EmelNeural',
    label: 'Emel (Turkish Female)',
    category: 'عالمي 🌍',
    gender: 'أنثى',
  },
  {
    id: 'اسباني',
    aliases: ['اسبانية', 'es', 'spanish', 'elvira'],
    voice: 'es-ES-ElviraNeural',
    label: 'Elvira (Spanish Female)',
    category: 'عالمي 🌍',
    gender: 'أنثى',
  },
  {
    id: 'الماني',
    aliases: ['المانية', 'de', 'german', 'katja'],
    voice: 'de-DE-KatjaNeural',
    label: 'Katja (German Female)',
    category: 'عالمي 🌍',
    gender: 'أنثى',
  },
  {
    id: 'ياباني',
    aliases: ['يابانية', 'ja', 'japanese', 'nanami'],
    voice: 'ja-JP-NanamiNeural',
    label: 'Nanami (Japanese Female)',
    category: 'عالمي 🌍',
    gender: 'أنثى',
  },
];

/**
 * Normalize Arabic/Latin voice lookup keys.
 */
function normalizeKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

/**
 * Find a voice preset by Arabic/English alias or exact Edge ShortName.
 */
export function resolveVoice(query) {
  if (!query) return null;
  const raw = String(query).trim();
  const norm = normalizeKey(raw);

  // Exact Edge Neural voice name like ar-EG-SalmaNeural or en-US-AriaNeural
  if (/^[a-z]{2,3}-[a-z]{2,4}-[a-z0-9]+neural$/i.test(raw)) {
    const existing = VOICE_PRESETS.find((v) => v.voice.toLowerCase() === raw.toLowerCase());
    if (existing) return existing;
    return {
      id: raw,
      aliases: [],
      voice: raw,
      label: raw,
      category: 'مخصص',
      gender: '-',
      pitch: '+0Hz',
      rate: '+0%',
    };
  }

  for (const preset of VOICE_PRESETS) {
    if (normalizeKey(preset.id) === norm) return preset;
    if (preset.aliases.some((alias) => normalizeKey(alias) === norm)) return preset;
  }
  return null;
}

/**
 * Format the categorized voice list for `.الاصوات`.
 */
export function formatVoicesList(prefix = '.') {
  const groups = new Map();
  for (const preset of VOICE_PRESETS) {
    if (!groups.has(preset.category)) groups.set(preset.category, []);
    groups.get(preset.category).push(preset);
  }

  let out = `🎙️ *قائمة كل الأصوات المتاحة (${VOICE_PRESETS.length} صوت)*\n`;
  out += `الافتراضي: *سلمى (بنت مصرية 100%)* 🇪🇬\n\n`;
  out += `📌 *طريقة الاستخدام:*\n`;
  out += `• ${prefix}تحويل ازيك عامل ايه *(صوت بنت مصرية تلقائياً)*\n`;
  out += `• ${prefix}تحويل شاكر ازيك يا صاحبي\n`;
  out += `• ${prefix}تحويل سعودية هلا والله\n`;
  out += `• أو اعمل رد (Reply) على أي رسالة واكتب ${prefix}تحويل\n`;
  out += `• لعرض كل أصوات مايكروسوفت (+300 صوت): ${prefix}الاصوات الكل\n\n`;

  for (const [category, items] of groups.entries()) {
    out += `╭─ *${category}*\n`;
    for (const item of items) {
      out += `│ • *${item.id}* — ${item.label}\n`;
    }
    out += `╰──────────\n`;
  }

  return out.trim();
}
