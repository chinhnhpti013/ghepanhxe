/* Màn hình 5 — Xử lý video. Kiểm phần TOÁN và phần LUẬT (đọc/ghi mốc thời gian ·
   đại số các đoạn cắt · khổ hình ra · quy dung lượng mục tiêu ra bitrate · dò
   định dạng-codec · đọc phụ đề · tên file tự tạo) và phép VẼ MỘT KHUNG HÌNH
   (cắt khung · xoay · lật · chữ đóng dấu) bằng node-canvas.

   Không kiểm được ở Node: MediaRecorder, canvas.captureStream và AudioContext —
   ba thứ đó là của trình duyệt. Phần ấy phải thử bằng mắt trong Chrome.

   Chạy khối <script> màn hình 5 của index.html bằng Node + vm.runInThisContext,
   kèm khối màn hình 3 và 4 phía trước cho đủ tên dùng chung.
   PHẢI dùng runInThisContext, không dùng vm.createContext — xem test4.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as PDFLibReal from 'pdf-lib';
import fontkitReal from '@pdf-lib/fontkit';

const require = createRequire(import.meta.url);
const Canvas = require('canvas');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT  = path.join(HERE, '.out');
fs.mkdirSync(OUT, { recursive: true });

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const pick = m => {
  const b = blocks.find(x => x.includes(m));
  if (!b) { console.error('khong lay dung khoi script', m); process.exit(1); }
  return b;
};
const code3 = pick('MÀN HÌNH 3'), code4 = pick('MÀN HÌNH 4'), code5 = pick('MÀN HÌNH 5');

// ───────────────────────── DOM tối giản, canvas là canvas THẬT
const vals = {};
const mkEl = (id, tag) => {
  if (tag === 'canvas') {
    const cv = Canvas.createCanvas(1, 1);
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
  if (tag === 'video') {
    return { id, style: {}, dataset: {}, currentTime: 0, duration: 0, paused: true,
             playbackRate: 1, muted: false, videoWidth: 0, videoHeight: 0,
             classList: { add() {}, remove() {}, toggle() {}, contains: () => true },
             addEventListener() {}, removeEventListener() {}, setAttribute() {},
             removeAttribute() {}, load() {}, pause() {}, play: () => Promise.resolve(),
             appendChild() {} };
  }
  return {
    id, style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => true },
    get value() { return vals[id] !== undefined ? String(vals[id]) : ''; },
    set value(v) { vals[id] = v; },
    get checked() { return !!vals[id]; },
    set checked(v) { vals[id] = v; },
    textContent: '', innerHTML: '', placeholder: '', disabled: false,
    className: '', scrollIntoView() {}, appendChild() {}, focus() {}, select() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 34 }),
    querySelector: () => null, addEventListener() {}, removeEventListener() {},
    setAttribute(k, v) { this['attr_' + k] = v; }, click() {},
  };
};
const els = {};
const VIDEO_IDS = new Set(['vdVideo', 'vdCmpA', 'vdCmpB']);
const CANVAS_IDS = new Set(['scCropCv', 'scPlCv', 'scLoupeCv', 'vdPrevCv']);
const $ = id => (els[id] || (els[id] = mkEl(id,
  CANVAS_IDS.has(id) ? 'canvas' : VIDEO_IDS.has(id) ? 'video' : null)));

const urls = [];
const URLstub = {
  createObjectURL: () => { const u = 'blob:test/' + urls.length; urls.push(u); return u; },
  revokeObjectURL: () => {},
};

// Lịch sử xử lý nằm trong IndexedDB — ở Node thay bằng một mảng trong bộ nhớ
const histRows = [];

Object.assign(globalThis, {
  PDFLib: PDFLibReal, fontkit: fontkitReal, $,
  esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  uid: () => 'i' + Math.random().toString(36).slice(2),
  extOf: n => { const i = String(n).lastIndexOf('.'); return i < 0 ? '' : String(n).slice(i).toLowerCase(); },
  baseName: n => String(n).replace(/\.[^.]+$/, ''),
  fmtBytes: b => (b / 1048576).toFixed(2) + ' MB',
  busyBtn() {}, freeBtn() {}, toast() {}, confirm: () => true,
  openOverlay() {}, closeModal() {},
  state: { step: 5 }, updateActionBar() {}, goStep() {},
  cancelAnimationFrame() {}, requestAnimationFrame: () => 0,
  dbTx: (store, mode, fn) => Promise.resolve(fn({
    getAll: () => histRows,
    put: r => { histRows.push(r); return r; },
    clear: () => { histRows.length = 0; },
  })),
  saveBlob(blob, name) { globalThis._saved = { blob, name }; },
  window: { URL: URLstub, isSecureContext: true, scrollTo() {}, devicePixelRatio: 1,
            addEventListener() {}, AudioContext: null, MediaRecorder: undefined,
            requestAnimationFrame: () => 0 },
  document: {
    createElement: t => mkEl('tmp', t), addEventListener() {},
    getElementById: () => null, querySelectorAll: () => [], querySelector: () => null,
    body: { appendChild() {} }, head: { appendChild() {} },
  },
  loadPdfjs: async () => null,
  fetch: async () => ({ ok: false, status: 404, arrayBuffer: async () => null }),
});
Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: {
  _m: {}, getItem(k) { return this._m[k] === undefined ? null : this._m[k]; },
  setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; },
} });

// zipStore() + crc32() của màn hình 3 dùng tới
const alljs = blocks.join('\n');
const zipSrc = alljs.slice(alljs.indexOf('const _CRC_TAB'), alljs.indexOf('function resetApp()'));
vm.runInThisContext(zipSrc, { filename: 'zip-store.js' });
vm.runInThisContext(code3, { filename: 'man-hinh-3.js' });
vm.runInThisContext(code4, { filename: 'man-hinh-4.js' });
vm.runInThisContext(code5, { filename: 'man-hinh-5.js' });
const ev = e => vm.runInThisContext(e);

let fail = 0, pass = 0;
const ok  = (m, d) => { pass++; console.log('  ✓ ' + m + (d ? '  — ' + d : '')); };
const bad = (m, e) => { fail++; console.log('  ✗ ' + m + '\n      ' + ((e && e.stack) || e)); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Dựng một "clip" giả đủ dùng cho phần toán: không cần video thật */
function mkClip(over) {
  const c = {
    id: 'c1', file: { name: 'VID_20261130_084500.mp4', size: 48 * 1048576 },
    el: mkEl('hid', 'video'), url: 'blob:test/x',
    w: 1920, h: 1080, dur: 60, fps: 30, audio: true, ok: true,
    segs: [], A: 0, B: 60, o: ev('vdDefOpts()'),
  };
  Object.assign(c, over || {});
  return c;
}
/** Đặt clip đó làm video đang sửa */
function useClip(c) {
  ev('vd').clips = [c];
  ev('vd').curId = c.id;
  return c;
}

console.log('\n═══ 1. Đọc / ghi mốc thời gian ═══');
try {
  const f = ev('vdFmtT'), p = ev('vdParseT'), s = ev('vdFmtS');
  if (f(0) !== '00:00:00.00') throw new Error('0s ra ' + f(0));
  if (f(3725.5) !== '01:02:05.50') throw new Error('3725,5s ra ' + f(3725.5));
  // Bẫy đã sửa: làm tròn từng phần thì 12,999s mất tròn một giây
  if (f(12.999) !== '00:00:13.00') throw new Error('12,999s ra ' + f(12.999));
  if (s(95) !== '01:35') throw new Error('vdFmtS(95) ra ' + s(95));
  ok('vdFmtT / vdFmtS in đúng', `12,999s → ${f(12.999)}`);

  if (p('12') !== 12) throw new Error('"12"');
  if (p('1:05') !== 65) throw new Error('"1:05"');
  if (p('00:01:20.5') !== 80.5) throw new Error('"00:01:20.5"');
  if (p('1,5') !== 1.5) throw new Error('dấu phẩy');
  if (p('') !== null || p('abc') !== null || p('1:2:3:4') !== null)
    throw new Error('chuỗi sai phải trả null');
  ok('vdParseT nhận mọi dạng, chuỗi sai trả null');

  for (const t of [0, .07, 1.23, 59.99, 3599.5, 7322.07]) {
    const r = p(f(t));
    if (!near(r, t, .006)) throw new Error(`${t} → ${f(t)} → ${r}`);
  }
  ok('in ra rồi đọc lại khớp tới 1/100 giây');
} catch (e) { bad('mốc thời gian', e); }

console.log('\n═══ 2. Đại số các đoạn cắt ═══');
try {
  const norm = ev('vdNormSegs'), sub = ev('vdSubSeg');
  // xếp lại + gộp đoạn chồng nhau + bỏ đoạn ngắn hơn 0,05s + kẹp vào [0,dur]
  const r = norm([{ a:5, b:9 }, { a:0, b:2 }, { a:8, b:12 }, { a:20, b:20.01 }, { a:50, b:999 }], 60);
  if (!eq(r, [{ a:0, b:2 }, { a:5, b:12 }, { a:50, b:60 }])) throw new Error(JSON.stringify(r));
  ok('vdNormSegs xếp · gộp · bỏ đoạn vụn · kẹp vào thời lượng');

  if (!eq(sub([{ a:0, b:60 }], 20, 30), [{ a:0, b:20 }, { a:30, b:60 }]))
    throw new Error('bỏ đoạn giữa');
  if (!eq(sub([{ a:0, b:60 }], 0, 10), [{ a:10, b:60 }])) throw new Error('bỏ đoạn đầu');
  if (!eq(sub([{ a:0, b:60 }], 50, 60), [{ a:0, b:50 }])) throw new Error('bỏ đoạn cuối');
  if (!eq(sub([{ a:0, b:60 }], 0, 60), [])) throw new Error('bỏ hết');
  if (!eq(sub([{ a:0, b:10 }, { a:20, b:30 }], 5, 25), [{ a:0, b:5 }, { a:25, b:30 }]))
    throw new Error('bỏ vắt qua hai đoạn');
  ok('vdSubSeg bỏ đúng đoạn, kể cả khi vắt qua hai đoạn');
} catch (e) { bad('đại số đoạn cắt', e); }

console.log('\n═══ 3. Luồng cắt (cắt đầu · cắt cuối · bỏ giữa · chia · nhiều đoạn) ═══');
try {
  const segsOf = ev('vdSegsOf'), kept = ev('vdKeptDur');
  const c = useClip(mkClip());
  if (!eq(segsOf(c), [{ a:0, b:60 }])) throw new Error('chưa cắt thì phải là cả video');

  c.A = 10; c.B = 50; ev('vdKeepAB()');
  if (!eq(c.segs, [{ a:10, b:50 }])) throw new Error('giữ A→B: ' + JSON.stringify(c.segs));
  ok('✅ Chỉ giữ A → B', `còn ${kept(c)}s`);

  ev('vdResetSegs()');
  c.A = 20; c.B = 30; ev('vdCutAB()');
  if (!eq(c.segs, [{ a:0, b:20 }, { a:30, b:60 }])) throw new Error(JSON.stringify(c.segs));
  if (kept(c) !== 50) throw new Error('tổng còn ' + kept(c));
  ok('✂️ Bỏ đoạn A → B', 'hai phần còn lại nối liền, tổng 50s');

  ev('vdResetSegs()');
  c.A = 8; c.B = 8; ev('vdTrimStart()');
  if (!eq(c.segs, [{ a:8, b:60 }])) throw new Error(JSON.stringify(c.segs));
  c.A = 55; c.B = 55; ev('vdTrimEnd()');
  if (!eq(c.segs, [{ a:8, b:55 }])) throw new Error(JSON.stringify(c.segs));
  ok('⏮ Cắt đầu + ⏭ Cắt cuối cộng dồn được');

  ev('vdResetSegs()');
  $('vdVideo').currentTime = 25;
  ev('vdSplitHere()');
  if (!eq(c.segs, [{ a:0, b:25 }, { a:25, b:60 }]))
    throw new Error('chia: ' + JSON.stringify(c.segs));
  // Chia là CỐ Ý tách hai đoạn — tuyệt đối không được gộp lại
  if (c.segs.length !== 2) throw new Error('hai đoạn liền nhau bị gộp lại');
  if (c.o.split !== 'each') throw new Error('chia xong phải tự chuyển sang "mỗi đoạn một file"');
  ok('⬍ Chia tại con trỏ', 'hai đoạn liền nhau KHÔNG bị gộp, tự chuyển sang mỗi đoạn một file');

  ev('vdResetSegs()');
  c.A = 2; c.B = 5;   ev('vdKeepAB()');
  c.A = 40; c.B = 44; ev('vdAddAB()');
  if (!eq(c.segs, [{ a:2, b:5 }, { a:40, b:44 }])) throw new Error(JSON.stringify(c.segs));
  if (kept(c) !== 7) throw new Error('tổng ' + kept(c));
  ok('➕ Giữ thêm A → B (cắt nhiều đoạn)', '2 đoạn, tổng 7s');

  // Gõ tay vào ô thời gian của một đoạn
  ev("vdSegSet(0,'b','00:00:04.00')");
  if (c.segs[0].b !== 4) throw new Error('gõ tay: ' + JSON.stringify(c.segs));
  if (c.segs.length !== 2) throw new Error('gõ tay làm mất đoạn');
  ev('vdSegDel(0)');
  if (!eq(c.segs, [{ a:40, b:44 }])) throw new Error('xóa đoạn: ' + JSON.stringify(c.segs));
  ok('gõ tay mốc thời gian + xóa một đoạn');

  // Bỏ hết thì phải CHẶN, không được để ra file rỗng
  ev('vdResetSegs()');
  c.A = 0; c.B = 60; ev('vdCutAB()');
  if (!eq(c.segs, [])) throw new Error('bỏ cả video phải bị chặn, segs = ' + JSON.stringify(c.segs));
  ok('bỏ hết video thì bị chặn, giữ nguyên trạng thái cũ');
} catch (e) { bad('luồng cắt', e); }

console.log('\n═══ 4. Khổ hình ra (cắt khung · xoay · độ phân giải) ═══');
try {
  const geom = ev('vdGeom'), crop = ev('vdCropRect');
  const c = useClip(mkClip());
  const o = c.o;

  if (!eq(geom(c, o), { w:1920, h:1080 })) throw new Error('mặc định: ' + JSON.stringify(geom(c, o)));
  ok('mặc định giữ nguyên 1920×1080');

  $('vdCropPre').value = '1:1'; ev('vdCropPreset()');
  const cr = crop(c, c.o);
  if (!near(cr.w, 1080, 1) || !near(cr.h, 1080, 1)) throw new Error(JSON.stringify(cr));
  if (!eq(geom(c, c.o), { w:1080, h:1080 })) throw new Error(JSON.stringify(geom(c, c.o)));
  ok('cắt giữa vuông 1:1 trên 16:9 → 1080×1080', 'chỉ cắt hai bên, không bóp méo');

  $('vdCropPre').value = 'full'; ev('vdCropPreset()');
  c.o.rot = 90;
  if (!eq(geom(c, c.o), { w:1080, h:1920 })) throw new Error('xoay 90: ' + JSON.stringify(geom(c, c.o)));
  c.o.rot = 0;
  ok('xoay 90° đổi chỗ hai cạnh → 1080×1920');

  c.o.res = 720;
  if (!eq(geom(c, c.o), { w:1280, h:720 })) throw new Error('720p: ' + JSON.stringify(geom(c, c.o)));
  ok('độ phân giải đo theo CẠNH NGẮN', '1920×1080 → 720p = 1280×720');

  c.o.res = 2160;
  if (!eq(geom(c, c.o), { w:1920, h:1080 }))
    throw new Error('không được phóng to: ' + JSON.stringify(geom(c, c.o)));
  ok('chọn 4K cho video 1080p thì KHÔNG phóng to');

  c.o.res = 0;
  const c2 = useClip(mkClip({ w:1001, h:563 }));
  const g2 = geom(c2, c2.o);
  if (g2.w % 2 || g2.h % 2) throw new Error('cạnh lẻ: ' + JSON.stringify(g2));
  ok('cạnh luôn CHẴN (codec nào cũng đòi)', `1001×563 → ${g2.w}×${g2.h}`);
} catch (e) { bad('khổ hình ra', e); }

console.log('\n═══ 5. Quy dung lượng mục tiêu ra bitrate ═══');
try {
  const plan = ev('vdPlanVbr'), autoRes = ev('vdAutoRes'), geom = ev('vdGeom');
  const c = useClip(mkClip());
  const o = c.o;
  o.mode = 'size'; o.mb = 10; o.aud = 'keep'; o.abr = 128;

  // 10MB trong 60s: 10 × 8192 kbit × 0,94 / 60 − 128 kbps tiếng
  const want = Math.round(10 * 8192 * .94 / 60 - 128);
  const p1 = plan(c, o, 60);
  if (p1.vbr !== want) throw new Error(`ra ${p1.vbr}, chờ ${want}`);
  if (p1.abr !== 128) throw new Error('bitrate tiếng');
  ok('mục tiêu 10MB / 60s', `${p1.vbr} kbps hình + 128 kbps tiếng`);

  // Kiểm ngược: bitrate đó × thời lượng phải ra ≈ mục tiêu (dưới, không vượt)
  const bytes = (p1.vbr + p1.abr) * 1000 / 8 * 60;
  if (bytes > 10 * 1048576) throw new Error('dự tính vượt mục tiêu: ' + bytes);
  if (bytes < 10 * 1048576 * .85) throw new Error('dự tính quá thấp, nén thừa: ' + bytes);
  ok('dự tính nằm trong 85–100% mục tiêu', (bytes / 1048576).toFixed(2) + ' MB');

  // Tắt tiếng thì toàn bộ mục tiêu dành cho hình
  o.aud = 'mute';
  if (plan(c, o, 60).vbr !== Math.round(10 * 8192 * .94 / 60))
    throw new Error('tắt tiếng phải dồn hết cho hình');
  ok('tắt tiếng → dồn toàn bộ mục tiêu cho hình');
  o.aud = 'keep';

  // Mục tiêu quá nhỏ: phải chạm SÀN và báo cờ floor, không trả số âm
  const pl = plan(c, o, 3600);
  if (!pl.floor) throw new Error('phải bật cờ floor');
  if (pl.vbr !== ev('VD_MIN_VBR')) throw new Error('phải chạm sàn, ra ' + pl.vbr);
  ok('mục tiêu quá nhỏ → chạm sàn VD_MIN_VBR và bật cờ cảnh báo');

  // Tỷ lệ % tính theo bitrate của chính file gốc (48MB / 60s)
  o.mode = 'pct'; o.pct = 50;
  const src = (48 * 1048576 * 8 / 1024) / 60;
  if (!near(plan(c, o, 60).vbr, Math.round(src * .5 - 128), 1))
    throw new Error('giảm 50%: ' + plan(c, o, 60).vbr);
  ok('giảm 50% tính theo bitrate file gốc');

  o.mode = 'vbr'; o.vbr = 1800;
  if (plan(c, o, 60).vbr !== 1800) throw new Error('bitrate tay');
  ok('tự nhập bitrate thì dùng đúng số đã nhập');

  o.mode = 'lvl'; o.lvl = 'strong';
  if (!near(plan(c, o, 60).vbr, Math.round(src * ev('VD_LVL').strong - 128), 1))
    throw new Error('mức nén mạnh');
  ok('mức nén có sẵn (nhẹ · trung bình · mạnh)');

  // Không nén: theo khổ hình × FPS × bit mỗi điểm ảnh × hệ số codec
  o.mode = 'none'; o.qual = 'med'; o.codec = 'h264'; o.res = 0;
  const g = geom(c, o);
  if (!near(plan(c, o, 60).vbr, Math.round(g.w * g.h * 30 * ev('VD_BPP') / 1000), 2))
    throw new Error('không nén');
  ok('không nén → bitrate theo khổ hình và FPS', plan(c, o, 60).vbr + ' kbps cho 1080p30');

  // H.265 nén giỏi hơn nên cần ít bitrate hơn ở cùng mức chất lượng
  o.codec = 'h265';
  if (!(plan(c, o, 60).vbr < plan(c, { ...o, codec:'h264' }, 60).vbr))
    throw new Error('H.265 phải cần ít bitrate hơn H.264');
  ok('codec mới (H.265 / AV1 / VP9) cần ít bitrate hơn H.264');

  // Bitrate quá thấp cho khổ hình → tự HẠ KHỔ HÌNH thay vì để hình bết
  const small = autoRes({ w:1920, h:1080 }, 300, 30);
  if (!small.cut) throw new Error('phải báo đã hạ khổ hình');
  if (small.w >= 1920) throw new Error('chưa hạ: ' + JSON.stringify(small));
  if (small.w * small.h > 300 * 1000 / (30 * ev('VD_BPP_MIN')) * 1.02)
    throw new Error('hạ chưa đủ');
  if (small.w % 2 || small.h % 2) throw new Error('cạnh lẻ');
  ok('bitrate thấp → tự hạ khổ hình', `1920×1080 @300kbps → ${small.w}×${small.h}`);
  const big = autoRes({ w:1280, h:720 }, 8000, 30);
  if (big.cut) throw new Error('bitrate dư thì không được hạ khổ hình');
  ok('bitrate dư thì giữ nguyên khổ hình');
} catch (e) { bad('bitrate', e); }

console.log('\n═══ 6. Định dạng & codec — chỉ hiện thứ trình duyệt làm được ═══');
try {
  // Giả lập một trình duyệt chỉ ghi được MP4/H.264 và WebM/VP8
  const sup = new Set();
  globalThis.window.MediaRecorder = { isTypeSupported: m => sup.has(m) };
  globalThis.MediaRecorder = globalThis.window.MediaRecorder;
  sup.add('video/mp4;codecs="avc1.42E01E,mp4a.40.2"');
  sup.add('video/mp4;codecs="avc1.42E01E"');
  sup.add('video/webm;codecs="vp8,opus"');
  ev('vdDetect()');
  const OK = ev('VD_OK');
  if (!eq(OK.mp4, ['h264'])) throw new Error('mp4: ' + JSON.stringify(OK.mp4));
  if (!eq(OK.webm, ['vp8'])) throw new Error('webm: ' + JSON.stringify(OK.webm));
  if (OK.mkv) throw new Error('MKV không chạy được mà vẫn hiện');
  if (!eq(OK.mov, ['h264'])) throw new Error('MOV dùng chung bộ khung MP4');
  ok('vdDetect() chỉ nhận cặp mà isTypeSupported trả true',
     Object.keys(OK).join(' · '));

  const best = ev("vdBestMime({fmt:'mkv', codec:'h265'}, true)");
  if (!best.mime) throw new Error('phải lùi về một cặp chạy được');
  if (!best.fell) throw new Error('phải báo cờ fell để nói cho người dùng');
  ok('cặp không chạy được thì LÙI về cặp khác và báo cờ', `${best.fmt}/${best.codec}`);

  const keep = ev("vdBestMime({fmt:'mp4', codec:'h264'}, true)");
  if (keep.fell) throw new Error('cặp chạy được thì không được đổi');
  if (!/mp4a/.test(keep.mime)) throw new Error('phải xin kèm codec tiếng: ' + keep.mime);
  ok('cặp chạy được thì giữ nguyên, có kèm codec tiếng');

  const noAud = ev("vdBestMime({fmt:'mp4', codec:'h264'}, false)");
  if (/mp4a/.test(noAud.mime)) throw new Error('tắt tiếng thì không xin codec tiếng');
  ok('tắt tiếng thì chuỗi mime không chứa codec tiếng');

  const extOf = ev('vdExtOf');
  if (extOf('mov', 'video/mp4') !== '.mov') throw new Error('MOV phải giữ đuôi .mov');
  if (extOf('mp4', 'video/webm;codecs=vp8') !== '.webm')
    throw new Error('blob ra WebM thì đuôi phải theo blob');
  if (extOf('mkv', 'video/x-matroska') !== '.mkv') throw new Error('mkv');
  ok('đuôi file lấy theo mime THẬT của blob', 'xin MP4 mà ra WebM thì đặt .webm');

  // Trình duyệt không ghi được gì: phải nói rõ, không được im lặng
  sup.clear();
  ev('vdDetect()');
  if (Object.keys(ev('VD_OK')).length) throw new Error('phải rỗng');
  ev('vdCodecNote()');
  if (!/không ghi được video/.test($('vdCodecNote').innerHTML))
    throw new Error('phải báo cho người dùng: ' + $('vdCodecNote').innerHTML);
  ok('trình duyệt không ghi được video thì báo rõ ngay trên thẻ');
} catch (e) { bad('định dạng & codec', e); }

console.log('\n═══ 7. Đọc phụ đề .srt / .vtt ═══');
try {
  const parse = ev('vdParseSubs'), cueAt = ev('vdCueAt');
  const srt = '1\n00:00:01,000 --> 00:00:03,500\nXe bị móp cốp sau\n\n'
            + '2\n00:00:05,000 --> 00:00:07,000\n<i>Cận cảnh vết rách</i>\ndòng hai\n';
  const a = parse(srt);
  if (a.length !== 2) throw new Error('srt ra ' + a.length + ' dòng');
  if (a[0].a !== 1 || a[0].b !== 3.5) throw new Error('mốc srt: ' + JSON.stringify(a[0]));
  if (a[1].tx !== 'Cận cảnh vết rách\ndòng hai')
    throw new Error('phải bỏ thẻ <i> và giữ 2 dòng: ' + JSON.stringify(a[1].tx));
  ok('đọc .srt (dấu phẩy phần giây, bỏ thẻ định dạng, giữ nhiều dòng)');

  const vtt = 'WEBVTT\n\n00:00:02.000 --> 00:00:04.000 line:90%\nHai\n';
  const b = parse(vtt);
  if (b.length !== 1 || b[0].a !== 2 || b[0].tx !== 'Hai')
    throw new Error('vtt: ' + JSON.stringify(b));
  ok('đọc .vtt (dấu chấm phần giây, bỏ phần cài đặt sau mốc)');

  ev('vd').subs = a;
  if (cueAt(2) !== 'Xe bị móp cốp sau') throw new Error('tìm dòng tại 2s');
  if (cueAt(4) !== '') throw new Error('khoảng trống giữa hai dòng phải rỗng');
  if (cueAt(6) === '') throw new Error('tìm dòng tại 6s');
  ev('vd').subs = null;
  ok('vdCueAt lấy đúng dòng theo thời điểm');
} catch (e) { bad('phụ đề', e); }

console.log('\n═══ 8. Danh sách việc xuất + tên file tự tạo ═══');
try {
  const c = useClip(mkClip());
  $('fBks').value = '14A-123.45';
  $('fNgay').value = '30/11/2026';
  $('vdMerge').checked = false;
  $('vdBatch').checked = false;
  $('vdAuto').checked = true;

  c.o.mode = 'size'; c.o.mb = 10;
  let jobs = ev('vdJobs()');
  if (jobs.length !== 1) throw new Error('một video chưa cắt → 1 file');
  if (!eq(jobs[0].takes.map(t => [t.a, t.b]), [[0, 60]])) throw new Error('takes');
  if (!/nen10MB/.test(jobs[0].base) || !/14A-123\.45/.test(jobs[0].base)
      || !/30-11-2026/.test(jobs[0].base))
    throw new Error('tên tự tạo: ' + jobs[0].base);
  if (/[\\/:*?"<>|]/.test(jobs[0].base)) throw new Error('tên còn ký tự Windows cấm');
  ok('tên tự tạo gồm tên gốc · việc · biển số · ngày', jobs[0].base);

  // Nhiều đoạn + "mỗi đoạn một file" → mỗi đoạn một job
  c.segs = [{ a:0, b:10 }, { a:20, b:30 }, { a:40, b:50 }];
  c.o.split = 'each';
  jobs = ev('vdJobs()');
  if (jobs.length !== 3) throw new Error('phải ra 3 file, ra ' + jobs.length);
  if (!/doan2/.test(jobs[1].base)) throw new Error('tên đoạn: ' + jobs[1].base);
  if (!near(jobs[0].dur, 10, .01)) throw new Error('thời lượng đoạn');
  ok('mỗi đoạn một file riêng → 3 file, tên có số đoạn');

  // "Nối các đoạn lại" → một job gồm 3 take
  c.o.split = 'one';
  jobs = ev('vdJobs()');
  if (jobs.length !== 1 || jobs[0].takes.length !== 3) throw new Error('nối đoạn');
  if (!near(jobs[0].dur, 30, .01)) throw new Error('tổng thời lượng ' + jobs[0].dur);
  ok('nối các đoạn thành một file → 1 job, 3 take, tổng 30s');

  // Tăng tốc 2× thì thời lượng file ra giảm một nửa
  c.o.speed = 2;
  if (!near(ev('vdJobs()')[0].dur, 15, .01)) throw new Error('tốc độ 2×');
  c.o.speed = 1;
  ok('tốc độ 2× → thời lượng file ra giảm một nửa');

  // Ghép nhiều video
  const c2 = mkClip({ id:'c2', file:{ name:'B.mp4', size: 20 * 1048576 }, dur:40, B:40 });
  ev('vd').clips = [c, c2];
  ev('vd').curId = 'c1';
  $('vdMerge').checked = true;
  jobs = ev('vdJobs()');
  if (jobs.length !== 1) throw new Error('ghép → 1 file');
  if (jobs[0].takes.length !== 4) throw new Error('3 đoạn của A + cả B = 4 take, ra '
    + jobs[0].takes.length);
  if (!near(jobs[0].dur, 70, .01)) throw new Error('tổng ' + jobs[0].dur);
  if (!/ghep/.test(jobs[0].base)) throw new Error('tên: ' + jobs[0].base);
  ok('🔗 Ghép tất cả thành một file', '4 take, tổng 70s');

  // Xử lý cả loạt → mỗi video một file
  $('vdMerge').checked = false;
  $('vdBatch').checked = true;
  c.o.split = 'one';
  jobs = ev('vdJobs()');
  if (jobs.length !== 2) throw new Error('cả loạt → 2 file, ra ' + jobs.length);
  if (!/B/.test(jobs[1].base)) throw new Error('file thứ hai lấy tên video thứ hai');
  ok('📦 Xử lý cả loạt → mỗi video một file, tên riêng');
  $('vdBatch').checked = false;

  // Tên gõ tay (bỏ tích tự tạo) phải được tôn trọng
  ev('vdNameEdit()');
  if ($('vdAuto').checked) throw new Error('gõ tay phải bỏ tích tự tạo');
  ok('gõ tay tên file thì bỏ tích "tự tạo tên"');

  if (ev("vdSafeName('a/b:c*d?e|f')") !== 'a b c d e f')
    throw new Error('vdSafeName: ' + ev("vdSafeName('a/b:c*d?e|f')"));
  ok('vdSafeName thay mọi ký tự Windows cấm');

  if (ev('vdDateText()') !== '30/11/2026') throw new Error('phải lấy ngày của màn hình 1');
  $('fNgay').value = '';
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(ev('vdDateText()'))) throw new Error('phải lùi về hôm nay');
  $('fNgay').value = '30/11/2026';
  ok('ngày đóng dấu lấy từ màn hình 1, trống thì lấy hôm nay');
} catch (e) { bad('việc xuất & tên file', e); }

console.log('\n═══ 9. Vẽ một khung hình (cắt khung · xoay · lật · chữ) ═══');
try {
  const paint = ev('vdPaint');
  // nguồn: nửa trái ĐỎ, nửa phải XANH; dải trên cùng VÀNG để biết chiều dọc
  const srcCv = Canvas.createCanvas(200, 100);
  const sx = srcCv.getContext('2d');
  sx.fillStyle = '#FF0000'; sx.fillRect(0, 0, 100, 100);
  sx.fillStyle = '#0000FF'; sx.fillRect(100, 0, 100, 100);
  sx.fillStyle = '#FFFF00'; sx.fillRect(0, 0, 200, 12);

  const c = useClip(mkClip({ w:200, h:100, dur:10, B:10 }));
  const o = c.o;
  o.res = 0; o.crop = { l:0, t:0, r:0, b:0 }; o.cropPre = 'full';
  o.rot = 0; o.flipH = false; o.flipV = false;
  o.bri = 100; o.con = 100; o.sat = 100;
  o.wmTx = ''; o.wmDate = false; o.wmClock = false;

  const px = (cv, x, y) => {
    const d = cv.getContext('2d').getImageData(x, y, 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const isRed  = p => p[0] > 180 && p[2] < 70;
  const isBlue = p => p[2] > 180 && p[0] < 70;
  const draw = () => {
    const g = ev('vdGeom')(c, o);
    const cv = Canvas.createCanvas(g.w, g.h);
    paint(cv.getContext('2d'), g.w, g.h, c, o, srcCv);
    return cv;
  };

  let cv = draw();
  if (cv.width !== 200 || cv.height !== 100) throw new Error('khổ ' + cv.width + 'x' + cv.height);
  if (!isRed(px(cv, 40, 60)) || !isBlue(px(cv, 160, 60)))
    throw new Error('chưa xử lý gì mà màu đã sai');
  ok('vẽ nguyên bản: trái đỏ, phải xanh');

  o.flipH = true;
  cv = draw();
  if (!isBlue(px(cv, 40, 60)) || !isRed(px(cv, 160, 60))) throw new Error('lật ngang');
  o.flipH = false;
  ok('↔ lật ngang đổi chỗ hai nửa');

  o.rot = 90;
  cv = draw();
  if (cv.width !== 100 || cv.height !== 200) throw new Error('xoay 90 khổ ' + cv.width + 'x' + cv.height);
  // xoay 90° theo chiều kim đồng hồ: nửa TRÁI (đỏ) lên TRÊN
  if (!isRed(px(cv, 50, 40)) || !isBlue(px(cv, 50, 160))) throw new Error('chiều xoay 90 sai');
  o.rot = 0;
  ok('↻ xoay 90° đúng chiều kim đồng hồ', 'nửa trái lên trên');

  // Cắt bỏ 25% mỗi bên theo chiều ngang → chỉ còn phần giữa, ranh đỏ/xanh ở giữa
  o.cropPre = 'man'; o.crop = { l:.25, t:0, r:.25, b:0 };
  cv = draw();
  if (cv.width !== 100 || cv.height !== 100) throw new Error('cắt khung: ' + cv.width + 'x' + cv.height);
  if (!isRed(px(cv, 10, 60)) || !isBlue(px(cv, 90, 60))) throw new Error('cắt khung lệch');
  o.cropPre = 'full'; o.crop = { l:0, t:0, r:0, b:0 };
  ok('✂️ cắt khung bỏ đúng phần mép đã nhập');

  // Giữ TỶ LỆ GỐC: hình 200×100 vào khung vuông thì phải có viền đen trên/dưới
  const sq = Canvas.createCanvas(200, 200);
  paint(sq.getContext('2d'), 200, 200, c, o, srcCv);
  const top = px(sq, 100, 6);
  if (top[0] > 30 || top[1] > 30 || top[2] > 30)
    throw new Error('phải để viền đen, không được bóp méo: ' + top);
  if (!isRed(px(sq, 40, 100)) || !isBlue(px(sq, 160, 100))) throw new Error('hình phải ở giữa');
  ok('giữ đúng tỷ lệ gốc: thừa chỗ thì để viền đen, không bóp méo');

  // Chữ đóng dấu: phải thấy nét sáng ở GÓC đã chọn và không chạm góc đối diện
  o.wmTx = 'PTI SOS 14A-123.45';
  o.wmPos = 'br'; o.wmSize = 90; o.wmOp = 100; o.wmCol = '#FFFFFF';
  cv = draw();
  const bright = (x0, y0, w, h) => {
    const d = cv.getContext('2d').getImageData(x0, y0, w, h).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4)
      if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) n++;
    return n;
  };
  const br = bright(100, 70, 100, 30), tl = bright(0, 20, 100, 30);
  if (br < 20) throw new Error('không thấy chữ ở góc dưới-phải: ' + br);
  if (tl > br / 4) throw new Error('chữ tràn sang góc trên-trái');
  o.wmPos = 'tl';
  cv = draw();
  if (bright(0, 0, 100, 30) < 20) throw new Error('đổi vị trí không ăn');
  ok('💧 chữ đóng dấu vẽ đúng góc đã chọn', `${br} điểm sáng ở góc dưới-phải`);

  // Mốc thời gian chạy + ngày: thêm dòng thì khối chữ cao hơn
  o.wmPos = 'tl'; o.wmClock = true; o.wmDate = true;
  cv = draw();
  if (bright(0, 0, 140, 60) < 40) throw new Error('3 dòng chữ phải nhiều điểm sáng hơn');
  o.wmClock = false; o.wmDate = false; o.wmTx = '';
  ok('⏱ chèn được thêm ngày và mốc thời gian chạy');

  // Phụ đề nung vào hình, luôn ở giữa phía dưới
  ev('vd').subs = [{ a:0, b:10, tx:'Xe bị móp cốp sau' }];
  o.subSize = 90;
  $('vdVideo').currentTime = 2;
  srcCv.getContext('2d').fillStyle = '#FF0000';
  cv = draw();
  const mid = bright(60, 70, 80, 30);
  ev('vd').subs = null;
  if (mid < 20) throw new Error('không thấy phụ đề ở giữa phía dưới: ' + mid);
  ok('💬 phụ đề được nung vào hình, nằm giữa phía dưới');
} catch (e) { bad('vẽ khung hình', e); }

console.log('\n═══ 10. Chụp ảnh từ video + lịch sử xử lý ═══');
try {
  const c = useClip(mkClip({ w:160, h:90, dur:8, B:8 }));
  c.o.res = 0; c.o.crop = { l:0, t:0, r:0, b:0 }; c.o.cropPre = 'full'; c.o.rot = 0;
  globalThis._saved = null;
  ev("vdSnap('png')");
  if (!globalThis._saved) throw new Error('không chụp được');
  if (!/\.png$/.test(globalThis._saved.name)) throw new Error('đuôi: ' + globalThis._saved.name);
  if (!globalThis._saved.blob.size) throw new Error('ảnh rỗng');
  ok('📸 chụp khung hình ra PNG', globalThis._saved.name);

  globalThis._saved = null;
  ev("vdSnap('jpg')");
  if (!/\.jpg$/.test(globalThis._saved.name)) throw new Error('đuôi jpg');
  ok('📸 chụp khung hình ra JPG', globalThis._saved.name);

  histRows.length = 0;
  await ev(`vdHistAdd(vd.clips[0], 'ra.mp4',
    {blob:{size: 5 * 1048576}, w:1280, h:720, fmt:'mp4', codec:'h264', vbr:1500, abr:128},
    {dur: 30, o: vd.clips[0].o})`);
  if (histRows.length !== 1) throw new Error('chưa ghi lịch sử');
  const r = histRows[0];
  if (r.inSize !== 48 * 1048576 || r.outSize !== 5 * 1048576) throw new Error('dung lượng');
  if (r.blob || r.url) throw new Error('lịch sử KHÔNG được giữ video');
  ok('🕘 lịch sử ghi dung lượng trước/sau, KHÔNG giữ video', `${r.outWH} · ${r.fmt}/${r.codec}`);

  await ev('vdRenderHist()');
  if (!/ra\.mp4/.test($('vdHist').innerHTML)) throw new Error('không vẽ ra danh sách');
  if (!/−89%|−90%/.test($('vdHist').innerHTML))
    throw new Error('phải ghi tỷ lệ giảm: ' + $('vdHist').innerHTML);
  ok('lịch sử hiện đúng tỷ lệ giảm dung lượng');
} catch (e) { bad('chụp ảnh & lịch sử', e); }

console.log(`\n═══ ${pass} đạt · ${fail} lỗi ═══\n`);
process.exit(fail ? 1 : 0);
