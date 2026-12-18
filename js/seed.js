/* ============================================================
   seed.js — اجرای اول: بارگذاری جزوه نمونه واقعی + هایلایت‌ها
   صفحه «جزوه‌ها» هیچ‌وقت خالی نیست؛ داده‌ها واقعی‌اند و بعداً
   توسط کاربر/پله‌های بعدی افزایش می‌یابند.
   ============================================================ */

import { getAll, put, putMany, get } from './db.js';

const uid = (p) =>
  `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

/* ---------- درس‌ها ---------- */
const LESSONS = [
  { id: 'lesson_ai', name: 'مبانی هوش مصنوعی', order: 1 },
  { id: 'lesson_calc', name: 'ریاضیات گسسته', order: 2 },
];

/* ---------- جزوه نمونه واقعی (متنی) ---------- */
function sampleNote() {
  const now = Date.now();
  const id = 'note_sample_ai_1';

  const blocks = [
    { id: 'b1', type: 'h2', text: 'یادگیری ماشین چیست؟' },
    {
      id: 'b2',
      type: 'para',
      text: 'یادگیری ماشین شاخه‌ای از هوش مصنوعی است که به سیستم‌ها اجازه می‌دهد بدون برنامه‌نویسی صریح، مستقیماً از داده‌ها یاد بگیرند و الگوها را استخراج کنند.',
    },
    {
      id: 'b3',
      type: 'para',
      text: 'برای ارزیابی مدل، داده‌ها به سه بخش آموزش، اعتبارسنجی و آزمون تقسیم می‌شوند؛ اعتبارسنجی برای تنظیم ابرپارامترها و آزمون برای سنجش نهایی به کار می‌رود.',
    },
    { id: 'b4', type: 'h2', text: 'سه دسته اصلی' },
    {
      id: 'b5',
      type: 'bullet',
      text: 'یادگیری نظارت‌شده: برچسب‌دار مانند تشخیص ایمیل اسپم یا پیش‌بینی قیمت.',
    },
    {
      id: 'b6',
      type: 'bullet',
      text: 'یادگیری بدون نظارت: بدون برچسب، مانند خوشه‌بندی کاربران.',
    },
    {
      id: 'b7',
      type: 'bullet',
      text: 'یادگیری تقویتی: عامل با بازخورد محیط یاد می‌گیرد؛ مثال: بازی‌های راهبردی.',
    },
    { id: 'b8', type: 'h2', text: 'چالش‌های رایج' },
    {
      id: 'b9',
      type: 'para',
      text: 'بیش‌برازش وقتی رخ می‌دهد که مدل نویز داده‌های آموزش را به‌جای الگوی کلی حفظ کند؛ برای جلوگیری از آن از تنظیم منظم، داده‌های بیشتر و توقف زودهنگام استفاده می‌کنیم.',
    },
    {
      id: 'b10',
      type: 'check',
      text: 'تفاوت دقت و صداقت (precision) را با مثال بنویسم.',
      done: false,
    },
    {
      id: 'b11',
      type: 'check',
      text: 'یک مثال از یادگیری تقویتی در زندگی روزمره پیدا کنم.',
      done: true,
    },
  ];

  // آفست‌ها با جستجوی عبارت داخل متن بلوک پیدا می‌شوند (بدون شمارش دستی)
  const specs = [
    { blockId: 'b2', find: 'بدون برنامه‌نویسی صریح' },
    { blockId: 'b3', find: 'آموزش، اعتبارسنجی و آزمون' },
    { blockId: 'b9', find: 'بیش‌برازش' },
  ];

  const highlights = [];
  for (const [i, spec] of specs.entries()) {
    const block = blocks.find((b) => b.id === spec.blockId);
    if (!block) continue;
    const start = block.text.indexOf(spec.find);
    if (start < 0) continue;
    highlights.push({
      id: `hl_sample_${i + 1}`,
      noteId: id,
      lessonId: 'lesson_ai',
      blockId: spec.blockId,
      start,
      end: start + spec.find.length,
      kind: 'mahak',
      note: '',
      createdAt: now,
      // برنامه مرور بعداً در پله «محک» تعیین می‌شود؛ فعلاً کارت سررسیدی نیست.
      nextReviewAt: null,
      lastResult: null,
    });
  }

  return {
    note: {
      id,
      lessonId: 'lesson_ai',
      title: 'درس ۱ — یادگیری ماشین چیست؟',
      kind: 'text',
      blocks,
      thumbUrl: null,
      progress: 0, // درصد پیشرفت مطالعه (۰–۱۰۰)
      lastPage: null,
      createdAt: now - 86400000,
      updatedAt: now - 3600000,
      lastOpenedAt: now, // کارت «ادامه مطالعه» از همین‌جا خوانده می‌شود
    },
    highlights,
  };
}

/* ---------- دو جزوه کوتاه دیگر تا شمارنده‌های درس واقعی باشند ---------- */
function shortNotes() {
  const now = Date.now();
  return [
    {
      id: 'note_sample_ai_2',
      lessonId: 'lesson_ai',
      title: 'درس ۲ — نظارت‌شده در یک نگاه',
      kind: 'text',
      blocks: [
        { id: 'c1', type: 'para', text: 'در یادگیری نظارت‌شده، مدل یک تابع از ویژگی‌ها به برچسب یاد می‌گیرد و خطا روی داده‌های دیده‌نشده سنجیده می‌شود.' },
        { id: 'c2', type: 'para', text: 'خطای میانگین مربعات برای پیوسته و آنتروپی متقاطع برای طبقه‌بندی کاربرد دارند.' },
      ],
      thumbUrl: null,
      progress: 35,
      lastPage: null,
      createdAt: now - 7200000,
      updatedAt: now - 7200000,
      lastOpenedAt: null,
    },
    {
      id: 'note_sample_calc_1',
      lessonId: 'lesson_calc',
      title: 'فصل ۱ — مجموعه‌ها و نگاشت‌ها',
      kind: 'text',
      blocks: [
        { id: 'd1', type: 'h2', text: 'مجموعه‌ها' },
        { id: 'd2', type: 'para', text: 'مجموعه مجموعه‌ای از اجزای متمایز است؛ اجتماع، اشتراک و تفاوت سه عملیات پایه روی مجموعه‌ها هستند.' },
        { id: 'd3', type: 'para', text: 'نگاشت هر عضو دامنه را به یک عضو مقدار متناظر می‌برد؛ نگاشت یک‌به‌یک و پوشا تعریف‌های کلیدی‌اند.' },
      ],
      thumbUrl: null,
      progress: 0,
      lastPage: null,
      createdAt: now - 172800000,
      updatedAt: now - 172800000,
      lastOpenedAt: null,
    },
  ];
}

/**
 * اگر پایگاه خالی است، داده نمونه را می‌سازد.
 * با فلگ `settings.seeded` یک‌بار اجرا می‌شود.
 */
export async function ensureSeeded() {
  const flag = await get('settings', 'seeded');
  if (flag && flag.value === true) return false;

  const [lessons, notes, highlights] = await Promise.all([
    getAll('lessons'),
    getAll('notes'),
    getAll('highlights'),
  ]);
  if (lessons.length || notes.length || highlights.length) {
    // داده‌ای از قبل هست (مثلاً از بکاپ) — فقط فلگ را بزن.
    await put('settings', { key: 'seeded', value: true });
    return false;
  }

  const sample = sampleNote();
  const extras = shortNotes();

  await Promise.all([
    putMany('lessons', LESSONS),
    putMany('notes', [sample.note, ...extras]),
    putMany('highlights', sample.highlights),
    put('settings', { key: 'seeded', value: true }),
  ]);

  return true;
}

export { uid };
