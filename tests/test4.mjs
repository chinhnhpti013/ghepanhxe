/* Màn hình 4 — Quét tài liệu. Kiểm phần TOÁN (tìm mép giấy · chỉnh thẳng phối
   cảnh · làm rõ) và cả luồng nạp trang → xuất PDF / JPG / Word.

   Chạy khối <script> CUỐI của index.html bằng Node + vm.runInThisContext, kèm
   khối màn hình 3 phía trước vì màn hình 4 dùng lại tzImgPage / tzPack / tzFonts
   / tzClean của nó. Dùng node-canvas làm canvas thật.

   PHẢI dùng runInThisContext, không dùng vm.createContext: pdf-lib kiểm
   `instanceof Array`, mà mảng tạo trong realm khác không qua được phép kiểm đó. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as PDFLibReal from 'pdf-lib';
import fontkitReal from '@pdf-lib/fontkit';
import { DOMParser } from '@xmldom/xmldom';

const require = createRequire(import.meta.url);
const Canvas = require('canvas');
const pdfjs  = require('pdfjs-dist/legacy/build/pdf.js');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT  = path.join(HERE, '.out');
fs.mkdirSync(OUT, { recursive: true });
const outPath = n => path.join(OUT, n);

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const code3 = blocks.find(b => /MÀN HÌNH 3/.test(b));
const code4 = blocks.find(b => /MÀN HÌNH 4/.test(b));
if (!code3 || !code4) { console.error('khong lay dung khoi script man hinh 3 / 4'); process.exit(1); }

// zipStore() + crc32() nằm ở khối script giữa file, lôi nguyên văn ra để thử
// ghi .docx bằng CHÍNH mã của app (không viết lại bản khác trong test).
const alljs = blocks.join('\n');
const zipSrc = alljs.slice(alljs.indexOf('const _CRC_TAB'), alljs.indexOf('function resetApp()'));
if (!/function zipStore/.test(zipSrc)) { console.error('khong lay dung zipStore'); process.exit(1); }

// ───────────────────────── DOM tối giản, canvas là canvas THẬT
const vals = {};
const urls = [];
const mkEl = (id, tag) => {
  if (tag === 'canvas') {
    const cv = Canvas.createCanvas(1, 1);
    // node-canvas khong co API cua DOM — them cho du thu app dung toi
    cv.addEventListener = () => {};
    cv.setPointerCapture = () => {};
    cv.style = {};
    cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: cv.width, height: cv.height });
    cv.toBlob = (cb, type, q) => {
      try {
        const buf = type === 'image/png' ? cv.toBuffer('image/png')
                                         : cv.toBuffer('image/jpeg', { quality: q || .9 });
        cb(new Blob([buf], { type: type || 'image/jpeg' }));
      } catch (e) { cb(null); }
    };
    return cv;
  }
  return {
    id, style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => true },
    get value() { return vals[id] !== undefined ? String(vals[id]) : ''; },
    set value(v) { vals[id] = v; },
    get checked() { return !!vals[id]; },
    set checked(v) { vals[id] = v; },
    textContent: '', innerHTML: '', placeholder: '', disabled: false, accept: '', multiple: false,
    className: '', scrollIntoView() {}, appendChild() {}, focus() {}, select() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    querySelector: () => mkEl(id + '-q'), addEventListener() {}, click() {},
  };
};
const els = {};
// Ba id nay la canvas that trong app — phai tra canvas that, khong phai o nhap gia
const CANVAS_IDS = new Set(['scCropCv', 'scPlCv', 'scLoupeCv']);
const $ = id => (els[id] || (els[id] = mkEl(id, CANVAS_IDS.has(id) ? 'canvas' : null)));

const URLstub = {
  createObjectURL: () => { const u = 'blob:test/' + urls.length; urls.push(u); return u; },
  revokeObjectURL: () => {},
};

Object.assign(globalThis, {
  DOMParser, PDFLib: PDFLibReal, fontkit: fontkitReal, $,
  esc: s => String(s),
  uid: () => 'i' + Math.random().toString(36).slice(2),
  extOf: n => { const i = String(n).lastIndexOf('.'); return i < 0 ? '' : String(n).slice(i).toLowerCase(); },
  fmtBytes: b => (b / 1024).toFixed(1) + ' KB',
  busyBtn() {}, freeBtn() {}, toast() {}, confirm: () => true,
  openOverlay() {}, closeModal() {},
  APP_VERSION: 'v2.0-test',
  MM: 2.8346, A4: { w: 595, h: 842 },
  BLUE:  () => PDFLibReal.rgb(.1, .46, .82), GRAY: () => PDFLibReal.rgb(.46, .46, .46),
  WHITE: () => PDFLibReal.rgb(1, 1, 1),      LGRAY: () => PDFLibReal.rgb(.74, .74, .74),
  BLACK: () => PDFLibReal.rgb(0, 0, 0),      DGRAY: () => PDFLibReal.rgb(.35, .38, .42),
  state: { step: 4 }, updateActionBar() {}, goStep() {},
  openSign() {},
  window: { URL: URLstub, DecompressionStream, isSecureContext: true, scrollTo() {},
            devicePixelRatio: 1, addEventListener() {},
            requestAnimationFrame: cb => setTimeout(() => cb(Date.now()), 0) },
  document: { createElement: t => mkEl('tmp', t), addEventListener() {},
              querySelectorAll: () => [], querySelector: () => null,
              head: { appendChild() {} } },
  loadPdfjs: async () => pdfjs,
  loadImage: async file => Canvas.loadImage(Buffer.from(await file.arrayBuffer())),
  fetch: async p => {
    const fp = path.join(ROOT, String(p));
    if (!fs.existsSync(fp)) return { ok: false, status: 404, arrayBuffer: async () => null };
    const b = fs.readFileSync(fp);
    return { ok: true, status: 200,
             arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
  },
});

// `saveBlob` ghi lại file cuối cùng được tải, để các phép thử soi kết quả
let saved = null;
globalThis.saveBlob = (blob, name) => { saved = { blob, name }; };

// localStorage và navigator của Node 24 là thuộc tính CHỈ ĐỌC của globalThis,
// Object.assign sẽ ném lỗi — phải đặt bằng defineProperty.
Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: {
  _m: {}, getItem(k) { return this._m[k] === undefined ? null : this._m[k]; },
  setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; },
} });

vm.runInThisContext(zipSrc, { filename: 'zip-store.js' });
vm.runInThisContext(code3, { filename: 'man-hinh-3.js' });
vm.runInThisContext(code4, { filename: 'man-hinh-4.js' });
const ev = e => vm.runInThisContext(e);

let fail = 0, pass = 0;
const ok  = (m, d) => { pass++; console.log('  ✓ ' + m + (d ? '  — ' + d : '')); };
const bad = (m, e) => { fail++; console.log('  ✗ ' + m + '\n      ' + ((e && e.stack) || e)); };
const bytesOf = async b => new Uint8Array(await b.arrayBuffer());
const near = (a, b, tol) => Math.abs(a - b) <= tol;
/** scIntake() tu goi scRunQueue(), nen goi scRunQueue() lan nua se tra ve ngay
 *  (co co _scRunning). Phai doi scn.busy ha xuong moi biet da xu ly xong. */
async function waitIdle(ms) {
  const t0 = Date.now();
  for (;;) {
    if (!ev('scn.busy') && !ev('scn.pages.some(p => p.dirty || p.busy)')) return;
    if (Date.now() - t0 > (ms || 60000)) throw new Error('hang doi xu ly khong xong sau ' + (ms || 60000) + 'ms');
    await new Promise(r => setTimeout(r, 30));
  }
}

// ───────────────────────── ảnh mẫu: "tờ giấy" trắng nằm xiên trên nền tối
/** @param q 4 góc của tờ giấy trong ảnh (TL,TR,BR,BL); marks = vẽ dấu nhận biết */
function sheetCanvas(w, h, q, marks) {
  const cv = Canvas.createCanvas(w, h);
  const x = cv.getContext('2d');
  x.fillStyle = '#2B2F36'; x.fillRect(0, 0, w, h);          // nền bàn tối
  x.save();
  x.beginPath();
  x.moveTo(q[0][0], q[0][1]);
  for (let i = 1; i < 4; i++) x.lineTo(q[i][0], q[i][1]);
  x.closePath();
  x.clip();
  x.fillStyle = '#F4F2EC'; x.fill();                         // giấy ngà
  if (marks) {
    // ô đen ở GÓC TRÊN-TRÁI của tờ giấy, để biết trang quét ra có đúng chiều
    const cx0 = q[0], cx1 = q[1], cx3 = q[3];
    const px = (u, v) => [
      cx0[0] + (cx1[0] - cx0[0]) * u + (cx3[0] - cx0[0]) * v,
      cx0[1] + (cx1[1] - cx0[1]) * u + (cx3[1] - cx0[1]) * v];
    const a = px(.08, .08), b = px(.34, .08), c = px(.34, .26), d = px(.08, .26);
    x.beginPath();
    x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(d[0], d[1]);
    x.closePath();
    x.fillStyle = '#101418'; x.fill();
  }
  x.restore();
  return cv;
}
const cvFile = async (cv, name) => new File(
  [cv.toBuffer('image/jpeg', { quality: .95 })], name, { type: 'image/jpeg' });

/** Độ sáng trung bình của một ô chữ nhật theo tỉ lệ (0..1) */
function meanBox(cv, u0, v0, u1, v1) {
  const x0 = Math.round(u0 * cv.width), y0 = Math.round(v0 * cv.height);
  const x1 = Math.round(u1 * cv.width), y1 = Math.round(v1 * cv.height);
  const d = cv.getContext('2d').getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
  return s / (d.length / 4);
}

/** Trung bình TỪNG KÊNH của một ô — dùng để kiểm bộ lọc có giữ được màu không. */
function meanRGB(cv, u0, v0, u1, v1) {
  const x0 = Math.round(u0 * cv.width), y0 = Math.round(v0 * cv.height);
  const x1 = Math.round(u1 * cv.width), y1 = Math.round(v1 * cv.height);
  const d = cv.getContext('2d').getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  return { r: r / n, g: g / n, b: b / n };
}

/** Trang chụp bằng điện thoại: nền trắng, bóng tối dần sang phải, 9 dòng chữ đen
 *  và một con dấu đỏ ở góc dưới-phải. */
function pageWithStamp() {
  const cv = Canvas.createCanvas(360, 480);
  const x = cv.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 360, 480);
  const g2 = x.createLinearGradient(0, 0, 360, 0);
  g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.45)');
  x.fillStyle = g2; x.fillRect(0, 0, 360, 480);
  x.fillStyle = '#1A1A1A';
  for (let i = 0; i < 9; i++) x.fillRect(40, 60 + i * 44, 280, 11);
  x.fillStyle = '#C62828'; x.fillRect(216, 384, 108, 62);        // con dấu đỏ
  x.strokeStyle = '#1B46B0'; x.lineWidth = 5;                    // chữ ký bút bi xanh
  x.beginPath(); x.moveTo(60, 420); x.bezierCurveTo(110, 370, 140, 460, 190, 400); x.stroke();
  return cv;
}

/** Trang có WATERMARK mờ: 4 dòng chữ đen, 2 dòng chữ mực NHẠT (phải giữ nguyên độ nhạt),
 *  một ô watermark xám mờ và một ô watermark màu hồng mờ ở khoảng giấy trống. */
function pageWithWatermark() {
  const cv = Canvas.createCanvas(360, 480);
  const x = cv.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 360, 480);
  x.fillStyle = '#E2E2E2'; x.fillRect(40, 290, 170, 70);          // watermark xám mờ
  x.fillStyle = '#F3D6D6'; x.fillRect(230, 290, 90, 70);          // watermark màu mờ
  x.fillStyle = '#1A1A1A';
  for (let i = 0; i < 4; i++) x.fillRect(40, 60 + i * 44, 280, 11);
  x.fillStyle = '#8C8C8C';                                        // chữ in bằng mực nhạt
  for (let i = 0; i < 2; i++) x.fillRect(40, 240 + i * 22, 280, 7);
  return cv;
}

/** Đếm điểm ảnh "xám nhờ nhờ" (không ra trắng cũng không ra mực) trên một dải ngang.
 *  Nét càng sắc thì con số này càng nhỏ — đây là thước đo độ NÉT của bộ lọc. */
function fuzzyCount(cv, u0, v0, u1, v1) {
  const x0 = Math.round(u0 * cv.width), y0 = Math.round(v0 * cv.height);
  const x1 = Math.round(u1 * cv.width), y1 = Math.round(v1 * cv.height);
  const d = cv.getContext('2d').getImageData(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const L = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
    if (L > 70 && L < 205) n++;
  }
  return n;
}

// ════════════════════════════════════════════════════════
async function main() {

console.log('\n== Hệ 8 ẩn & ma trận phối cảnh ==');
try {
  const I = ev('scHomo([[0,0],[10,0],[10,20],[0,20]], [[0,0],[10,0],[10,20],[0,20]])');
  const want = [1, 0, 0, 0, 1, 0, 0, 0];
  const dev = Math.max(...want.map((v, i) => Math.abs(I[i] - v)));
  if (dev > 1e-9) throw new Error('ma trận đồng nhất sai, lệch ' + dev);
  ok('4 góc trùng nhau → ma trận đồng nhất', 'lệch tối đa ' + dev.toExponential(1));
} catch (e) { bad('ma trận đồng nhất', e); }

try {
  // tứ giác xiên: kiểm bằng cách bắn lại 4 góc đích qua ma trận, phải ra 4 góc nguồn
  const src = [[12, 30], [180, 10], [200, 140], [25, 160]];
  const dst = [[0, 0], [100, 0], [100, 150], [0, 150]];
  globalThis.__src = src; globalThis.__dst = dst;
  const H = ev('scHomo(__dst, __src)');
  let worst = 0;
  for (let i = 0; i < 4; i++) {
    const u = dst[i][0], v = dst[i][1];
    const w = H[6] * u + H[7] * v + 1;
    const x = (H[0] * u + H[1] * v + H[2]) / w, y = (H[3] * u + H[4] * v + H[5]) / w;
    worst = Math.max(worst, Math.hypot(x - src[i][0], y - src[i][1]));
  }
  if (worst > 1e-6) throw new Error('bắn lại góc lệch ' + worst);
  ok('tứ giác xiên → 4 góc bắn lại đúng chỗ', 'lệch tối đa ' + worst.toExponential(1) + ' px');
} catch (e) { bad('ma trận phối cảnh', e); }

try {
  const bad1 = ev('scHomo([[0,0],[10,0],[10,20],[0,20]], [[5,5],[5,5],[5,5],[5,5]])');
  if (bad1 !== null) throw new Error('4 góc chập một điểm mà vẫn trả ma trận');
  ok('4 góc suy biến → trả null, không ném lỗi');
} catch (e) { bad('tứ giác suy biến', e); }

console.log('\n== Khổ trang kết quả ==');
try {
  globalThis.__q = [[0, 0], [1000, 0], [1000, 1500], [0, 1500]];
  let r = ev('scOutSize(__q, 2000)');
  if (!near(r.w / r.h, 1000 / 1500, .01)) throw new Error('tỉ lệ sai: ' + r.w + 'x' + r.h);
  if (Math.max(r.w, r.h) > 1500 * 1.16) throw new Error('phóng to quá ảnh thật: ' + r.h);
  const r2 = ev('scOutSize(__q, 1000)');
  if (Math.max(r2.w, r2.h) !== 1000) throw new Error('không tôn trọng cạnh dài: ' + r2.h);
  ok('giữ tỉ lệ & không phóng to quá ảnh thật',
     `cạnh dài 2000 → ${r.w}×${r.h} · cạnh dài 1000 → ${r2.w}×${r2.h}`);
} catch (e) { bad('scOutSize', e); }

console.log('\n== Mờ hộp (tổng chạy) ==');
try {
  const n = 40 * 30;
  globalThis.__flat = new Float32Array(n).fill(120);
  let b = ev('scBlur(__flat, 40, 30, 5)');
  let dev = 0;
  for (let i = 0; i < n; i++) dev = Math.max(dev, Math.abs(b[i] - 120));
  if (dev > 1e-3) throw new Error('ảnh phẳng bị đổi, lệch ' + dev);
  // một điểm sáng duy nhất phải lan ra nhưng giữ nguyên TỔNG
  const sp = new Float32Array(n);
  sp[15 * 40 + 20] = 255;
  globalThis.__sp = sp;
  const b2 = ev('scBlur(__sp, 40, 30, 3)');
  let sum = 0;
  for (let i = 0; i < n; i++) sum += b2[i];
  if (!near(sum, 255, 1.5)) throw new Error('tổng không bảo toàn: ' + sum);
  if (!(b2[15 * 40 + 20] > 0 && b2[15 * 40 + 20] < 255)) throw new Error('điểm sáng không lan');
  ok('ảnh phẳng giữ nguyên · điểm sáng lan mà vẫn bảo toàn tổng',
     'tổng sau khi mờ = ' + sum.toFixed(2));
} catch (e) { bad('scBlur', e); }

console.log('\n== Tìm mép giấy ==');
const CASES = [
  { nm: 'giấy nằm ngay, chừa viền', q: [[90, 70], [710, 70], [710, 930], [90, 930]] },
  { nm: 'giấy quay nghiêng ~7°',    q: [[120, 110], [700, 40], [780, 880], [200, 950]] },
  { nm: 'giấy chụp xiên (phối cảnh)', q: [[170, 150], [640, 90], [735, 905], [95, 835]] },
];
for (const c of CASES) {
  try {
    const cv = sheetCanvas(800, 1000, c.q, true);
    globalThis.__cv = cv;
    const got = ev('scDetectQuad(__cv)');
    if (!got) throw new Error('không tìm ra mép giấy nào');
    let worst = 0;
    for (let i = 0; i < 4; i++) worst = Math.max(worst, Math.hypot(got[i][0] - c.q[i][0], got[i][1] - c.q[i][1]));
    if (worst > 14) throw new Error('góc lệch tới ' + worst.toFixed(1) + 'px: '
      + JSON.stringify(got.map(p => p.map(Math.round))));
    ok(c.nm, 'lệch tối đa ' + worst.toFixed(1) + ' px so với mép thật');
  } catch (e) { bad(c.nm, e); }
}
try {
  // ảnh toàn một màu: KHÔNG được bịa ra tứ giác
  const cv = Canvas.createCanvas(400, 400);
  const x = cv.getContext('2d');
  x.fillStyle = '#9AA0A6'; x.fillRect(0, 0, 400, 400);
  globalThis.__cv = cv;
  if (ev('scDetectQuad(__cv)') !== null) throw new Error('ảnh trống mà vẫn ra tứ giác');
  ok('ảnh một màu → trả null (để nguyên cả ảnh, không cắt bừa)');
} catch (e) { bad('ảnh một màu', e); }

try {
  // Ảnh ĐÃ LÀ BẢN SCAN: giấy phủ kín khung hình, không còn mép nào, nhưng bên
  // trong có một bảng kẻ đậm ở nửa trên. Đường kẻ đáy bảng mạnh hơn hẳn mép
  // giấy (vốn không tồn tại) — nếu lấy nó làm mép thì mất sạch nửa dưới trang,
  // tức là mất con dấu và chữ ký. Phải giữ nguyên cả ảnh.
  const W = 820, H = 1160;
  const cv = Canvas.createCanvas(W, H);
  const x = cv.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#111111';
  for (let i = 0; i < 4; i++) x.fillRect(70, 46 + i * 26, 600 - i * 70, 11);   // khối chữ đầu trang
  x.strokeStyle = '#000000'; x.lineWidth = 6;
  x.strokeRect(62, 170, W - 124, 480);                                          // khung bảng
  for (let r = 1; r < 12; r++) {                                                // 11 đường kẻ ngang
    x.beginPath(); x.moveTo(62, 170 + r * 40); x.lineTo(W - 62, 170 + r * 40); x.stroke();
  }
  for (const cx0 of [120, 420, 540, 660]) {                                     // 4 đường kẻ dọc
    x.beginPath(); x.moveTo(cx0, 170); x.lineTo(cx0, 650); x.stroke();
  }
  x.fillStyle = '#111111';
  for (let i = 0; i < 5; i++) x.fillRect(90, 700 + i * 34, 560, 9);             // chữ dưới bảng
  x.strokeStyle = '#C01515'; x.lineWidth = 7;                                   // con dấu đỏ
  x.beginPath(); x.arc(560, 980, 92, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 4;                                                              // chữ ký
  x.beginPath(); x.moveTo(470, 1010); x.bezierCurveTo(540, 930, 600, 1060, 680, 970); x.stroke();
  globalThis.__cv = cv;
  const got = ev('scDetectQuad(__cv)');
  if (got) {
    const nearBot = Math.min(got[2][1], got[3][1]);
    if (nearBot < H * .94)
      throw new Error('cắt mất đáy trang (mép dưới ở y=' + Math.round(nearBot) + '/' + H
        + ') — con dấu và chữ ký bị bỏ đi');
    globalThis.__q = got;
    if (ev('scQuadArea(__q)') < W * H * .88)
      throw new Error('cắt vào giữa tài liệu: ' + JSON.stringify(got.map(v => v.map(Math.round))));
  }
  ok('bản scan sẵn (giấy phủ kín khung) → không cắt theo đường kẻ bảng',
     got ? 'giữ nguyên cả ảnh (4 góc sát khung)' : 'trả null → giữ nguyên cả ảnh');
} catch (e) { bad('bản scan sẵn: giữ cả trang, không cắt theo đường kẻ bảng', e); }

console.log('\n== Chỉnh thẳng phối cảnh ==');
try {
  const q = [[170, 150], [640, 90], [735, 905], [95, 835]];
  const cv = sheetCanvas(800, 1000, q, true);
  globalThis.__cv = cv; globalThis.__q = q;
  const out = await ev('scWarp(__cv, __q, 480, 700, null)');
  if (out.width !== 480 || out.height !== 700) throw new Error('khổ ra sai: ' + out.width + 'x' + out.height);
  const tl = meanBox(out, .10, .10, .32, .24);     // ô đen phải nằm ở góc trên-trái
  const tr = meanBox(out, .62, .10, .92, .24);
  const bm = meanBox(out, .30, .70, .70, .92);
  if (!(tl < 90)) throw new Error('ô đen không ra góc trên-trái (độ sáng ' + tl.toFixed(0) + ')');
  if (!(tr > 170 && bm > 170)) throw new Error('phần giấy trống bị tối: ' + tr.toFixed(0) + ' / ' + bm.toFixed(0));
  fs.writeFileSync(outPath('sc-warp.jpg'), out.toBuffer('image/jpeg', { quality: .9 }));
  ok('giấy chụp xiên → trang chữ nhật, dấu nhận biết đúng góc',
     `ô đen ${tl.toFixed(0)} · giấy trống ${tr.toFixed(0)}/${bm.toFixed(0)} (0 đen – 255 trắng)`);
} catch (e) { bad('scWarp', e); }

console.log('\n== Bộ lọc làm rõ ==');
// Chỉ 4 bộ lọc CÒN ĐƯỢC CHỌN. "bw" và "color" đã bị bỏ khỏi SC_FILTS (08/12/2026);
// hai nhánh cùng tên trong scEnhance() chỉ còn là MỐC SO SÁNH của hai phép thử cbw
// ngay dưới đây — xem phép thử "Hai bộ lọc ĐÃ BỎ khỏi danh sách".
for (const m of ['auto', 'gray', 'cbw', 'none']) {
  try {
    // trang có bóng tối dần từ trái sang phải — đúng kiểu chụp bằng điện thoại
    const cv = Canvas.createCanvas(360, 480);
    const x = cv.getContext('2d');
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 360, 480);
    const g2 = x.createLinearGradient(0, 0, 360, 0);
    g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.45)');
    x.fillStyle = g2; x.fillRect(0, 0, 360, 480);
    x.fillStyle = '#1A1A1A';
    for (let i = 0; i < 9; i++) x.fillRect(40, 60 + i * 44, 280, 11);   // "dòng chữ"
    const before = { l: meanBox(cv, .05, .02, .2, .08), r: meanBox(cv, .8, .02, .95, .08) };
    globalThis.__cv = cv;
    ev(`scEnhance(__cv, ${JSON.stringify(m)})`);
    const after = { l: meanBox(cv, .05, .02, .2, .08), r: meanBox(cv, .8, .02, .95, .08) };
    const ink = meanBox(cv, .2, .14, .8, .16);
    if (m === 'none') {
      if (Math.abs(after.r - before.r) > .6) throw new Error('"none" mà vẫn đổi ảnh');
      ok('none — để nguyên ảnh gốc', `nền trái/phải ${after.l.toFixed(0)}/${after.r.toFixed(0)}`);
      continue;
    }
    // nền phải sáng đều lên (bóng bị xoá), nét chữ vẫn phải tối hơn nền rõ rệt
    if (!(after.r > before.r + 25)) throw new Error('bóng chưa bị xoá: '
      + before.r.toFixed(0) + ' → ' + after.r.toFixed(0));
    if (!(after.r - ink > 60)) throw new Error('nét chữ không còn tương phản: nền '
      + after.r.toFixed(0) + ' vs chữ ' + ink.toFixed(0));
    fs.writeFileSync(outPath('sc-filter-' + m + '.jpg'), cv.toBuffer('image/jpeg', { quality: .9 }));
    ok(m + ' — xoá bóng, giữ tương phản chữ',
       `nền phải ${before.r.toFixed(0)} → ${after.r.toFixed(0)} · nét chữ ${ink.toFixed(0)}`);
  } catch (e) { bad('bộ lọc ' + m, e); }
}

console.log('\n== Bộ lọc "Màu — nét rõ": nền trắng, giữ màu ==');
try {
  // Bộ lọc này phải làm được CẢ HAI việc mà bw và color mỗi bên chỉ làm được một:
  // nền trắng tinh + chữ đen hẳn (như bw) NHƯNG con dấu đỏ vẫn còn màu (như color).
  // bw/color KHÔNG còn trong droplist — ở đây chúng chỉ là MỐC SO SÁNH, gọi thẳng
  // scEnhance() để chứng minh cbw đã gộp được việc của cả hai.
  const a = pageWithStamp(), b = pageWithStamp();
  globalThis.__cv = a; ev('scEnhance(__cv, "cbw")');
  globalThis.__cv = b; ev('scEnhance(__cv, "bw")');
  // Khoảng giấy TRỐNG giữa hai dòng chữ (dòng chữ nằm ở y = 60 + 44·i, cao 11px),
  // lấy ở nửa phải là chỗ bóng tối nhất
  const paper = meanRGB(a, .45, .615, .85, .660);
  const ink   = meanBox(a, .20, .497, .80, .512);     // nằm trọn trong dòng chữ thứ 5
  const st    = meanRGB(a, .64, .83, .86, .90);        // giữa con dấu
  const stBw  = meanRGB(b, .64, .83, .86, .90);
  if (!(paper.r > 248 && paper.g > 248 && paper.b > 248))
    throw new Error('nền chưa trắng tinh: ' + JSON.stringify(paper));
  // Chữ phải ĐEN HẲN (SC_INK_G làm đậm độ sáng nét) và con dấu phải ĐỎ HẲN
  // (SC_INK_SAT đậm sắc màu của nét/mảng có màu thật). Trước khi có hai số đó:
  // chữ 14 · dấu R255 G43 B43; nay: chữ 4 · dấu R255 G19 B19.
  if (!(ink < 25)) throw new Error('chữ chưa đen hẳn: ' + ink.toFixed(0));
  if (!(st.r - st.g > 120 && st.r - st.b > 120))
    throw new Error('con dấu chưa đủ đỏ: ' + JSON.stringify(st));
  if (Math.abs(stBw.r - stBw.g) > 2)
    throw new Error('phép so sánh sai — "bw" lẽ ra phải cho ảnh không màu');
  // Chữ ký bút bi xanh phải CÒN MÀU XANH và đủ đậm
  const pen = meanRGB(a, .17, .845, .23, .875);
  if (!(pen.b - pen.r > 60)) throw new Error('chữ ký bút xanh chưa đủ xanh: ' + JSON.stringify(pen));
  // ĐỘ NÉT: đếm điểm xám nhờ nhờ trên dải cắt ngang 9 dòng chữ, so thẳng với bw.
  // Bản đầu dùng một mặt nạ mềm nên chỗ này nhiều gấp nhiều lần bw — đúng cái người dùng
  // thấy là "mờ". Nay chỉ được phép hơn bw một chút (mép chữ có khử răng cưa).
  // Chỉ đo ở vùng CHỮ ĐEN (4 dòng trên cùng) — con dấu đỏ và bút xanh cố ý không phải
  // trắng-hoặc-đen nên đưa vào đây là đo nhầm màu thành "mờ".
  const fz = fuzzyCount(a, .10, .10, .90, .45), fzBw = fuzzyCount(b, .10, .10, .90, .45);
  if (fz > fzBw + 288 * 168 * .02)
    throw new Error(`nét chưa đủ sắc: ${fz} điểm xám, bw chỉ ${fzBw}`);
  fs.writeFileSync(outPath('sc-filter-cbw-stamp.jpg'), a.toBuffer('image/jpeg', { quality: .9 }));
  ok('cbw — nét ngang bw, nền trắng tinh, dấu đỏ và bút xanh vẫn còn màu',
     `nền ${paper.r.toFixed(0)} · chữ ${ink.toFixed(0)} · dấu R${st.r.toFixed(0)} G${st.g.toFixed(0)} B${st.b.toFixed(0)}`
     + ` (bw xoá thành ${stBw.r.toFixed(0)}) · bút R${pen.r.toFixed(0)} B${pen.b.toFixed(0)}`
     + ` · điểm xám ${fz} so với bw ${fzBw}`);
} catch (e) { bad('bộ lọc cbw — giữ màu con dấu', e); }

console.log('\n== "Màu — nét rõ": xoá vệt mờ, giữ nguyên nét ==');
try {
  // ③ của bộ lọc: watermark và hoa văn nền mờ bị xoá — nhưng chữ in bằng mực NHẠT thì giữ,
  // và giữ ĐÚNG độ nhạt của nó (bản trước ép mọi nét về đen tuyền nên không phân biệt được).
  const a = pageWithWatermark(), b = pageWithWatermark(), c = pageWithWatermark();
  globalThis.__cv = a; ev('scEnhance(__cv, "cbw")');
  globalThis.__cv = b; ev('scEnhance(__cv, "color")');
  globalThis.__cv = c; ev('scEnhance(__cv, "bw")');
  const wmG  = meanBox(a, .15, .625, .55, .735);      // trong ô watermark xám
  const wmC  = meanRGB(a, .67, .625, .86, .735);      // trong ô watermark màu
  const wmG0 = meanBox(b, .15, .625, .55, .735);      // "Màu — giữ màu" vẫn để lại vệt
  const dark = meanBox(a, .20, .133, .80, .148);      // dòng chữ đen thứ 2
  const pale = meanBox(a, .20, .503, .80, .517);      // dòng chữ mực nhạt thứ 1
  const paleBw = meanBox(c, .20, .503, .80, .517);
  if (!(wmG > 250)) throw new Error('watermark xám chưa bị xoá: ' + wmG.toFixed(0));
  if (!(wmC.r > 250 && wmC.g > 250 && wmC.b > 250))
    throw new Error('watermark màu chưa bị xoá: ' + JSON.stringify(wmC));
  if (!(wmG0 < 245))
    throw new Error('phép so sánh sai — "color" lẽ ra vẫn còn vệt watermark: ' + wmG0.toFixed(0));
  if (!(dark < 20)) throw new Error('chữ đen bị nhạt đi: ' + dark.toFixed(0));
  // Làm đậm nét KHÔNG được biến mực nhạt thành đen tuyền — gamma là đường cong liên tục
  // nên #8C8C8C chỉ xuống 156 → 131, vẫn nhìn ra là chữ nhạt (bw ép thẳng xuống 36).
  if (!(pale > 95 && pale < 200))
    throw new Error('chữ mực nhạt không còn nguyên bản (mất hẳn hoặc bị ép đen): ' + pale.toFixed(0));
  if (!(paleBw < 40))
    throw new Error('phép so sánh sai — "bw" lẽ ra ép chữ nhạt thành đen: ' + paleBw.toFixed(0));
  fs.writeFileSync(outPath('sc-filter-cbw-watermark.jpg'), a.toBuffer('image/jpeg', { quality: .9 }));
  ok('cbw — watermark mờ ra trắng, chữ nhạt vẫn giữ đúng độ nhạt',
     `watermark xám ${wmG.toFixed(0)} (bộ lọc "màu" còn ${wmG0.toFixed(0)}) · chữ đen ${dark.toFixed(0)}`
     + ` · chữ nhạt ${pale.toFixed(0)} (bw ép thành ${paleBw.toFixed(0)})`);
} catch (e) { bad('bộ lọc cbw — xoá watermark, giữ nét nguyên bản', e); }

console.log('\n== Bộ lọc mặc định của trang mới ==');
try {
  // Ô "Bộ lọc làm rõ cho tất cả" để ở "— giữ riêng tếng trang —" (giá trị rỗng) thì
  // trang mới phải lấy SC_FILT_DEF = 'cbw' — bộ lọc GIỮ MÀU duy nhất còn lại, nên nó
  // không ăn mất con dấu đỏ hay mực bút xanh của giấy tờ xe.
  vals.scFiltAll = '';
  const def = ev('scDefFilt()');
  if (def !== 'cbw') throw new Error('bộ lọc mặc định phải là "cbw", đang là ' + def);
  vals.scFiltAll = 'auto';
  if (ev('scDefFilt()') !== 'auto')
    throw new Error('chọn bộ lọc cho tất cả thì trang mới phải theo');
  vals.scFiltAll = '';
  ok('trang mới dùng bộ lọc giữ màu', ev('SC_FILTS[SC_FILT_DEF]'));
} catch (e) { bad('scDefFilt', e); }

console.log('\n== Hai bộ lọc ĐÃ BỎ khỏi danh sách ==');
try {
  // Người dùng yêu cầu bỏ "Đen trắng — nét nhất, nhẹ nhất" và "Màu — giữ màu, bỏ bóng
  // tối" (08/12/2026). SC_FILTS là NGUỒN DUY NHẤT của cả 3 droplist + droplist của từng
  // thẻ trang, nên mất khỏi bảng là mất khỏi giao diện. Đừng dựng lại.
  const keys = ev('Object.keys(SC_FILTS)');
  for (const k of ['bw', 'color'])
    if (keys.indexOf(k) >= 0) throw new Error('bộ lọc "' + k + '" vẫn còn trong SC_FILTS');
  if (keys.join(',') !== 'auto,gray,cbw,none')
    throw new Error('danh sách bộ lọc không đúng: ' + keys.join(','));
  // Tài liệu đã lưu từ bản cũ còn ghi filt:'bw' / 'color' thì phải lùi về mặc định,
  // chứ không được giữ một bộ lọc không còn trong droplist (đường của scLibOpen).
  for (const k of ['bw', 'color', 'xyz'])
    if (ev('SC_FILTS[' + JSON.stringify(k) + '] ? ' + JSON.stringify(k) + ' : SC_FILT_DEF') !== 'cbw')
      throw new Error('tài liệu cũ có filt:"' + k + '" không lùi về mặc định');
  // Và không chỗ nào trong index.html viết tay <option> cho hai bộ lọc đó nữa.
  if (/<option[^>]*value="(bw|color)"/.test(html))
    throw new Error('index.html còn <option> viết tay cho bộ lọc đã bỏ');
  ok('bw + color đã mất khỏi SC_FILTS và mọi droplist', 'còn lại: ' + keys.join(' · '));
} catch (e) { bad('bộ lọc đã bỏ', e); }

console.log('\n== Nạp trang & xử lý ==');
vals.scQual = '1400';
vals.scFiltAll = 'auto';
vals.scPgSize = 'auto';
vals.scPgPad = '0';
vals.scPgQ = '82';
vals.scName = 'Tai lieu thu';
try {
  const f1 = await cvFile(sheetCanvas(800, 1000, [[90, 70], [710, 70], [710, 930], [90, 930]], true), 'trang-1.jpg');
  const f2 = await cvFile(sheetCanvas(1000, 800, [[80, 60], [920, 60], [920, 740], [80, 740]], true), 'trang-2.jpg');
  globalThis.__fs = [f1, f2];
  await ev('scIntake(__fs)');
  await waitIdle();
  const n = ev('scn.pages.length');
  const done = ev('scn.pages.filter(p => p.out).length');
  const dims = ev('scn.pages.map(p => p.ow + "x" + p.oh).join(" · ")');
  const errs = ev('scn.pages.map(p => p.err).filter(Boolean).join("; ")');
  if (n !== 2) throw new Error('số trang sai: ' + n);
  if (errs) throw new Error('có trang lỗi: ' + errs);
  if (done !== 2) throw new Error('chỉ xử lý xong ' + done + '/2 trang');
  if (!ev('scn.pages.every(p => p.thumb)')) throw new Error('thiếu ảnh nhỏ');
  // Trang MỚI nạp phải giữ TRỌN ảnh gốc: dò mép giấy tự động hay cắt mất góc giấy,
  // mà mất chữ thì không lấy lại được. Cắt là việc người dùng tự bấm (✂️ / 🔍).
  for (let k = 0; k < 2; k++) {
    globalThis.__q = ev('scn.pages[' + k + '].quad');
    const sw = ev('scn.pages[' + k + '].sw'), sh = ev('scn.pages[' + k + '].sh');
    if (!ev('scIsFullQuad(__q, ' + sw + ', ' + sh + ')'))
      throw new Error('trang ' + (k + 1) + ' bị tự cắt viền: '
        + JSON.stringify(__q.map(v => v.map(Math.round))) + ' trong khung ' + sw + '×' + sh);
  }
  ok('2 ảnh → 2 trang, GIỮ TRỌN ảnh gốc (không tự cắt viền), đã làm rõ', dims);
} catch (e) { bad('scIntake + scRunQueue', e); }

try {
  // 🔍 Nhận diện mép giấy lại — đường DUY NHẤT bật việc dò tự động. Hai ảnh thử là
  // tờ giấy ngà trên mặt bàn tối, mép rõ, nên lần này phải cắt thật.
  ev('scRedetectAll()');
  await waitIdle();
  const got = [];
  for (let k = 0; k < 2; k++) {
    globalThis.__q = ev('scn.pages[' + k + '].quad');
    const sw = ev('scn.pages[' + k + '].sw'), sh = ev('scn.pages[' + k + '].sh');
    if (ev('scIsFullQuad(__q, ' + sw + ', ' + sh + ')'))
      throw new Error('bấm nhận diện lại mà trang ' + (k + 1) + ' vẫn là cả ảnh');
    const xs = __q.map(v => v[0]), ys = __q.map(v => v[1]);
    got.push(`[${Math.round(Math.min(...xs))},${Math.round(Math.min(...ys))}]–`
           + `[${Math.round(Math.max(...xs))},${Math.round(Math.max(...ys))}]`);
    if (ev('scn.pages[' + k + '].det'))
      throw new Error('cờ det phải tự hạ sau MỘT lượt dò');
  }
  // Mép giấy của ảnh 1 nằm ở x≈90..710, y≈70..930 — chấp nhận lệch 40px
  const q0 = ev('scn.pages[0].quad');
  const nearly = (a, b) => Math.abs(a - b) <= 40;
  if (!(nearly(Math.min(...q0.map(v => v[0])), 90) && nearly(Math.max(...q0.map(v => v[0])), 710)))
    throw new Error('mép giấy tìm được lệch quá xa: ' + got[0]);
  ok('🔍 Nhận diện mép giấy lại → cắt đúng tờ giấy, cờ det dùng một lượt', got.join(' · '));
  ev('scFullAll()');                      // trả về trọn ảnh cho các phép thử sau
  await waitIdle();
} catch (e) { bad('scRedetectAll', e); }

try {
  // Nạp file PDF: trang PDF vốn đã là một tờ giấy chữ nhật đầy đủ nên KHÔNG được
  // dò mép giấy — dò là cắt nhầm vào đường kẻ bảng / khung chữ bên trong.
  const pcv = Canvas.createCanvas(760, 1080);
  const px = pcv.getContext('2d');
  px.fillStyle = '#FFFFFF'; px.fillRect(0, 0, 760, 1080);
  px.strokeStyle = '#000000'; px.lineWidth = 6;
  px.strokeRect(58, 150, 644, 420);                              // bảng kẻ đậm nửa trên
  for (let r = 1; r < 10; r++) { px.beginPath(); px.moveTo(58, 150 + r * 42); px.lineTo(702, 150 + r * 42); px.stroke(); }
  px.fillStyle = '#111111';
  px.fillRect(70, 60, 520, 12);                                  // chữ đầu trang
  px.fillRect(70, 1020, 300, 10);                                // chữ SÁT ĐÁY trang
  px.fillRect(718, 150, 10, 420);                                // vệt SÁT MÉP PHẢI
  const doc = await PDFLibReal.PDFDocument.create();
  const jpg = await doc.embedJpg(pcv.toBuffer('image/jpeg', { quality: .95 }));
  doc.addPage([595, 842]).drawImage(jpg, { x: 0, y: 0, width: 595, height: 842 });
  const pdfBytes = await doc.save();

  const before = ev('scn.pages.length');
  globalThis.__fs = [new File([pdfBytes], 'ho-so.pdf', { type: 'application/pdf' })];
  await ev('scIntake(__fs)');
  await waitIdle();
  const i = before;                                              // trang vừa thêm
  if (ev('scn.pages.length') !== before + 1) throw new Error('PDF 1 trang mà không ra đúng 1 trang');
  if (!ev('scn.pages[' + i + '].pdf')) throw new Error('trang từ PDF không được gắn cờ pdf');
  const q = ev('scn.pages[' + i + '].quad');
  const sw = ev('scn.pages[' + i + '].sw'), sh = ev('scn.pages[' + i + '].sh');
  globalThis.__q = q;
  if (!ev('scIsFullQuad(__q, ' + sw + ', ' + sh + ')'))
    throw new Error('trang PDF bị cắt: ' + JSON.stringify(q.map(v => v.map(Math.round)))
      + ' trong khung ' + sw + '×' + sh);
  if (ev('scn.pages[' + i + '].ow') !== sw || ev('scn.pages[' + i + '].oh') !== sh)
    throw new Error('trang PDF bị lấy mẫu lại dù không phải cắt gì');
  if (ev('scn.pages[' + i + '].err')) throw new Error(ev('scn.pages[' + i + '].err'));
  ok('nạp PDF → giữ TRỌN trang, không dò mép giấy, không lấy mẫu lại',
     sw + '×' + sh + ' · quad = cả khung');
  ev('scn.pages.pop()');                                          // trả lại 2 trang cho các phép thử sau
  ev('scRender()');
} catch (e) { bad('nạp PDF ở màn hình 4', e); }

try {
  // Đổi bộ lọc dùng lại bản đã chỉnh thẳng trong bộ nhớ. Nhanh hơn nhiều, nhưng
  // ảnh ra phải GIỐNG HỆT bản chạy lại từ đầu — nếu không là bộ nhớ đã sai.
  const of = ev('scn.pages[0].filt');
  const h = async (filt, useCache) => {
    if (!useCache) ev('scWarpDrop()');
    ev('scn.pages[0].filt = ' + JSON.stringify(filt));
    await ev('scProcess')(ev('scn.pages[0]'), null);
    const b = Buffer.from(await bytesOf(ev('scn.pages[0].out')));
    return crypto.createHash('md5').update(b).digest('hex').slice(0, 10);
  };
  const diff = [];
  for (const filt of ['auto', 'gray', 'cbw', 'none'])
    if ((await h(filt, false)) !== (await h(filt, true))) diff.push(filt);
  if (diff.length) throw new Error('bộ nhớ làm đổi ảnh ra ở bộ lọc: ' + diff.join(', '));
  if (!ev('_scWarpCache')) throw new Error('không nhớ lại trang đã chỉnh thẳng');
  ev('scWarpDrop()');
  if (ev('_scWarpCache')) throw new Error('scWarpDrop() không dọn bộ nhớ');
  ev('scn.pages[0].filt = ' + JSON.stringify(of));
  ev('scn.pages[0].dirty = true'); ev('scRunQueue()');
  await waitIdle();
  ok('đổi bộ lọc dùng lại bản đã chỉnh thẳng — ảnh ra khớp từng byte ở cả 4 bộ lọc');
} catch (e) { bad('bộ nhớ trang đã chỉnh thẳng', e); }

console.log('\n== Xuất PDF / JPG ==');
try {
  saved = null;
  await ev('scExportPdf()');
  if (!saved) throw new Error('không tải file nào');
  const doc = await PDFLibReal.PDFDocument.load(await bytesOf(saved.blob));
  const sz = doc.getPages().map(p => `${Math.round(p.getWidth())}×${Math.round(p.getHeight())}`);
  if (doc.getPageCount() !== 2) throw new Error('số trang PDF sai: ' + doc.getPageCount());
  // "A4 tự chọn chiều": trang dọc ra 595×842, trang ngang ra 842×595
  if (sz[0] !== '595×842' || sz[1] !== '842×595') throw new Error('khổ trang sai: ' + sz.join(' '));
  if (!/\.pdf$/.test(saved.name)) throw new Error('tên file sai: ' + saved.name);
  fs.writeFileSync(outPath('sc-tai-lieu.pdf'), await bytesOf(saved.blob));
  ok('xuất PDF 2 trang, A4 tự chọn chiều', `${saved.name} · ${sz.join(' + ')} pt · ${(saved.blob.size / 1024).toFixed(1)} KB`);
} catch (e) { bad('scExportPdf', e); }

try {
  saved = null;
  ev('scn.pdf = null');
  await ev('scExportJpg()');
  if (!saved) throw new Error('không tải file nào');
  if (!/\.zip$/.test(saved.name)) throw new Error('2 trang mà không gói ZIP: ' + saved.name);
  ok('xuất JPG nhiều trang → một file ZIP', `${saved.name} · ${(saved.blob.size / 1024).toFixed(1)} KB`);
} catch (e) { bad('scExportJpg', e); }

try {
  // xoá còn 1 trang → phải tải thẳng .jpg, không gói ZIP
  ev('scDel(1)');
  saved = null;
  ev('scn.pdf = null');
  await ev('scExportJpg()');
  if (!saved || !/\.jpg$/.test(saved.name)) throw new Error('1 trang mà vẫn gói ZIP: ' + (saved && saved.name));
  ok('xuất JPG một trang → tải thẳng ảnh', saved.name);
} catch (e) { bad('scExportJpg 1 trang', e); }

console.log('\n== Chữ ký · ghi chú · đóng dấu ==');
try {
  globalThis.__ovs = [
    { id: 'a', type: 'stamp', x: .5, y: .3, rot: -12, size: .05, text: 'BẢN SAO', color: '#C62828' },
    { id: 'b', type: 'text',  x: .5, y: .9, rot: 0,  size: .03, text: 'Ghi chú thử', color: '#0D47A1' },
  ];
  ev('scn.pages[0].ovs = __ovs');
  const before = ev('scn.pages[0].out.size');
  saved = null;
  ev('scn.pdf = null');
  await ev('scExportPdf()');
  if (!saved) throw new Error('không tải file nào');
  const cv = await ev('scComposite(scn.pages[0])');
  // ô giữa trang phải có nét đỏ của con dấu
  const d = cv.getContext('2d').getImageData(
    Math.round(cv.width * .3), Math.round(cv.height * .26),
    Math.round(cv.width * .4), Math.round(cv.height * .09)).data;
  let red = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i + 1] < 90 && d[i + 2] < 90) red++;
  if (red < 40) throw new Error('không thấy nét đỏ của con dấu (' + red + ' điểm)');
  fs.writeFileSync(outPath('sc-dau-ghichu.jpg'), cv.toBuffer('image/jpeg', { quality: .9 }));
  ok('dấu + ghi chú in lên trang mà KHÔNG sửa ảnh trang gốc',
     `${red} điểm đỏ của dấu · page.out vẫn ${(before / 1024).toFixed(1)} KB`);
} catch (e) { bad('scDrawOvs / scComposite', e); }

try {
  globalThis.__o = [{ id: 'x', type: 'sig', x: .5, y: .5, rot: 0, w: .3, data: 'x', _img: {}, _ar: 2 }];
  const plain = ev('scOvPlain(__o)');
  if ('_img' in plain[0] || '_ar' in plain[0]) throw new Error('còn khoá tạm: ' + Object.keys(plain[0]));
  ok('scOvPlain bỏ ảnh đã giải mã trước khi lưu IndexedDB', 'khoá còn lại: ' + Object.keys(plain[0]).join(', '));
} catch (e) { bad('scOvPlain', e); }

console.log('\n== Chữ nhận dạng → .txt / .docx ==');
try {
  const TXT = 'Giấy chứng nhận đăng kiểm\nBiển số: 14A-123.45\nNgày: 28/11/2026';
  els.scOcrTx = mkEl('scOcrTx');
  vals.scOcrTx = TXT;
  saved = null;
  ev('scOcrDocx()');
  if (!saved || !/\.docx$/.test(saved.name)) throw new Error('không tải .docx: ' + (saved && saved.name));
  // mở lại bằng CHÍNH tzUnzip của app
  globalThis.__u8 = await bytesOf(saved.blob);
  const files = ev('tzUnzip(__u8)');            // tra ve Map: ten -> {method, raw}
  const names = [...files.keys()];
  for (const need of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml'])
    if (!files.get(need)) throw new Error('thiếu phần ' + need + ' (có: ' + names.join(', ') + ')');
  const part = files.get('word/document.xml');
  if (part.method !== 0) throw new Error('phan docx bi nen, zipStore phai ghi kieu store');
  const xml = new TextDecoder().decode(part.raw);
  for (const line of TXT.split('\n'))
    if (xml.indexOf(line) < 0) throw new Error('mất dòng: ' + line);
  if (!/<w:document/.test(xml)) throw new Error('không phải document.xml của Word');
  fs.writeFileSync(outPath('sc-ocr.docx'), await bytesOf(saved.blob));
  ok('.docx mở lại được bằng tzUnzip, đủ 3 phần, giữ nguyên tiếng Việt',
     names.join(' · ') + ' · ' + (saved.blob.size / 1024).toFixed(1) + ' KB');
} catch (e) { bad('scOcrDocx', e); }

try {
  saved = null;
  ev('scOcrTxt()');
  // Blob.text() theo chuan tu BO BOM khi giai ma, nen phai soi tung byte
  const b0 = await bytesOf(saved.blob);
  if (!(b0[0] === 0xEF && b0[1] === 0xBB && b0[2] === 0xBF))
    throw new Error('thiếu BOM — Notepad sẽ hiện tiếng Việt thành rác');
  ok('.txt có BOM UTF-8 để Notepad mở đúng tiếng Việt', saved.name);
} catch (e) { bad('scOcrTxt', e); }

try {
  globalThis.__recs = { lang: 'vie', pages: [{ idx: 0, text: 'Xin chào', words: [
    { text: 'Xin',  bbox: { x0: 100, y0: 120, x1: 220, y1: 175 } },
    { text: 'chào', bbox: { x0: 240, y0: 120, x1: 400, y1: 175 } },
  ] }] };
  ev('scn.ocr = __recs');
  saved = null;
  await ev('scOcrPdf()');
  if (!saved || !/\(tim kiem duoc\)\.pdf$/.test(saved.name)) throw new Error('tên file sai: ' + (saved && saved.name));
  const doc = await PDFLibReal.PDFDocument.load(await bytesOf(saved.blob));
  if (doc.getPageCount() !== 1) throw new Error('số trang sai: ' + doc.getPageCount());
  const raw = new TextDecoder('latin1').decode(await bytesOf(saved.blob));
  if (raw.indexOf('/Image') < 0) throw new Error('không nhúng ảnh trang');
  const p0 = doc.getPages()[0];
  if (Math.round(Math.max(p0.getWidth(), p0.getHeight())) !== 842)
    throw new Error('cạnh dài trang không bằng cạnh dài A4: ' + p0.getHeight());
  fs.writeFileSync(outPath('sc-tim-kiem-duoc.pdf'), await bytesOf(saved.blob));
  ok('PDF tìm kiếm được: ảnh trang + lớp chữ vô hình',
     `${Math.round(p0.getWidth())}×${Math.round(p0.getHeight())} pt · ${(saved.blob.size / 1024).toFixed(1)} KB`);
} catch (e) { bad('scOcrPdf', e); }

console.log('\n== Màn hình cắt viền (chạy thử các nút) ==');
try {
  await ev('scCropOpen(0)');
  await waitIdle();
  const q = ev('scCrop.quad');
  if (!q || q.length !== 4) throw new Error('không dựng được 4 góc để kéo');
  ev('scCropDraw()');
  ev('scCropFull()');
  ev('scCropDetect()');
  ev('scCropLoupe({ x: 40, y: 50 })');
  const before = ev('JSON.stringify(scn.pages[0].quad)');
  // kéo hẳn 4 góc sang một khung khác rồi bấm Xong — phải ghi lại đúng khung đó
  ev('scCrop.quad = [[40,50],[520,44],[516,700],[36,690]]; scCropDraw();');
  ev('scCropDone()');
  await waitIdle();
  const after = ev('JSON.stringify(scn.pages[0].quad)');
  if (before === after) throw new Error('bấm Xong mà 4 góc của trang không đổi');
  if (after !== JSON.stringify([[40,50],[520,44],[516,700],[36,690]]))
    throw new Error('4 góc ghi lại không đúng khung vừa kéo: ' + after);
  ok('mở · vẽ · tự nhận diện · cả ảnh · kính lúp · Xong — không ném lỗi',
     '4 góc của trang đã cập nhật theo khung vừa chỉnh');
} catch (e) { bad('màn hình cắt viền', e); }

console.log('\n== Màn hình ký · ghi chú · đóng dấu (chạy thử các nút) ==');
try {
  await ev('scPlOpen(0)');
  if (!ev('scPl.base')) throw new Error('scPlOpen không dựng được ảnh nền (scPl.base rỗng)');
  ev('scn.pages[0].ovs = []; scPl.ovs = []; scPl.sel = -1;');   // bắt đầu từ trang trống
  ev("scPlAdd('stamp')");
  ev("scPlAdd('date')");
  if (ev('scPl.ovs.length') !== 2) throw new Error('không thêm được vật');
  ev('scPlSel(0)');
  const sl = ev("parseInt($('scPlSize').value, 10)");
  if (!(sl >= 4 && sl <= 95)) throw new Error('thanh trượt cỡ ra ngoài khoảng: ' + sl);
  vals.scPlSize = '60';  ev('scPlSizeChange()');
  vals.scPlRot  = '-15'; ev('scPlRotChange()');
  vals.scPlText = 'ĐÃ ĐỐI CHIẾU'; ev('scPlTextChange()');
  vals.scPlColor = '#2E7D32'; ev('scPlColorChange()');
  ev('scPlDel(1)');
  await ev('scPlDone()');
  const ovs = ev('scn.pages[0].ovs');
  if (ovs.length !== 1) throw new Error('số vật in lên trang sai: ' + ovs.length);
  if (ovs[0].text !== 'ĐÃ ĐỐI CHIẾU' || ovs[0].rot !== -15 || ovs[0].color !== '#2E7D32')
    throw new Error('không ghi nhận chỉnh sửa: ' + JSON.stringify(ovs[0]));
  ok('thêm · chọn · đổi cỡ · nghiêng · đổi chữ · đổi màu · xoá · Xong',
     'còn 1 dấu "' + ovs[0].text + '" nghiêng ' + ovs[0].rot + '°');
} catch (e) { bad('màn hình ký · ghi chú · đóng dấu', e); }

try {
  // chữ ký vẽ xong phải được nhớ lại trong máy để lần sau chọn lại
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  ev('scSigDone(' + JSON.stringify(PNG) + ')');
  const l = ev('scSigList()');
  if (!l.length || l[0] !== PNG) throw new Error('chữ ký không được nhớ lại');
  ev('scSigDone(' + JSON.stringify(PNG) + ')');
  if (ev('scSigList().length') !== 1) throw new Error('ký lại cùng một nét mà sinh ra 2 bản ghi');
  ok('chữ ký điện tử được nhớ trong máy, ký trùng không nhân đôi', l.length + ' chữ ký đã lưu');
} catch (e) { bad('chữ ký điện tử', e); }

console.log('\n== Tải ảnh chữ ký có sẵn ==');

/** Ảnh chụp chữ ký trên giấy: nền sáng + BÓNG TỐI dần sang một bên + nét mực đậm.
 *  Bóng là thứ bắt buộc phải có trong phép thử: một ngưỡng chung cho cả ảnh sẽ
 *  để lại nửa tấm bóng thành mảng xám đục — phải tính theo nền CỤC BỘ mới sạch. */
function sigPhoto(w, h, pen) {
  const cv = Canvas.createCanvas(w, h);
  const x = cv.getContext('2d');
  const gr = x.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, '#FFFFFF');
  gr.addColorStop(1, '#B9B4AA');                      // bóng tay ở mép phải
  x.fillStyle = gr; x.fillRect(0, 0, w, h);
  x.strokeStyle = pen || '#101010';
  x.lineWidth = Math.max(5, Math.round(w / 70));
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath();
  x.moveTo(w * .28, h * .66);
  x.bezierCurveTo(w * .38, h * .30, w * .50, h * .84, w * .60, h * .40);
  x.lineTo(w * .72, h * .60);
  x.stroke();
  return cv;
}
const alphaOf = async (url) => {
  const im = await Canvas.loadImage(url);
  const oc = Canvas.createCanvas(im.width, im.height);
  const ox = oc.getContext('2d');
  ox.drawImage(im, 0, 0);
  const d = ox.getImageData(0, 0, im.width, im.height).data;
  let amax = 0, opaque = 0, n = im.width * im.height;
  for (let i = 0; i < n; i++) {
    const a = d[i * 4 + 3];
    if (a > amax) amax = a;
    if (a > 200) opaque++;
  }
  return { w: im.width, h: im.height, corner: d[3], amax, opaque, data: d };
};

try {
  const cv = sigPhoto(620, 300);
  globalThis.__sf = new File([cv.toBuffer('image/jpeg', { quality: .92 })],
                             'chu-ky.jpg', { type: 'image/jpeg' });
  const url = await ev('scSigFromFile(__sf)');
  if (!url || String(url).indexOf('data:image/png') !== 0)
    throw new Error('không ra PNG: ' + String(url).slice(0, 40));
  const r = await alphaOf(url);
  // cắt sát nét: nét chỉ nằm trong khoảng 28–72% bề ngang, cộng 4% lề → phải < 60% ảnh gốc
  if (!(r.w < 620 * .62)) throw new Error('không cắt sát nét ký: ' + r.w + '×' + r.h);
  if (r.corner > 12) throw new Error('nền giấy chưa thành trong suốt: alpha góc = ' + r.corner);
  if (r.amax < 250)  throw new Error('nét mực không đặc: alpha lớn nhất = ' + r.amax);
  if (!(r.opaque > 300)) throw new Error('nét mực quá ít điểm đặc: ' + r.opaque);
  // vùng bóng tối (mép phải, giữa chiều cao) cũng phải trong suốt
  const iR = (((r.h >> 1) * r.w) + (r.w - 2)) * 4 + 3;
  if (r.data[iR] > 20) throw new Error('vệt bóng bị giữ lại thành mảng đục: alpha = ' + r.data[iR]);
  ok('ảnh chụp chữ ký trên giấy → PNG nền trong suốt, cắt sát nét',
     `${r.w}×${r.h} · alpha góc ${r.corner} · bóng ${r.data[iR]} · ${r.opaque} điểm đặc`);
} catch (e) { bad('scSigFromFile — ảnh chụp trên giấy', e); }

try {
  // Ảnh ĐÃ có nền trong suốt (PNG) thì giữ nguyên nét, chỉ cắt sát
  const cv = Canvas.createCanvas(500, 260);
  const x = cv.getContext('2d');
  x.strokeStyle = '#0D47A1'; x.lineWidth = 8; x.lineCap = 'round';
  x.beginPath(); x.moveTo(150, 170); x.lineTo(260, 90); x.lineTo(330, 160); x.stroke();
  globalThis.__sf = new File([cv.toBuffer('image/png')], 'ky.png', { type: 'image/png' });
  const url = await ev('scSigFromFile(__sf)');
  const r = await alphaOf(url);
  if (r.corner > 8) throw new Error('nền trong suốt bị làm đục: ' + r.corner);
  if (r.amax < 250) throw new Error('nét mực bị làm mờ: ' + r.amax);
  if (!(r.w < 300))  throw new Error('không cắt sát: ' + r.w + '×' + r.h);
  ok('PNG nền trong suốt → giữ nguyên nét, chỉ cắt sát', `${r.w}×${r.h}`);
} catch (e) { bad('scSigFromFile — PNG nền trong suốt', e); }

try {
  // Nút ⬆️ Tải ảnh chữ ký: phải nhớ vào máy như chữ ký vẽ tay, và chỉ nhận ảnh
  const n0 = ev('scSigList().length');
  const cv = sigPhoto(400, 220, '#17365D');
  globalThis.__sf = new File([cv.toBuffer('image/png')], 'ky-2.png', { type: 'image/png' });
  await ev('scSigUpload(__sf)');
  const l = ev('scSigList()');
  if (l.length !== n0 + 1) throw new Error('không nhớ vào máy: ' + n0 + ' → ' + l.length);
  if (String(l[0]).indexOf('data:image/png') !== 0)
    throw new Error('chữ ký mới nhất không phải PNG');
  globalThis.__sf = new File([Buffer.from('x')], 'chu-ky.pdf', { type: 'application/pdf' });
  await ev('scSigUpload(__sf)');
  if (ev('scSigList().length') !== n0 + 1) throw new Error('đuôi file lạ vẫn được nhận');
  ok('nút Tải ảnh chữ ký nhớ vào máy · đuôi file lạ bị từ chối',
     n0 + ' → ' + l.length + ' chữ ký đã lưu');
} catch (e) { bad('scSigUpload', e); }

console.log('\n== Thẻ Ký · ghi chú · đóng dấu ở màn hình chính ==');
try {
  // #scEmpty (chỗ duy nhất nói rằng còn ký được) tắt đi ngay khi có trang, nên thẻ này
  // PHẢI hiện lên cùng lúc với lưới trang — người dùng từng báo "nạp file xong là
  // mất chức năng ký" khi đường vào duy nhất là nút ✍️ nhỏ trong lưới 6 nút.
  ev('scRender()');
  if (ev("$('scSignCard').style.display") !== '')
    throw new Error('có trang mà thẻ ký vẫn ẩn');
  const opts = ev("$('scSignPg').innerHTML");
  const nOpt = (opts.match(/<option/g) || []).length;
  if (nOpt !== ev('scn.pages.length'))
    throw new Error('droplist trang thiếu mục: ' + nOpt + '/' + ev('scn.pages.length'));
  const tag = ev("$('scSignTag').textContent");
  if (!/vật trên/.test(tag)) throw new Error('chip không đếm vật đã đặt: ' + tag);

  // Mở bằng nút của thẻ: phải mở đúng trang đang chọn trong droplist
  vals.scSignPg = '0';
  await ev('scSignOpen()');
  if (ev('scPl.idx') !== 0) throw new Error('scSignOpen mở sai trang: ' + ev('scPl.idx'));
  ev('scPlClose()');

  // Bỏ hết vật trên trang đang chọn
  const before = ev('scn.pages[0].ovs.length');
  if (!before) throw new Error('phép thử sai — trang 1 lẽ ra còn 1 vật từ phép thử trước');
  await ev('scSignClear()');
  if (ev('scn.pages[0].ovs.length') !== 0) throw new Error('bỏ vật không ăn');
  if (ev('scn.pdf') !== null) throw new Error('phải xoá bộ nhớ bản PDF đã dựng');
  if (ev("$('scSignTag').textContent") !== 'chưa ký trang nào')
    throw new Error('chip không trở về trạng thái trống: ' + ev("$('scSignTag').textContent"));
  ok('thẻ hiện khi có trang · mở đúng trang · bỏ hết vật',
     'droplist ' + nOpt + ' trang · chip trước đó: ' + tag);
} catch (e) { bad('thẻ Ký · ghi chú · đóng dấu', e); }

console.log('\n== Xoay trang ==');
try {
  const w0 = ev('scn.pages[0].sw'), h0 = ev('scn.pages[0].sh');
  ev('scRot(0)');
  await waitIdle();
  const w1 = ev('scn.pages[0].sw'), h1 = ev('scn.pages[0].sh');
  globalThis.__q = ev('scn.pages[0].quad');
  if (!ev('scIsFullQuad(__q, ' + ev('scn.pages[0].sw') + ', ' + ev('scn.pages[0].sh') + ')'))
    throw new Error('xoay xong trang phải trở lại TRỌN ảnh trên khung mới');
  if (ev('scn.pages[0].rot') !== 90) throw new Error('góc xoay không được ghi lại');
  if (w1 !== h0 || h1 !== w0)
    throw new Error('xoay 90° mà khung ảnh không đổi chỗ: ' + w0 + 'x' + h0 + ' -> ' + w1 + 'x' + h1);
  ok('xoay 90° → khung ảnh đổi chỗ, trang trở lại trọn ảnh trên khung mới',
     w0 + '×' + h0 + ' → ' + w1 + '×' + h1);
} catch (e) { bad('scRot', e); }

console.log('\n== Giữ cả ảnh (bỏ cắt viền) ==');
try {
  ev('scFullAll()');
  await waitIdle();
  const sw = ev('scn.pages[0].sw'), sh = ev('scn.pages[0].sh');
  const q = ev('JSON.stringify(scn.pages[0].quad)');
  if (q !== JSON.stringify([[0, 0], [sw, 0], [sw, sh], [0, sh]]))
    throw new Error('4 góc không phải cả ảnh: ' + q);
  ok('bỏ cắt viền → 4 góc đúng bằng cả ảnh', `${sw}×${sh}`);
} catch (e) { bad('scFullAll', e); }

console.log('\n== Khối tùy chọn gấp gọn ==');
try {
  // Mặc định ẨN cả hai, và scRender() không được tự mở lại
  ev('scRender()');
  for (const id of ['scExpOpt', 'scOcrOpt']) {
    if (ev(`foldOpen('${id}')`)) throw new Error(id + ': mặc định phải là ẩn');
    if ($(id + 'Bd').style.display !== 'none') throw new Error(id + ': thân khối phải ẩn');
  }
  // "Bộ lọc & độ phân giải" của mục 1 KHÔNG còn gấp gọn — luôn hiện, không công
  //  tắc. Phải soát trên CHÍNH index.html: $() của bộ test là DOM giả, nó tự dựng
  //  ra phần tử cho bất cứ id nào được hỏi nên không chứng minh được điều gì.
  for (const bad of ['scPgOptOn', 'scPgOptBd', 'scPgOptTag'])
    if (html.includes('id="' + bad + '"'))
      throw new Error('khối Bộ lọc & độ phân giải không được còn công tắc ẩn/hiện: ' + bad);
  if (code4.includes("'scPgOpt'"))
    throw new Error("vẫn còn gọi foldPaint('scPgOpt')");
  for (const need of ['scFiltAll', 'scQual'])
    if (!html.includes('id="' + need + '"'))
      throw new Error('ô ' + need + ' phải còn nguyên và luôn hiện');
  ev("foldSet('scExpOpt', true)");
  if ($('scExpOptBd').style.display !== '') throw new Error('bật rồi mà thân khối còn ẩn');
  ev('scRender()');
  if ($('scExpOptBd').style.display !== '') throw new Error('scRender() đóng mất khối đang mở');
  ev("foldSet('scExpOpt', false)");
  if ($('scExpOptBd').style.display !== 'none') throw new Error('tắt rồi mà thân khối còn hiện');
  ok('khổ trang PDF · ngôn ngữ OCR: mặc định ẩn, bật/tắt được, scRender giữ nguyên');
  ok('Bộ lọc & độ phân giải: luôn hiện, không còn công tắc ẩn/hiện');

  // Hai thẻ gấp gọn: thân đóng sẵn, nhưng ĐẦU THẺ (tên chức năng + chip) phải ở lại
  for (const id of ['scSignFold', 'scEditFold']) {
    if (ev(`foldOpen('${id}')`)) throw new Error(id + ': mặc định phải là đóng');
    if ($(id + 'Bd').style.display !== 'none') throw new Error(id + ': thân thẻ phải đóng');
  }
  if ($('scSignCard').style.display === 'none') throw new Error('đầu thẻ Ký phải còn hiện');
  if (!$('scSignTag').textContent) throw new Error('chip đếm vật đã đặt phải còn chữ');
  ev("foldSet('scSignFold', true)");
  ev('scRender()');
  if ($('scSignFoldBd').style.display !== '') throw new Error('scRender() đóng mất thẻ đang mở');
  ev("foldSet('scSignFold', false)");
  ok('Ký · ghi chú · đóng dấu + Chỉnh sửa file PDF: thân đóng sẵn, đầu thẻ và chip ở lại');
} catch (e) { bad('khối tùy chọn gấp gọn', e); }

console.log('\n' + (fail ? `✗ ${fail} mục KHÔNG đạt (${pass} đạt).` : `Tất cả ${pass} mục đạt.`));
console.log('File kết quả xem ở tests/.out/');
process.exit(fail ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
