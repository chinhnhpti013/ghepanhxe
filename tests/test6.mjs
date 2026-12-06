/* Màn hình 1 — DÁN THÔNG TIN TỪ MÀN HÌNH HỒ SƠ (pstParse và các hàm đi kèm).

   Chỉ kiểm phần TÁCH CHỮ: nó là phần duy nhất của tính năng này không cần DOM.
   Phần giao diện (bảng soát lại, nháy xanh ô vừa điền) phải thử bằng mắt trong Chrome.

   Khối hàm được cắt theo DẤU MỐC trong chú thích của index.html (không lấy theo
   thứ tự khối script, vì các hàm này nằm giữa khối của màn hình 1–2), rồi chạy
   bằng Node + vm.runInThisContext. Không có bản sao mã nguồn nào ở đây. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const A = html.indexOf('//  DÁN THÔNG TIN TỪ MÀN HÌNH HỒ SƠ BỒI THƯỜNG');
const B = html.indexOf('// ──────── Hộp thoại dán ────────');
if (A < 0 || B < 0 || B < A) {
  console.error('khong tim thay khoi "dan thong tin" trong index.html');
  process.exit(1);
}
// Phần ĐỌC ẢNH CHỤP MÀN HÌNH nằm sau khối giao diện, cắt riêng. Chỉ lấy tới chỗ
// bắt đầu gắn listener kéo-thả — từ đó trở xuống là mã đụng DOM ngay lúc nạp.
const C = html.indexOf('// ──────── Dán ẢNH CHỤP MÀN HÌNH hồ sơ');
const D = html.indexOf('// Kéo một ảnh thả thẳng vào khung dán');
if (C < 0 || D < 0 || D < C) {
  console.error('khong tim thay khoi "doc anh chup man hinh" trong index.html');
  process.exit(1);
}
// _pad là của khối Ngày giám định, nằm ngoài đoạn cắt
vm.runInThisContext('const _pad = x => String(x).padStart(2, "0");\n'
  + html.slice(A, B) + '\n' + html.slice(C, D));

let fail = 0, pass = 0;
const ok  = (m, d) => { pass++; console.log('  ✓ ' + m + (d ? '  — ' + d : '')); };
const bad = (m, e) => { fail++; console.log('  ✗ ' + m + '\n      ' + ((e && e.stack) || e)); };

/** Dán khối chữ `txt` rồi đòi mọi cặp trong `want` phải đúng; `nope` phải KHÔNG có ô nào */
function chk(name, txt, want, nope) {
  try {
    const got = pstParse(txt);
    for (const [k, v] of Object.entries(want))
      if (got[k] !== v) throw new Error(`ô ${k}: nhận "${got[k]}" mà phải là "${v}"`);
    for (const k of (nope || []))
      if (got[k]) throw new Error(`ô ${k} phải để trống mà lại nhận "${got[k]}"`);
    ok(name, Object.keys(got).length + ' ô');
  } catch (e) { bad(name, e); }
}

console.log('\n── 1. Ba dạng chữ hay gặp khi copy từ màn hình hệ thống');

chk('dạng "Nhãn: giá trị"', `Số HSBT: XCG.2026.001234
Biển kiểm soát: 14C-402.84
Chủ xe/Lái xe: Nguyễn Văn A
Loại xe: FORD/RANGER XLS 2.0L 4X2 AT
Ngày tai nạn: 28/11/2026
Đơn vị sửa chữa: Gara Toyota Quảng Ninh
Giám định viên: Trần Văn Bình - 0987654321
Ngày giám định: 03/12/2026`, {
  maHs: 'XCG.2026.001234', bks: '14C-402.84', laiXe: 'Nguyễn Văn A',
  loaiXe: 'FORD/RANGER XLS 2.0L 4X2 AT', ngayTt: '28/11/2026',
  gara: 'Gara Toyota Quảng Ninh', gdv: 'Trần Văn Bình',
  sdt: '0987654321', ngay: '03/12/2026',
});

// Giá trị của ô ga-ra gần như luôn bắt đầu bằng chữ "Gara" — nếu phép nhận nhãn
// dùng "có chứa" thay cho "so khít" thì đúng dòng đó bị hiểu là nhãn và mất giá trị.
chk('dạng nhãn một dòng, giá trị ở dòng dưới', `Số hồ sơ
XCG.2026.009999
Biển số xe
15K-547.64
Tên chủ xe
Trần Thị B
Nhãn hiệu
HYUNDAI SANTAFE
Ngày tổn thất
01/12/2026
Gara
Gara Ô Tô Minh Phát`, {
  maHs: 'XCG.2026.009999', bks: '15K-547.64', laiXe: 'Trần Thị B',
  loaiXe: 'HYUNDAI SANTAFE', ngayTt: '01/12/2026', gara: 'Gara Ô Tô Minh Phát',
});

chk('dạng bảng: tab + hai cặp trên một dòng',
  'Số HSBT:\tXCG.2026.000111\tBiển kiểm soát:\t14A-123.45\n'
+ 'Giám định viên:\tPhạm Quốc Việt\tĐiện thoại GĐV:\t0912 345 678\n'
+ 'Địa điểm giám định:\tGara Hòa Bình\tNgày giám định:\t2026-12-03', {
  maHs: 'XCG.2026.000111', bks: '14A-123.45', gdv: 'Phạm Quốc Việt',
  sdt: '0912345678', gara: 'Gara Hòa Bình', ngay: '03/12/2026',
});

console.log('\n── 2. Nhãn gài bẫy — phải BỎ, không được điền sai ô');

// "Điện thoại GĐV" có chứa chữ "gdv": dò ô tên GĐV trước ô điện thoại thì mất số.
chk('"Điện thoại GĐV" không bị hiểu thành tên GĐV',
  'Giám định viên: Lê Văn E\nĐiện thoại GĐV: 0987654321',
  { gdv: 'Lê Văn E', sdt: '0987654321' });

chk('"Địa điểm tổn thất" không bị hiểu thành ga-ra', `Địa điểm tổn thất: Km 15 QL18, Quảng Ninh
Địa điểm giám định: Gara Toyota Quảng Ninh`, { gara: 'Gara Toyota Quảng Ninh' });

chk('"Điện thoại chủ xe" không bị hiểu thành tên chủ xe',
  'Điện thoại chủ xe: 0987654321\nĐịa chỉ chủ xe: Số 10 Hồng Hà, Hạ Long',
  {}, ['laiXe', 'sdt']);

chk('cả màn hình hồ sơ (nhiều nhãn lạ) vẫn lấy đúng 10 ô', `THÔNG TIN HỒ SƠ BỒI THƯỜNG
Số hồ sơ bồi thường: XCG.2026.012345
Số đơn bảo hiểm: HD.2026.99
Ngày cấp đơn: 01/01/2026
Khách hàng: CÔNG TY TNHH VẬN TẢI ABC
Địa chỉ: Số 10, phường Hồng Hà, TP Hạ Long
Điện thoại chủ xe: 0987 654 321
Biển kiểm soát: 14C-402.84
Nhãn hiệu - Số loại: FORD/RANGER XLS 2.0L 4X2 AT
Số khung: ABCD1234567890
Số máy: XYZ999
Năm sản xuất: 2021
Người điều khiển: Nguyễn Văn A
GPLX lái xe: 140123456789
Ngày xảy ra tổn thất: 28/11/2026
Địa điểm tổn thất: Km 15 QL18, TP Hạ Long
Đơn vị sửa chữa: Gara Toyota Quảng Ninh - Hạ Long
Giám định viên: Trần Văn Bình
Điện thoại GĐV: 0987654321
Ngày giám định: 03/12/2026
Phòng giám định: Phòng Cứu hộ & Giám định Quảng Ninh`, {
  maHs: 'XCG.2026.012345', bks: '14C-402.84',
  loaiXe: 'FORD/RANGER XLS 2.0L 4X2 AT', laiXe: 'Nguyễn Văn A',
  ngayTt: '28/11/2026', gara: 'Gara Toyota Quảng Ninh - Hạ Long',
  gdv: 'Trần Văn Bình', sdt: '0987654321', ngay: '03/12/2026',
  phong: 'Phòng Cứu hộ & Giám định Quảng Ninh',
});

chk('chữ thường không có thông tin hồ sơ → không nhận gì',
  'Xin chào, đây là một đoạn chữ bình thường\nkhông có thông tin hồ sơ nào cả.',
  {}, ['maHs', 'bks', 'gara', 'gdv', 'ngay', 'laiXe', 'loaiXe', 'ngayTt', 'sdt', 'phong']);

console.log('\n── 3. Đúng màn hình hồ sơ bồi thường của PTI (btxcg)');

// Dòng chữ thường duy nhất copy được ở giữa màn hình chi tiết hồ sơ.
// "Mã giám định viên" là MÃ (HUNG09), không được điền vào ô tên GĐV của bản ảnh.
chk('dòng "Số hồ sơ … Mã giám định viên …" (cách nhau nhiều dấu cách)',
  'Số hồ sơ:  0012345/000-013/0009876/BT/013-XCG/XO/2026     Mã giám định viên: HUNG09',
  { maHs: '0012345/000-013/0009876/BT/013-XCG/XO/2026' }, ['gdv']);

chk('…và khi chỉ cách nhau MỘT dấu cách',
  'Số hồ sơ: 0012345/000-013/0009876/BT/013-XCG/XO/2026 Mã giám định viên: HUNG09',
  { maHs: '0012345/000-013/0009876/BT/013-XCG/XO/2026' }, ['gdv']);

// Ô "Diễn biến tai nạn": chỗ DUY NHẤT trên màn hình hồ sơ có tên lái xe
chk('ô "Diễn biến tai nạn" → tên lái xe · ngày tổn thất · biển số',
  'Khoảng 07h10 ngày 03/12/2026 tại Bắc Giang, anh:Nguyễn Văn Nam điều khiển xe '
+ '14A99999 lưu thông đường hẹp, do thiếu quan sát đã để xe va vào tường và hàng rào '
+ 'làm trầy xước thân xe hai bên.',
  { laiXe: 'Nguyễn Văn Nam', ngayTt: '03/12/2026', bks: '14A-999.99' });

chk('từng ô chép rời (bấm vào ô → Ctrl+A → Ctrl+C)',
  'Biển số: 14A99999\nTên Gara: Công Ty TNHH Ô Tô Minh Phát\nNgày xảy ra: 03/12/2026',
  { bks: '14A-999.99', gara: 'Công Ty TNHH Ô Tô Minh Phát', ngayTt: '03/12/2026' });

// Dán nối tiếp 4 chỗ chép rời từ màn hình hồ sơ — ô Tên Gara và ô Biển số chép ra
// là một dòng TRƠ, không kèm nhãn nào.
chk('dán nối tiếp 4 chỗ chép rời → ra 5 ô',
  'Số hồ sơ: 0012345/000-013/0009876/BT/013-XCG/XO/2026   Mã giám định viên: HUNG09\n'
+ '14A99999\n'
+ 'Công Ty TNHH Ô Tô Minh Phát\n'
+ 'Khoảng 07h10 ngày 03/12/2026 tại Bắc Giang, anh:Nguyễn Văn Nam điều khiển xe 14A99999 '
+ 'lưu thông đường hẹp, do thiếu quan sát đã để xe va vào tường và hàng rào làm trầy xước '
+ 'thân xe hai bên.', {
  maHs: '0012345/000-013/0009876/BT/013-XCG/XO/2026', bks: '14A-999.99',
  gara: 'Công Ty TNHH Ô Tô Minh Phát', laiXe: 'Nguyễn Văn Nam', ngayTt: '03/12/2026',
}, ['gdv']);

// Bốn nhãn của màn hình hồ sơ cùng chứa chữ "Gara" mà không phải tên ga-ra
chk('"Mã Gara sửa chữa" · "Phone Gara" · "Email Gara" không thành tên ga-ra',
  'Mã Gara sửa chữa: 1234567890.1234567890\nPhone Gara: 0912345678\n'
+ 'Email Gara: gara@abc.vn\nThanh toán qua Gara: Có',
  {}, ['gara']);

// Bôi đen cả trang hồ sơ: trình duyệt KHÔNG copy chữ trong ô nhập, chỉ còn nhãn.
// Lúc đó thà không nhận gì còn hơn lấy nhãn này làm giá trị của nhãn kia.
chk('bôi đen cả trang → chỉ còn nhãn, không được nhận bừa', `Đơn vị Quản lý*
Khu vực quản lý*
Biển số *
Ngày nhập*
Ngày nhập Call
Số hợp đồng
Tình trạng hồ sơ
Ngày quyết định
Ngày xảy ra*
Ngày thông báo*
Mã Gara sửa chữa
Tên Gara
Phone Gara
Email Gara
Thanh toán qua Gara
Đòi qũy hiệp hội`, {}, ['gara', 'bks', 'ngay', 'ngayTt', 'gdv', 'maHs', 'laiXe', 'loaiXe', 'sdt']);

// Trọn màn hình "Tiếp nhận hồ sơ và báo giá" chép ra chữ — 5 ô người dùng đòi
// phải khớp từng chữ: Số hồ sơ · Biển số · Ngày nhập · Tên Gara · Mã giám định viên
chk('màn hình "Tiếp nhận hồ sơ và báo giá" → 5 ô đúng khớp', `Đơn vị Quản lý*
013 | Quảng Ninh
Khu vực quản lý*
Khu vực Quảng Ninh
Biển số *
14K54321
Ngày nhập*
02/12/2026
Ngày nhập Call
02/12/2026
Số hợp đồng
I013TN260000999
Tình trạng hồ sơ
Đã bảo lãnh
Ngày quyết định
Ngày xảy ra*
02/12/2026
Ngày thông báo*
02/12/2026
Số hồ sơ:  0043216/000-013/0005678/BT/013-04/XO/2026    Mã giám định viên: CHINH05
Mã nguyên nhân *
NNTT.1.1
Khu vực *
07069
Diễn biến tai nạn *
Khoảng 5h45 Ngày 02/12/2026 tại Mạo Khê Đông Triều Quảng Ninh, lái xe Lê Văn Khoa  điều khiển xe 14K54321 bất ngờ bị đá văng làm nứt kinh trước.
Mã Gara sửa chữa
1234567890.1234567890
Tên Gara
Công Ty TNHH Ô Tô Minh Phát
Phone Gara
Email Gara`, {
  maHs: '0043216/000-013/0005678/BT/013-04/XO/2026',
  bks:  '14K-543.21',
  ngay: '02/12/2026',
  gara: 'Công Ty TNHH Ô Tô Minh Phát',
  gdv:  'Nguyễn Hồng Chinh',
  ngayTt: '02/12/2026', laiXe: 'Lê Văn Khoa',
});

// "Ngày nhập" là ngày đi giám định; "Ngày nhập Call" của tổng đài phải bị chặn —
// nếu không, hồ sơ vào hệ thống muộn hơn cuộc gọi sẽ lấy nhầm ngày của tổng đài.
chk('"Ngày nhập Call" không chen vào ô Ngày giám định',
  'Ngày nhập Call: 28/11/2026\nNgày nhập*: 02/12/2026', { ngay: '02/12/2026' });

console.log('\n── 3b. Mã giám định viên → tên giám định viên');

try {
  const t = [
    ['CHINH05',  'Nguyễn Hồng Chinh'],
    ['TUYENLM',  'Lương Minh Tuyến'],
    ['DUYNT',    'Nguyễn Thế Duy'],
    ['VIETNT05', 'Nguyễn Tiến Việt'],
    ['SONTT',    'Trần Thanh Sơn'],
    ['HUONGNV',  'Nguyễn Văn Hướng'],
    ['TUNGHX',   'Hoàng Xuân Tùng'],
    ['chinh05',  'Nguyễn Hồng Chinh'],          // chép thường/hoa lẫn lộn vẫn nhận
    [' CHINH 05 ', 'Nguyễn Hồng Chinh'],        // OCR chen dấu cách vào giữa mã
    ['HUNG09',   ''],                           // mã LẠ → không đề nghị điền ô nào
    ['CONSTRUCTOR', ''],                        // khóa của Object.prototype không thành "tên"
    ['Trần Văn Bình', 'Trần Văn Bình'],          // tên người thật thì giữ nguyên
    ['Trần Văn Bình - 0987654321', 'Trần Văn Bình'],
  ];
  for (const [a, b] of t) {
    const g = pstGdvVal(a);
    if (g !== b) throw new Error(`"${a}" → "${g}" mà phải là "${b}"`);
  }
  ok('pstGdvVal: 7 mã trong bảng + mã lạ + tên người', 'HUNG09 (mã lạ) trả rỗng');
} catch (e) { bad('pstGdvVal', e); }

chk('nhãn "Mã giám định viên" ra TÊN, không ra mã',
  'Mã giám định viên: TUNGHX', { gdv: 'Hoàng Xuân Tùng' });
chk('mã lạ thì ô Giám định viên để trống, không điền mã vào bản ảnh',
  'Mã giám định viên: ABC99', {}, ['gdv']);

console.log('\n── 3c. Bảng mã do NGƯỜI DÙNG tự gán (hộp ⚙️ Danh sách GĐV)');

// Khối danh sách GĐV đụng DOM nên không nằm trong đoạn cắt; ở đây chỉ dựng đúng
// cái cửa mà pstGdvName() hỏi tới, để kiểm luật "bảng người dùng thắng bảng cài sẵn".
try {
  globalThis.getGdvCodes = () => ({
    CHINH05: 'GĐV Nguyễn Hồng Chinh',     // đè lên bảng cài sẵn
    ABC99  : 'Trần Thị Mai',              // mã mà bảng cài sẵn không có
  });
  const t = [
    ['CHINH05',   'GĐV Nguyễn Hồng Chinh'],   // bảng người dùng thắng
    ['chinh 05',  'GĐV Nguyễn Hồng Chinh'],   // thường/hoa + dấu cách của OCR
    ['ABC-99',    'Trần Thị Mai'],            // gạch nối chen giữa mã
    ['TUNGHX',    'Hoàng Xuân Tùng'],         // không gán thì vẫn lấy bảng cài sẵn
    ['HUNG09',    ''],                        // không bảng nào có → vẫn bỏ trống
  ];
  for (const [a, b] of t) {
    const g = pstGdvVal(a);
    if (g !== b) throw new Error(`"${a}" → "${g}" mà phải là "${b}"`);
  }
  ok('bảng người dùng thắng bảng cài sẵn', '5 mã');
} catch (e) { bad('bảng mã người dùng', e); }

try {
  const o = pstParse('Mã giám định viên: ABC99');
  if (o.gdv !== 'Trần Thị Mai') throw new Error('pstParse không lấy tên theo bảng người dùng');
  ok('mã vừa gán có tác dụng ngay trong pstParse', 'ABC99 → Trần Thị Mai');
} catch (e) { bad('pstParse + bảng người dùng', e); }

try {
  pstParse('Mã giám định viên: XYZ77');
  if (_pstGdvMiss !== 'XYZ77') throw new Error('mã lạ phải được nhớ lại để mời gán tên, nhận "' + _pstGdvMiss + '"');
  pstParse('Mã giám định viên: CHINH05');
  if (_pstGdvMiss) throw new Error('mã đã biết thì không được báo là lạ');
  pstParse('Giám định viên: Trần Văn Bình');
  if (_pstGdvMiss) throw new Error('tên người thật thì không được báo là mã lạ');
  ok('mã lạ được nhớ lại để mời gán tên', '_pstGdvMiss đặt lại mỗi lượt đọc');
} catch (e) { bad('_pstGdvMiss', e); }

delete globalThis.getGdvCodes;      // trả lại nguyên trạng cho các phép thử sau

console.log('\n── 4. Biển số và mã hồ sơ');

try {
  const t = [
    ['14C-402.84', '14C-402.84'],
    ['14c 402.84', '14C-402.84'],
    ['Biển số 15K-547.64 (xe tải)', '15K-547.64'],
    ['14A99999', '14A-999.99'],    // hệ thống hồ sơ in liền một dãy → tách 3.2
    ['29A12345', '29A-123.45'],    // biển 5 số liền: chữ số KHÔNG thuộc khối chữ
    ['29A-12345', '29A-12345'],    // đã có dấu gạch sẵn thì GIỮ NGUYÊN
    ['14B1-234.56', '14B1-234.56'], // biển có số sau khối chữ (có dấu phân cách)
    ['14LD-00123', '14LD-00123'],
    ['XCG.2026.001234', ''],        // mã hồ sơ không được hiểu thành biển số
    ['Số 95 Trần Thái Tông', ''],
    ['0987654321', ''],
  ];
  for (const [inp, want] of t) {
    const got = pstBks(inp);
    if (got !== want) throw new Error(`"${inp}" → "${got}" mà phải là "${want}"`);
  }
  ok('pstBks: ' + t.length + ' dạng chữ', '14A99999 ra 14A-999.99');
} catch (e) { bad('pstBks', e); }

try {
  // Giữ nguyên dấu phân cách của hệ thống, chỉ bỏ khoảng trắng và viết hoa
  const t = [
    ['XCG.2026.001234', 'XCG.2026.001234'],
    ['xcg-2026-0042', 'XCG-2026-0042'],
    ['Số HS: XCG/2026/555 (đã duyệt)', 'XCG/2026/555'],
    ['14C-402.84', ''],
  ];
  for (const [inp, want] of t) {
    const got = pstCode(inp);
    if (got !== want) throw new Error(`"${inp}" → "${got}" mà phải là "${want}"`);
  }
  ok('pstCode: giữ nguyên dấu phân cách', 'XCG-2026-0042 vẫn ra dấu gạch');
} catch (e) { bad('pstCode', e); }

try {
  const t = [
    ['28/11/2026', '28/11/2026'],
    ['ngày 2/1/2026 lúc 9h', '02/01/2026'],
    ['2026-12-03', '03/12/2026'],
    ['1.12.26', '01/12/2026'],
    ['32/11/2026', ''],            // ngày không có thật
    ['14C-402.84', ''],
  ];
  for (const [inp, want] of t) {
    const got = pstDate(inp);
    if (got !== want) throw new Error(`"${inp}" → "${got}" mà phải là "${want}"`);
  }
  ok('pstDate: 6 dạng ngày', 'ngày sai thì trả rỗng');
} catch (e) { bad('pstDate', e); }

try {
  const t = [
    ['0987654321', '0987654321'],
    ['0912 345 678', '0912345678'],
    ['+84 987 654 321', '0987654321'],
    ['0987.654.321 (Zalo)', '0987654321'],
    ['12345', ''],
  ];
  for (const [inp, want] of t) {
    const got = pstPhone(inp);
    if (got !== want) throw new Error(`"${inp}" → "${got}" mà phải là "${want}"`);
  }
  ok('pstPhone: 5 dạng số', '+84 ra 0…');
} catch (e) { bad('pstPhone', e); }

console.log('\n── 5. Hộp dán CHỈ nhận ẢNH — chữ dán tay đã bỏ hẳn');

/* Soát trên chính index.html: $() của bộ test là DOM giả, nó tự dựng phần tử cho
   mọi id nên không chứng minh được là một ô đã bị bỏ đi thật. */
const srcHas = (re) => re.test(html);

try {
  if (srcHas(/pasteSrc/)) throw new Error('vẫn còn khung chữ #pasteSrc trong index.html');
  if (srcHas(/openPaste\(txt\)/)) throw new Error('listener vẫn mở hộp dán bằng CHỮ');
  ok('không còn khung nhập chữ, cũng không còn nhánh mở hộp bằng chữ');
} catch (e) { bad('bỏ hẳn đường dán chữ', e); }

try {
  for (const id of ['pstDrop', 'pstShots', 'pstImgFile'])
    if (!srcHas(new RegExp('id="' + id + '"'))) throw new Error('thiếu #' + id);
  if (!srcHas(/function pstSrcText\(\)[^\n]*pstShots/))
    throw new Error('chữ của hộp dán phải dựng từ pstShots');
  ok('hộp dán có khung thả ảnh, dải ảnh đã đọc và ô chọn tệp');
} catch (e) { bad('hộp dán chỉ nhận ảnh', e); }

/* Dán CHỮ lên một ô của khung ②/③/⑤ phải vào thẳng ô đó như thường — listener chỉ
   chặn khi bộ nhớ tạm có ẢNH. Đo đúng điều kiện ấy trên đoạn mã của listener. */
try {
  const L = html.slice(html.indexOf("document.addEventListener('paste'"));
  const body = L.slice(0, L.indexOf('\n});'));
  if (!/const img = pstClipImage\(cb\);/.test(body))
    throw new Error('listener không lấy ảnh từ bộ nhớ tạm');
  if (!/if \(!img\) \{[\s\S]*?return;/.test(body))
    throw new Error('không có ảnh thì listener phải nhả phím cho trình duyệt');
  if (/pstParse\(/.test(body)) throw new Error('listener không được tách chữ nữa');
  ok('không có ảnh thì Ctrl+V nhả cho trình duyệt — chữ vẫn dán thẳng vào ô');
} catch (e) { bad('điều kiện cướp phím Ctrl+V', e); }

console.log('\n── 6. Đọc chữ trên ẢNH CHỤP MÀN HÌNH hồ sơ (hình học nhãn/giá trị)');

/** Một từ như tesseract trả về */
const W = (text, x0, y0, x1, y1, confidence = 90) =>
  ({ text, confidence, bbox: { x0, y0, x1, y1 } });

/* Biểu mẫu hai cột: hàng nhãn ở trên, hàng giá trị ngay dưới.
   Cột trái x 10–110, cột phải x 400–700 — cách nhau rất xa nên phải ra 2 ô. */
const ROW_LBL = [
  W('Biển', 10, 100, 60, 118), W('số', 65, 100, 95, 118),
  W('Tên', 400, 100, 440, 118), W('Gara', 445, 100, 500, 118),
];
const ROW_VAL = [
  W('14A99999', 12, 130, 110, 148),
  W('Công', 402, 130, 450, 148), W('Ty', 455, 130, 485, 148),
  W('TNHH', 490, 130, 548, 148), W('Ô', 553, 130, 575, 148),
  W('Tô', 580, 130, 608, 148), W('Minh', 613, 130, 665, 148),
  W('Phát', 670, 130, 718, 148),
];

try {
  const L = pstOcrLines(ROW_LBL.concat(ROW_VAL));
  if (L.length !== 2) throw new Error('phải ra 2 dòng, nhận ' + L.length);
  const c0 = L[0].cells.map(c => c.tx);
  if (c0.length !== 2) throw new Error('hàng nhãn phải ra 2 ô, nhận ' + JSON.stringify(c0));
  if (c0[0] !== 'Biển số' || c0[1] !== 'Tên Gara')
    throw new Error('ô sai: ' + JSON.stringify(c0));
  if (L[1].cells.length !== 2) throw new Error('hàng giá trị phải ra 2 ô');
  ok('gộp từ liền nhau thành ô, tách ô khi khoảng trống rộng', c0.join(' | '));
} catch (e) { bad('pstOcrLines: dòng và ô', e); }

try {
  const pairs = pstOcrPairs(pstOcrLines(ROW_LBL.concat(ROW_VAL)));
  const j = pairs.join('\n');
  if (!/Biển số:\s*14A99999/.test(j)) throw new Error('thiếu cặp biển số: ' + j);
  if (!/Tên Gara:\s*Công Ty TNHH Ô Tô Minh Phát/.test(j))
    throw new Error('thiếu cặp tên ga-ra: ' + j);
  // Nhãn cột trái KHÔNG được lấy giá trị của cột phải
  if (/Biển số:\s*Công/.test(j)) throw new Error('lấy sai cột: ' + j);
  ok('ghép nhãn ở trên với giá trị ngay dưới, đúng cột', pairs.length + ' cặp');
} catch (e) { bad('pstOcrPairs: ghép theo cột', e); }

try {
  // Hàng giá trị bị đẩy xuống rất xa (sang nhóm khác của biểu mẫu) → không ghép
  const far = ROW_VAL.map(w => W(w.text, w.bbox.x0, 260, w.bbox.x1, 278));
  const pairs = pstOcrPairs(pstOcrLines(ROW_LBL.concat(far)));
  if (pairs.length) throw new Error('vẫn ghép: ' + pairs.join(' | '));
  ok('giá trị cách nhãn quá xa thì KHÔNG ghép', 'thà bỏ còn hơn ghép bừa');
} catch (e) { bad('pstOcrPairs: khoảng cách dọc', e); }

try {
  // Ô nhập của hệ thống CANH PHẢI: nhãn "Ngày nhập*" hẹp nằm bên trái, ngày nằm
  // sát mép phải ô — hai khối KHÔNG chồng nhau chút nào, nhưng vẫn cùng một cột.
  const lbl = [
    W('Biển', 963, 168, 999, 186), W('số', 1007, 168, 1025, 186), W('*', 1033, 168, 1042, 186),
    W('Ngày', 1278, 168, 1322, 186), W('nhập*', 1330, 168, 1385, 186),
    W('Ngày', 1590, 168, 1634, 186), W('nhập', 1642, 168, 1686, 186),
    W('Call', 1694, 168, 1730, 186),
  ];
  const val = [
    W('14K54321', 975, 195, 1047, 213),
    W('02/12/2026', 1430, 195, 1520, 213),
    W('02/12/2026', 1745, 195, 1835, 213),
  ];
  const pairs = pstOcrPairs(pstOcrLines(lbl.concat(val)));
  const j = pairs.join('\n');
  if (!/Ngày nhập:\s*02\/12\/2026/.test(j)) throw new Error('thiếu cặp ngày nhập: ' + j);
  if (!/Biển số:\s*14K54321/.test(j)) throw new Error('thiếu cặp biển số: ' + j);
  // "Ngày nhập Call" của tổng đài không được thành một cặp nào
  if (/Call/.test(j)) throw new Error('nhận cả Ngày nhập Call: ' + j);
  const got = pstParse(pstOcrText(lbl.concat(val), ''));
  if (got.ngay !== '02/12/2026') throw new Error('ô Ngày giám định: ' + got.ngay);
  ok('ô nhập CANH PHẢI vẫn ghép đúng cột', 'nhãn và giá trị không chồng nhau');
} catch (e) { bad('pstOcrPairs: ô nhập canh phải', e); }

try {
  // Cột có HAI ô giá trị thì không đoán — thà bỏ còn hơn ghép bừa
  const lbl = [W('Biển', 10, 100, 60, 118), W('số', 65, 100, 95, 118)];
  const val = [W('AAAAA', 200, 130, 260, 148), W('BBBBB', 300, 130, 360, 148)];
  const pairs = pstOcrPairs(pstOcrLines(lbl.concat(val)));
  if (pairs.length) throw new Error('vẫn ghép: ' + pairs.join(' | '));
  ok('cột có hai ô thì KHÔNG ghép', 'không chồng cột + không duy nhất');
} catch (e) { bad('pstOcrPairs: cột nhập nhằng', e); }

try {
  const dirty = ROW_LBL.concat(ROW_VAL, [W('|lll~', 200, 100, 260, 118, 12)]);
  const L = pstOcrLines(dirty);
  if (L[0].cells.some(c => /lll/.test(c.tx))) throw new Error('vẫn giữ từ đọc kém');
  ok('bỏ từ có độ tin cậy thấp', 'vệt bẩn trên ảnh không thành chữ');
} catch (e) { bad('pstOcrLines: độ tin cậy', e); }

try {
  // Cả một khung thông tin của màn hình hồ sơ, như tesseract đọc được
  const ws = ROW_LBL.concat(ROW_VAL, [
    W('Số', 10, 170, 40, 188), W('hồ', 45, 170, 75, 188), W('sơ:', 80, 170, 112, 188),
    W('0012345/000-013/0009876/BT/013-XCG/XO/2026', 118, 170, 600, 188),
  ]);
  const txt = pstOcrText(ws, 'van ban tho');
  const got = pstParse(txt);
  if (got.bks !== '14A-999.99') throw new Error('biển số: ' + got.bks);
  if (got.gara !== 'Công Ty TNHH Ô Tô Minh Phát') throw new Error('ga-ra: ' + got.gara);
  if (!/0012345/.test(got.maHs || '')) throw new Error('số hồ sơ: ' + got.maHs);
  ok('ảnh chụp màn hình → pstParse ra đúng 3 ô', Object.keys(got).length + ' ô');
} catch (e) { bad('pstOcrText → pstParse', e); }

try {
  if (pstOcrText([], '  chỉ còn toàn văn  ') !== 'chỉ còn toàn văn')
    throw new Error('không trả lại toàn văn thô');
  if (pstOcrText(null, '') !== '') throw new Error('rỗng phải ra rỗng');
  ok('không đọc được từ nào thì lùi về toàn văn thô');
} catch (e) { bad('pstOcrText: không có từ', e); }

console.log('\n── 7. Số HSBT dài của hệ thống (dãy ngăn bằng "/")');

const HSBT = '0043216/000-013/0005678/BT/013-04/XO/2026';

/* Bảy đường vào — chữ dán tay chỉ đi được đường đầu, chữ do OCR dựng lại thì
   thiếu dấu hai chấm, thừa dấu cách, hoặc hỏng hẳn cái nhãn. */
for (const [name, txt] of [
  ['có dấu hai chấm',              'Số hồ sơ: ' + HSBT],
  ['OCR nuốt dấu hai chấm',        'Số hồ sơ ' + HSBT],
  ['nuốt dấu, lại dính mã GĐV',    'Số hồ sơ ' + HSBT + '   Mã giám định viên HUNG09'],
  ['OCR chen dấu cách quanh "/"',  'Số hồ sơ 0043216 / 000-013 / 0005678 / BT / 013-04 / XO / 2026'],
  ['chỉ còn dãy số, không nhãn',   HSBT],
  ['nhãn đọc hỏng hẳn',            'Sỗ hô sα ' + HSBT],
  ['nhãn trên, giá trị dòng dưới', 'Số hồ sơ\n' + HSBT],
]) {
  try {
    const g = pstParse(txt);
    if (g.maHs !== HSBT) throw new Error('nhận "' + (g.maHs || '') + '"');
    ok('Số HSBT nguyên dãy — ' + name);
  } catch (e) { bad('Số HSBT — ' + name, e); }
}

/* pstSplitLabel cắt nhãn khỏi giá trị khi không có dấu hai chấm — nhưng chỉ cho
   các ô có HÌNH DẠNG riêng, và `no` phải soát trên cả dòng. */
try {
  if (pstParse('Ngày nhập Call 03/12/2026').ngay)
    throw new Error('ngày của tổng đài chui vào ô Ngày giám định');
  if (pstParse('Ngày nhập 03/12/2026').ngay !== '03/12/2026')
    throw new Error('mất ngày nhập');
  if (pstParse('Biển số 14A99999').bks !== '14A-999.99') throw new Error('mất biển số');
  if (pstParse('Mã giám định viên CHINH05').gdv !== 'Nguyễn Hồng Chinh')
    throw new Error('mất tên GĐV');
  ok('cắt nhãn không dấu hai chấm: biển số · ngày · mã GĐV', '"Ngày nhập Call" vẫn bị chặn');
} catch (e) { bad('pstSplitLabel', e); }

try {
  if (pstHsbt('03/12/2026')) throw new Error('ngày bị nhận thành số hồ sơ');
  if (pstHsbt('Thời gian 07:10 ngày 03/12/2026')) throw new Error('giờ + ngày bị nhận');
  if (pstHsbt('14A-999.99')) throw new Error('biển số bị nhận');
  if (pstHsbt('a/b/c/d')) throw new Error('dãy quá ngắn vẫn bị nhận');
  if (pstHsbt(HSBT) !== HSBT) throw new Error('không nhận chính số hồ sơ');
  ok('pstHsbt đòi ≥ 4 nhóm và ≥ 15 ký tự', 'ngày 3 nhóm không lọt');
} catch (e) { bad('pstHsbt', e); }

/* Ô chữ tự do KHÔNG được cắt bừa giữa dòng khi thiếu dấu hai chấm: một dòng kể
   chuyện có chữ "gara" mà cắt ra thì ô ga-ra nhận phải nửa câu. */
try {
  const g = pstParse('Xe đã vào gara từ hôm qua chờ duyệt giá');
  if (g.gara === 'từ hôm qua chờ duyệt giá')
    throw new Error('ô ga-ra bị cắt bừa giữa dòng');
  ok('ô chữ tự do không bị cắt theo nhãn khi thiếu dấu hai chấm');
} catch (e) { bad('không cắt ô chữ tự do', e); }

console.log('\n── 8. Mã GĐV nằm CÙNG DÒNG với số hồ sơ (nhãn ở giữa dòng)');

const HS2 = '0043216/000-013/0005678/BT/013-04/XO/2026';

for (const [name, txt, wantHs] of [
  ['nhãn riêng một dòng',           'Mã giám định viên: CHINH05', false],
  ['nhãn, không dấu hai chấm',      'Mã giám định viên CHINH05', false],
  ['cùng dòng, 2+ dấu cách',        'Số hồ sơ: ' + HS2 + '   Mã giám định viên: CHINH05', true],
  ['cùng dòng, MỘT dấu cách',       'Số hồ sơ: ' + HS2 + ' Mã giám định viên: CHINH05', true],
  ['cùng dòng, mất cả hai dấu :',   'Số hồ sơ ' + HS2 + '   Mã giám định viên CHINH05', true],
  ['cùng dòng, mất :, một dấu cách','Số hồ sơ ' + HS2 + ' Mã giám định viên CHINH05', true],
  ['nhãn trên, mã ở dòng dưới',     'Mã giám định viên\nCHINH05', false],
  ['mã trơ trọi, không nhãn',       'CHINH05', false],
  ['OCR chen dấu cách giữa mã',     'Mã giám định viên CHINH 05', false],
]) {
  try {
    const g = pstParse(txt);
    if (g.gdv !== 'Nguyễn Hồng Chinh') throw new Error('gdv = "' + (g.gdv || '') + '"');
    if (wantHs && g.maHs !== HS2) throw new Error('mất Số HSBT: "' + (g.maHs || '') + '"');
    ok('mã GĐV ra tên — ' + name, wantHs ? 'Số HSBT vẫn nguyên dãy' : '');
  } catch (e) { bad('mã GĐV — ' + name, e); }
}

/* Mã LẠ phải ghi vào _pstGdvMiss để bảng soát lại mời gán tên — kể cả khi nó nằm
   cùng dòng với số hồ sơ. Mã lạ TRƠ TRỌI thì không được đoán. */
try {
  pstParse('Số hồ sơ ' + HS2 + ' Mã giám định viên HUNG09');
  if (_pstGdvMiss !== 'HUNG09') throw new Error('_pstGdvMiss = "' + _pstGdvMiss + '"');
  const g = pstParse('ABCXYZ');
  if (g.gdv) throw new Error('mã lạ trơ trọi bị đoán thành "' + g.gdv + '"');
  ok('mã lạ giữa dòng vẫn mời gán tên; mã lạ trơ trọi thì không đoán');
} catch (e) { bad('mã GĐV lạ', e); }

try {
  if (pstGdvCodeTok('CHINH05') !== 'CHINH05') throw new Error('mã thường bị loại');
  if (pstGdvCodeTok('CHINH 05') !== 'CHINH05') throw new Error('dấu cách OCR chen vào');
  if (pstGdvCodeTok('TUNGHX') !== 'TUNGHX') throw new Error('mã không số bị loại');
  if (pstGdvCodeTok('Chinh')) throw new Error('một chữ thường bị nhận là mã');
  if (pstGdvCodeTok('Nguyễn Hồng Chinh')) throw new Error('tên người bị nhận là mã');
  if (pstGdvCodeTok('Lê Văn E')) throw new Error('tên ngắn bị nhận là mã');
  ok('pstGdvCodeTok: không số thì phải viết hoa cả cụm', 'tên người không lọt');
} catch (e) { bad('pstGdvCodeTok', e); }

/* Mã OCR đọc ra chữ hoa/thường lẫn lộn ("Hung09") KHÔNG được rơi vào ô Giám định
   viên như một cái tên — đó đúng là thứ người dùng thấy trên màn hình. */
try {
  for (const v of ['HUNG09', 'Hung09', 'hung09', 'PHUONGNV']) {
    const g = pstParse('Mã giám định viên: ' + v);
    if (g.gdv) throw new Error('"' + v + '" bị điền vào ô như một cái tên: "' + g.gdv + '"');
    if (!_pstGdvMiss) throw new Error('"' + v + '" không được ghi nhận là mã lạ');
  }
  if (pstParse('Giám định viên: Lê Văn Em').gdv !== 'Lê Văn Em')
    throw new Error('tên người thật bị chặn');
  ok('mã hoa/thường lẫn lộn vẫn là MÃ, không thành tên', 'tên người thật vẫn qua');
} catch (e) { bad('mã hoa/thường lẫn lộn', e); }

/* Quét nhãn giữa dòng KHÔNG được phá các dòng chữ tự do của hồ sơ. */
for (const [name, txt, badf] of [
  ['câu kể tai nạn',      'Giám định viên đã đến gara lúc 9h sáng kiểm tra hiện trường',
                          g => g.gdv || g.gara],
  ['điện thoại chủ xe',   'Điện thoại chủ xe 0987654321', g => g.sdt || g.laiXe],
  ['địa điểm tổn thất',   'Địa điểm tổn thất Bắc Giang',  g => g.gara],
  ['ngày nhập Call',      'Ngày nhập Call 02/12/2026',    g => g.ngay],
  ['Phone Gara',          'Phone Gara 02033123456',       g => g.gara || g.sdt],
]) {
  try {
    const got = badf(pstParse(txt));
    if (got) throw new Error('nhận bừa "' + got + '"');
    ok('không cắt bừa giữa dòng — ' + name);
  } catch (e) { bad('cắt bừa — ' + name, e); }
}

/* Ô ga-ra chỉ được cắt khi phần còn lại mở đầu đúng kiểu tên doanh nghiệp. */
try {
  const g = pstParse('Tên Gara Công Ty TNHH Ô Tô Minh Phát');
  if (g.gara !== 'Công Ty TNHH Ô Tô Minh Phát') throw new Error('gara = "' + (g.gara || '') + '"');
  ok('ga-ra không dấu hai chấm vẫn ra, nhờ phép thử tên doanh nghiệp');
} catch (e) { bad('ga-ra giữa dòng', e); }

console.log('\n── 9. Mã lạ → hộp hỏi TÊN, lưu một lần dùng mãi');

/* Khối này đụng DOM nên phải nạp riêng với DOM giả, đúng nếp test4/test5.
   Cắt theo dấu mốc trong chú thích của index.html. */
{
  const C = html.indexOf('// ──────── Mã lạ → hỏi TÊN ngay');
  const D = html.indexOf('function useGdv(i) {');
  if (C < 0 || D < 0 || D < C) { bad('cắt khối hỏi tên GĐV', new Error('không thấy dấu mốc')); }
  else {
    const store = {};
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; } } });
    const els = {};
    const say = [];
    globalThis.$ = id => (els[id] ||= { id, value: '', innerHTML: '', textContent: '',
      classList: { contains: () => true, add() {}, remove() {} }, focus() {} });
    globalThis.esc = s => String(s);
    globalThis.toast = () => {};
    globalThis.openOverlay = id => say.push('mở ' + id);
    globalThis.closeModal  = id => say.push('đóng ' + id);
    globalThis.openPaste = () => say.push('về bảng dán');
    globalThis.setTimeout = f => f();
    globalThis.getGdvList = () => { try { return JSON.parse(localStorage.getItem('pti_gdv_list')) || []; } catch { return []; } };
    globalThis.setGdvList = a => localStorage.setItem('pti_gdv_list', JSON.stringify(a));
    globalThis.getGdvCodes = () => { try { return JSON.parse(localStorage.getItem('pti_gdv_codes')) || {}; } catch { return {}; } };
    globalThis.setGdvCodes = o => localStorage.setItem('pti_gdv_codes', JSON.stringify(o));
    for (const n of ['refreshGdvDatalist','fillGdvTel','updateSummaries','scheduleDraftSave'])
      globalThis[n] = () => {};
    globalThis.pstFlash = ids => say.push('nháy ' + ids.join('+'));
    vm.runInThisContext(html.slice(C, D));

    try {
      gdvAsk('hung 09');                       // OCR chen dấu cách vào giữa mã
      if (els.gdvAskCode.textContent !== 'HUNG09') throw new Error('mã hiện ra sai');
      els.gdvAskName.value = 'Nguyễn Văn Hùng';
      gdvAskSave();
      if (getGdvCodes().HUNG09 !== 'Nguyễn Văn Hùng') throw new Error('không lưu được mã');
      if (!getGdvList().includes('Nguyễn Văn Hùng')) throw new Error('tên không vào danh sách');
      if (els.fGdv.value !== 'Nguyễn Văn Hùng') throw new Error('không điền vào ô Giám định viên');
      ok('lưu tên cho mã lạ rồi điền thẳng vào ô', 'mã chuẩn hóa: hung 09 → HUNG09');
    } catch (e) { bad('hỏi tên cho mã lạ', e); }

    try {
      gdvAsk('HUNG10');
      if (!/Nguyễn Văn Hùng/.test(els.gdvAskPick.innerHTML)) throw new Error('không bày tên đã có');
      gdvAskUse(0);                            // bấm chip tên đã có
      const m = getGdvCodes();
      if (m.HUNG10 !== 'Nguyễn Văn Hùng' || m.HUNG09 !== 'Nguyễn Văn Hùng')
        throw new Error('một tên phải nhận được nhiều mã');
      ok('bấm chip tên đã có — một tên nhận nhiều mã');
    } catch (e) { bad('chip tên đã có', e); }

    try {
      els.fGdv.value = ''; say.length = 0;
      _gdvAskBack = true;                      // mở từ bảng dán
      gdvAsk('ABC12');
      els.gdvAskName.value = 'Trần Thị Mai';
      gdvAskSave();
      if (els.fGdv.value) throw new Error('không được ghi thẳng vào ô khi còn bảng dán');
      if (!say.includes('về bảng dán')) throw new Error('phải quay lại bảng dán');
      if (getGdvCodes().ABC12 !== 'Trần Thị Mai') throw new Error('không lưu được mã');
      ok('mở từ bảng dán thì lưu xong quay lại bảng dán');
    } catch (e) { bad('quay lại bảng dán', e); }

    try {
      const before = JSON.stringify(getGdvCodes());
      gdvAsk('ZZZ99'); gdvAskSkip();
      if (JSON.stringify(getGdvCodes()) !== before) throw new Error('Bỏ qua mà vẫn lưu');
      gdvAsk('YYY88'); els.gdvAskName.value = '   '; gdvAskSave();
      if ('YYY88' in getGdvCodes()) throw new Error('tên trống mà vẫn lưu');
      ok('Bỏ qua / để trống tên thì không lưu gì');
    } catch (e) { bad('không lưu bừa', e); }

    delete globalThis.getGdvCodes;             // trả lại nguyên trạng
    delete globalThis.getGdvList;
  }
}

// ════════════════════════════════════════════════════════════════════════
//  10. Hồ sơ thật 06/12/2026 — dãy số hồ sơ bị OCR tách thành nhiều "từ",
//      và mã GĐV không có chữ số (SONPT) bị đọc lẫn hoa/thường.
//      Hai lỗi người dùng báo: ô Số HSBT nhận dãy CẮT CỤT, ô Giám định viên
//      nhận chính cái mã làm TÊN người.
// ════════════════════════════════════════════════════════════════════════
console.log('\n── 10. Dãy số hồ sơ bị tách rời & mã GĐV không có chữ số');

const HS3 = '0076782/000-002/0002036/BT/002-KDBH5/XO/2026';

[
  ['nguyên dãy',                     HS3],
  ['tách sau dấu gạch',              '0076782/000-002/0002036/BT/002- KDBH5/XO/2026'],
  ['tách giữa chữ và số',            '0076782/000-002/0002036/BT/002-KDBH 5/XO/2026'],
  ['tách ở HAI chỗ liền nhau',       '0076782/000-002/0002036/BT/002- KDBH 5/XO/2026'],
  ['hai ô của ảnh, cách 3 dấu cách', '0076782/000-002/0002036/BT/002-   KDBH5/XO/2026'],
  ['dấu cách quanh mọi dấu "/"',     '0076782 / 000-002 / 0002036 / BT / 002-KDBH5 / XO / 2026'],
].forEach(([n, v]) => {
  try {
    const g = pstHsbt(v);
    if (g !== HS3) throw new Error(`nhận "${g}"`);
    ok('pstHsbt nguyên dãy — ' + n);
  } catch (e) { bad('pstHsbt — ' + n, e); }
});

chk('dòng thật: dãy bị tách + mã GĐV cùng dòng',
  'Số hồ sơ: 0076782/000-002/0002036/BT/002- KDBH5/XO/2026    Mã giám định viên: SONPT',
  { maHs: HS3 }, ['gdv']);

// Cặp nhãn→giá trị do pstOcrPairs ghép chỉ lấy được MỘT ô, nên nửa sau của dãy nằm
// ở dòng toàn văn bên dưới. put() lấy lần đầu nên ô Số HSBT bị cắt cụt — phải được
// vá lại bằng vòng dò trên cả khối.
chk('cặp ghép từ ảnh chỉ có nửa dãy → vá lại từ cả khối',
  'Số hồ sơ: 0076782/000-002/0002036/BT/002-\n'
  + 'Biển số: 14K54321\n'
  + 'Số hồ sơ:   0076782/000-002/0002036/BT/002-   KDBH5/XO/2026   Mã giám định viên: SONPT',
  { maHs: HS3, bks: '14K-543.21' });

chk('nửa SAU của dãy cũng được vá lại cho đủ',
  'Số hồ sơ: KDBH5/XO/2026\nSố hồ sơ 0076782/000-002/0002036/BT/002-KDBH5/XO/2026',
  { maHs: HS3 });

// ── Chốt an toàn của phép gộp: không được hút chữ xung quanh vào dãy ──
try {
  const t = [
    // nhãn đứng ngay trước dãy, không có dấu hai chấm
    ['Số hồ sơ 0076782/000-002/0002036/BT/002-KDBH5/XO/2026', HS3],
    // ngày của dòng kế đứng sau dãy trên cùng một dòng (chữ không dấu)
    ['So ho so 0076782/000-002/0002036/BT/002-KDBH5/XO/2026 Ngay nhap 02/12/2026', HS3],
    // dãy đứng sau một dãy số khác, cách nhau bằng dấu cách
    ['Khu vuc 07069 0076782/000-002/0002036/BT/002-KDBH5/XO/2026', HS3],
  ];
  for (const [a, b] of t) {
    const g = pstHsbt(a);
    if (g !== b) throw new Error(`"${a}" → "${g}"`);
  }
  // ngày tháng thường KHÔNG được thành số hồ sơ
  if (pstHsbt('Ngày nhập 02/12/2026')) throw new Error('ngày tháng lọt vào ô Số HSBT');
  if (pstHsbt('Khoảng 5h45 ngày 02/12/2026 tại Mạo Khê, lái xe'))
    throw new Error('câu kể tai nạn lọt vào ô Số HSBT');
  ok('phép gộp không hút nhãn / ngày / dãy số bên cạnh vào dãy', '5 phép thử');
} catch (e) { bad('chốt an toàn của phép gộp', e); }

// ── Mã GĐV không có chữ số: hoa/thường gì cũng là MÃ, không thành TÊN ──
try {
  const t = [
    ['SONPT',  ''],   // viết hoa cả cụm — đã đúng từ trước
    ['SonPT',  ''],   // OCR đọc lẫn hoa/thường: có chữ HOA ở giữa cụm ⇒ vẫn là mã
    ['SONPt',  ''],
    ['sONPT',  ''],
  ];
  for (const [a, b] of t) {
    const g = pstGdvVal(a);
    if (g !== b) throw new Error(`"${a}" → "${g}" mà phải là mã lạ (rỗng)`);
    if (_pstGdvMiss !== a.toUpperCase()) throw new Error(`"${a}" không được nhớ làm mã lạ`);
  }
  // Tên người một tiếng thì KHÔNG được thành mã
  for (const a of ['Chinh', 'Hung', 'Son', 'chinh'])
    if (pstGdvVal(a) !== a) throw new Error(`"${a}" bị hiểu là mã`);
  ok('mã không có chữ số, hoa/thường lẫn lộn ⇒ vẫn là MÃ', '4 mã + 4 tên');
} catch (e) { bad('mã không có chữ số', e); }

// Nhãn nói "mã" thì chữ thường cũng là mã — nhãn không nói thì giữ nguyên là tên
chk('"Mã giám định viên: sonpt" ⇒ mã lạ, ô Giám định viên để trống',
  'Mã giám định viên: sonpt', {}, ['gdv']);
try {
  pstParse('Mã giám định viên: sonpt');
  if (_pstGdvMiss !== 'SONPT') throw new Error('mã lạ chữ thường không được nhớ, nhận "' + _pstGdvMiss + '"');
  pstParse('Mã GĐV: son-pt');
  if (_pstGdvMiss !== 'SONPT') throw new Error('mã có gạch nối không ra đúng, nhận "' + _pstGdvMiss + '"');
  pstParse('Mã giám định viên: SON PT');
  if (_pstGdvMiss !== 'SONPT') throw new Error('mã bị OCR chen dấu cách không ra đúng, nhận "' + _pstGdvMiss + '"');
  // …nhưng tên hai tiếng viết không dấu thì KHÔNG được thành mã khi nhãn không nói "mã"
  if (pstGdvVal('Van Binh') !== 'Van Binh') throw new Error('tên hai tiếng không dấu bị hiểu là mã');
  ok('nhãn nói "mã" ⇒ chữ thường / dấu cách giữa mã vẫn là mã', '_pstGdvMiss = SONPT');
} catch (e) { bad('nhãn nói "mã"', e); }

chk('nhãn KHÔNG nói "mã" thì tên người vẫn là tên',
  'Thụ lý: Trần Thanh Sơn', { gdv: 'Trần Thanh Sơn' });

// Mã đã có tên vẫn được nhớ lại ở _pstGdvSrc, để bảng soát lại in "đọc được mã: …"
try {
  pstParse('Mã giám định viên: SONTT');
  if (_pstGdvSrc !== 'SONTT') throw new Error('không nhớ mã đã đọc, nhận "' + _pstGdvSrc + '"');
  pstParse('Giám định viên: Trần Văn Bình');
  if (_pstGdvSrc) throw new Error('tên người không được coi là mã');
  ok('mã đã có tên vẫn được nhớ để in ra bảng soát lại', '_pstGdvSrc');
} catch (e) { bad('_pstGdvSrc', e); }

console.log(`\n═══ ${pass} đạt · ${fail} lỗi ═══\n`);
process.exit(fail ? 1 : 0);
