/* Màn hình 1–2 — PHÂN TRANG · CHÚ THÍCH · HEADER · BẢNG HẠNG MỤC BIÊN BẢN.

   Đây là phần LÕI của cả dự án (bản ảnh in ra trông thế nào) và là phần duy nhất
   trước đây chỉ kiểm được bằng mắt trên file PDF — rất khó thấy khi nó sai lệch
   một trang hay một con số thứ tự.

   Chỉ kiểm LOGIC THUẦN: phân trang, số thứ tự ảnh, chú thích mặc định, các dòng
   header và bảng hạng mục. Việc vẽ ảnh (processImage), thu ảnh và làm nét phải
   thử bằng mắt trong Chrome — chúng cần canvas thật.

   Cách nạp: KHÔNG có bản sao mã nguồn nào ở đây. Từng khai báo top-level được
   cắt ra khỏi index.html THEO TÊN (grab()), nhờ vậy đổi tên hàm trong app là test
   báo lỗi ngay thay vì âm thầm kiểm một bản cũ. Những hàm này đọc `$()` và `state`
   nên chỉ cần một DOM giả rất mỏng. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const L = html.split('\n');

/* Mọi khai báo top-level của index.html đều bắt đầu ở CỘT 0 và khối của nó kết
   thúc bằng một dòng mở đầu bằng `}`, `};` hay `];` cũng ở cột 0 (đúng nếp mà
   check.py đang dựa vào để tìm tên trùng). Nhờ vậy cắt theo tên không cần tới
   một bộ phân tích cú pháp JavaScript. */
function grab(name) {
  const re = new RegExp('^(?:const|let|var|function|class)\\s+' + name + '(?![\\w$])');
  const i = L.findIndex(ln => re.test(ln));
  if (i < 0) throw new Error(`khong tim thay khai bao "${name}" trong index.html`);
  // Khai báo gọn trong một dòng (const x = ...;  ·  function f(a){return b}）
  const bal = s => {
    let d = 0;
    for (const ch of s) { if ('{[('.includes(ch)) d++; else if ('}])'.includes(ch)) d--; }
    return d;
  };
  if (bal(L[i]) === 0 && /[;}]\s*(\/\/.*)?$/.test(L[i])) return L[i];
  for (let j = i + 1; j < L.length; j++) {
    if (/^[}\])]/.test(L[j])) return L.slice(i, j + 1).join('\n');
  }
  throw new Error(`khong thay cho ket thuc cua "${name}"`);
}

// Thứ tự nạp theo đúng thứ tự phụ thuộc (các <script> cổ điển dùng chung phạm vi)
const NAMES = [
  // ── tiện ích + bảng tra cứu (khối màn hình 1) ──
  'UNGROUPED', 'cleanText', 'baseName', 'lettersOnly', 'capName',
  'getPrefixNum', 'getPrefixPair', 'prefixOf',
  'LOAI_MAP', 'normLoai', 'PDF_NAME',
  'GRID', 'PERPAGE_DEFAULT', 'GIAYTO_RULES', 'GIAYTO_BIG', 'GIAYTO_NAMES',
  'giaytoSpec', 'giaytoName', 'capOf', 'footerText',
  // ── chú thích (khối màn hình 1, phần sau) ──
  'SENTENCE_START', 'normalizeCaption', 'defaultCapOf', 'paOf',
  // ── phân trang + header (khối dựng PDF) ──
  'MM', 'A4', 'C', 'buildPages', 'capLine', 'printNoMap', 'buildPagesRaw', 'headerLines',
  // ── bảng hạng mục biên bản (khối cuối) ──
  'BB_PA_LBL', 'BB_HV_LBL', 'bbHvDefault', 'bbRowsFromImages', 'bbSyncRows',
];

// ── DOM giả: chỉ cần `$(id).value` và một chỗ chứa cho `state` / `bb` ──
const F = {};                                  // giá trị các ô nhập
globalThis.$ = id => (F[id] = F[id] || { value: '' });
globalThis.esc = s => String(s == null ? '' : s);
globalThis.state = { groups: [], layout: 'doc', perPage: 6, capSrc: 'auto', step: 2 };
globalThis.bb = { rows: [] };

try {
  vm.runInThisContext(NAMES.map(grab).join('\n'));
} catch (e) {
  console.error('khong nap duoc ma nguon tu index.html:\n  ' + (e && e.message));
  process.exit(1);
}

let fail = 0, pass = 0;
const ok  = (m, d) => { pass++; console.log('  ✓ ' + m + (d ? '  — ' + d : '')); };
const bad = (m, e) => { fail++; console.log('  ✗ ' + m + '\n      ' + ((e && e.stack) || e)); };
const T = (m, fn) => { try { fn(); ok(m, T._d); } catch (e) { bad(m, e); } finally { T._d = ''; } };
const note = d => { T._d = d; };
function eq(got, want, what) {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) throw new Error(`${what}:\n        nhan  ${a}\n        phai  ${b}`);
}
function is(got, want, what) {
  if (got !== want) throw new Error(`${what}: nhan ${JSON.stringify(got)} ma phai ${JSON.stringify(want)}`);
}

/* Dựng `state.groups` từ cách viết gọn: { 'tên hạng mục': ['file.jpg', ...] }.
   Mỗi ảnh mang đúng hình dạng mà index.html dùng: {id, file:{name}, cap, rot, pa}. */
let _id = 0;
function setGroups(spec) {
  state.groups = Object.entries(spec).map(([name, files]) => ({
    id: 'g' + (++_id), name, src: name, open: true,
    items: files.map(f => {
      const o = typeof f === 'string' ? { name: f } : f;
      return { id: 'i' + (++_id), bid: 'b' + _id, file: { name: o.name },
               cap: o.cap || '', rot: 0, pa: o.pa || 'khong' };
    }),
  }));
}
function setup({ loai = 'chitiet', layout = 'doc', perPage = 6, capSrc = 'auto', groups = {}, fields = {} } = {}) {
  for (const k of Object.keys(F)) F[k].value = '';
  $('fLoai').value = loai;
  for (const [k, v] of Object.entries(fields)) $(k).value = v;
  state.layout = layout; state.perPage = perPage; state.capSrc = capSrc;
  setGroups(groups);
}
/** Hình dạng gọn của kết quả phân trang: mỗi trang → "khổ:cols×rows:số ô" */
const shape = pages => pages.map(p =>
  `${p.w === A4.w ? 'doc' : 'ngang'}:${p.cols}x${p.rows}:${p.cells.length}`);

const n_files = n => Array.from({ length: n }, (_, i) => `anh_${i + 1}.jpg`);

console.log('\n═══ 1. Phân trang — chi tiết / hiện trường (ghép liên tục) ═══');

T('6 ảnh/trang A4 dọc: 13 ảnh → 3 trang, trang cuối 1 ảnh', () => {
  setup({ loai: 'chitiet', layout: 'doc', perPage: 6, groups: { '1. Capo': n_files(13) } });
  eq(shape(buildPages()), ['doc:2x3:6', 'doc:2x3:6', 'doc:2x3:1'], 'các trang');
});

T('4 ảnh/trang A4 ngang: 9 ảnh → 3 trang', () => {
  setup({ layout: 'ngang', perPage: 4, groups: { '1. Capo': n_files(9) } });
  eq(shape(buildPages()), ['ngang:2x2:4', 'ngang:2x2:4', 'ngang:2x2:1'], 'các trang');
});

T('ảnh của nhiều hạng mục ghép liên tục, KHÔNG xuống trang mới mỗi hạng mục', () => {
  setup({ perPage: 4, groups: { '1. Capo': n_files(3), '2. Cop sau': n_files(3) } });
  const p = buildPages();
  eq(shape(p), ['doc:2x2:4', 'doc:2x2:2'], 'các trang');
  is(p[0].cells[3].g.name, '2. Cop sau', 'ô thứ 4 của trang 1 phải là ảnh hạng mục 2');
});

T('hiện trường xếp y như chi tiết (không còn trang đầu riêng cho tiền tố 0.)', () => {
  const g = { '0. Nhan dang': n_files(2), '1. Capo': n_files(4) };
  setup({ loai: 'chitiet', perPage: 6, groups: g });
  const a = shape(buildPages());
  setup({ loai: 'hientruong', perPage: 6, groups: g });
  eq(a, shape(buildPages()), 'chitiet và hientruong');
  eq(a, ['doc:2x3:6'], 'cả 6 ảnh gọn một trang');
});

T('số ảnh/trang lạ → lùi về mặc định của khổ giấy', () => {
  setup({ layout: 'doc', perPage: 7, groups: { '1. Capo': n_files(7) } });
  eq(shape(buildPages()), ['doc:2x3:6', 'doc:2x3:1'], 'doc → mặc định 6');
  setup({ layout: 'ngang', perPage: 12, groups: { '1. Capo': n_files(5) } });
  eq(shape(buildPages()), ['ngang:2x2:4', 'ngang:2x2:1'], 'ngang → mặc định 4');
});

/* Chốt NGUYÊN VĂN bảng GRID. Phép thử `cols×rows === số ảnh` ở dưới KHÔNG đủ:
   đổi 12 ảnh/trang A4 dọc từ 3×4 sang 4×3 thì 4×3 cũng bằng 12 nên vẫn lọt, mà
   bản in ra thì ô ảnh bị bè ngang hẳn. Bảng này đúng y bảng in trong CLAUDE.md
   và phải khớp GRID của ghep_anh.py (check.py canh phần khớp đó). */
T('bảng GRID đúng nguyên văn bảng đã chốt trong tài liệu', () => {
  eq(GRID, {
    doc:   { 1:[1,1], 2:[1,2], 3:[1,3], 4:[2,2], 6:[2,3], 8:[2,4], 9:[3,3], 12:[3,4] },
    ngang: { 1:[1,1], 2:[2,1], 4:[2,2], 6:[3,2], 8:[4,2], 9:[3,3] },
  }, 'GRID');
  eq(PERPAGE_DEFAULT, { doc: 6, ngang: 4 }, 'số ảnh/trang mặc định');
});

/* Khổ dọc thì lưới phải cao hơn rộng (cols ≤ rows), khổ ngang thì ngược lại —
   nếu không, ô ảnh bị bè ngược chiều trang. 9 ảnh (3×3) là ô vuông, hợp cả hai. */
T('lưới thuận chiều trang: A4 dọc cols ≤ rows · A4 ngang cols ≥ rows', () => {
  for (const [per, [c, r]] of Object.entries(GRID.doc))
    if (c > r) throw new Error(`doc ${per} ảnh/trang: ${c}×${r} bè ngang trên trang dọc`);
  for (const [per, [c, r]] of Object.entries(GRID.ngang))
    if (c < r) throw new Error(`ngang ${per} ảnh/trang: ${c}×${r} bè dọc trên trang ngang`);
  note(Object.keys(GRID.doc).length + ' + ' + Object.keys(GRID.ngang).length + ' lưới');
});

T('mọi số ảnh/trang trong GRID đều cho đúng cols×rows', () => {
  let n = 0;
  for (const [lay, tb] of Object.entries(GRID))
    for (const [per, [c, r]] of Object.entries(tb)) {
      setup({ layout: lay, perPage: +per, groups: { '1. X': n_files(+per) } });
      const p = buildPages();
      is(p.length, 1, `${lay} ${per} ảnh/trang: số trang`);
      eq([p[0].cols, p[0].rows], [c, r], `${lay} ${per} ảnh/trang: lưới`);
      is(c * r, +per, `${lay}: cols×rows phải bằng số ảnh/trang`);
      n++;
    }
  note(n + ' tổ hợp');
});

console.log('\n═══ 2. Số thứ tự ảnh — liên tục qua các trang ═══');

T('buildPages đánh số 1..N liên tục, trái→phải, trên→dưới', () => {
  setup({ perPage: 4, groups: { '1. Capo': n_files(3), '2. Cop': n_files(4) } });
  const nos = buildPages().flatMap(p => p.cells.map(c => c.no));
  eq(nos, [1, 2, 3, 4, 5, 6, 7], 'dãy số thứ tự');
});

T('capLine = "{số}. {chú thích}"', () => {
  setup({ perPage: 6, capSrc: 'folder', groups: { '1. Cốp sau lõm bẹp, rách': ['a.jpg', 'b.jpg'] } });
  const p = buildPages();
  is(capLine(p[0].cells[0]), '1. Cốp sau lõm bẹp rách', 'ô 1');
  is(capLine(p[0].cells[1]), '2. Cốp sau lõm bẹp rách', 'ô 2');
});

T('printNoMap cho thẻ ảnh bước 1 khớp đúng số sẽ in', () => {
  setup({ perPage: 2, groups: { '1. A': n_files(3) } });
  const p = buildPages(), m = printNoMap();
  for (const pg of p) for (const c of pg.cells) is(m.get(c.it.id), c.no, 'ảnh ' + c.it.id);
  note(m.size + ' ảnh');
});

console.log('\n═══ 3. Giấy tờ xe — bố cục TỰ ĐỘNG theo tiền tố ═══');

// Đây đúng là ví dụ in trong huong-dan.html mục A4 ("bảy file này cho ra ba trang"),
// nên phép thử này khóa luôn tài liệu hướng dẫn lại với mã nguồn.
T('ví dụ của hướng dẫn: 7 file giấy tờ → 3 trang', () => {
  setup({ loai: 'giayto', groups: { 'Ảnh chưa phân loại': [
    '1.1 Dang ky xe truoc.jpg', '1.2 Dang ky xe sau.jpg',
    '1.3 Bang lai truoc.jpg',   '1.4 Bang lai sau.jpg',
    '1.5 CCCD truoc.jpg',       '1.6 CCCD sau.jpg',
    '4 Bao hiem A4.jpg',
  ] } });
  eq(shape(buildPages()), ['ngang:2x2:4', 'ngang:2x2:2', 'doc:1x1:1'], 'ba trang');
});

T('2.x → A4 dọc 2 ảnh/trang · 3.x → A4 dọc 4 ảnh/trang', () => {
  setup({ loai: 'giayto', groups: { 'Ảnh chưa phân loại': [
    '2.1 Dang kiem truoc.jpg', '2.2 Dang kiem sau.jpg', '2.3 Bao hiem truoc.jpg',
    '3.1 Xac minh.jpg', '3.2 Xac minh.jpg',
  ] } });
  eq(shape(buildPages()), ['doc:1x2:2', 'doc:1x2:1', 'doc:2x2:2'], 'các trang');
});

T('tiền tố từ 4 trở lên: mỗi ảnh chiếm trọn một trang A4 dọc', () => {
  setup({ loai: 'giayto', groups: { 'Ảnh chưa phân loại': [
    '4 Bao hiem.jpg', '5 Xac minh phi.jpg', '6 Kiem dinh.jpg', '8 Ngan hang.jpg',
  ] } });
  eq(shape(buildPages()), ['doc:1x1:1', 'doc:1x1:1', 'doc:1x1:1', 'doc:1x1:1'], 'bốn trang');
});

T('ảnh cùng bố cục ở KHÁC hạng mục vẫn dồn chung trang', () => {
  setup({ loai: 'giayto', groups: {
    '1. Dang ky xe': ['1.1 truoc.jpg', '1.2 sau.jpg'],
    '1. Bang lai':   ['1.3 truoc.jpg', '1.4 sau.jpg'],
  } });
  eq(shape(buildPages()), ['ngang:2x2:4'], 'gộp đúng một trang, không thừa trang trống');
});

T('tiền tố lấy từ TÊN THƯ MỤC khi tên file không có số', () => {
  setup({ loai: 'giayto', groups: { '2. Dang kiem A5': ['scan_a.jpg', 'scan_b.jpg', 'scan_c.jpg'] } });
  eq(shape(buildPages()), ['doc:1x2:2', 'doc:1x2:1'], 'theo luật 2.x');
});

T('ảnh KHÔNG có tiền tố xuống cuối và dùng bố cục người dùng chọn', () => {
  setup({ loai: 'giayto', layout: 'ngang', perPage: 6,
          groups: { 'Ảnh chưa phân loại': ['giay to khac.jpg', '2.1 Dang kiem.jpg'] } });
  const p = buildPages();
  eq(shape(p), ['doc:1x2:1', 'ngang:3x2:1'], 'khối 2.x trước, khối không tiền tố sau');
  is(p[1].cells[0].it.file.name, 'giay to khac.jpg', 'trang cuối là ảnh không tiền tố');
});

T('số 3+ chữ số KHÔNG bị hiểu là tiền tố (ảnh điện thoại)', () => {
  eq(getPrefixPair('20261114_083012.jpg'), null, 'tên máy ảnh');
  eq(getPrefixPair('1.1 Dang ky.jpg'), [1, 1], 'tiền tố đủ');
  eq(getPrefixPair('4 Bao hiem.jpg'), [4, 0], 'chỉ có tiền tố chính');
  setup({ loai: 'giayto', layout: 'doc', perPage: 3,
          groups: { 'Ảnh chưa phân loại': ['20261114_083012.jpg', '20261114_083013.jpg'] } });
  eq(shape(buildPages()), ['doc:1x3:2'], 'rơi vào bố cục chọn tay');
});

T('giaytoSpec: mọi luật của GIAYTO_RULES ra đúng khổ giấy & số ảnh/trang', () => {
  for (const r of GIAYTO_RULES) {
    const sp = giaytoSpec([r.maj, r.lo]);
    is(sp.lay, r.lay, `tiền tố ${r.maj}.${r.lo}: khổ giấy`);
    is(sp.per, r.per, `tiền tố ${r.maj}.${r.lo}: số ảnh/trang`);
    is(sp.c * sp.rows, r.per, `tiền tố ${r.maj}.${r.lo}: lưới khớp số ảnh/trang`);
  }
  const big = giaytoSpec([9, 1]);
  is(big.lay + big.per, GIAYTO_BIG.lay + GIAYTO_BIG.per, 'tiền tố ≥ 4 → GIAYTO_BIG');
  eq(giaytoSpec(null), null, 'không có tiền tố');
  note(GIAYTO_RULES.length + ' luật + GIAYTO_BIG');
});

console.log('\n═══ 4. Chú thích mặc định ═══');

T('capName / lettersOnly bỏ chữ số và dấu câu', () => {
  is(capName('1. Cốp sau lõm bẹp, rách_2'), 'Cốp sau lõm bẹp rách', 'tên hạng mục');
  is(capName('2.3   Đèn pha nứt — vỡ'), 'Đèn pha nứt vỡ', 'nhiều khoảng trắng');
  is(capName('123'), '123', 'tên toàn số thì GIỮ NGUYÊN (không trả rỗng)');
  is(capName(''), '', 'rỗng');
});

T('capSrc "folder" → tên hạng mục · "file" → tên file', () => {
  setup({ capSrc: 'folder', groups: { '1. Cốp sau lõm bẹp': ['cap_sau_1.jpg'] } });
  let g = state.groups[0];
  is(capOf(g.items[0], g), 'Cốp sau lõm bẹp', 'theo hạng mục');
  setup({ capSrc: 'file', groups: { '1. Cốp sau lõm bẹp': ['Cận cảnh vết rách_2.jpg'] } });
  g = state.groups[0];
  is(capOf(g.items[0], g), 'Cận cảnh vết rách', 'theo tên file');
  // Chú thích MẶC ĐỊNH không chạy AutoCorrect — nó chỉ chạy khi người dùng rời ô
  // nhập hoặc áp chú thích gộp. Tên file viết thường thì in ra vẫn viết thường.
  setup({ capSrc: 'file', groups: { '1. X': ['cận cảnh vết rách.jpg'] } });
  g = state.groups[0];
  is(capOf(g.items[0], g), 'cận cảnh vết rách', 'KHÔNG tự viết hoa');
});

T('chú thích người dùng tự gõ thắng mọi nguồn mặc định', () => {
  setup({ capSrc: 'folder', groups: { '1. Capo': [{ name: 'a.jpg', cap: 'vết rách 3cm' }] } });
  const g = state.groups[0];
  is(capOf(g.items[0], g), 'vết rách 3cm', 'giữ nguyên, KHÔNG bị capName() bỏ chữ số');
});

T('capSrc "auto" + giấy tờ xe → tên giấy tờ theo tiền tố (giữ "A4"/"A5")', () => {
  setup({ loai: 'giayto', capSrc: 'auto',
          groups: { 'Ảnh chưa phân loại': ['1.1 x.jpg', '2.1 y.jpg', '4 z.jpg'] } });
  const g = state.groups[0];
  is(capOf(g.items[0], g), GIAYTO_NAMES['1.1'], '1.1');
  is(capOf(g.items[1], g), GIAYTO_NAMES['2.1'], '2.1 — còn chữ "A5"');
  is(capOf(g.items[2], g), GIAYTO_NAMES['4'], '4 — còn chữ "A4"');
  if (!/A5/.test(capOf(g.items[1], g))) throw new Error('tên giấy tờ KHÔNG được bỏ chữ số');
});

T('đổi tên hạng mục thành tên không có tiền tố thì tên đó THẮNG bảng tiền tố', () => {
  setup({ loai: 'giayto', capSrc: 'auto',
          groups: { 'Giấy tờ bổ sung': ['1.1 Dang ky xe.jpg'] } });
  const g = state.groups[0];
  is(capOf(g.items[0], g), 'Giấy tờ bổ sung', 'tên hạng mục tự đặt');
});

T('capSrc "auto" ngoài kiểu giấy tờ → tên hạng mục', () => {
  setup({ loai: 'chitiet', capSrc: 'auto', groups: { '1. Capo lõm bẹp': ['1.1 a.jpg'] } });
  const g = state.groups[0];
  is(capOf(g.items[0], g), 'Capo lõm bẹp', 'không dùng bảng giấy tờ');
});

T('normalizeCaption: gộp khoảng trắng, viết hoa đầu câu', () => {
  is(normalizeCaption('  cản trước   phải xước. nứt nhẹ ở mép'),
     'Cản trước phải xước. Nứt nhẹ ở mép', 'câu đôi');
  is(normalizeCaption('ảnh cận cảnh'), 'Ảnh cận cảnh', 'chữ có dấu');
  is(normalizeCaption(''), '', 'rỗng');
  is(normalizeCaption(null), '', 'null');
});

console.log('\n═══ 5. Ba dòng header của mỗi trang ═══');

const HF = { fBks: '14C-402.84', fGara: 'Gara Toyota Quảng Ninh', fGdv: 'GĐV Trần Văn Bình',
             fMaHs: 'XCG.2026.001234', fNgay: '03/12/2026' };
const txt = l => l.segs.map(s => s.text).join(' ⟂ ');

T('đúng 3 dòng, cỡ 15 đậm / 14 / 14', () => {
  setup({ loai: 'chitiet', fields: HF });
  const h = headerLines();
  is(h.length, 3, 'số dòng');
  eq(h.map(l => l.size), [15, 14, 14], 'cỡ chữ');
  eq(h.map(l => !!l.bold), [true, false, false], 'đậm');
});

T('dòng 1 = {loại} : {BKS} - Ngày, dòng 2 = Số HSBT + GĐV, dòng 3 = ga-ra', () => {
  setup({ loai: 'chitiet', fields: HF });
  const h = headerLines();
  is(txt(h[0]), `${LOAI_MAP.chitiet} : 14C-402.84  -  Ngày: 03/12/2026`, 'dòng 1');
  is(txt(h[1]), 'Số HSBT: XCG.2026.001234 ⟂ GĐV Trần Văn Bình', 'dòng 2 — hai đoạn');
  is(txt(h[2]), 'Địa điểm tại Gara : Gara Toyota Quảng Ninh', 'dòng 3');
});

T('dòng 2 và 3 cùng nhóm "b" → luôn co về cùng một cỡ chữ', () => {
  setup({ loai: 'chitiet', fields: HF });
  const h = headerLines();
  eq(h.map(l => l.grp || null), [null, 'b', 'b'], 'nhóm co chữ');
  is(h[1].gap, C.SEG_GAP, 'khoảng cách 2 đoạn của dòng 2 = C.SEG_GAP');
});

T('"Địa điểm tại Gara" CHỈ có ở kiểu chi tiết', () => {
  for (const loai of ['hientruong', 'giayto', 'xacminh']) {
    setup({ loai, fields: HF });
    is(txt(headerLines()[2]), 'Gara Toyota Quảng Ninh', loai + ': in thẳng tên ga-ra');
  }
  note('3 kiểu còn lại');
});

T('thiếu Mã hồ sơ → dòng 2 chỉ còn tên GĐV (không in "Số HSBT:" rỗng)', () => {
  setup({ loai: 'chitiet', fields: { ...HF, fMaHs: '' } });
  is(txt(headerLines()[1]), 'GĐV Trần Văn Bình', 'một đoạn');
  is(headerLines()[1].segs.length, 1, 'số đoạn');
});

T('thiếu Ngày giám định → dòng 1 bỏ luôn đoạn "- Ngày:"', () => {
  setup({ loai: 'chitiet', fields: { ...HF, fNgay: '' } });
  is(txt(headerLines()[0]), `${LOAI_MAP.chitiet} : 14C-402.84`, 'dòng 1');
});

T('chế độ xem trước điền chỗ trống bằng {…} và đánh dấu ph', () => {
  setup({ loai: 'chitiet', fields: {} });
  const h = headerLines(true);
  is(txt(h[0]), `${LOAI_MAP.chitiet} : {BKS}`, 'dòng 1');
  is(h[1].segs[0].text, 'Số HSBT: {mã hồ sơ}', 'dòng 2 đoạn 1');
  is(h[1].segs[0].ph, true, 'đoạn trống được đánh dấu để in mờ');
  is(txt(h[2]), 'Địa điểm tại Gara : {ga-ra}', 'dòng 3');
});

T('bốn kiểu bản ảnh đều có tiêu đề và tên file PDF', () => {
  for (const k of Object.keys(LOAI_MAP)) {
    if (!LOAI_MAP[k]) throw new Error('thiếu tiêu đề header: ' + k);
    if (!PDF_NAME[k]) throw new Error('thiếu tên file PDF: ' + k);
  }
  eq(Object.keys(PDF_NAME).sort(), Object.keys(LOAI_MAP).sort(), 'hai bảng cùng bộ khóa');
  note(Object.keys(LOAI_MAP).length + ' kiểu');
});

T('normLoai: hồ sơ cũ "xacminh" gộp về "hientruong", kiểu lạ về "chitiet"', () => {
  is(normLoai('xacminh'), 'hientruong', 'hồ sơ cũ');
  is(normLoai('chitiet'), 'chitiet', 'giữ nguyên');
  is(normLoai('giayto'), 'giayto', 'giữ nguyên');
  is(normLoai('khong-co-that'), 'chitiet', 'kiểu lạ');
  is(normLoai(undefined), 'chitiet', 'thiếu hẳn');
});

T('footerText lấy đúng ô Phòng / Khu vực', () => {
  setup({ fields: { fPhong: 'Phòng Cứu hộ & Giám định Quảng Ninh' } });
  is(footerText(), 'Phòng Cứu hộ & Giám định Quảng Ninh', 'chân trang');
});

console.log('\n═══ 6. Bảng hạng mục biên bản — DẪN XUẤT từ nút của từng ảnh ═══');

T('chỉ ảnh "Thay thế" / "Sửa chữa" thành dòng, ảnh "Không" bị bỏ', () => {
  setup({ groups: { '1. Capo': [
    { name: 'a.jpg', pa: 'thay' }, { name: 'b.jpg', pa: 'khong' },
  ], '2. Cop sau': [{ name: 'c.jpg', pa: 'sua' }] } });
  eq(bbRowsFromImages(), [
    { tx: 'Capo', pa: 'thay', hv: 'co' },
    { tx: 'Cop sau', pa: 'sua', hv: 'khong' },
  ], 'bảng');
});

T('nhiều ảnh cùng hạng mục + cùng phương án gộp thành MỘT dòng', () => {
  setup({ groups: { '1. Capo': [
    { name: 'a.jpg', pa: 'thay' }, { name: 'b.jpg', pa: 'thay' }, { name: 'c.jpg', pa: 'thay' },
  ] } });
  is(bbRowsFromImages().length, 1, 'số dòng');
});

T('cùng hạng mục nhưng KHÁC phương án thì vẫn là hai dòng', () => {
  setup({ groups: { '1. Capo': [
    { name: 'a.jpg', pa: 'thay' }, { name: 'b.jpg', pa: 'sua' },
  ] } });
  eq(bbRowsFromImages().map(r => r.pa), ['thay', 'sua'], 'hai phương án');
});

T('thứ tự dòng theo đúng thứ tự ảnh', () => {
  setup({ groups: {
    '3. Den pha': [{ name: 'a.jpg', pa: 'thay' }],
    '1. Capo':    [{ name: 'b.jpg', pa: 'sua' }],
  } });
  eq(bbRowsFromImages().map(r => r.tx), ['Den pha', 'Capo'], 'giữ thứ tự hạng mục hiện có');
});

T('ảnh chưa phân loại lấy CHÚ THÍCH của ảnh làm tên hạng mục', () => {
  setup({ capSrc: 'file', groups: { [UNGROUPED]: [{ name: 'Guong chieu hau.jpg', pa: 'thay' }] } });
  eq(bbRowsFromImages().map(r => r.tx), ['Guong chieu hau'], 'tên dòng');
});

T('mặc định cột Thu hồi: Thay thế → Có · Sửa chữa → Không', () => {
  is(bbHvDefault('thay'), 'co', 'thay thế');
  is(bbHvDefault('sua'), 'khong', 'sửa chữa');
});

T('paOf chuẩn hóa giá trị cũ / thiếu về "khong"', () => {
  is(paOf({ pa: 'thay' }), 'thay', 'thay');
  is(paOf({ pa: 'sua' }), 'sua', 'sua');
  is(paOf({}), 'khong', 'thiếu hẳn');
  is(paOf({ pa: 'x' }), 'khong', 'giá trị lạ của bản cũ');
});

T('bbSyncRows GIỮ cột Thu hồi người dùng đã đổi', () => {
  setup({ groups: { '1. Capo': [{ name: 'a.jpg', pa: 'thay' }] } });
  bb.rows = bbRowsFromImages();
  bb.rows[0].hv = 'khong';                 // người dùng tự đổi
  bbSyncRows();
  is(bb.rows[0].hv, 'khong', 'không bị điền lại mặc định "co"');
});

// `old.has(key)` chứ không phải `old.get(key) || mặc định` — chọn "—" (rỗng) là một
// lựa chọn THẬT, `||` sẽ hiểu nhầm là "chưa đặt" rồi điền lại mặc định.
T('bbSyncRows giữ cả lựa chọn "—" (rỗng) của cột Thu hồi', () => {
  setup({ groups: { '1. Capo': [{ name: 'a.jpg', pa: 'thay' }] } });
  bb.rows = bbRowsFromImages();
  bb.rows[0].hv = '';
  bbSyncRows();
  is(bb.rows[0].hv, '', 'rỗng vẫn là rỗng');
});

T('bbSyncRows(true) — nút "Lấy lại từ ảnh" đặt lại Thu hồi về mặc định', () => {
  setup({ groups: { '1. Capo': [{ name: 'a.jpg', pa: 'thay' }] } });
  bb.rows = bbRowsFromImages();
  bb.rows[0].hv = '';
  bbSyncRows(true);
  is(bb.rows[0].hv, 'co', 'về mặc định của "thay"');
});

T('bbSyncRows theo kịp khi ảnh đổi phương án', () => {
  setup({ groups: { '1. Capo': [{ name: 'a.jpg', pa: 'thay' }] } });
  bb.rows = bbRowsFromImages();
  state.groups[0].items[0].pa = 'khong';
  bbSyncRows();
  eq(bb.rows, [], 'bỏ tích thì dòng biến mất');
});

T('chưa tích ảnh nào → bảng rỗng (bbBuild mới in 10 dòng trống)', () => {
  setup({ groups: { '1. Capo': n_files(3) } });
  eq(bbRowsFromImages(), [], 'rỗng');
});

// capName() bỏ hết chữ số, nên "Hạng mục 1" và "Hạng mục 2" gộp làm một dòng.
// Đúng như chú thích ảnh — ghi lại ở đây để lần sau không ai coi là lỗi.
T('hai hạng mục chỉ khác con số thì GỘP một dòng (đúng ý, không phải lỗi)', () => {
  setup({ groups: {
    'Hạng mục 1': [{ name: 'a.jpg', pa: 'thay' }],
    'Hạng mục 2': [{ name: 'b.jpg', pa: 'thay' }],
  } });
  is(bbRowsFromImages().length, 1, 'một dòng');
});

T('nhãn phương án & thu hồi phủ đủ mọi giá trị dùng trong bảng', () => {
  for (const pa of ['sua', 'thay']) if (!BB_PA_LBL[pa]) throw new Error('thiếu nhãn: ' + pa);
  for (const hv of ['co', 'khong']) if (!BB_HV_LBL[hv]) throw new Error('thiếu nhãn: ' + hv);
  note('2 + 2 nhãn');
});

console.log(`\n═══ ${pass} đạt · ${fail} lỗi ═══`);
process.exit(fail ? 1 : 0);
