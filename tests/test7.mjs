/* TRỢ LÝ HƯỚNG DẪN (chatbot) — kho hỏi đáp + bộ tìm kiếm + bộ dựng câu trả lời.

   Chạy thẳng assets/tro-ly-kb.js và assets/tro-ly.js bằng Node với một DOM giả
   tối giản: tro-ly.js chỉ đụng DOM bên trong tlStart(), mà tlStart() chỉ chạy
   khi document.readyState khác 'loading' — nên đặt readyState = 'loading' là cả
   phần giao diện ngủ, còn phần toán (tách từ · khái niệm · BM25F · markdown)
   chạy đủ. Không có bản sao mã nguồn nào ở đây.

   KHÔNG kiểm được ngoài trình duyệt (phải thử bằng mắt trong Chrome):
   bong bóng nổi, cuộn khung chat, đọc thành tiếng, nói câu hỏi, nút đi tới mục
   của app và nút mở hướng dẫn. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

/* DOM giả. readyState 'loading' + addEventListener không làm gì ⇒ tlStart() không
   bao giờ chạy, nên không cần giả lập cả cây DOM. */
Object.defineProperty(globalThis, 'window', { value: globalThis, configurable: true });
Object.defineProperty(globalThis, 'document', {
  value: { currentScript: null, readyState: 'loading', addEventListener() {} },
  configurable: true,
});

for (const f of ['assets/tro-ly-kb.js', 'assets/tro-ly.js']) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) { console.error('thieu ' + f); process.exit(1); }
  vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f });
}

const KB = globalThis.TL_KB;
const T  = globalThis.TroLy;
if (!KB || !T) { console.error('tro-ly.js khong dat window.TL_KB / window.TroLy'); process.exit(1); }

let fail = 0, pass = 0;
const ok  = (m, d) => { pass++; console.log('  ✓ ' + m + (d ? '  — ' + d : '')); };
const bad = (m, e) => { fail++; console.log('  ✗ ' + m + '\n      ' + ((e && e.stack) || e)); };
const test = (m, fn) => { try { const d = fn(); ok(m, d); } catch (e) { bad(m, e); } };

/* ════════════════════════════════════════════════════════════════════════════ */
console.log('\n── 1. Kho hỏi đáp toàn vẹn');

test('có đủ mảng · mục · lộ trình', () => {
  if (KB.mang.length < 5) throw new Error('quá ít mảng');
  if (KB.muc.length < 80) throw new Error('kho quá mỏng: ' + KB.muc.length + ' mục');
  if (KB.bai.length < 3) throw new Error('quá ít lộ trình');
  return KB.muc.length + ' mục · ' + KB.bai.length + ' lộ trình · ' + KB.mang.length + ' mảng';
});

test('mọi mục có đủ trường và mã không trùng', () => {
  const seen = new Set();
  for (const m of KB.muc) {
    for (const f of ['id', 'mh', 't', 'k', 'a'])
      if (!m[f]) throw new Error(`mục ${m.id || '?'} thiếu trường ${f}`);
    if (seen.has(m.id)) throw new Error('mã trùng: ' + m.id);
    if (!/^[a-z0-9-]+$/.test(m.id)) throw new Error('mã có ký tự lạ: ' + m.id);
    seen.add(m.id);
    if (!KB.mang.some(g => g.id === m.mh)) throw new Error(`mục ${m.id} có mảng lạ: ${m.mh}`);
  }
  return seen.size + ' mã';
});

/* Liên kết hỏng là lỗi im lặng tệ nhất của kho: chip hiện ra mà bấm vào không
   có gì, hoặc [[id]] in ra đúng cái mã thay vì tên mục. */
test('mọi liên kết [[id]] · lk · {{bai:…}} đều có đích', () => {
  const ids = new Set(KB.muc.map(m => m.id));
  const bai = new Set(KB.bai.map(b => b.id));
  const hong = [];
  const quet = (txt, nguon) => {
    for (const g of String(txt).matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]*)?\]\]/g))
      if (!ids.has(g[1])) hong.push(`${nguon} → [[${g[1]}]]`);
    for (const g of String(txt).matchAll(/\{\{bai:([a-z0-9-]+)\|/g))
      if (!bai.has(g[1])) hong.push(`${nguon} → bài ${g[1]}`);
    for (const g of String(txt).matchAll(/\{\{di:(\d+)\|/g))
      if (+g[1] < 1 || +g[1] > 5) hong.push(`${nguon} → mục ${g[1]} không có`);
  };
  let n = 0;
  for (const m of KB.muc) {
    quet(m.a, m.id);
    for (const x of (m.lk || [])) { n++; if (!ids.has(x)) hong.push(`${m.id} → lk ${x}`); }
  }
  for (const b of KB.bai) b.buoc.forEach((s, i) => quet(s.a, `${b.id} bước ${i + 1}`));
  if (hong.length) throw new Error(hong.join(' · '));
  return n + ' chip "xem thêm"';
});

test('mỗi lộ trình có tên và các bước đủ nội dung', () => {
  for (const b of KB.bai) {
    if (!b.id || !b.t || !Array.isArray(b.buoc) || !b.buoc.length)
      throw new Error('lộ trình hỏng: ' + b.id);
    for (const [i, s] of b.buoc.entries())
      if (!s.t || !s.a) throw new Error(`${b.id} bước ${i + 1} thiếu tiêu đề/nội dung`);
  }
  return KB.bai.map(b => b.buoc.length).join('+') + ' bước';
});

/* Mỗi mảng phải có mục, vì dải chip "Chọn chủ đề" dựng từ KB.mang: một mảng
   rỗng cho ra một chip bấm vào không ra gì. */
test('không mảng nào rỗng', () => {
  const dem = {};
  for (const m of KB.muc) dem[m.mh] = (dem[m.mh] || 0) + 1;
  const rong = KB.mang.filter(g => !dem[g.id]).map(g => g.id);
  if (rong.length) throw new Error('mảng rỗng: ' + rong.join(','));
  return KB.mang.map(g => g.id + ':' + dem[g.id]).join(' ');
});

/* ════════════════════════════════════════════════════════════════════════════ */
console.log('\n── 2. Bỏ dấu · tách từ · khái niệm');

test('tlKey bỏ dấu, hạ chữ thường, đổi đ → d', () => {
  const c = [
    ['Biển Kiểm Soát', 'bien kiem soat'],
    ['Đóng dấu · ĐỎ', 'dong dau do'],
    ['Lưu HỒ SƠ (vào máy)!', 'luu ho so vao may'],
    ['14A-999.99', '14a 999 99'],
  ];
  for (const [a, b] of c) if (T.key(a) !== b) throw new Error(`"${a}" → "${T.key(a)}" ≠ "${b}"`);
  return c.length + ' trường hợp';
});

/* 'anh' và 'chi' KHÔNG được là từ bỏ qua: bỏ dấu thì "ảnh" ra đúng 'anh', mà
   đó là danh từ quan trọng nhất của app. Bản đầu bỏ nó và "ảnh in ra bị mờ"
   mất sạch từ khóa. */
test('từ bỏ qua không nuốt mất "ảnh" và "chi tiết"', () => {
  const t1 = T.tach('ảnh in ra bị mờ');
  if (!t1.includes('anh')) throw new Error('mất từ "ảnh": ' + t1.join(','));
  const t2 = T.tach('giám định chi tiết');
  if (!t2.includes('chi')) throw new Error('mất từ "chi": ' + t2.join(','));
  if (T.tach('là gì của tôi').length) throw new Error('đại từ / từ nối phải bị bỏ');
  return t1.join(' ');
});

test('tlCoCum so theo biên từ, không so nửa từ', () => {
  if (!T.coCum('nen video duoi 10mb', 'nen')) throw new Error('phải khớp "nen"');
  if (!T.coCum('nen', 'nen')) throw new Error('phải khớp khi trùng khít');
  if (!T.coCum('cach nen', 'nen')) throw new Error('phải khớp cụm ở cuối');
  if (T.coCum('khong nende', 'nen')) throw new Error('không được khớp nửa từ');
  return 'ok';
});

test('khái niệm nhận ra cụm nhiều từ', () => {
  const a = T.khaiNiem('giảm dung lượng file');
  const b = T.khaiNiem('nén file');
  const chung = [...a].filter(x => b.has(x));
  if (!chung.length) throw new Error('"giảm dung lượng" và "nén" phải cùng một khái niệm');
  if (T.khaiNiem('abcxyz').size) throw new Error('chữ vô nghĩa không được ra khái niệm nào');
  return chung.length + ' khái niệm chung';
});

/* ════════════════════════════════════════════════════════════════════════════ */
console.log('\n── 3. Tìm đúng mục (hỏi bằng tiếng Việt thường ngày)');

/* Mỗi dòng: câu người dùng gõ → mã mục (hoặc biểu thức) phải đứng đầu, VÀ
   bộ tìm kiếm phải tự nhận là CHẮC. Câu nào cũng viết theo lối người dùng thật
   hỏi, không phải nhắc lại tên mục. */
const CAU = [
  ['lam sao cho file nhe bot',        /^(m2-nen|m2-10mb|m3-nen)$/],
  ['ảnh in ra bị mờ',                 /^s-anhmo$/],
  ['ảnh bị ngang khác với trên máy',  /^s-anhxoay$/],
  ['mấy ảnh một trang',               /^m1-(bocuc|luoi)$/],
  ['chọn cả thư mục ảnh',             /^m1-thumuc$/],
  ['chú thích ảnh in ra là gì',       /^m1-chuthich$/],
  ['app có gửi ảnh lên mạng không',   /^tq-dulieu$/],
  ['số thứ tự ảnh',                   /^m1-sothutu$/],
  ['xóa ảnh đã chọn',                 /^m1-(xoaanh|chonanh)$/],
  ['chụp ảnh bằng điện thoại',        /^m1-camera$/],
  ['ảnh nhận dạng xe để đâu',         /^m1-tienso0$/],
  ['quét giấy tờ mất con dấu đỏ',     /^m4-loc(nao)?$/],
  ['bật biên bản ở đâu',              /^bb-batdau$/],
  ['nối 2 file pdf',                  /^m3-noi$/],
  ['tách pdf',                        /^m3-tach$/],
  ['sắp xếp trang pdf',               /^m3-trang$/],
  ['excel ra pdf mất màu nền',        /^m3-excel$/],
  ['word sang pdf',                   /^m3-word$/],
  ['video nén lâu quá',               /^m5-lau$/],
  ['video bị dừng hình',              /^m5-dunghinh$/],
  ['nén video dưới 10mb',             /^m5-nen$/],
  ['phụ đề srt',                      /^m5-phude$/],
  ['hết dung lượng lưu',              /^s-hetcho$/],
  ['mất dấu tiếng việt trên pdf',     /^s-fontloi$/],
  ['camera không mở được',            /^m1-camera-loi$/],
  ['app chạy chậm',                   /^s-cham$/],
  ['không tải được file',             /^s-khongtai$/],
  ['đặt tên file giấy tờ xe',         /^m1-giayto-tienso$/],
  ['giấy tờ 2 mặt',                   /^m1-giayto-2mat$/],
  ['dán thông tin từ hồ sơ',          /^m1-dan-(anh|bang)$/],
  ['chụp màn hình rồi dán',           /^m1-dan-anh$/],
  ['copy chữ dán vào được không',     /^m1-dan-chu$/],
  ['thu hồi vật tư',                  /^bb-thuhoi$/],
  ['bảng hạng mục biên bản',          /^bb-bang$/],
  ['ký bằng ảnh có sẵn',              /^m4-kyanh$/],
  ['bộ lọc nào tốt nhất',             /^m4-locnao$/],
  ['cắt viền trang quét',             /^m4-cat$/],
  ['pdf tìm kiếm được',               /^m4-ocr-pdf$/],
  ['tài liệu đã lưu mục 4',           /^m4-luu$/],
  ['cắt video đoạn giữa',             /^m5-cat$/],
  ['thẻ nâng cao video',              /^m5-nangcao$/],
  ['chèn logo lên video',             /^m5-chuloga$/],
  ['bản nháp có mất không',           /^m1-nhap$/],
  ['lưu hồ sơ vào máy',               /^m2-hoso-luu$/],
  ['tên file pdf là gì',              /^m2-tenfile$/],
  ['xem trước có đúng bản in',        /^m2-preview$/],
  ['ô nào bắt buộc',                  /^m1-batbuoc$/],
  ['giám định viên thêm tên',         /^m1-gdv$/],
  ['phòng khu vực in ở đâu',          /^m1-phong$/],
  ['điện thoại gdv ở đâu',            /^m1-sdt$/],
  ['đóng dấu bản sao',                /^m3-dau$/],
  ['pdf ra ảnh jpg',                  /^m3-pdf2img$/],
  ['dùng trình duyệt nào',            /^tq-trinhduyet$/],
  ['cần cài đặt gì không',            /^tq-caidat$/],
  ['đổi sang chế độ tối',             /^tq-sangtoi$/],
  ['mở app thế nào',                  /^tq-mo$/],
  ['tôi mới dùng lần đầu',            /^tq-batdau$/],
  ['chạy bằng python',                /^p-/],
  ['phím tắt',                        /^k-phimtat$/],
];

test(`${CAU.length} câu hỏi tự do ra đúng mục`, () => {
  const lech = [];
  for (const [q, re] of CAU) {
    const r = T.tim(q, { n: 3 });
    const top = r.kq[0];
    if (!r.chac) { lech.push(`"${q}" → không chắc (${top ? top.m.id : '—'})`); continue; }
    if (!re.test(top.m.id)) lech.push(`"${q}" → ${top.m.id}, muốn ${re}`);
  }
  if (lech.length) throw new Error(lech.join('\n      '));
  return 'không lệch câu nào';
});

/* Một mục mà không tự tìm lại được bằng chính câu hỏi của nó thì không ai hỏi
   tới nó bao giờ. Đây là phép kiểm bao cả kho, không phải mẫu. */
test('mọi mục tự tìm lại được bằng chính câu hỏi của nó', () => {
  const lech = [];
  for (const m of KB.muc) {
    const r = T.tim(m.t, { n: 5 });
    if (!r.kq.length || r.kq[0].m.id !== m.id) {
      const top5 = r.kq.slice(0, 5).map(x => x.m.id);
      if (!top5.includes(m.id)) lech.push(`${m.id} không vào top 5 (${top5.join(',') || '—'})`);
    }
  }
  if (lech.length) throw new Error(lech.join(' · '));
  return KB.muc.length + ' mục';
});

test('lọc theo mảng chỉ trả về mục của mảng đó', () => {
  const r = T.tim('pdf', { mh: '4', n: 20 });
  if (!r.kq.length) throw new Error('lọc mảng 4 mà không ra gì');
  for (const x of r.kq) if (x.m.mh !== '4') throw new Error('lọt mục mảng ' + x.m.mh);
  return r.kq.length + ' kết quả trong mảng 4';
});

/* ════════════════════════════════════════════════════════════════════════════ */
console.log('\n── 4. Không đoán bừa');

test('chữ vô nghĩa thì không chắc', () => {
  for (const q of ['abcxyz qwerty', 'zzzz', '', '   ', '!!!']) {
    const r = T.tim(q, { n: 3 });
    if (r.chac) throw new Error(`"${q}" lại nhận là chắc → ${r.kq[0].m.id}`);
  }
  return '5 câu';
});

/* Ngưỡng cov 0,45 là chỗ chặn chính: ở 0,30 thì "giá vàng hôm nay" khớp đúng
   một từ ('hôm') với mục Điền ngày giám định rồi app trả lời chắc nịch. */
test('câu ngoài phạm vi khớp một từ thì không chắc', () => {
  if (T.nguong.cov < 0.45) throw new Error('ngưỡng cov bị hạ xuống ' + T.nguong.cov);
  for (const q of ['giá vàng hôm nay', 'ai là tổng thống']) {
    const r = T.tim(q, { n: 3 });
    if (r.chac) throw new Error(`"${q}" lại nhận là chắc → ${r.kq[0].m.id}`);
  }
  return 'ngưỡng cov ' + T.nguong.cov;
});

/* Khái niệm chỉ được XOAY THỨ TỰ giữa những mục đã liên quan, không tự dựng
   được quan hệ từ con số không — bản đầu cộng cả nhóm đồng nghĩa vào câu hỏi
   nên "tách pdf" và "xoay ảnh" đều ra mục *Ảnh có bị tải lên mạng không*. */
test('thưởng khái niệm không cướp được câu hỏi của mục khác', () => {
  for (const [q, khong] of [['tách pdf', 'tq-dulieu'], ['xoay ảnh', 'tq-dulieu'],
                            ['tải bản nén', 'tq-troly'], ['lộ trình học', 'tq-dulieu']]) {
    const top = T.tim(q, { n: 1 }).kq[0];
    if (top && top.m.id === khong) throw new Error(`"${q}" lại ra ${khong}`);
  }
  return '4 câu từng bị cướp';
});

/* ════════════════════════════════════════════════════════════════════════════ */
console.log('\n── 5. Dựng câu trả lời (markdown-lite)');

test('đậm · mã · tiêu đề · gạch đầu dòng · đánh số', () => {
  const h = T.md('### Đầu\n- một **đậm**\n- hai `ma`\n\n1. bước một\n2. bước hai');
  for (const x of ['<h4>Đầu</h4>', '<strong>đậm</strong>', '<code>ma</code>',
                   '<ul>', '<li>một', '<ol>', '<li>bước một'])
    if (!h.includes(x)) throw new Error('thiếu ' + x + ' trong: ' + h);
  return h.length + ' ký tự';
});

test('bảng bỏ dòng gạch ngăn và dựng thead/tbody', () => {
  const h = T.md('| a | b |\n|---|---|\n| 1 | 2 |');
  if (!/<thead><tr><th>a<\/th><th>b<\/th><\/tr><\/thead>/.test(h)) throw new Error('đầu bảng sai: ' + h);
  if (!/<tbody><tr><td>1<\/td><td>2<\/td><\/tr><\/tbody>/.test(h)) throw new Error('thân bảng sai: ' + h);
  if (h.includes('---')) throw new Error('dòng gạch ngăn bị in ra');
  return 'ok';
});

test('khối lưu ý và khối mã', () => {
  const h = T.md('> cẩn thận\n\n```\ndong 1\ndong 2\n```');
  if (!h.includes('<blockquote>')) throw new Error('thiếu khối lưu ý');
  if (!/<pre><code>dong 1\ndong 2<\/code><\/pre>/.test(h)) throw new Error('khối mã sai: ' + h);
  return 'ok';
});

test('gạch đầu dòng nhiều dòng gộp làm một mục', () => {
  const h = T.md('- câu dài\n  xuống dòng tiếp\n- câu hai');
  const n = (h.match(/<li>/g) || []).length;
  if (n !== 2) throw new Error('ra ' + n + ' mục, phải là 2: ' + h);
  if (!h.includes('câu dài xuống dòng tiếp')) throw new Error('không gộp dòng thụt lề');
  return '2 mục';
});

test('[[id]] thành chip mang tên mục, {{di}} {{hd}} {{bai}} thành nút', () => {
  const h = T.md('[[tq-mo]] [[tq-mo|chữ khác]] {{di:3|Mở 3}} {{hd:cc-bang|HD}} {{bai:bai-1|Học}}');
  const m = T.mucId('tq-mo');
  if (!h.includes('data-tl-go="tq-mo"')) throw new Error('thiếu nút sang mục');
  if (!h.includes(m.t)) throw new Error('[[id]] phải in TÊN mục, không phải mã');
  if (!h.includes('chữ khác')) throw new Error('[[id|nhãn]] không dùng nhãn');
  for (const x of ['data-tl-di="3"', 'data-tl-hd="cc-bang"', 'data-tl-bai="bai-1"'])
    if (!h.includes(x)) throw new Error('thiếu ' + x);
  return '5 nút';
});

/* Kho là dữ liệu nằm trong trang, nhưng câu người dùng gõ cũng đi qua đúng bộ
   dựng này (ở khung "bạn hỏi"), nên escape là bắt buộc. */
test('không có đường nào cho thẻ HTML lọt qua', () => {
  const h = T.md('<img src=x onerror=alert(1)> **<b>đậm</b>** `<i>ma</i>`');
  if (/<(img|b|i)\b/.test(h)) throw new Error('lọt thẻ HTML: ' + h);
  if (!h.includes('&lt;img')) throw new Error('không escape: ' + h);
  return 'ok';
});

test('mã chữ giữ nguyên ** và [[ ]] bên trong', () => {
  const h = T.md('`**x** [[tq-mo]]`');
  if (h.includes('<strong>')) throw new Error('** trong mã bị đổi: ' + h);
  if (h.includes('data-tl-go')) throw new Error('[[ ]] trong mã bị đổi: ' + h);
  return 'ok';
});

test('tlPlain bỏ sạch dấu markdown cho bộ đọc thành tiếng', () => {
  const p = T.tron('### Đầu\n- **đậm** `ma`\n> lưu ý\n[[tq-mo|xem]] {{di:3|Mở}}\n```\ncode\n```');
  for (const c of ['#', '*', '`', '[', '{', '|', '>'])
    if (p.includes(c)) throw new Error(`còn ký tự "${c}" : ${p}`);
  if (!p.includes('xem') || !p.includes('Mở')) throw new Error('mất nhãn của nút: ' + p);
  if (p.includes('code')) throw new Error('khối mã không nên đọc thành tiếng');
  return JSON.stringify(p.slice(0, 48));
});

/* Mọi câu trả lời phải dựng được — một dấu bảng lệch là mất cả câu trả lời đó
   trong trình duyệt mà không báo gì. */
test('dựng được toàn bộ kho mà không hỏng', () => {
  let n = 0;
  for (const m of KB.muc) {
    const h = T.md(m.a);
    if (!h || h.length < 10) throw new Error('mục ' + m.id + ' dựng ra rỗng');
    if (/\{\{|\]\]/.test(h)) throw new Error('mục ' + m.id + ' còn thẻ chưa đổi: ' + h.slice(0, 120));
    n += h.length;
  }
  for (const b of KB.bai) for (const [i, s] of b.buoc.entries()) {
    const h = T.md(s.a);
    if (/\{\{|\]\]/.test(h)) throw new Error(`${b.id} bước ${i + 1} còn thẻ chưa đổi`);
    n += h.length;
  }
  return Math.round(n / 1024) + ' KB HTML';
});

/* ════════════════════════════════════════════════════════════════════════════ */
console.log('\n── 6. API công khai');

test('window.TroLy có đủ cửa cho trang và cho bộ kiểm thử', () => {
  for (const f of ['mo', 'dong', 'batTat', 'hoi', 'mucLuc', 'loTrinh',
                   'tim', 'key', 'tach', 'khaiNiem', 'coCum', 'md', 'tron',
                   'mucId', 'baiId', 'nguong', 'build'])
    if (T[f] === undefined) throw new Error('thiếu TroLy.' + f);
  if (!T.mucId('tq-mo')) throw new Error('mucId không tra được');
  if (T.mucId('khong-co-mo-nay')) throw new Error('mucId phải trả null khi không có');
  if (!T.baiId(KB.bai[0].id)) throw new Error('baiId không tra được');
  return 'build ' + T.build;
});

/* tro-ly.js được nạp bằng MỘT dòng trong index.html, huong-dan.html và
   tro-ly.html — thiếu dòng đó là mất hẳn tính năng mà không ai báo. */
test('ba trang đều nạp assets/tro-ly.js', () => {
  for (const f of ['index.html', 'huong-dan.html', 'tro-ly.html']) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (!/<script src="assets\/tro-ly\.js" defer><\/script>/.test(s))
      throw new Error(f + ' không nạp assets/tro-ly.js');
  }
  const tp = fs.readFileSync(path.join(ROOT, 'tro-ly.html'), 'utf8');
  if (!/window\.TL_PAGE\s*=/.test(tp)) throw new Error('tro-ly.html thiếu window.TL_PAGE');
  return '3 trang';
});

console.log(`\n═══ ${pass} đạt · ${fail} lỗi ═══\n`);
process.exit(fail ? 1 : 0);
