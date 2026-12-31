// The words of the page itself (TASK-243): the buttons, the headings, the badges and what a screen reader hears, in the language of the
// spec. An arrow stands between two marks (U+200F), so it runs right to left between Latin names as well. English is what the files
// say; a language here gives [what the file says, what the page says], and false at the end marks words in a file that not every page has.
import { BADGES, DOCS, FRAMES, LANGS, translated } from './languages.mjs';

const AR = [
  ['&#9664; Back<', '&#9654; السابق<'], ['>Next &#9654;<', '>التالي &#9664;<'], ['>Pause</button>', '>إيقاف</button>'], ['>Loop: on</button>', '>تكرار: نعم</button>'],
  ['>Fit</button>', '>ملاءمة</button>'], ['type="button">Close</button>', 'type="button">إغلاق</button>'],
  ['title="Back (Left arrow)" aria-label="Previous step"', 'title="السابق (السهم الأيمن)" aria-label="الخطوة السابقة"'],
  ['title="Next (Right arrow)" aria-label="Next step"', 'title="التالي (السهم الأيسر)" aria-label="الخطوة التالية"'],
  ['title="Play or pause (Space)" aria-label="Play or pause"', 'title="تشغيل أو إيقاف (المسافة)" aria-label="تشغيل أو إيقاف"'],
  ['title="Loop through all steps" aria-label="Toggle loop"', 'title="تكرار كل الخطوات" aria-label="تكرار"'],
  ['title="Fit the whole picture on screen, or show it at readable size" aria-label="Toggle between the fit overview and natural-size scrolling"', 'title="الصورة كاملة على الشاشة أو بحجم مقروء" aria-label="الصورة كاملة أو بحجم مقروء"'],
  ['title="Switch between light and dark">Dark<', 'title="تبديل بين الفاتح والداكن">داكن<'], ['title="Speed" aria-label="Playback speed"', 'title="السرعة" aria-label="سرعة التشغيل"'],
  ['aria-label="Storyboard steps"', 'aria-label="خطوات القصة"'], ['aria-label="Playback controls"', 'aria-label="أزرار التشغيل"'], ['aria-label="Animated architecture diagram"', 'aria-label="مخطط متحرك"'],
  ['aria-label="Scrub within the step"', 'aria-label="التنقل داخل الخطوة"'], ['aria-label="Checkpoints in this step"', 'aria-label="محطات هذه الخطوة"'],
  ['<h3>What we add</h3>', '<h3>ما نضيفه</h3>'], ['<h3>Legend</h3>', '<h3>دليل الرموز</h3>'], ['<h3>Watch for</h3>', '<h3>انتبه إلى</h3>'], ['<h3>Connects to</h3>', '<h3>يتصل بـ</h3>'],
  ['<h3>Used in</h3>', '<h3>يظهر في</h3>'], ['<h3>Source</h3>', '<h3>المصدر</h3>'], ['>0.0 s</span>', '>0.0 ث</span>'], [".toFixed(1) + ' s';", ".toFixed(1) + ' ث';"],
  ["$('#capmeta').textContent = `Step ${cur + 1} of ${N}`", "$('#capmeta').textContent = `الخطوة ${cur + 1} من ${N}`"], ['`${DATA.title}. Step ${cur + 1} of ${N}.`', '`${DATA.title}. الخطوة ${cur + 1} من ${N}.`'],
  ["S.playing ? 'Pause' : 'Play'", "S.playing ? 'إيقاف' : 'تشغيل'"], ["'Loop: ' + (S.loop ? 'on' : 'off')", "'تكرار: ' + (S.loop ? 'نعم' : 'لا')"],
  ['title: `Step ${k}: ${DATA.steps[i].title}`', 'title: `الخطوة ${k}: ${DATA.steps[i].title}`'], ["'aria-label': `Go to step ${k}`", "'aria-label': `إلى الخطوة ${k}`"],
  ['`Go to step ${a.step}: ${a.label}`', '`إلى الخطوة ${a.step}: ${a.label}`'], ["t === 'dark' ? 'Light' : 'Dark'", "t === 'dark' ? 'فاتح' : 'داكن'"], ["`Switch to ${t === 'dark' ? 'light' : 'dark'} mode`", "`الوضع ${t === 'dark' ? 'الفاتح' : 'الداكن'}`"],
  ["natural ? 'Fit' : 'Natural size'", "natural ? 'ملاءمة' : 'الحجم الطبيعي'"], ["`About ${title}`", "`عن ${title}`"], ["`About ${n.title}`", "`عن ${n.title}`", false], ["`In ${b.title || b.id}`", "`داخل ${b.title || b.id}`"],
  ["c.to && c.from ? 'to and from' : c.to ? 'to' : 'from'", "c.to && c.from ? 'إلى ومن' : c.to ? 'إلى' : 'من'"],
  ["title: 'The route of this step in words (R)'", "title: 'مسار هذه الخطوة بالكلمات (R)'"], ["null, 'Route');", "null, 'المسار');"], ["'Nothing moves in this step.'", "'لا شيء يتحرك في هذه الخطوة.'"],
  ["{ t: '; then ' }", "{ t: '؛ ثم ' }"], ["{ t: ' → ' }", "{ t: ' \u200f←\u200f ' }"], ["{ t: 'itself' }", "{ t: 'نفسه' }"], ["', and back'", "'، ثم العودة'"], ["{ t: ', only sometimes' }", "{ t: '، أحيانًا فقط' }"],
  ["`Jump to ${c.label} (${(c.ms / 1000).toFixed(1)} s)${c.optional ? ', only sometimes' : ''}`", "`إلى ${c.label} (${(c.ms / 1000).toFixed(1)} ث)${c.optional ? '، أحيانًا فقط' : ''}`"], ["`Jump to ${c.label}${c.optional ? ' (optional)' : ''}`", "`إلى ${c.label}${c.optional ? ' (اختياري)' : ''}`"], ["', but it does not arrive'", "'، لكنه لا يصل'"],
  ["`Route: ${ws.map((w) => w.replace(/ → /g, ' to ')).join('. ')}.`", "`المسار: ${ws.map((w) => w.replace(/ \\u200f←\\u200f /g, ' إلى ')).join('. ')}.`"],
  ["'More room between the parts, or the compact picture (key S)'", "'مسافة أكبر بين الأجزاء أو صورة متقاربة (S)'", false], ["null, 'Spread');", "null, 'توسيع');", false], ["wide ? 'Compact' : 'Spread'", "wide ? 'تقريب' : 'توسيع'", false],
  // the picture in words, for a screen reader, and the titles of the boundaries
  ["' (dimmed)'", "' (باهت)'"], ["' (failed)'", "' (تعطّل)'"], ["' (gone)'", "' (أُزيل)'"], ["' (collapsed)'", "' (مطوي)'"], ['`${who(e.a)} to ${who(e.b)}', '`${who(e.a)} إلى ${who(e.b)}'],
  ["`Shows ${parts.join(', ')}.`", "`يظهر: ${parts.join('، ')}.`"], ["` Links: ${wires.join('; ')}.`", "` الوصلات: ${wires.join('؛ ')}.`"],
  ["`Collapse ${g.title || g.id} boundary`", "`طي ${g.title || g.id}`"], ["`${on ? 'Open' : 'Close'} ${g.title || g.id}` : `${on ? 'Expand' : 'Collapse'} ${g.title || g.id} boundary`", "`${on ? 'فتح' : 'إغلاق'} ${g.title || g.id}` : `${on ? 'فتح' : 'طي'} ${g.title || g.id}`"],
  // stories-page.js
  ["title: 'Choose a story', 'aria-label': 'Story'", "title: 'اختر قصة', 'aria-label': 'القصة'", false], ["'None (all wires)'", "'بلا قصة (كل الوصلات)'", false],
  ["title: 'All parts and wires', caption: 'Nothing plays here. Choose a story in the menu, or press Play, to go back to one.'", "title: 'كل الأجزاء والوصلات', caption: 'لا شيء يتحرك هنا. اختر قصة من القائمة أو اضغط تشغيل للعودة إلى قصة.'", false],
  ["textContent = 'Steps';", "textContent = 'الخطوات';", false], ["'No story'", "'بلا قصة'", false], ['${st.title} \\u00b7 step ${n} of ${st.count}', '${st.title} \\u00b7 الخطوة ${n} من ${st.count}', false],
  ['${st.title}, step ${n} of ${st.count}.', '${st.title}، الخطوة ${n} من ${st.count}.', false], ["pother, 'Other stories')", "pother, 'قصص أخرى')", false], ["all ? 'Stories' : 'Other stories'", "all ? 'القصص' : 'قصص أخرى'", false],
  // info-page.js
  ['`Back to ${DATA.up}`', '`العودة إلى ${DATA.up}`', false], ["title: 'What the diagram says beside the picture (D)'", "title: 'ما يقوله المخطط بجانب الصورة (D)'", false], ["null, 'Details');", "null, 'تفاصيل');", false],
  ["'Details \\u2022' : 'Details'", "'تفاصيل \\u2022' : 'تفاصيل'", false], ["'Details, with some about this step' : 'Details'", "'تفاصيل، وفيها ما يخص هذه الخطوة' : 'تفاصيل'", false], ["ph.textContent = 'Details';", "ph.textContent = 'تفاصيل';", false],
  ['`Step: ${st.title}`', '`الخطوة: ${st.title}`', false], ['`Story: ${story.title}`', '`القصة: ${story.title}`', false], ["'Nothing more is said about this step. Open a part to read about it.'", "'لا مزيد عن هذه الخطوة. افتح جزءًا لتقرأ عنه.'", false],
  ["'What the connections are for'", "'الغرض من الوصلات'", false], ['`${who(ed.a)} \\u2192 ${who(ed.b)}`', '`\u200f${who(ed.a)} \u200f\u2190\u200f ${who(ed.b)}`', false],
  // voice.js and view3d.js
  ["title: 'Speak each step with a local voice (V)'", "title: 'قراءة كل خطوة بصوت من جهازك (V)'", false], ["null, 'Voice: off');", "null, 'الصوت: لا');", false], ["VC.on ? 'Voice: on' : 'Voice: off'", "VC.on ? 'الصوت: نعم' : 'الصوت: لا'", false],
  ["title: 'Switch between the 3D and the flat diagram (key 3)'", "title: 'تبديل بين المخطط المجسم والمسطح (3)'", false], ["null, '3D view');", "null, 'ثلاثي الأبعاد');", false], ["on3 ? '2D view' : '3D view'", "on3 ? 'مسطح' : 'ثلاثي الأبعاد'", false],
  ["`${shut ? 'Expand' : 'Collapse'} ${name} boundary`", "`${shut ? 'فتح' : 'طي'} ${name}`", false],
];
const BADGES_AR = { new: 'جديد', changed: 'تغيّر', unchanged: 'بلا تغيير', ghost: 'ليس بعد', failed: 'تعطّل', gone: 'أُزيل',
  proposed: 'مقترح', rejected: 'مرفوض', pending: 'منتظر', 'in-progress': 'قيد التنفيذ', completed: 'نُشر', 'rolled-back': 'تم التراجع' };
// The word on the tab of a sequence frame.
const FRAMES_AR = { alt: 'بديل', opt: 'اختياري', loop: 'تكرار' };
// The words of the exports and of the sign over a folded boundary in 3D.
const EN = { step: (n) => `Step ${n}`, flow: 'Flow', then: ' → ', needed: ' (if needed)', animated: 'animated', parts: (n) => `${n} parts`, takes: (n) => `The story takes ${n} step${n > 1 ? 's' : ''}:`, note: 'plays as an image; reduced motion shows the still',
  inside: 'Inside', open: (name) => `Open the inside of ${name}`, more: (n) => ` and ${n} more` };
const DOC_AR = { step: (n) => `الخطوة ${n}`, flow: 'المسار', then: ' \u200f←\u200f ', needed: ' (عند الحاجة)', animated: 'متحرك', parts: (n) => `عدد الأجزاء: ${n}`, takes: (n) => `عدد خطوات القصة: ${n}`, note: 'يعمل كصورة، ويظهر ثابتًا لمن يطلب حركة أقل',
  inside: 'الداخل', open: (name) => `افتح داخل ${name}`, more: (n) => ` و${n} غيرها` };
// Persian, Hebrew and Urdu (TASK-245) come from the Arabic table, phrase by phrase, when a page asks for them.
const WORDS = { ar: [AR, BADGES_AR, FRAMES_AR, DOC_AR], ...Object.fromEntries(LANGS.map((l) => [l, [null, BADGES[l], FRAMES[l], DOCS[l]]])) };
const of = (lang) => WORDS[String(lang ?? '').split('-')[0]] || [[], {}, {}, EN];
export const pageWords = (lang) => of(lang)[0] ?? translated(AR, String(lang).split('-')[0]);
export const badgeWords = (lang) => of(lang)[1];
export const frameWords = (lang) => of(lang)[2];
export const docWords = (lang) => of(lang)[3];
