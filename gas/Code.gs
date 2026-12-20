/**
 * الهدى والبيان في معرفة أسرار القرآن — تطبيق ويب على Google Apps Script
 * يحفظ بنك الأسئلة المعدَّل في خصائص السكربت (Script Properties) مقسّمًا إلى أجزاء،
 * ويتحقق من رمز لوحة التحكم على الخادم فقط.
 */
var CHUNK = 2500;          // حجم الجزء بالأحرف (حدّ القيمة الواحدة 9 كيلوبايت)
var DEFAULT_PIN = '1234';

/* ===== التحديث التلقائي من GitHub =====
 * تُجلب واجهة البرنامج (Index وStyles وData وApp) من المستودع العام أدناه،
 * وتُحفظ في الذاكرة المؤقتة CACHE_MIN دقيقة، فيظهر أي تحديث يُرفع إلى المستودع دون إعادة نشر.
 * إن تعذّر الجلب، أو تُرك REPO فارغًا، تُستخدم الملفات المحفوظة داخل هذا المشروع.
 * المحتوى المجلوب يُعرض كما هو ولا يُنفَّذ على الخادم، ورمز لوحة التحكم والبنك المعدَّل يبقيان هنا. */
var REPO = 'ab444ba-spec/alhuda-walbayan';      // المالك/اسم المستودع
var BRANCH = 'main';
var CACHE_MIN = 5;
var PARTS = ['Styles', 'Data', 'App'];

function doGet(e) {
  var fresh = e && e.parameter && e.parameter.refresh === '1';
  var html = page_(fresh);
  return HtmlService.createHtmlOutput(html)
    .setTitle('الهدى والبيان')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function page_(fresh) {
  var idx = file_('Index', fresh);
  PARTS.forEach(function (n) {
    idx = idx.split("<?!= include('" + n + "'); ?>").join(file_(n, fresh));
  });
  return idx;
}

/** يعيد محتوى الملف من GitHub (مع ذاكرة مؤقتة)، أو من المشروع عند التعذّر */
function file_(name, fresh) {
  if (REPO && REPO.indexOf('__') < 0) {
    var c = CacheService.getScriptCache(), key = 'gh_' + name;
    if (!fresh) {
      var t = cacheGet_(c, key);
      if (t) return t;
    }
    try {
      var r = UrlFetchApp.fetch('https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/gas/' + name + '.html',
        { muteHttpExceptions: true, headers: { 'Cache-Control': 'no-cache' } });
      if (r.getResponseCode() === 200) {
        var txt = r.getContentText('UTF-8');
        if (txt.length > 50) { cachePut_(c, key, txt); return txt; }
      }
    } catch (err) { console.warn('GitHub: ' + err); }
  }
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

// الذاكرة المؤقتة تقبل 100 كيلوبايت للقيمة، فيُقسَّم الملف الكبير
function cachePut_(c, key, txt) {
  var size = 90000, n = Math.ceil(txt.length / size), map = {};
  for (var i = 0; i < n; i++) map[key + '_' + i] = txt.substr(i * size, size);
  map[key + '_n'] = String(n);
  try { c.putAll(map, CACHE_MIN * 60); } catch (err) { console.warn('cache: ' + err); }
}
function cacheGet_(c, key) {
  var n = Number(c.get(key + '_n') || 0);
  if (!n) return '';
  var keys = [];
  for (var i = 0; i < n; i++) keys.push(key + '_' + i);
  var got = c.getAll(keys), out = '';
  for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return ''; out += got[keys[j]]; }
  return out;
}

/** شغّلها مرة من المحرر لمنح إذن الاتصال بـ GitHub والتأكد من الجلب */
function testGitHub() {
  PARTS.concat(['Index']).forEach(function (n) { Logger.log(n + ': ' + file_(n, true).length + ' حرف'); });
}

function props_() { return PropertiesService.getScriptProperties(); }

/** يعيد بنك الأسئلة المحفوظ نصًّا، أو نصًّا فارغًا ليستخدم التطبيق البنك الأصلي */
function getDB() {
  var p = props_(), n = Number(p.getProperty('db_n') || 0);
  if (!n) return '';
  var parts = [];
  for (var i = 0; i < n; i++) parts.push(p.getProperty('db_' + i) || '');
  return parts.join('');
}

function checkPin(pin) {
  return String(pin) === (props_().getProperty('pin') || DEFAULT_PIN);
}

function assertPin_(pin) {
  if (!checkPin(pin)) throw new Error('الرمز غير صحيح');
}

/** يحفظ البنك كاملًا بعد التحقق من الرمز */
function saveDB(pin, json) {
  assertPin_(pin);
  var d = JSON.parse(json);
  if (!d || !d.cats || !d.items) throw new Error('بيانات غير صالحة');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var p = props_(), old = Number(p.getProperty('db_n') || 0), map = {}, n = Math.ceil(json.length / CHUNK);
    for (var i = 0; i < n; i++) map['db_' + i] = json.substr(i * CHUNK, CHUNK);
    map.db_n = String(n);
    p.setProperties(map);
    for (var j = n; j < old; j++) p.deleteProperty('db_' + j);
  } finally { lock.releaseLock(); }
  return true;
}

/** حذف التعديلات والعودة إلى البنك الأصلي */
function resetDB(pin) {
  assertPin_(pin);
  var p = props_(), n = Number(p.getProperty('db_n') || 0);
  for (var i = 0; i < n; i++) p.deleteProperty('db_' + i);
  p.deleteProperty('db_n');
  return true;
}

function setPin(oldPin, newPin) {
  assertPin_(oldPin);
  if (!newPin || String(newPin).length < 4) throw new Error('الرمز قصير');
  props_().setProperty('pin', String(newPin));
  return true;
}
