/* داده‌ها و وضعیت مرکزی برنامه */
export const COURSES = [
    { id: 'all', name: 'همه جزوه‌ها', color: '#38bdf8', soft: 'rgba(56,189,248,0.16)', readiness: 100, locked: true },
    { id: 'guide', name: 'راهنمای ویژار', color: '#34d399', soft: 'rgba(52,211,153,0.16)', readiness: 100, locked: false }
];

export const NOTES = [
    {
        id: 'n_guide',
        courseId: 'guide',
        courseName: 'راهنمای ویژار',
        type: 'text',
        title: 'راهنمای کامل کار با ویژار',
        pages: 1,
        kind: 'متنی',
        ready: 100,
        currentPage: 0,
        bookmarks: [],
        paragraphs: [
            {
                id: 'pg1',
                text: 'به ویژار خوش آمدید! اینجا فضای جزوه‌نویس و دستیار مطالعاتی شماست. برای شروع می‌توانید همین متن را ویرایش کنید، از دکمه «+» جزوه جدید بسازید یا وارد حالت مطالعه متمرکز «ژرفا» شوید.',
                excerpt: false,
                marks: []
            }
        ]
    }
];

export let MAHAK_QUEUE = [
    {
        id: 'mg1',
        kind: 'text',
        course: 'راهنمای ویژار',
        sentence: 'در حالت ژرفا می‌توانید کلمات کلیدی را برای خودسنجی فعال در تب محک انتخاب کنید.',
        term: 'محک'
    }
];

export function setMahakQueue(nextQueue) {
    MAHAK_QUEUE = nextQueue;
}

export const state = {
    theme: 'lapis-dark',
    font: 'dastkhat',
    header: 'dual',
    isPlus: false,
    aiQuota: 5,
    aiCache: {},
    activeTab: 'notes',
    filterCourse: 'all',
    notesSort: 'catOrder', // 'recent' | 'alpha' | 'catOrder'
    activeNoteId: null,
    inZharfa: false,
    zharfaTool: 'mahak',
    mahakIdx: 0,
    mahakRevealed: false,
    mahakKnow: 0,
    mahakForgot: []
};
