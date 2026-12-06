/* ══════════════════════════════════════════════════════════════════════════════
   KHO HỎI ĐÁP của Trợ lý hướng dẫn (chatbot)  —  assets/tro-ly-kb.js
   ──────────────────────────────────────────────────────────────────────────────
   File NÀY chỉ chứa DỮ LIỆU, không có một dòng logic nào. Bộ máy tìm kiếm và
   cửa sổ chat nằm ở assets/tro-ly.js; trang chat toàn màn hình là tro-ly.html.

   Một mục = { id, mh, t, k, a, lk }
     id : mã mục, dùng cho liên kết [[id]] — ĐỪNG đổi khi đã có mục khác trỏ tới
     mh : mảng nội dung, để lọc + hiện nhãn:
          '0' tổng quan · '1' lập bản ảnh · '2' xem & xuất · '3' công cụ file
          '4' quét tài liệu · '5' xử lý video · 'k' phím tắt · 's' sự cố · 'p' Python
     t  : CÂU HỎI chính (hiện làm tiêu đề câu trả lời và làm chip gợi ý)
     k  : các cách hỏi khác + từ khóa, cách nhau bằng '·' — nguồn chính để dò trúng
     a  : câu trả lời, viết bằng markdown-lite (xem tlMd() trong tro-ly.js):
          **đậm** · `mã` · '- ' gạch đầu dòng · '1. ' đánh số · '> ' khối lưu ý
          '### ' tiêu đề nhỏ · [[id]] hoặc [[id|nhãn]] liên kết sang mục khác
          {{di:3|nhãn}} nút mở mục 3 của app · {{hd:cc-bang|nhãn}} nút mở hướng dẫn
          {{bai:bai-1|nhãn}} nút bắt đầu một lộ trình học
     lk : vài mục nên đọc tiếp (hiện thành chip dưới câu trả lời)

   Lộ trình học (BAI) = một chuỗi bước, người dùng bấm "Tiếp →" để đi.

   ⚠️ Mọi câu trả lời ở đây phải khớp với huong-dan.html và với app. Sửa tính năng
   thì sửa cả ba chỗ — xem mục "Trợ lý hướng dẫn" trong CLAUDE.md.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';

/* Nhãn của từng mảng — dùng cho chip lọc ở trang chat và huy hiệu trên câu trả lời */
const MANG = [
  { id: '0', ico: '🚗', t: 'Tổng quan' },
  { id: '1', ico: '🖼️', t: 'Lập bản ảnh' },
  { id: '2', ico: '⚡', t: 'Xuất file · biên bản' },
  { id: '3', ico: '🧰', t: 'Công cụ file' },
  { id: '4', ico: '🔍', t: 'Quét tài liệu' },
  { id: '5', ico: '🎬', t: 'Xử lý video' },
  { id: 'k', ico: '⌨️', t: 'Phím tắt' },
  { id: 's', ico: '🛠️', t: 'Gặp sự cố' },
  { id: 'p', ico: '🐍', t: 'Chạy bằng Python' }
];

/* ──────────────────────────────────────────────────────────────────────────────
   TỪ ĐỒNG NGHĨA — khóa là từ đã BỎ DẤU. Người dùng gõ bất kỳ từ nào trong một
   nhóm thì câu hỏi được cộng thêm cả nhóm, nên "giảm dung lượng" vẫn tìm ra "nén".
   Mỗi nhóm viết KHÔNG DẤU, chữ thường, vì bộ tìm kiếm so sau khi bỏ dấu.
   ────────────────────────────────────────────────────────────────────────────── */
const TUDIEN = [
  ['bks', 'bien so', 'bien kiem soat', 'bien xe', 'so xe'],
  ['gdv', 'giam dinh vien', 'nguoi giam dinh', 'can bo'],
  ['hsbt', 'so ho so', 'ma ho so', 'so hsbt', 'ho so boi thuong'],
  ['gara', 'ga ra', 'xuong', 'xuong sua chua', 'noi sua'],
  ['ban anh', 'bo anh', 'tap anh', 'file anh', 'anh giam dinh'],
  ['bien ban', 'bb', 'bien ban giam dinh', 'bbgd'],
  ['nen', 'giam dung luong', 'thu nho file', 'lam nhe', 'nhe bot', 'nhe hon', 'compress', 'nang qua'],
  ['chu thich', 'caption', 'ghi chu anh', 'thuyet minh', 'chu duoi anh'],
  ['hang muc', 'thu muc', 'folder', 'nhom anh', 'muc thiet hai'],
  ['tien to', 'so dau', 'danh so', 'prefix', 'so thu tu ten file'],
  ['giay to', 'gtx', 'giay to xe', 'dang ky', 'dang kiem', 'bang lai', 'gplx', 'cccd'],
  ['quet', 'scan', 'camscanner', 'quet tai lieu', 'chup giay'],
  ['ocr', 'nhan dang chu', 'doc chu', 'trich chu', 'chuyen anh thanh chu'],
  ['video', 'clip', 'phim', 'quay'],
  ['cat', 'trim', 'bo doan', 'cat bot'],
  ['ky', 'chu ky', 'ky tay', 'ky dien tu', 'signature'],
  ['dau', 'con dau', 'dong dau', 'watermark'],
  ['camera', 'chup anh', 'may anh', 'chup hinh'],
  ['bo cuc', 'layout', 'kho giay', 'trang in', 'a4'],
  ['so anh moi trang', 'luoi', 'grid', 'may anh mot trang'],
  ['nhap', 'ban nhap', 'tu luu', 'draft', 'luu tam'],
  ['ho so', 'record', 'luu ho so', 'ho so da luu'],
  ['sang toi', 'dark mode', 'che do toi', 'nen den', 'theme'],
  ['phim tat', 'shortcut', 'to hop phim'],
  ['dan', 'paste', 'ctrl v', 'copy', 'sao chep'],
  ['anh chup man hinh', 'screenshot', 'chup man hinh'],
  ['bo loc', 'filter', 'lam ro', 'lam net', 'lam dep anh'],
  ['xoay', 'rotate', 'quay anh', 'lat'],
  ['tai ve', 'download', 'xuat file', 'luu file', 'tai file'],
  ['chia se', 'share', 'gui zalo', 'gui email'],
  ['phong', 'khu vuc', 'phong ban', 'chan trang', 'footer'],
  ['pdf', 'file pdf'],
  ['word', 'docx', 'van ban word'],
  ['excel', 'xlsx', 'bang tinh'],
  ['noi', 'gop file', 'ghep file', 'merge'],
  ['tach', 'chia file', 'split', 'cat trang'],
  ['mo app', 'mo ung dung', 'chay app', 'dia chi web', 'link'],
  ['loi', 'bi loi', 'khong duoc', 'khong chay', 'hong', 'su co', 'bao do'],
  ['phuong an', 'thay the', 'sua chua', 'khac phuc'],
  ['thu hoi', 'vat tu thu hoi', 'hang thu hoi'],
  ['xem truoc', 'preview', 'xem thu'],
  ['dien thoai', 'mobile', 'android', 'iphone', 'may dien thoai'],
  ['rieng tu', 'bao mat', 'tai len mang', 'may chu', 'server', 'an toan du lieu'],
  ['tu dong', 'auto'],
  /* KHÔNG để 'bot' trơn trong nhóm này: "nhẹ bớt" bỏ dấu ra 'nhe bot', và câu
     "làm sao cho file nhẹ bớt" sẽ nhảy sang mục nói về chính con trợ lý. */
  ['tro ly', 'chatbot', 'tro ly ao', 'cua so chat', 'hoi dap']
];

/* Từ bỏ qua khi tính điểm — chúng có trong gần như mọi câu hỏi */
/* ⚠️ KHÔNG đưa 'anh' và 'chi' vào đây, dù chúng cũng là đại từ: bỏ dấu thì
   "ảnh" ra đúng 'anh' và "chi tiết" ra 'chi tiet' — mà "ảnh" là danh từ quan
   trọng nhất của cả ứng dụng. Bỏ nó đi thì "ảnh in ra bị mờ" mất hết từ khóa. */
const BOQUA = ('la gi cua cho de khi nao the nao sao vay a oi toi minh em ' +
  'can phai lam duoc khong co nhu o tai voi va hay thi ma nhung bao gio ' +
  'muon xin giup huong dan cach cai gi nay do kia').split(' ');

/* ══════════════════════════════════════════════════════════════════════════════
   CÁC MỤC HỎI ĐÁP
   ══════════════════════════════════════════════════════════════════════════════ */
const MUC = [

/* ─────────────────────────── 0 · TỔNG QUAN ─────────────────────────── */
{
  id: 'tq-lagi', mh: '0',
  t: 'Ứng dụng này làm được những gì?',
  k: 'app lam gi · cong dung · tinh nang · gioi thieu · tong quan · dung de lam gi',
  a: `Bốn việc, mỗi việc một mục trên thanh bước ở đầu trang:

- **Lập bản ảnh giám định** — đưa ảnh hiện trường vào, app ghép thành **file PDF khổ A4**
  có dải tiêu đề xanh, logo PTI SOS, chú thích từng ảnh và số trang. Kèm theo đó là
  **Biên bản giám định** theo mẫu \`BM.PTI.CG.02.08a\`, ký tay ngay trên màn hình.
- **Công cụ file** — 11 việc với PDF và Office: nối, tách, sắp xếp trang, nén,
  đánh số, đóng dấu, PDF ↔ ảnh, Word → PDF, Excel → PDF.
- **Quét tài liệu** — chụp giấy tờ bằng điện thoại rồi cắt viền, chỉnh thẳng, làm rõ chữ,
  ký, đóng dấu, xuất PDF hoặc đọc chữ thành file Word.
- **Xử lý video** — cắt, ghép, **nén xuống dưới 10MB** để gửi được qua Zalo hoặc email,
  chèn chữ và logo.

> Mọi việc chạy **ngay trong trình duyệt**. Ảnh, video và giấy tờ của bạn **không** được
> tải lên bất kỳ máy chủ nào.

{{di:1|Vào mục 1 · Lập bản ảnh}}`,
  lk: ['tq-5manhinh', 'tq-batdau', 'tq-dulieu']
},
{
  id: 'tq-batdau', mh: '0',
  t: 'Tôi mới dùng lần đầu, nên bắt đầu từ đâu?',
  k: 'bat dau · moi dung · lan dau · hoc tu dau · chua biet gi · tap dung',
  a: `Làm **một hồ sơ thật** là nhanh nhất. Chỉ cần 4 việc:

1. Điền **biển số xe**, **tên ga-ra**, **tên giám định viên** ở đầu mục 1
   (ngày giám định app đã điền sẵn hôm nay).
2. **Kéo cả thư mục ảnh** của hồ sơ thả vào khung lớn giữa màn hình.
3. Bấm **Tiếp tục →** để sang mục 2, xem trang A4 xem trước ở bên trái.
4. Bấm **⚡ Tạo file PDF** rồi **⬇ Tải file gốc**.

Xong. Những thứ còn lại — chú thích, biên bản, nén, lưu hồ sơ — đều là *thêm vào*,
không bắt buộc.

{{bai:bai-1|🎓 Đi theo lộ trình 10 phút}}`,
  lk: ['tq-quytrinh', 'm1-thongtin', 'm1-keotha']
},
{
  id: 'tq-quytrinh', mh: '0',
  t: 'Quy trình làm một hồ sơ từ đầu đến cuối',
  k: 'quy trinh · tu dau den cuoi · trinh tu · cac buoc · lam mot ho so · workflow',
  a: `### Trước khi mở app
Đặt ảnh của hồ sơ vào **một thư mục**, trong đó mỗi hạng mục thiệt hại là **một thư mục con**
tên \`{số}. {tên hạng mục}\`, **đánh số từ \`1.\`** — ví dụ \`1. Số khung xe\`,
\`2. Cốp sau lõm bẹp\`. Ảnh nhận dạng xe (số khung, số máy, tổng thể) cũng là **một hạng
mục như mọi hạng mục khác**.

### Trên app
1. **Mục 1** — chọn kiểu bản ảnh, điền hồ sơ & xe, nơi giám định, bố cục trang.
2. Kéo thư mục ảnh vào. Mỗi thư mục con thành **một hạng mục** có tiêu đề riêng.
3. Soát lại: xoay ảnh lệch, xóa ảnh xấu, gõ chú thích cho ảnh cần nói rõ.
4. Cần biên bản thì bật công tắc ở khung ⑤ rồi bấm **Thay thế / Sửa chữa** dưới các ảnh
   hạng mục.
5. **Tiếp tục →** · **⚡ Tạo file PDF** · **⬇ Tải file gốc**.
6. Cần biên bản thì cuộn xuống thẻ **Biên bản giám định**, ký hai bên rồi tải.
7. Bấm **💾 Lưu vào máy** nếu muốn mở lại hồ sơ này sau.
8. Bấm **🔄 Làm hồ sơ khác →** để xóa sạch màn hình và làm hồ sơ tiếp theo.`,
  lk: ['m1-hangmuc', 'bb-batdau', 'm2-hoso-luu']
},
{
  id: 'tq-5manhinh', mh: '0',
  t: '5 mục trên thanh bước khác nhau thế nào?',
  k: 'thanh buoc · 5 muc · 5 man hinh · stepper · di lai giua cac muc · tab · muc 3 4 5',
  a: `- **1 · Lập bản ảnh** và **2 · Xem & Xuất** là **một luồng tuần tự**: phải nhập thông tin
  và có ảnh mới sang được mục 2.
- **3 · Công cụ file**, **4 · Quét tài liệu**, **5 · Xử lý video** là **ba bộ công cụ độc lập**
  — vào tự do lúc nào cũng được, không cần nhập gì trước. Trên thanh bước chúng có
  **viền chấm** và được ngăn bằng một vạch dọc để nói lên điều đó.

Ba mục sau **không** đọc hay ghi gì vào bản ảnh đang làm, nên bạn có thể đang làm dở mục 1,
nhảy sang mục 3 nén một file PDF, quay lại mục 1 vẫn còn nguyên.

Phím **←** **→** chỉ đi lại giữa mục 1 và 2; muốn vào 3, 4, 5 thì bấm thẳng lên thanh bước.`,
  lk: ['m3-lagi', 'm4-lagi', 'm5-lagi']
},
{
  id: 'tq-mo', mh: '0',
  t: 'Mở ứng dụng bằng cách nào?',
  k: 'mo app · dia chi · link · chay o dau · mo file html · nhap doi · trang trang · mo bang gi',
  a: `Phải mở bằng **một địa chỉ web** (\`http\` hoặc \`https\`) — trang GitHub Pages của tổ,
máy chủ nội bộ, hoặc \`localhost\`.

> ⚠️ **Đừng nhấp đôi vào \`index.html\` trên máy.** Mở kiểu đó (địa chỉ bắt đầu bằng
> \`file://\`) thì app **không tải được phông chữ tiếng Việt và logo**, nên chữ trên PDF
> sẽ sai dấu hoặc không có, và nhiều chức năng bị trình duyệt chặn.

Muốn chạy trên máy mình mà không cần mạng thì mở cửa sổ lệnh tại thư mục dự án và chạy:

\`\`\`
python -m http.server 8000
\`\`\`

rồi vào \`http://localhost:8000\` bằng Chrome hoặc Edge.`,
  lk: ['tq-caidat', 's-fontloi', 'tq-trinhduyet']
},
{
  id: 'tq-caidat', mh: '0',
  t: 'Có phải cài đặt gì không? Không có mạng dùng được không?',
  k: 'cai dat · setup · cai python · offline · khong co mang · internet · cai phan mem',
  a: `**Không cần cài gì cả** — chỉ cần trình duyệt.

Về mạng:
- Lần đầu mở trang **cần mạng** để tải phông chữ và 2 thư viện dựng PDF.
- Sau đó lập bản ảnh, công cụ file, quét tài liệu, xử lý video **đều chạy ngoại tuyến**.
- Ba việc cần mạng ở lần dùng đầu vì phải tải thêm thư viện: **nạp file PDF**,
  **đọc chữ (OCR)**, **dán ảnh chụp màn hình hồ sơ**.

> Bộ script Python trong thư mục dự án là **một cách dùng khác**, chạy bằng dòng lệnh,
> và nó thì cần cài Python — xem [[p-lagi]].`,
  lk: ['tq-mo', 'tq-dulieu', 'p-lagi']
},
{
  id: 'tq-dulieu', mh: '0',
  t: 'Ảnh và giấy tờ của tôi có bị tải lên mạng không?',
  k: 'rieng tu · bao mat · an toan · tai len mang · may chu · server · du lieu khach hang · gui di dau',
  a: `**Không.** Mọi ảnh, video, file PDF và thông tin khách hàng **chỉ nằm trong trình duyệt
trên máy bạn**. App không có máy chủ để gửi lên.

Những thứ **được tải về** từ internet chỉ là *mã chương trình*, không mang dữ liệu của bạn đi:
phông chữ, thư viện dựng PDF, thư viện đọc PDF, bộ nhận dạng chữ.

Dữ liệu được giữ lại trên máy ở hai chỗ:
- **Bản nháp tự lưu** và **hồ sơ lưu tay** — trong bộ nhớ của chính trình duyệt, chỉ máy
  này đọc được.
- **Tên giám định viên, phòng, số điện thoại** — trong bộ nhớ nhỏ của trình duyệt để lần
  sau điền sẵn.

Nút **📤 Chia sẻ** ở mục 4 và 5 dùng khung chia sẻ của chính hệ điều hành (Zalo, email,
Drive) — file đi thẳng từ máy bạn, **không qua máy chủ nào**.`,
  lk: ['m1-nhap', 'm2-hoso-luu', 'm4-chiase']
},
{
  id: 'tq-dienthoai', mh: '0',
  t: 'Dùng trên điện thoại được không?',
  k: 'dien thoai · mobile · may tinh bang · ipad · ngoai hien truong · dung ngoai duong',
  a: `Được, và đó là cách dùng chính ngoài hiện trường. Trên màn hình hẹp app tự xếp lại:
mỗi nút chiếm trọn một hàng, ô nhập đủ to để iOS không tự phóng, và nút **📷 Chụp ảnh**
được đưa lên **đầu** dải nút vì ngoài hiện trường đây là việc hay làm nhất.

Vài điều nên biết:
- **Chụp ảnh** nên bấm **📱 Camera máy** — ảnh nét hơn khung ngắm trong app (đủ cảm biến,
  có lấy nét và HDR).
- **Nén video** chạy theo thời gian thật và ngốn pin; app tự xin **giữ màn hình sáng**,
  nhưng đừng chuyển sang ứng dụng khác giữa lúc nén.
- Tên **5 mục** trên thanh bước không bao giờ bị ẩn, dù màn hình chỉ rộng 320px.`,
  lk: ['m1-camera', 'm1-cameramay', 'm5-lau']
},
{
  id: 'tq-trinhduyet', mh: '0',
  t: 'Nên dùng trình duyệt nào?',
  k: 'trinh duyet · browser · chrome · edge · safari · firefox · ban nao · may tinh nao',
  a: `**Chrome hoặc Edge** bản mới — hai trình duyệt này có đủ mọi thứ app cần.

- **Chọn cả thư mục ảnh** và **chọn thư mục lưu video** chỉ có trên Chrome/Edge máy tính.
- **Word → PDF** và **Excel → PDF** cần bộ giải nén sẵn của trình duyệt: Chrome/Edge 80+,
  Safari 16.4+, Firefox 113+.
- **Xuất video MP4** cần Chrome 130 trở lên; bản cũ hơn chỉ ghi được WebM.

Firefox và Safari vẫn lập được bản ảnh và quét được tài liệu, chỉ thiếu vài tiện ích trên.`,
  lk: ['m1-thumuc', 'm3-word', 'm5-dinhdang']
},
{
  id: 'tq-sangtoi', mh: '0',
  t: 'Đổi chế độ sáng / tối',
  k: 'sang toi · dark mode · nen den · doi mau giao dien · theme · nut mat trang',
  a: `Bấm nút **🌙** ở thanh tiêu đề. App nhớ lựa chọn cho lần sau; lần đầu nó đi theo cài đặt
sáng/tối của hệ điều hành.

> Chế độ tối **không đổi màu file PDF in ra**. Trang A4 xem trước và bản in luôn là giấy
> trắng chữ xanh, đúng như lúc in ra.`,
  lk: ['tq-mau']
},
{
  id: 'tq-mau', mh: '0',
  t: 'Màu xanh, màu vàng trên giao diện có nghĩa gì?',
  k: 'mau sac · y nghia mau · khung xanh · khung vang · quy uoc mau · vien cham · nut do',
  a: `- **Khung xanh nhạt** — nhóm thông tin sẽ **in ra bản ảnh**. Ô nhập trong khung luôn
  **nền trắng**.
- **Khung vàng nhạt** — chỗ **cần thao tác hoặc cần để ý**: thanh công cụ, vùng kéo thả,
  khối tóm tắt, công tắc Biên bản giám định.
- **Xanh dương đậm hơn** ở khối xem trước — đúng **màu sẽ in lên PDF**.
- **Viền chấm** — lối đi tắt, không bắt buộc: mục 3/4/5 trên thanh bước, dải
  *🖼️ Dán ảnh chụp màn hình hồ sơ*, các khối **⚙ Tùy chọn**.
- **Chữ đỏ đậm** — nút xóa. Trên cảm ứng không có hover nên nút phá luôn đỏ sẵn.`,
  lk: ['m1-thongtin', 'tq-sangtoi']
},
{
  id: 'tq-huongdan', mh: '0',
  t: 'Mở bản hướng dẫn sử dụng đầy đủ',
  k: 'huong dan su dung · tai lieu · so tay · f1 · sach huong dan · in huong dan',
  a: `Bấm **📖 Hướng dẫn sử dụng** ở ngoài cùng bên phải thanh tiêu đề, hoặc phím **F1**.

Trang đó có mục lục đầy đủ, nhiều ví dụ, và **in ra giấy được** (nút 🖨️ ở đầu trang).
Khi có bản cập nhật, trên nút sẽ có một **chấm cam** nhỏ.

{{hd:gioi-thieu|📖 Mở hướng dẫn ngay}}`,
  lk: ['tq-lagi', 'tq-batdau', 'tq-troly']
},
{
  id: 'tq-troly', mh: '0',
  t: 'Cửa sổ trợ lý này dùng thế nào?',
  k: 'tro ly · chatbot · cua so chat · hoi dap · dung tro ly · lo trinh hoc · doc thanh tieng · mic · noi cau hoi',
  a: `Bấm bong bóng **Trợ lý** ở góc dưới-phải để mở, bấm lần nữa hoặc **Esc** để đóng.

- **Gõ câu hỏi bằng tiếng Việt thường ngày** — không cần đúng từ khóa. Trợ lý bỏ dấu và
  hiểu nhiều cách nói: *"làm sao cho file nhẹ bớt"* cũng ra mục nén.
- **Chip gợi ý** ở màn hình đầu và **chip câu hỏi liên quan** dưới mỗi câu trả lời là
  đường đi nhanh nhất.
- Nút **🎓 Lộ trình** mở các bài học theo bước, có nút **Tiếp →**.
- Nút **🔊** đọc câu trả lời thành tiếng; nút **🎤** cạnh ô nhập để **nói** thay vì gõ
  (cả hai dùng sẵn của trình duyệt, máy nào không có thì nút tự ẩn). Máy chưa có
  **giọng tiếng Việt** thì thanh 🔊 nói ra ngay và chỉ cách cài — xem
  [[tq-giong|cài giọng tiếng Việt]].
- Nút **🏠** về màn hình đầu · **🧹** xóa hội thoại.

Trợ lý trả lời **từ kho hỏi đáp cài sẵn trong trang**, không gọi ra internet, nên câu hỏi
của bạn cũng không đi đâu cả.`,
  lk: ['tq-huongdan', 'tq-batdau', 'tq-dulieu', 'tq-giong']
},
{
  id: 'tq-giong', mh: '0',
  t: 'Giọng đọc phát âm sai, đọc như tiếng Anh — sửa thế nào?',
  k: 'giong doc sai · phat am sai · doc nhu tieng anh · cai giong tieng viet · chua co giong tieng viet'
     + ' · them giong noi · giong noi windows · loa doc sai',
  a: `Máy bạn **chưa có giọng tiếng Việt**. Trợ lý vẫn đọc được, nhưng phải mượn một giọng
tiếng nước khác nên **mọi dấu đều sai**. Bấm nút **🔊** là thanh giọng đọc nói ra đúng điều
này ngay.

**Cài thêm giọng tiếng Việt trên Windows:**

\`\`\`
Cài đặt → Thời gian & ngôn ngữ → Giọng nói → Thêm giọng → chọn Tiếng Việt
\`\`\`

Cài xong **tải lại trang**, rồi mở lại thanh **🔊** — ô **Giọng** sẽ có giọng tiếng Việt
đứng đầu danh sách, và trợ lý tự chọn nó.

> Trên điện thoại Android/iPhone thì giọng tiếng Việt thường có sẵn, không phải cài gì.
> Giọng đọc chỉ ảnh hưởng đến việc **nghe** — chữ trả lời thì không đổi.`,
  lk: ['tq-troly', 'tq-huongdan']
},

/* ─────────────────────────── 1 · LẬP BẢN ẢNH ─────────────────────────── */
{
  id: 'm1-thongtin', mh: '1',
  t: 'Thẻ Thông tin giám định gồm những khung nào?',
  k: 'thong tin giam dinh · 5 khung · dien thong tin · o nhap · khung so · bieu mau',
  a: `Năm khung có đánh số, mỗi khung một nhóm:

1. **Kiểu bản ảnh** — chi tiết thiệt hại · hiện trường/xác minh · giấy tờ xe.
2. **Hồ sơ & xe** — Số HSBT / Mã hồ sơ · **Biển kiểm soát** · Ngày giám định.
3. **Nơi giám định & người thực hiện** — **Tên ga-ra** · **Giám định viên** · Phòng / Khu vực.
4. **Bố cục trang in** — A4 dọc/ngang · Số ảnh trên mỗi trang.
5. **Biên bản giám định** *(khung vàng)* — công tắc bật biên bản, rồi Tên lái/chủ xe ·
   Loại xe · Ngày tổn thất · Điện thoại GĐV.

Khung ⑤ chỉ hiện khi kiểu bản ảnh là **chi tiết thiệt hại**; bốn ô trong đó chỉ hiện khi
bạn bật công tắc.

Dưới cùng thẻ có khối **xem trước tiêu đề bản in** — nó hiện đúng mấy dòng sẽ in lên đầu
mỗi trang PDF và cập nhật ngay khi bạn gõ.`,
  lk: ['m1-batbuoc', 'm1-kieu', 'm1-dan-anh']
},
{
  id: 'm1-batbuoc', mh: '1',
  t: 'Những ô nào bắt buộc phải điền?',
  k: 'bat buoc · o nao can dien · thieu thong tin · khong tiep tuc duoc · bao thieu',
  a: `Ba ô: **Biển kiểm soát**, **Tên ga-ra**, **Giám định viên**. Ngày giám định app đã điền
sẵn hôm nay.

Nút **Tiếp tục →** luôn bấm được. Thiếu ô nào thì app **báo đúng chỗ đó và cuộn tới ô cần
sửa**, không báo chung chung.

Nếu đã sang mục 2 rồi mới thiếu (ví dụ xóa mất biển số), app in lỗi ngay trên mục 2 kèm nút
**← Quay lại màn hình 1 để nhập**.

Số HSBT, Phòng/Khu vực, Loại xe, Ngày tổn thất **không bắt buộc** — bỏ trống thì dòng đó
không in ra.`,
  lk: ['m1-thongtin', 'm2-thieu']
},
{
  id: 'm1-kieu', mh: '1',
  t: 'Ba kiểu bản ảnh khác nhau thế nào?',
  k: 'kieu ban anh · chi tiet thiet hai · hien truong · giay to xe · chon loai · loai nao · xac minh',
  a: `| Kiểu | Tiêu đề in ra | Cách xếp trang |
|---|---|---|
| **Chi tiết thiệt hại** | \`Giám định chi tiết xe ô tô BKS …\` | toàn bộ ảnh ghép liên tục theo thứ tự hạng mục |
| **Hiện trường / xác minh** | \`Giám định hiện trường xe ô tô BKS …\` | toàn bộ ảnh ghép liên tục |
| **Giấy tờ xe** | \`Giám định giấy tờ xe ô tô BKS …\` | **tự chọn bố cục theo tiền tố số** của tên ảnh — trộn được trang ngang và trang dọc trong cùng một file |

Chỉ kiểu **chi tiết thiệt hại** có dòng \`Địa điểm tại Gara : …\` và có **Biên bản giám định**;
hai kiểu kia in thẳng tên ga-ra.

Chọn **giấy tờ xe** thì app còn cho **nạp cả file PDF** làm ảnh, và mở bảng tra tiền tố
giấy tờ ngay dưới droplist.`,
  lk: ['m1-giayto-tienso', 'm1-tienso0', 'bb-batdau']
},
{
  id: 'm1-ngay', mh: '1',
  t: 'Điền ngày giám định và ngày tổn thất',
  k: 'ngay giam dinh · ngay ton that · chon ngay · hom nay · lich · xoa ngay · ngay tai nan',
  a: `Bấm vào ô ngày để mở lịch của trình duyệt, hoặc bấm nút **Hôm nay** cho nhanh; nút
**Xóa** để trống ô.

**Ngày giám định đã được điền sẵn là hôm nay** ngay khi mở app — bớt một thao tác mỗi hồ sơ.
Ngày in ra PDF luôn theo dạng \`DD/MM/YYYY\`.

**Ngày tổn thất** nằm ở khung ⑤ và chỉ hiện khi bật Biên bản giám định; nó chỉ in lên biên
bản, không in lên bản ảnh.`,
  lk: ['m1-thongtin', 'bb-dulieu']
},
{
  id: 'm1-gdv', mh: '1',
  t: 'Danh sách giám định viên — thêm, chọn, xóa tên',
  k: 'giam dinh vien · gdv · droplist ten · them ten · xoa ten · nho ten · danh sach gdv · mui tam giac',
  a: `Ô **Giám định viên** là một droplist tự dựng: bấm mũi **▼** để xem **cả danh sách** đã nhớ,
hoặc gõ để lọc dần (so sánh **bỏ dấu**, nên gõ \`binh\` vẫn ra \`Bình\`).

- Gõ tên mới rồi rời ô → tên đó **tự được thêm** vào danh sách cho lần sau.
- Nút bên cạnh để **xóa** một tên khỏi danh sách.
- Chọn tên nào thì **số điện thoại của người đó** cũng được điền lại, nếu trước đây đã nhập.

Bấm nút **⚙️** cạnh ô sẽ mở hộp **Danh sách giám định viên** — ở đó còn gán được **mã GĐV
trên hệ thống** cho từng tên, xem [[m1-ma-gdv]].

Ô **Phòng / Khu vực** làm việc y như vậy, và app nhớ **tên dùng lần gần nhất** để điền sẵn
cho hồ sơ sau.`,
  lk: ['m1-phong', 'm1-sdt', 'm1-ma-gdv']
},
{
  id: 'm1-ma-gdv', mh: '1',
  t: 'Tự đặt mã giám định viên để mã tự đổi thành tên',
  k: 'ma gdv · ma giam dinh vien · chinh05 · tunghx · ma thanh ten · dinh nghia ma gdv · gan ma cho ten · doi ma ra ten gdv',
  a: `Hồ sơ bồi thường chỉ ghi **mã** giám định viên (\`CHINH05\`), không ghi tên. Bạn khai báo
một lần mã đó ứng với tên nào, từ đó **dán hồ sơ nào ô Giám định viên cũng tự có tên**.

1. Bấm **⚙️** cạnh ô **Giám định viên / Thụ lý** ở khung ③.
2. Gõ **tên** vào ô bên trái, gõ **mã** vào ô bên phải, bấm **➕ Thêm**.
3. Tên đã có sẵn thì gõ thẳng mã vào ô nhỏ *Mã trên hệ thống* ngay dưới tên đó, rồi bấm ra ngoài.

| Tên GĐV | Mã GĐV |
|---|---|
| Nguyễn Hồng Chinh | \`CHINH05\` |
| Hoàng Xuân Tùng | \`TUNGHX\` |

- Một người **nhiều mã** thì gõ cách nhau bằng **dấu phẩy**: \`CHINH05, CHINHNH\`.
- Xóa trắng ô mã là **bỏ mã** của tên đó. Xóa cả tên thì mã cũng mất theo.
- Mã gõ hoa hay thường đều được; app chỉ giữ chữ và số.

**Không phải khai trước.** Cứ dán ảnh như thường: gặp mã chưa ai nhận, app **hỏi tên ngay**
trong một hộp nhỏ. Gõ tên — hoặc bấm một tên đã có bày sẵn ở trên ô — rồi bấm
**💾 Lưu tên và điền**: ô Giám định viên được điền luôn, và **từ lần sau mã đó tự ra tên**.
Chưa muốn khai thì bấm **Bỏ qua, tôi tự nhập**.

Dòng **⚙️ Gán tên cho mã…** trong bảng soát lại cũng mở đúng hộp ấy; lưu xong app **quay lại
bảng dán vừa nãy** với ô Giám định viên đã có tên.

> App có sẵn vài mã thường gặp. Mã bạn tự gán **thắng** mã cài sẵn, nên gán lại là đổi được tên.`,
  lk: ['m1-gdv', 'm1-dan-anh', 'm1-dan-bang']
},
{
  id: 'm1-phong', mh: '1',
  t: 'Ô Phòng / Khu vực in ra ở đâu?',
  k: 'phong khu vuc · phong ban · chan trang · footer · in o dau · phong giam dinh',
  a: `In ở **chân mỗi trang bản ảnh**, góc trái. Cả dòng chân trang có **ba phần**, đều là
chữ **nghiêng, nhỏ và mờ**:

| Chỗ | Nội dung |
|---|---|
| trái | tên **Phòng / Khu vực** bạn nhập |
| giữa | **địa chỉ trang web của ứng dụng** — app tự in, không phải nhập |
| phải | **số trang / tổng số trang** |

Lần đầu dùng app ô này **để trống**, không có tên mặc định nào. Sau khi bạn nhập một lần,
app nhớ tên đó và điền sẵn cho các hồ sơ sau.

Phòng/Khu vực **không in lên biên bản giám định** — mẫu giấy không có chỗ cho nó.`,
  lk: ['m1-gdv', 'm2-tomtat']
},
{
  id: 'm1-sdt', mh: '1',
  t: 'Ô Điện thoại GĐV ở đâu, vì sao có lúc không thấy?',
  k: 'dien thoai gdv · so dien thoai giam dinh vien · sdt · khong thay o dien thoai · mat o sdt',
  a: `Nó ở **khung ⑤ · Biên bản giám định**, cùng với Tên lái xe, Loại xe và Ngày tổn thất.

Vì vậy nó **chỉ hiện khi** kiểu bản ảnh là *chi tiết thiệt hại* **và** bạn đã bật công tắc
Biên bản giám định. Bốn ô đó thuộc nhóm *"chỉ in lên biên bản, không in lên bản ảnh"* —
không lập biên bản thì app không mời bạn nhập một thứ chẳng dùng tới.

Số điện thoại được nhớ **theo tên giám định viên**, không theo hồ sơ: lần sau chọn lại tên
đó là số tự hiện ra.`,
  lk: ['bb-dulieu', 'm1-gdv', 'bb-batdau']
},
{
  id: 'm1-dan-chu', mh: '1',
  t: 'Copy chữ trên hồ sơ rồi dán vào có được không?',
  k: 'dan chu · copy tu he thong · paste chu · dan thong tin · ctrl c ctrl v · dan van ban · khong dan duoc chu',
  a: `**Không — hộp này chỉ nhận ẢNH chụp màn hình.** Đường dán chữ đã bỏ hẳn, và đây là lý do:

Màn hình hồ sơ bồi thường giữ mọi giá trị **bên trong các ô nhập**. Bôi đen cả trang rồi
\`Ctrl+C\` thì chữ trong những ô đó **không được copy theo** — dán ra chỉ còn **tên các trường**,
không có nội dung. Copy từng ô một thì được, nhưng một hồ sơ có cả chục ô.

Chụp màn hình lấy được **trọn một hồ sơ trong một lần**, nên app chỉ làm theo đường đó —
xem [[m1-dan-anh]].

> Dán chữ **thẳng vào một ô** của biểu mẫu thì vẫn bình thường như mọi ô nhập khác: app
> không cướp phím \`Ctrl+V\` của chữ.`,
  lk: ['m1-dan-anh', 'm1-dan-khongra', 'm1-dan-bang', 'm1-ma-gdv']
},
{
  id: 'm1-dan-khongra', mh: '1',
  t: 'Dán ảnh xong mà app không nhận ra ô nào',
  k: 'dan khong ra · khong nhan duoc gi · doc anh khong ra · ocr sai · anh mo · khong tach duoc o · dan loi',
  a: `Nhận dạng chữ không bao giờ đúng 100% — ảnh càng nhỏ chữ càng dễ đọc sai. Thử lần lượt:

- **Chụp sát vùng thông tin** thay vì cả màn hình (\`Win\`+\`Shift\`+\`S\` để khoanh vùng).
  Chữ to ra thì đọc đúng hơn hẳn.
- **Phóng to trang hồ sơ** trước khi chụp: \`Ctrl\` và dấu \`+\`.
- **Chụp từng vùng** rồi dán lần lượt — các ảnh **cộng dồn**, không ghi đè nhau.
- Ảnh nào đọc hỏng thì bấm **✕** trên ảnh đó để bỏ riêng nó ra, rồi chụp lại.
- Mở khối **👁 Xem chữ ứng dụng đọc được trên ảnh** (dưới dải ảnh) để biết app đọc ra gì —
  nhìn vào đó là hiểu ngay vì sao một ô bị bỏ sót.

Ô nào app vẫn không nhận ra thì gõ tay như bình thường — bảng soát lại nói rõ những ô
**không thấy trên ảnh**.`,
  lk: ['m1-dan-anh', 'm1-dan-bang']
},
{
  id: 'm1-dan-anh', mh: '1',
  t: 'Dán ảnh chụp màn hình hồ sơ để khỏi gõ tay từng ô',
  k: 'dan anh chup man hinh · screenshot · dan hinh · doc chu tu anh · ocr ho so · dan thong tin tu ho so · btxcg · dien tu dong · chup man hinh he thong',
  a: `Ở đầu khung ② có dải **🖼️ Dán ảnh chụp màn hình hồ sơ**. Cách lấy trọn một hồ sơ
trong một lần:

1. Mở **Màn hình 1** của hồ sơ bồi thường trên hệ thống.
2. Chụp màn hình: \`Win\`+\`Shift\`+\`S\` để khoanh đúng vùng có thông tin, hoặc \`PrtSc\`.
3. Bấm **🖼️ Dán ảnh chụp màn hình hồ sơ** rồi **\`Ctrl+V\`** vào khung. Kéo thả tệp ảnh vào
   khung, hoặc bấm vào khung để chọn ảnh từ máy, cũng được.
4. App **đọc chữ trên ảnh ngay tại máy bạn** rồi hiện **bảng soát lại** — xem [[m1-dan-bang]].
5. Sửa chỗ nào đọc lệch, bỏ tích dòng nào không muốn, rồi bấm **Điền vào biểu mẫu**.
   Ô vừa được điền **nháy xanh** một lúc.

> **Ảnh không rời khỏi máy** — không máy chủ, không khóa API. Lần đầu cần mạng để tải bộ
> nhận dạng chữ về, những lần sau nhanh hơn.

Mấy điều nên biết:
- Dán được **nhiều ảnh**: chụp từng vùng rồi dán lần lượt, chữ **cộng dồn** chứ không ghi đè.
  Ảnh nào hỏng thì bấm **✕** trên ảnh đó.
- Trong lúc app đang đọc, nút *Điền vào biểu mẫu* bị khóa; đợi vài giây.
- **\`Ctrl+V\` một ảnh ngay trên một ô** của khung ②/③/⑤ cũng mở hộp này.
- **Luôn soát lại bảng** trước khi điền.

App tự chuyển ba thứ cho khớp bản ảnh: biển số \`14A99999\` thành \`14A-999.99\` ·
**mã giám định viên** thành **tên người** ([[m1-ma-gdv]]) · ô **Ngày nhập** của hồ sơ thành
**Ngày giám định**. Số hồ sơ dài vào ô **Số HSBT** nguyên vẹn cả dãy.`,
  lk: ['m1-dan-bang', 'm1-dan-khongra', 'm1-ma-gdv', 'm4-ocr']
},
{
  id: 'm1-dan-bang', mh: '1',
  t: 'Bảng soát lại sau khi đọc ảnh — ô tích, sửa giá trị, cảnh báo',
  k: 'bang soat lai · o tich · sua gia tri · canh bao se bi thay · dien vao bieu mau · nhay xanh',
  a: `App **không bao giờ điền thẳng** vào biểu mẫu. Nhãn trên mỗi màn hình mỗi khác, đoán sai
mà điền thẳng thì bạn không biết ô nào vừa bị thay.

Mỗi dòng trong bảng có:
- **Ô tích** — bỏ tích thì dòng đó không được điền.
- **Tên ô** sẽ được điền, kèm cảnh báo **⚠️ đang có "…" — sẽ bị thay** nếu ô đó đang có chữ.
- **Ô nhập sửa được** — app đọc lệch chữ nào thì sửa ngay tại đây trước khi điền.

Bấm **Điền vào biểu mẫu** thì chỉ những dòng **còn tích** được điền, và mỗi ô vừa đổi sẽ
**nháy xanh** khoảng 2 giây.

Mấy ô app **không đoán**, vì màn hình hồ sơ không có: **Phòng / Khu vực** và **Loại xe** —
hai ô đó vẫn nhập tay.

Gặp **mã giám định viên lạ** thì bảng nói rõ và mời bạn **gán tên cho mã** đó ngay —
xem [[m1-ma-gdv]].`,
  lk: ['m1-dan-anh', 'm1-dan-khongra', 'm1-ma-gdv']
},
{
  id: 'm1-bocuc', mh: '1',
  t: 'Chọn bố cục trang in: A4 dọc hay ngang, mấy ảnh một trang?',
  k: 'bo cuc trang in · a4 doc · a4 ngang · so anh moi trang · kho giay · may anh mot trang',
  a: `Khung ④ có hai ô: **khổ trang** (A4 dọc / A4 ngang) và **số ảnh trên mỗi trang**.

| Khổ | Số ảnh chọn được |
|---|---|
| **A4 dọc** | 1 · 2 · 3 · 4 · **6 (mặc định)** · 8 · 9 · 12 |
| **A4 ngang** | 1 · 2 · **4 (mặc định)** · 6 · 8 · 9 |

Ít ảnh một trang thì mỗi ảnh to và rõ hơn nhưng file nhiều trang; nhiều ảnh một trang thì
gọn hơn. **6 ảnh/trang A4 dọc** là lựa chọn dùng nhiều nhất cho ảnh thiệt hại.

> Với kiểu **giấy tờ xe**, khung này **chỉ áp dụng cho ảnh không có tiền tố số** — ảnh có
> tiền tố thì app tự chọn bố cục. Xem [[m1-giayto-tienso]].`,
  lk: ['m1-luoi', 'm1-giayto-tienso', 'm2-preview']
},
{
  id: 'm1-luoi', mh: '1',
  t: 'Mỗi lựa chọn số ảnh xếp thành lưới mấy hàng mấy cột?',
  k: 'luoi anh · grid · may hang may cot · 2x3 · 3x4 · cach xep anh tren trang',
  a: `**A4 dọc:** 1 = 1×1 · 2 = 1×2 · 3 = 1×3 · 4 = 2×2 · **6 = 2×3** · 8 = 2×4 · 9 = 3×3 · 12 = 3×4

**A4 ngang:** 1 = 1×1 · 2 = 2×1 · **4 = 2×2** · 6 = 3×2 · 8 = 4×2 · 9 = 3×3

Ảnh được **thu vừa khung, canh giữa ô, không cắt mép và không tự xoay** — nên ảnh dọc đặt
trong ô ngang sẽ có hai dải trống hai bên, đúng như bạn thấy ở trang xem trước.`,
  lk: ['m1-bocuc', 'm2-preview', 's-anhxoay']
},
{
  id: 'm1-keotha', mh: '1',
  t: 'Đưa ảnh vào bằng cách nào?',
  k: 'dua anh vao · keo tha · chon anh · them anh · nap anh · nguon anh · tai anh len',
  a: `Bốn đường, dùng chung một khung lớn giữa màn hình:

- **Kéo thả** — kéo cả thư mục hoặc nhiều ảnh từ File Explorer thả vào khung.
- **📁 Chọn thư mục** — mỗi thư mục con thành một hạng mục. Xem [[m1-thumuc]].
- **🖼️ Chọn ảnh** — chọn ảnh lẻ, chúng vào nhóm *Ảnh chưa phân loại*.
- **📷 Chụp ảnh** — chụp thẳng bằng camera. Xem [[m1-camera]].

Riêng kiểu **giấy tờ xe** còn nhận **file PDF**: mỗi trang PDF thành một ảnh. Xem [[m1-pdf]].

Ảnh vào rồi vẫn thêm bớt được lúc nào cũng được — kéo thả thêm, hoặc dùng nút **＋** trên
từng thẻ ảnh để chèn ảnh vào ngay sau nó.`,
  lk: ['m1-thumuc', 'm1-hangmuc', 'm1-camera']
},
{
  id: 'm1-thumuc', mh: '1',
  t: 'Chọn cả một thư mục ảnh',
  k: 'chon thu muc · ca thu muc · folder · thu muc con · chon nhieu anh mot luc',
  a: `Bấm **📁 Chọn thư mục** rồi chỉ vào thư mục hồ sơ. **Mỗi thư mục con = một hạng mục**,
tên thư mục thành tiêu đề hạng mục trên màn hình và nguồn chú thích mặc định.

Nên đặt tên thư mục con theo nếp \`{số}. {tên hạng mục}\`:

\`\`\`
14A-999.99 - Ho so 0012345/
├─ 1. Số khung xe/
├─ 2. Cốp sau lõm bẹp/
├─ 3. Đèn hậu phải vỡ/
└─ 4. Cản sau xước/
\`\`\`

Con số đầu quyết định **thứ tự các hạng mục** và, với kiểu giấy tờ xe, quyết định cả
**bố cục trang**. **Đánh số từ \`1.\`** — không có thư mục nào được tách ra một trang riêng.

> Nút này cần Chrome hoặc Edge trên máy tính. Trình duyệt khác thì dùng kéo thả.`,
  lk: ['m1-hangmuc', 'm1-tienso0', 'tq-trinhduyet']
},
{
  id: 'm1-hangmuc', mh: '1',
  t: 'Hạng mục là gì, đặt tên thế nào?',
  k: 'hang muc · nhom anh · ten hang muc · doi ten hang muc · thu muc con · tieu de nhom',
  a: `**Một hạng mục = một thư mục con ảnh** = một mục thiệt hại. Trên màn hình nó là một khối
có tiêu đề riêng, ô tích chọn cả nhóm và nút **📷 Chụp thêm**.

Tên hạng mục được dùng cho **ba việc**:
1. Làm **chú thích mặc định** cho mọi ảnh trong đó (bỏ hết chữ số và dấu câu, nên
   \`1. Cốp sau lõm bẹp, rách\` in ra thành *Cốp sau lõm bẹp rách*).
2. Làm **tên dòng** trong bảng hạng mục của biên bản giám định.
3. Con số đầu tên quyết định **thứ tự** và **bố cục** (với kiểu giấy tờ xe).

Ảnh lẻ không thuộc thư mục nào thì vào nhóm **Ảnh chưa phân loại**.

Đổi tên hạng mục ngay trên màn hình được — bấm vào tiêu đề và sửa.`,
  lk: ['m1-chuthich-nguon', 'bb-bang', 'm1-tienso0']
},
{
  id: 'm1-tienso0', mh: '1',
  t: 'Ảnh nhận dạng xe (số khung, số máy) để ở đâu?',
  k: 'anh nhan dang · so khung xe · so may · anh tong the · tien to 0 · thu muc 0 · trang dau rieng',
  a: `Để trong **một hạng mục như mọi hạng mục khác** — ví dụ thư mục \`1. Số khung xe\`.

> **Thư mục \`0.\` không còn được xử lý riêng.** Trước đây hạng mục bắt đầu bằng \`0.\` được
> tự nhận là *ảnh nhận dạng xe*: in ra một **trang đầu riêng** và có tiêu đề nền vàng trên
> màn hình. Nay **bỏ hẳn** — hãy **đánh số thư mục từ \`1.\`**.

Mọi hạng mục giờ được **ghép liên tục** theo đúng thứ tự con số ở đầu tên thư mục, kể cả
với kiểu *chi tiết thiệt hại*. Muốn nhóm ảnh nhận dạng nằm riêng một trang thì cứ đặt nó
là hạng mục **\`1.\`** rồi chọn số ảnh mỗi trang cho vừa.`,
  lk: ['m1-kieu', 'm1-hangmuc', 'm1-thumuc']
},
{
  id: 'm1-giayto-tienso', mh: '1',
  t: 'Bảng tiền tố đặt tên file giấy tờ xe',
  k: 'tien to giay to · danh so giay to · 1.1 1.2 · bang tien to · dat ten file giay to · gtx · bo cuc tu dong',
  a: `Chỉ dùng cho kiểu **giấy tờ xe**. App đọc tiền tố \`{chính}.{phụ}\` ở đầu **tên ảnh**
(không có thì lấy tiền tố **tên thư mục**) rồi tự chọn bố cục:

| Tiền tố | Giấy tờ | Bố cục |
|---|---|---|
| \`1.1\`–\`1.4\` | Đăng ký xe, bằng lái (mặt trước / sau) | 4 ảnh/trang **A4 ngang** |
| \`1.5\`–\`1.6\` | Căn cước công dân lái xe | 4 ảnh/trang **A4 ngang** |
| \`2.x\` | Đăng kiểm / bảo hiểm khổ **A5** | 2 ảnh/trang **A4 dọc** |
| \`3.x\` | Ảnh xác minh bằng lái | 4 ảnh/trang **A4 dọc** |
| \`4\` trở lên | Bảo hiểm A4, kiểm định XCG, biên bản bàn giao, xác nhận ngân hàng… | **1 ảnh/trang A4 dọc** |
| không tiền tố | Giấy tờ khác | bố cục **bạn tự chọn** ở khung ④ |

**Ảnh cùng bố cục được dồn chung trang**, kể cả khi ở khác hạng mục — nên \`1.1\`→\`1.4\`
(mỗi loại một ảnh) nằm gọn trên **một trang** 4 ảnh ngang.

> Chỉ nhận tiền tố **1–2 chữ số**, để tên máy ảnh kiểu \`20261114_123.jpg\` không bị hiểu
> nhầm là tiền tố.`,
  lk: ['m1-giayto-2mat', 'm1-kieu', 'm1-pdf']
},
{
  id: 'm1-giayto-2mat', mh: '1',
  t: 'Giấy tờ hai mặt thì đặt tên thế nào?',
  k: 'hai mat · mat truoc mat sau · dang ky xe 2 mat · ten file 2 mat · 1.1 1.2',
  a: `Dùng **tiền tố phụ** để phân biệt mặt:

\`\`\`
1.1 Dang ky xe.jpg      → mặt trước
1.2 Dang ky xe.jpg      → mặt sau
1.3 Bang lai.jpg        → mặt trước
1.4 Bang lai.jpg        → mặt sau
1.5 CCCD.jpg  /  1.6 CCCD.jpg
\`\`\`

Bốn ảnh \`1.1\`–\`1.4\` dồn chung **một trang A4 ngang** 4 ảnh; hai ảnh CCCD ghép tiếp vào
trang sau.

Nếu bạn nạp **một file PDF 2 trang** tên \`1.1 Dang ky xe.pdf\`, app tự đánh tiền tố phụ cho
từng trang: trang 1 thành \`1.1\`, trang 2 thành \`1.2\` — tức chú thích ra *mặt trước* /
*mặt sau* đúng như nếp trên.`,
  lk: ['m1-giayto-tienso', 'm1-pdf']
},
{
  id: 'm1-pdf', mh: '1',
  t: 'Nạp file PDF vào bản ảnh',
  k: 'nap pdf · them file pdf · pdf thanh anh · chen pdf · dua pdf vao ban anh',
  a: `Chỉ nhận PDF khi kiểu bản ảnh là **giấy tờ xe** — khi đó nhãn khung kéo thả và nút chọn
file đều thêm đuôi \`.pdf\`.

**Một trang PDF = một ảnh.** Sau khi nạp, trang PDF đó đi đúng con đường của ảnh thường:
xoay được, gõ chú thích được, xem trước khớp bản in, và được lưu vào hồ sơ dưới dạng ảnh nên
mở lại không cần gì thêm.

PDF nhiều trang có tiền tố đầy đủ (ví dụ \`1.1 Dang ky xe.pdf\` 2 trang) thì trang thứ *n*
nhận tiền tố phụ tăng dần — xem [[m1-giayto-2mat]].

> Lần đầu nạp PDF cần mạng để tải thư viện đọc PDF.`,
  lk: ['m1-giayto-2mat', 'm1-kieu', 'm3-pdf2img']
},
{
  id: 'm1-camera', mh: '1',
  t: 'Chụp ảnh thẳng bằng camera trong app',
  k: 'chup anh · camera · khung ngam · chup them · den flash · doi camera · chup hien truong · chup anh bang dien thoai',
  a: `Hai nút cùng mở hộp chụp: **📷 Chụp ảnh** ở dải nút nguồn ảnh, và **📷 Chụp thêm** trên
thanh công cụ của mỗi hạng mục (chụp thẳng vào hạng mục đó).

Trong hộp chụp:
- Ô **hạng mục đích** — chọn hạng mục có sẵn, hoặc \`+ Hạng mục mới\` rồi gõ tên.
- Bấm nút chụp hoặc phím **Space** / **Enter**. Màn hình **nháy trắng** ngay khi bắt được
  khung hình (nén ảnh 8–12MP mất hơn một giây, nên nháy trước để bạn biết máy đã nhận).
- Nút **đèn flash** chỉ hiện khi camera máy bạn có.
- App cảnh báo vàng nếu ảnh chụp được **quá nhỏ** — in A4 sẽ rỗ.
- Dải ảnh vừa chụp nằm dưới khung ngắm, dấu **✕** để bỏ ngay ảnh chụp lỗi.

Ảnh chụp được đặt tên theo nếp \`{tên hạng mục}_{số}.jpg\`, nên **tiền tố số của hạng mục vẫn
quyết định bố cục và chú thích** y như ảnh chọn từ máy.`,
  lk: ['m1-cameramay', 'm1-camera-loi', 'm4-nap']
},
{
  id: 'm1-cameramay', mh: '1',
  t: 'Nút 📱 Camera máy khác gì khung ngắm trong app?',
  k: 'camera may · chup bang app may · khac gi khung ngam · anh net hon · camera goc',
  a: `**📱 Camera máy** mở ứng dụng camera của chính điện thoại, rồi nhận ảnh về.

- **Ảnh nét nhất** — dùng đủ cảm biến, có lấy nét, HDR, chống rung.
- Là **đường duy nhất chạy được khi trang mở bằng \`http://\` trong mạng nội bộ** — khung ngắm
  trong app đòi \`https\` hoặc \`localhost\`.

Khung ngắm trong app thì nhanh hơn khi cần chụp liên tiếp nhiều ảnh, và có đèn flash, đổi
camera trước/sau ngay trong hộp.

Ngoài hiện trường, chụp ảnh giám định nên dùng **📱 Camera máy**.`,
  lk: ['m1-camera', 'm1-camera-loi']
},
{
  id: 'm1-camera-loi', mh: '1',
  t: 'Camera không mở được',
  k: 'camera khong mo · khong chup duoc · loi camera · den camera sang · khong thay hinh · man hinh den',
  a: `Theo thứ tự hay gặp:

1. **Trang mở bằng \`http://\` trong mạng nội bộ** — khung ngắm trong app đòi \`https\` hoặc
   \`localhost\`. App báo rõ điều này; hãy bấm **📱 Camera máy** thay thế.
2. **Chưa cho phép dùng camera** — bấm vào ổ khóa cạnh thanh địa chỉ và cấp quyền camera,
   rồi mở lại hộp chụp.
3. **Camera đang bị ứng dụng khác giữ** (Zoom, Teams, một tab khác). Đóng chúng rồi thử lại;
   app tự thử lại một lượt nữa sau nửa giây vì camera vừa bị nhả thường còn báo lỗi.
4. **Đèn camera sáng mãi sau khi đóng hộp** — app đã tắt luồng khi đóng; nếu còn sáng thì làm
   mới trang (\`F5\`).`,
  lk: ['m1-cameramay', 'tq-mo', 'm1-camera']
},
{
  id: 'm1-chonanh', mh: '1',
  t: 'Chọn nhiều ảnh một lúc',
  k: 'chon anh · chon nhieu · o tich · chon ca nhom · chon tat ca · bo chon · shift',
  a: `**Ô tích luôn hiện ở góc trên-phải mỗi thẻ ảnh.** Cách chọn:

- **Bấm ô tích** — thêm / bớt một ảnh.
- **Shift + bấm** — chọn cả dải từ ảnh đã chọn trước đó tới ảnh này.
- **Ô tích ở tiêu đề hạng mục** — ba trạng thái: trống · \`–\` một phần · \`✓\` cả nhóm.
- Nút **Chọn tất cả (n)** trên thanh công cụ, bấm lần nữa thành **Bỏ chọn (n)**.
- \`Ctrl/Cmd+A\` chọn tất cả · \`Esc\` bỏ chọn.

Vùng chọn chỉ phục vụ **hai việc**: **chú thích gộp** và **xóa nhiều ảnh**.`,
  lk: ['m1-chuthich-gop', 'm1-xoaanh', 'k-phimtat']
},
{
  id: 'm1-xoaanh', mh: '1',
  t: 'Xóa ảnh đã chọn',
  k: 'xoa anh · bo anh · xoa nhieu anh · delete · xoa hang muc · xoa nhom',
  a: `- **Một ảnh** — nút **🗑** trên thẻ ảnh đó.
- **Nhiều ảnh** — tích chọn rồi bấm **🗑 Xóa ảnh đã chọn** trên thanh công cụ, hoặc nhấn
  phím **Delete**.
- **Cả hạng mục** — tích ô ở tiêu đề hạng mục để chọn hết rồi xóa.

Xóa ảnh không hỏi lại, nhưng ảnh trên máy bạn **không bị xóa** — app chỉ bỏ nó khỏi bản ảnh
đang làm.`,
  lk: ['m1-chonanh', 'm1-thayanh']
},
{
  id: 'm1-thayanh', mh: '1',
  t: 'Thay ảnh, chèn ảnh, xoay ảnh, xem ảnh lớn',
  k: 'thay anh · chen anh · xoay anh · xem to · 5 nut tren the anh · doi anh · quay anh',
  a: `Mỗi thẻ ảnh có **5 nút**:

- **🖼️ Thay ảnh** — đổi sang ảnh khác mà **giữ nguyên vị trí và chú thích**. Dùng khi chụp
  lại một ảnh bị mờ.
- **↻ Xoay 90°** — bấm nhiều lần để quay tiếp. Đây là **thứ duy nhất** quyết định chiều ảnh
  in ra; app không bao giờ tự xoay ảnh.
- **＋ Chèn ảnh** — thêm ảnh vào **ngay sau** ảnh này, không phải xuống cuối nhóm.
- **👁 Xem lớn** — mở ảnh toàn màn hình. Trong đó: **←** **→** chuyển ảnh · **R** xoay ·
  **Esc** đóng.
- **🗑 Xóa**.`,
  lk: ['m1-xoaanh', 's-anhxoay', 'm1-chuthich']
},
{
  id: 'm1-chuthich', mh: '1',
  t: 'Gõ chú thích cho từng ảnh',
  k: 'chu thich · chu thich anh · caption · ghi chu duoi anh · go chu thich · thuyet minh anh · chu gi duoi anh',
  a: `Ngay **dưới mỗi ảnh** có một ô nhập chú thích — gõ thẳng vào đó. Nhấn **Tab** để sang ô
kế tiếp, **Shift+Tab** để lùi lại.

- **Bỏ trống** = dùng chú thích mặc định, đang hiện mờ trong ô.
- App tự **viết hoa chữ đầu** và gộp khoảng trắng thừa khi bạn rời ô.
- Chú thích in ra luôn có **số thứ tự ảnh** ở đầu, chạy liên tục qua các trang:
  \`5. Cốp sau lõm bẹp rách\`.

Nhiều ảnh cùng một câu thì dùng **chú thích gộp** — xem [[m1-chuthich-gop]].`,
  lk: ['m1-chuthich-nguon', 'm1-chuthich-gop', 'm1-sothutu']
},
{
  id: 'm1-chuthich-nguon', mh: '1',
  t: 'Ba nút nguồn chú thích: Tự động · Theo tên file · Theo tên hạng mục',
  k: 'nguon chu thich · tu dong · theo ten file · theo ten hang muc · chu thich mac dinh · 3 nut',
  a: `Dải ba nút ngay trên danh sách ảnh quyết định chú thích **mặc định** (khi bạn không gõ gì):

- **Tự động** *(nên dùng)* — với kiểu **giấy tờ xe** thì lấy **tên giấy tờ theo tiền tố**
  (\`1.1\` → *Đăng ký xe (mặt trước)*…); các kiểu khác thì lấy **tên hạng mục**.
- **Theo tên file ảnh** — dùng khi tên file đã mô tả đúng ảnh.
- **Theo tên hạng mục** — mọi ảnh trong một hạng mục dùng chung một câu.

Tên hạng mục và tên file đều được **bỏ hết chữ số, dấu câu và gạch dưới** trước khi in, nên
\`1. Cốp sau lõm bẹp, rách_2.jpg\` ra \`5. Cốp sau lõm bẹp rách\`.

Chú thích bạn **tự gõ** thì giữ nguyên, không bị cắt gì.`,
  lk: ['m1-chuthich', 'm1-giayto-tienso', 'm1-hangmuc']
},
{
  id: 'm1-chuthich-gop', mh: '1',
  t: 'Đặt một chú thích cho nhiều ảnh cùng lúc',
  k: 'chu thich gop · nhieu anh cung chu thich · dat chung mot cau · sua nhieu chu thich',
  a: `1. Tích chọn các ảnh cần đổi (xem [[m1-chonanh]]).
2. Bấm **✏️ Chú thích gộp** trên thanh công cụ.
3. Gõ câu chú thích — app hiện **xem trước** câu đã sửa chính tả tự động.
4. Bấm áp dụng.

Chú thích gộp **ghi đè** chú thích riêng của những ảnh đang chọn, nên hãy soát vùng chọn
trước khi bấm.`,
  lk: ['m1-chonanh', 'm1-chuthich']
},
{
  id: 'm1-sothutu', mh: '1',
  t: 'Số thứ tự ảnh in ra được tính thế nào?',
  k: 'so thu tu anh · danh so anh · so dau chu thich · thu tu in ra',
  a: `App đánh số **chạy liên tục qua toàn bộ file**, theo thứ tự đọc của trang: trái → phải,
trên → dưới. Trang 1 có 6 ảnh thì ảnh đầu trang 2 là số 7.

Số này in ở **đầu chú thích**: \`7. Đèn hậu phải vỡ\`.

Trên thẻ ảnh ở mục 1, app cũng hiện **đúng con số sẽ in** — nên bạn soát được thứ tự ngay
trước khi tạo PDF, không phải tạo file ra mới biết.`,
  lk: ['m1-thutu', 'm1-chuthich']
},
{
  id: 'm1-thutu', mh: '1',
  t: 'Sắp xếp lại thứ tự ảnh và thứ tự hạng mục',
  k: 'sap xep · thu tu anh · doi cho anh · sap xep hang muc · dua anh len truoc · thu tu nhom',
  a: `- **Thứ tự hạng mục** theo **con số đầu tên thư mục**: \`0.\` trước, rồi \`1.\`, \`2.\`…
  Muốn đổi thứ tự thì đổi con số trong tên hạng mục.
- **Thứ tự ảnh trong một hạng mục** theo thứ tự lúc đưa vào. Muốn chèn một ảnh vào đúng chỗ
  thì dùng nút **＋ Chèn ảnh** của ảnh đứng trước nó — ảnh mới vào **ngay sau**, không xuống
  cuối.
- Muốn chuyển một ảnh sang vị trí xa thì nhanh nhất là **＋ chèn ảnh** ở chỗ mới rồi **🗑 xóa**
  ở chỗ cũ.

Với kiểu **giấy tờ xe**, thứ tự các khối trang đi theo **tiền tố nhỏ nhất** của khối; ảnh
không có tiền tố xuống cuối.`,
  lk: ['m1-sothutu', 'm1-thayanh', 'm1-giayto-tienso']
},
{
  id: 'm1-phuongan', mh: '1',
  t: 'Dải nút Thay thế · Sửa chữa · Không dưới mỗi ảnh là gì?',
  k: 'phuong an · thay the sua chua khong · 3 nut duoi anh · dai nut phuong an · bang hang muc',
  a: `Đó là **phương án khắc phục** của hạng mục, và nó là **nguồn duy nhất** của bảng hạng mục
trong **biên bản giám định**.

- **Thay thế** — hạng mục này phải thay mới.
- **Sửa chữa** — sửa lại được.
- **Không** *(mặc định)* — ảnh chỉ để minh họa, **không** vào bảng biên bản.

Dải nút này **chỉ hiện khi bạn đã bật Biên bản giám định** ở khung ⑤. Nhiều ảnh cùng một
hạng mục và cùng một phương án sẽ **gộp thành một dòng** trong bảng.

Cột **Thu hồi** của bảng có mặc định theo phương án: *Thay thế* → **Có**, *Sửa chữa* → **Không**;
bạn sửa lại được ngay trên bảng ở mục 2.`,
  lk: ['bb-bang', 'bb-thuhoi', 'bb-batdau']
},
{
  id: 'm1-nhap', mh: '1',
  t: 'Bản nháp tự lưu — đóng trang giữa lúc làm có mất không?',
  k: 'ban nhap · tu luu · dong tab · mat du lieu · f5 · tat may · mo lai ban nhap · xoa nhap',
  a: `**Không mất.** Mọi thay đổi được ghi vào bộ nhớ trình duyệt sau khoảng **1,5 giây** ngừng
tay — kể cả ảnh.

Mở lại app mà còn bản nháp thì có một thanh mời: **Mở bản nháp** / **Xóa nháp**.

- Ảnh được lưu **một lần cho mỗi ảnh**, nên gõ chú thích không phải ghi lại toàn bộ ảnh.
- Bản nháp chỉ giữ **một hồ sơ đang làm**. Muốn giữ nhiều hồ sơ thì dùng **💾 Lưu vào máy**
  ở mục 2 — xem [[m2-hoso-luu]].
- Xóa sạch màn hình bằng **🔄 Tạo bản mới** thì bản nháp cũng được xóa.`,
  lk: ['m2-hoso-luu', 'm2-hosokhac', 's-hetcho']
},
{
  id: 'm1-xemtruoc-tieude', mh: '1',
  t: 'Khối xem trước tiêu đề bản in dưới thẻ thông tin',
  k: 'xem truoc tieu de · 3 dong tieu de · dai xanh dau trang · in gi tren dau trang · logo',
  a: `Khối ở cuối thẻ *Thông tin giám định* hiện **đúng mấy dòng sẽ in lên đầu mỗi trang PDF**,
cập nhật ngay khi bạn gõ. Dải tiêu đề in ra gồm:

1. \`{Kiểu bản ảnh} : {Biển số}  -  Ngày: {ngày}\` — chữ to, in đậm.
2. \`Số HSBT: {mã hồ sơ}\` + \`{Tên giám định viên}\` trên **cùng một dòng**.
3. \`{Tên ga-ra}\` — với kiểu chi tiết thì là \`Địa điểm tại Gara : {tên}\`.

Bên trái dải là **logo PTI SOS**. Dòng 2 và 3 **luôn cùng một cỡ chữ**: tên ga-ra dài thì cả
hai dòng nhỏ lại theo, để dải tiêu đề không bị lệch.

Bỏ trống mã hồ sơ thì đoạn \`Số HSBT\` **không in**.`,
  lk: ['m2-preview', 'm1-batbuoc', 'm1-phong']
},

/* ─────────────────────────── 2 · XEM & XUẤT ─────────────────────────── */
{
  id: 'm2-preview', mh: '2',
  t: 'Trang A4 xem trước ở mục 2 có đúng bản in không?',
  k: 'xem truoc · preview a4 · dung bang ban in khong · xem thu trang · phong to preview',
  a: `**Đúng 100%.** Ảnh trên trang xem trước đi qua **chính hàm dựng ảnh của PDF** — cùng cách
thu ảnh, cùng cách làm nét, cùng bo góc, cùng chú thích, cùng dải tiêu đề.

Trang xem trước nằm ở **cột trái** mục 2. Bạn soát được:
- Tiêu đề và ga-ra có bị cắt không.
- Chú thích nào quá dài, số thứ tự ảnh có đúng không.
- Ảnh nào bị lệch chiều, ảnh nào mờ.

Phóng to / thu nhỏ bằng dải nút trên trang xem trước. Phóng to thì app **dựng lại ảnh ở độ
phân giải cao hơn**, không kéo giãn bản thưa — nên zoom vào vẫn sắc.`,
  lk: ['m2-mo', 'm2-taopdf', 'm1-xemtruoc-tieude']
},
{
  id: 'm2-mo', mh: '2',
  t: 'Trang xem trước trông mờ',
  k: 'preview mo · xem truoc mo · nhoe · khong net · anh mo tren preview',
  a: `Thử hai việc:

1. **Phóng to trang xem trước** bằng nút **+**. App dựng lại ảnh ở độ phân giải cao hơn cho
   đúng mức phóng, nên zoom vào là sắc lại.
2. Mở **👁 Xem lớn** trên thẻ ảnh gốc ở mục 1 để biết **ảnh gốc** có nét hay không.

Nếu ảnh gốc đã mờ thì bản in cũng mờ — xem [[s-anhmo]]. File PDF xuất ra ở **300 DPI**, nét
gấp đôi màn hình, nên bản in thường **rõ hơn** trang xem trước.`,
  lk: ['m2-preview', 's-anhmo', 'm2-3nut']
},
{
  id: 'm2-taopdf', mh: '2',
  t: 'Tạo file PDF',
  k: 'tao pdf · xuat pdf · ghep anh thanh pdf · nut tao file · xuat ban anh',
  a: `Ở cột phải mục 2, thẻ **⚡ Xuất PDF** (đầu thẻ nền vàng — đây là việc chính của màn hình):

1. Bấm **Tạo file PDF**. App chạy một vạch tiến trình; ảnh nhiều thì mất vài chục giây.
2. Xong thì hiện ba nút tải — xem [[m2-3nut]].

File được dựng ở **300 DPI**, đúng chuẩn in. Mỗi lần đổi ảnh, chú thích hay bố cục thì phải
**bấm Tạo lại**, vì file đã dựng không tự cập nhật.`,
  lk: ['m2-3nut', 'm2-nen', 'm2-tenfile']
},
{
  id: 'm2-3nut', mh: '2',
  t: 'Ba nút tải: file gốc · bản nén · ảnh JPG',
  k: '3 nut tai · file goc · ban nen · anh jpg · tai ve cai nao · khac nhau the nao · zip',
  a: `- **⬇ Tải file gốc** — PDF **300 DPI**, chất lượng in. Đây là bản để **nạp vào hệ thống và
  in ra giấy**.
- **⬇ Tải bản nén** — cùng nội dung, dung lượng nhỏ hơn nhiều, để **gửi Zalo / email**. Bốn
  mức nén chọn được — xem [[m2-nen]].
- **⬇ Tải ảnh JPG** — mỗi trang một ảnh \`.jpg\`. Một trang thì tải thẳng; nhiều trang thì app
  đóng thành một file \`.zip\`. Ảnh được dựng **từ chính file PDF** nên khớp 100% bản in.

Khi nào dùng JPG: dán vào Word, gửi tin nhắn, hoặc nơi không nhận file PDF.`,
  lk: ['m2-nen', 'm2-taopdf', 'm2-10mb']
},
{
  id: 'm2-nen', mh: '2',
  t: 'Bốn mức nén PDF ở mục 2',
  k: 'muc nen · 4 muc · nen vua · nen trung binh · nen manh · tu dong duoi 10mb · chon muc nen',
  a: `Droplist cạnh nút **⬇ Tải bản nén**:

| Mức | Dùng khi |
|---|---|
| **Vừa** | gửi email, vẫn in được tạm — nét nhất trong các mức nén |
| **Trung bình** | gửi Zalo, xem trên màn hình |
| **Mạnh** | file rất nhiều ảnh, chỉ cần nhìn thấy |
| **Tự động (dưới 10MB)** | app tự hạ dần cho tới khi file **≤ 10MB** |

Ba mức cố định **có thể vẫn cho file trên 10MB** nếu hồ sơ nhiều ảnh — app nói rõ dung lượng
chứ không nén tiếp, vì bạn đã tự chọn chất lượng. Cần chắc chắn dưới 10MB thì chọn
**Tự động**.

Mỗi mức được nhớ riêng, nên đổi qua đổi lại không phải dựng lại từ đầu.`,
  lk: ['m2-10mb', 'm2-3nut', 'm3-nen']
},
{
  id: 'm2-10mb', mh: '2',
  t: 'File PDF quá nặng, không gửi được',
  k: 'file qua nang · qua 10mb · gui khong duoc · giam dung luong pdf · file to · email tu choi',
  a: `Theo thứ tự nên thử:

1. **⬇ Tải bản nén** với mức **Tự động (dưới 10MB)** — app tự hạ cho tới khi đạt.
2. **Giảm số ảnh**: bỏ ảnh trùng, ảnh mờ. Đây là cách hiệu quả nhất.
3. **Tăng số ảnh trên mỗi trang** (6 → 9) — ít trang hơn thì file nhẹ hơn.
4. Hồ sơ rất lớn thì **tách làm hai file**: một file ảnh thiệt hại, một file giấy tờ.
5. Đã có file PDF rồi thì dùng **🗜 Nén PDF** ở mục 3 — nó nén được cả những file PDF không
   do app này tạo ra. {{di:3|Mở mục 3 · Công cụ file}}`,
  lk: ['m2-nen', 'm3-nen', 'm1-bocuc']
},
{
  id: 'm2-tenfile', mh: '2',
  t: 'File PDF xuất ra tên là gì?',
  k: 'ten file pdf · ten file xuat ra · dat ten file · file luu ten gi',
  a: `App tự đặt tên theo kiểu bản ảnh, **không dấu** cho dễ gửi email và nạp hệ thống:

| Kiểu | Tên file |
|---|---|
| Chi tiết thiệt hại | \`Anh GD chi tiet xe {BKS}.pdf\` |
| Hiện trường | \`Anh GD hien truong xe {BKS}.pdf\` |
| Giấy tờ xe | \`Anh GD giay to xe {BKS}.pdf\` |

Bản nén thêm hậu tố \`_nen-{mức}\`. Biên bản giám định là file riêng:
\`Bien ban giam dinh xe {BKS}.pdf\`.

Biển số giữ **đúng như bạn gõ**, chỉ thay những ký tự Windows không cho phép bằng khoảng
trắng. Không có biển số thì app lấy mã hồ sơ; không có cả hai thì \`Ban anh\`.`,
  lk: ['m2-3nut', 'bb-tai']
},
{
  id: 'm2-tomtat', mh: '2',
  t: 'Khối Tóm tắt ở mục 2',
  k: 'tom tat · khoi tom tat · soat lai thong tin · kiem tra truoc khi xuat',
  a: `Thẻ **📋 Tóm tắt** ở cột phải liệt kê lại mọi thứ sẽ in, để bạn soát một lượt trước khi
tạo file: kiểu bản ảnh, biển số, ngày, ga-ra, giám định viên, phòng, bố cục, số hạng mục,
số ảnh.

Những dòng **không bắt buộc** mà bạn để trống thì **không in ra** trong tóm tắt — mã hồ sơ,
ba dòng thông tin tổn thất. Dòng *Chú thích* chỉ hiện khi bạn đổi khác mức *Tự động*; dòng
*Biên bản giám định* chỉ hiện khi bạn đã bật biên bản.`,
  lk: ['m2-taopdf', 'm1-thongtin']
},
{
  id: 'm2-hoso-luu', mh: '2',
  t: 'Lưu hồ sơ vào máy để mở lại sau',
  k: 'luu ho so · luu vao may · ho so da luu · mo lai sau · giu lai ho so',
  a: `Thẻ **💾 Hồ sơ lưu trên máy** ở cột phải mục 2. Bấm **Lưu vào máy** là app ghi lại
**toàn bộ thông tin + ảnh** vào bộ nhớ trình duyệt.

Hồ sơ lưu kèm: chú thích riêng từng ảnh, góc xoay, phương án Thay thế/Sửa chữa, loại xe,
số điện thoại GĐV và cả biên bản đã ký.

> **Không tải lên internet.** Dữ liệu chỉ nằm trên máy này, trong chính trình duyệt này.
> Xóa dữ liệu trình duyệt thì mất, nên hồ sơ cần giữ lâu vẫn phải tải file PDF về.

Mở lại: nút **🗂️** ở thanh tiêu đề — xem [[m2-hoso-mo]].`,
  lk: ['m2-hoso-mo', 'm1-nhap', 's-hetcho']
},
{
  id: 'm2-hoso-mo', mh: '2',
  t: 'Mở lại, tìm và xóa hồ sơ đã lưu',
  k: 'mo lai ho so · tim ho so · xoa ho so · danh sach ho so · tim theo bien so · nut tu ho so',
  a: `Bấm **🗂️** ở thanh tiêu đề. Hộp hiện danh sách hồ sơ đã lưu, mới nhất lên đầu.

- **Ô tìm kiếm** — tìm theo mã hồ sơ, biển số, tên ga-ra hoặc tên giám định viên.
- **Mở** — nạp lại toàn bộ thông tin và ảnh vào màn hình; **thêm bớt ảnh tiếp được** như
  bình thường.
- **🗑 Xóa** — bỏ hồ sơ khỏi máy.

> Mở một hồ sơ sẽ **thay toàn bộ** màn hình đang làm. Hãy lưu hoặc tải file của hồ sơ đang
> làm trước khi mở hồ sơ khác.`,
  lk: ['m2-hoso-luu', 'm2-hosokhac']
},
{
  id: 'm2-hosokhac', mh: '2',
  t: 'Làm hồ sơ khác / xóa sạch màn hình',
  k: 'ho so khac · lam moi · tao ban moi · xoa sach · bat dau ho so moi · lam lai tu dau',
  a: `Hai nút, cùng một việc:

- **🔄 Tạo bản mới** ở thanh tiêu đề — bấm được từ mọi màn hình, app hỏi lại một lần.
- **🔄 Làm hồ sơ khác →** ở đáy thẻ Xuất PDF sau khi tải xong. Nút này **chỉ sáng lên**
  (khung vàng kèm dòng nhắc lưu hồ sơ) khi bạn **thật sự đã tải được một file** — mời xóa
  sạch màn hình trước khi file về máy là mời mất việc.

Cả hai đều xóa ảnh, thông tin và bản nháp trên màn hình. **Hồ sơ đã lưu trong máy vẫn còn**,
và tên giám định viên, phòng, số điện thoại vẫn được nhớ.`,
  lk: ['m2-hoso-luu', 'm1-nhap']
},
{
  id: 'm2-thieu', mh: '2',
  t: 'Ở mục 2 app báo thiếu dữ liệu',
  k: 'bao thieu du lieu · thieu thong tin o buoc 2 · quay lai man hinh 1 · loi do o buoc 2',
  a: `App in dòng đỏ ngay trên thẻ Xuất PDF, nói rõ **ô nào** còn trống, kèm nút
**← Quay lại màn hình 1 để nhập**. Bấm nút đó là app về mục 1, **cuộn tới đúng ô** và đặt
con trỏ vào.

Hay gặp nhất là ba ô bắt buộc: Biển kiểm soát, Tên ga-ra, Giám định viên — xem [[m1-batbuoc]].`,
  lk: ['m1-batbuoc', 'm2-taopdf']
},

/* ──────────────────── 2 · BIÊN BẢN GIÁM ĐỊNH ──────────────────── */
{
  id: 'bb-batdau', mh: '2',
  t: 'Biên bản giám định — bật lên và lập thế nào?',
  k: 'bien ban giam dinh · bat bien ban · cong tac bien ban · lap bien ban · mau bm.pti · bbgd',
  a: `Biên bản là **một file PDF riêng**, không nằm trong bản ảnh, dựng theo mẫu
\`BM.PTI.CG.02.08a\`.

**Bật:** ở mục 1, khung ⑤ *(khung vàng)* — gạt công tắc **Lập biên bản giám định**. Khung này
chỉ hiện khi kiểu bản ảnh là **chi tiết thiệt hại**.

Bật rồi thì có thêm:
- Bốn ô ở khung ⑤: **Tên chủ xe/Lái xe · Loại xe · Ngày tổn thất · Điện thoại GĐV**.
- **Dải nút Thay thế / Sửa chữa / Không** dưới mỗi ảnh — nguồn của bảng hạng mục.
- Thẻ **Biên bản giám định** ở mục 2, có bảng hạng mục, xem trước và hai ô chữ ký.

Tắt công tắc thì tất cả những thứ đó ẩn đi, và app **không in lại** thông tin tổn thất vào
khối tóm tắt.`,
  lk: ['bb-dulieu', 'bb-bang', 'bb-ky']
},
{
  id: 'bb-dulieu', mh: '2',
  t: 'Biên bản lấy dữ liệu từ những ô nào?',
  k: 'bien ban lay du lieu · o nao in len bien ban · muc I thong tin co ban · dien thong tin bien ban',
  a: `**Mục I · Thông tin cơ bản** lấy từ 7 ô:

| Dòng in ra | Ô nhập | Ở khung |
|---|---|---|
| Tên chủ xe/Lái xe | Tên chủ xe/Lái xe | ⑤ |
| Biển số | Biển kiểm soát | ② |
| Loại xe | Loại xe | ⑤ |
| Ngày tai nạn | Ngày tổn thất | ⑤ |
| Ngày giám định | Ngày giám định | ② |
| Tên GĐV | Giám định viên | ③ |
| Điện thoại GĐV | Điện thoại GĐV | ⑤ |

**Không in lên biên bản:** tên ga-ra, Số HSBT, Phòng/Khu vực — mẫu giấy không có chỗ cho
chúng.

> **Ô bỏ trống thì in một dòng chấm** để điền tay, nên biên bản trắng vẫn in ra ký giấy được.`,
  lk: ['bb-batdau', 'bb-kygiay', 'm1-sdt']
},
{
  id: 'bb-bang', mh: '2',
  t: 'Bảng hạng mục trong biên bản lấy ở đâu ra?',
  k: 'bang hang muc · 4 cot · chi tiet thiet hai · nhap tay bang · bang bien ban · stt phuong an',
  a: `Bảng **tự dẫn xuất từ ảnh**, không nhập tay. App duyệt ảnh **theo đúng thứ tự** và lấy
những ảnh bạn đã bấm **Thay thế** hoặc **Sửa chữa**; ảnh để **Không** bị bỏ qua.

Bảng có **4 cột**: \`STT · CHI TIẾT THIỆT HẠI · PHƯƠNG ÁN · THU HỒI\`.

- Tên dòng = **tên hạng mục** (đã bỏ chữ số và dấu câu).
- Nhiều ảnh cùng hạng mục + cùng phương án **gộp thành một dòng**.
- Chưa bấm phương án cho ảnh nào thì biên bản in **10 dòng trống** để điền tay.

> Hai hạng mục chỉ khác nhau ở con số (\`Hạng mục 1\` / \`Hạng mục 2\`) sẽ **gộp thành một
> dòng**, vì tên hạng mục bỏ hết chữ số — đúng như chú thích ảnh, không phải lỗi.`,
  lk: ['m1-phuongan', 'bb-thuhoi', 'bb-lailai']
},
{
  id: 'bb-thuhoi', mh: '2',
  t: 'Cột Thu hồi trong bảng hạng mục',
  k: 'thu hoi · cot thu hoi · vat tu thu hoi · co khong · sua cot thu hoi',
  a: `Đây là **thứ duy nhất** bạn còn chỉnh được trong bảng — mọi cột khác đều dẫn xuất từ ảnh.

Mặc định theo phương án: **Thay thế → Có** · **Sửa chữa → Không**.

Bấm thẳng vào ô trong bảng ở mục 2 để đổi. Chọn **—** (để trống) cũng là một lựa chọn thật,
app ghi nhớ và **không** tự điền lại giá trị mặc định.

Muốn lấy lại toàn bộ mặc định thì bấm **🔄 Lấy lại từ ảnh** — xem [[bb-lailai]].`,
  lk: ['bb-bang', 'bb-lailai', 'm1-phuongan']
},
{
  id: 'bb-lailai', mh: '2',
  t: 'Nút 🔄 Lấy lại từ ảnh trong thẻ biên bản',
  k: 'lay lai tu anh · lam lai bang · reset bang hang muc · bang khong khop anh',
  a: `Nó **dựng lại bảng hạng mục từ ảnh** và **đặt lại cột Thu hồi về mặc định**.

Bình thường bạn không cần bấm: bảng tự cập nhật mỗi khi bạn đổi phương án của một ảnh, mỗi
khi vào mục 2, và mỗi lần xuất file.

Bấm nó khi:
- Bạn đã sửa cột Thu hồi lung tung và muốn về mặc định.
- Mở một hồ sơ lưu từ bản app cũ (cột Thu hồi còn trống).`,
  lk: ['bb-bang', 'bb-thuhoi']
},
{
  id: 'bb-xemtruoc', mh: '2',
  t: 'Xem trước biên bản trước khi tải',
  k: 'xem truoc bien ban · preview bien ban · xem bien ban · dung file that khong',
  a: `Thẻ biên bản ở mục 2 có khối xem trước. **Bản xem trước chính là file sẽ tải về** — app
dựng file PDF thật rồi vẽ lại lên màn hình.

Lần đầu phải **bấm nút** để xem (cần mạng để tải thư viện đọc PDF). Sau đó mọi thay đổi
**tự dựng lại** sau khoảng một giây.`,
  lk: ['bb-tai', 'bb-bang', 'bb-ky']
},
{
  id: 'bb-ky', mh: '2',
  t: 'Ký tay lên biên bản',
  k: 'ky tay · chu ky · ky dien tu · bang ve chu ky · ky tren man hinh · xoa chu ky',
  a: `Dưới thẻ biên bản có **hai ô chữ ký**: bên khách và bên giám định viên. Mỗi ô có nút **Ký**.

Trong bảng ký:
- Vẽ bằng **chuột, ngón tay hoặc bút cảm ứng** — dùng được trên cả máy tính và điện thoại.
- Nút **Xóa** để vẽ lại, nút **Xong** chỉ bật khi đã có nét.
- **Esc** đóng bảng.

Chữ ký được lưu dạng **ảnh nền trong suốt** và được **cắt sát nét mực**, nên nó lấp đầy ô
trên biên bản chứ không thành một chấm nhỏ giữa khoảng trắng.

**Tên người ký chỉ được in sẵn khi bên đó đã ký điện tử.** Mẫu ghi *(Ký và ghi rõ họ tên)* —
ký giấy thì người ký tự viết tên.

Không có ô tích "Tôi đã đọc và đồng ý" nào — nút **Ký** của cả hai bên luôn bấm được.`,
  lk: ['bb-kygiay', 'bb-tai', 'm4-ky']
},
{
  id: 'bb-kygiay', mh: '2',
  t: 'In biên bản ra giấy rồi ký bằng bút',
  k: 'ky giay · in ra ky · khong ky dien tu · in bien ban trang · dien tay',
  a: `Được, và app làm sẵn cho việc đó: **ô nào bỏ trống thì in một dòng chấm** để điền tay.
Nên bạn tải biên bản ra, in, rồi điền và ký bằng bút như biên bản giấy thường.

Nếu chưa bấm phương án cho ảnh nào thì bảng hạng mục in **10 dòng trống** — vừa đủ để viết tay.

Hai ô chữ ký để trống thì chỉ có dòng *(Ký và ghi rõ họ tên)*, đúng mẫu giấy.`,
  lk: ['bb-ky', 'bb-dulieu', 'bb-tai']
},
{
  id: 'bb-tai', mh: '2',
  t: 'Tải biên bản, tên file và mã kiểm tra',
  k: 'tai bien ban · ten file bien ban · ma kiem tra · sha · dong chu nho duoi nut tai',
  a: `Nút tải nằm trong thẻ biên bản. Tên file: \`Bien ban giam dinh xe {BKS}.pdf\`.

Biên bản là **file riêng**, không nằm trong file bản ảnh — bạn tải hai file.

Dòng chữ nhỏ dưới nút tải là **mã kiểm tra** của chính file đó (dùng để đối chiếu hai bản
có giống nhau không). Mã này **không in lên biên bản**. Mở trang bằng \`http\` trong mạng nội
bộ thì không có mã; mọi thứ còn lại vẫn chạy.

Biên bản tự **chảy sang nhiều trang** nếu bảng hạng mục dài, và đầu bảng được vẽ lại ở trang
sau.`,
  lk: ['bb-xemtruoc', 'm2-tenfile', 'bb-ky']
},

/* ─────────────────────────── 3 · CÔNG CỤ FILE ─────────────────────────── */
{
  id: 'm3-lagi', mh: '3',
  t: 'Mục 3 · Công cụ file làm được gì?',
  k: 'cong cu file · muc 3 · 11 cong cu · lam gi voi pdf · bo cong cu',
  a: `Mười một công cụ, chia hai nhóm, **độc lập hoàn toàn** với bản ảnh đang làm — vào tự do,
không cần nhập gì trước.

**Với PDF:** 🔗 Nối · ✂️ Tách · 🗂 Sắp xếp & xoá trang · 🗜 Nén · #️⃣ Đánh số trang ·
💧 Đóng dấu chữ

**Đổi định dạng:** 🖼 PDF → JPG/PNG · 📄 JPG/PNG → PDF · 🔄 Đổi định dạng / nén ảnh ·
📝 Word → PDF · 📊 Excel → PDF

{{di:3|Mở mục 3 · Công cụ file}}`,
  lk: ['m3-dung', 'm3-noi', 'm3-word']
},
{
  id: 'm3-dung', mh: '3',
  t: 'Cách dùng một công cụ file',
  k: 'cach dung cong cu · nap file vao cong cu · chay cong cu · tai ket qua · quay lai luoi',
  a: `Luôn ba bước:

1. Bấm **ô công cụ** trên lưới.
2. **Kéo thả file** vào khung, hoặc bấm chọn file. App chỉ nhận đúng loại file công cụ đó cần
   và **nói rõ** nếu bạn đưa sai loại.
3. Bấm nút **chạy** ở dưới. Kết quả hiện trong **khối nền xanh lá**, mỗi file một nút tải.

Trong danh sách file có nút **▲ ▼** để đổi thứ tự và **🗑** để bỏ một file.

Nút **← Quay lại** đưa bạn về lưới công cụ. Từ mục 3 bấm Quay lại lần nữa thì về **mục 1**.

Giới hạn một lượt: **80 file / 120MB**.`,
  lk: ['m3-tuychon', 'm3-loi', 'm3-lagi']
},
{
  id: 'm3-tuychon', mh: '3',
  t: 'Khối ⚙ Tùy chọn đóng sẵn — bật lên thế nào?',
  k: 'tuy chon · khoi gap gon · cong tac tuy chon · mo tuy chon · n o da doi · an ma van co tac dung',
  a: `Phần lớn hồ sơ chạy đúng với giá trị mặc định, nên khối **⚙ Tùy chọn** **đóng sẵn**. Gạt
công tắc ở đầu khối để mở; app **nhớ** cho lần sau.

> **Ẩn chỉ là ẩn** — các ô trong khối **vẫn giữ giá trị và vẫn có tác dụng**. Vì vậy thẻ chú
> trên đầu khối nói rõ *"n ô đã đổi · vẫn có tác dụng"* bằng chữ vàng, kẻo đóng khối lại rồi
> không hiểu vì sao file ra khác thường.

Hai công cụ **không có công tắc** vì tùy chọn chính là nội dung công việc: **✂️ Tách PDF**
(phải nhập khoảng trang) và **🗂 Sắp xếp & xoá trang** (lưới trang chính là màn hình làm việc).

Cùng một cơ chế này còn dùng ở mục 4 (bộ lọc, khổ trang, ngôn ngữ OCR) và mục 5 (thẻ Nén).`,
  lk: ['m3-dung', 'm3-tach', 'm3-trang']
},
{
  id: 'm3-noi', mh: '3',
  t: '🔗 Nối nhiều file PDF thành một',
  k: 'noi pdf · gop pdf · ghep file pdf · merge · ghep nhieu pdf · noi anh vao pdf',
  a: `Nhận **từ 2 file** trở lên, và nhận cả **ảnh JPG/PNG** — ảnh được đưa thành một trang.

Thứ tự nối đi theo **thứ tự trong danh sách**; dùng **▲ ▼** để sắp lại.

> File PDF nào bị hỏng hoặc có mật khẩu thì app **bỏ qua và nêu tên** file đó, chứ không làm
> hỏng cả lượt.`,
  lk: ['m3-tach', 'm3-dung', 'm3-img2pdf']
},
{
  id: 'm3-tach', mh: '3',
  t: '✂️ Tách một file PDF thành nhiều file',
  k: 'tach pdf · chia pdf · cat trang pdf · split · lay vai trang · moi trang mot file',
  a: `Nhận **một** file PDF. Ba cách tách:

- **Theo khoảng trang** — gõ như \`1-3, 5, 8-10\`; mỗi khoảng ra một file.
- **Cứ n trang một file** — ví dụ cứ 2 trang một file.
- **Mỗi trang một file**.

Tối đa 200 file một lượt. Nhiều file thì app đóng thành một \`.zip\`.

Khối tùy chọn của công cụ này **luôn mở**, vì khoảng trang chính là nội dung công việc.`,
  lk: ['m3-noi', 'm3-trang', 'm3-tuychon']
},
{
  id: 'm3-trang', mh: '3',
  t: '🗂 Sắp xếp và xoá trang trong PDF',
  k: 'sap xep trang · xoa trang pdf · doi thu tu trang · xoay trang pdf · luoi trang',
  a: `Nhận **một** file PDF, tối đa **150 trang**. App hiện **lưới ảnh nhỏ** của từng trang;
trên mỗi trang có nút để **xoay**, **xoá** và **đổi chỗ**.

Trang đã xoá chỉ bị đánh dấu, bấm lại là lấy về — chỉ khi bấm chạy thì file mới mới được dựng.

Đây là công cụ dùng để **bỏ trang trắng**, **xoay lại trang bị ngược** và **đảo thứ tự** trước
khi gửi hồ sơ.`,
  lk: ['m3-tach', 'm3-so', 'm3-dung']
},
{
  id: 'm3-nen', mh: '3',
  t: '🗜 Nén một file PDF có sẵn',
  k: 'nen pdf · giam dung luong pdf · lam nhe pdf · 3 muc nen · pdf qua nang',
  a: `Nhận file PDF bất kỳ — kể cả file **không do app này tạo ra**. Ba mức nén chọn bằng dải nút.

> ⚠️ **Nén PDF ở đây làm mất lớp chữ.** Mỗi trang được dựng lại thành một ảnh, nên sau khi
> nén thì **không copy được chữ và không tìm được chữ** trong file nữa. Cần giữ lớp chữ thì
> đừng nén, hoặc nén bản sao.

Bản ảnh do app này tạo thì nên nén ngay ở mục 2 — xem [[m2-nen]].`,
  lk: ['m2-nen', 'm2-10mb', 'm3-dung']
},
{
  id: 'm3-so', mh: '3',
  t: '#️⃣ Đánh số trang cho PDF',
  k: 'danh so trang · so trang pdf · chen so trang · dang chu so trang',
  a: `Chọn **vị trí** (trên/dưới, trái/giữa/phải), **cỡ chữ** và **dạng chữ**.

Dạng chữ dùng hai dấu:
- \`{n}\` — số trang hiện tại
- \`{t}\` — tổng số trang

Ví dụ \`Trang {n}/{t}\` → *Trang 3/12*.

> Phải viết \`{n}\`, không viết \`n\` trơn — nếu không thì chữ \`n\` trong từ "Trang" cũng bị
> thay.

App tự xử lý **trang bị xoay** (\`/Rotate 90\`) nên số trang không bao giờ nằm sai cạnh.`,
  lk: ['m3-dau', 'm3-trang']
},
{
  id: 'm3-dau', mh: '3',
  t: '💧 Đóng dấu chữ lên PDF',
  k: 'dong dau chu · watermark · chu mo tren trang · ban sao · dau chim',
  a: `Gõ câu chữ (ví dụ \`BẢN SAO\`, \`PTI SOS\`), chọn **cỡ**, **độ mờ**, **góc nghiêng** và
một trong hai cách rải:

- **Một dấu giữa trang** — app tự co cỡ chữ cho vừa đường chéo trang.
- **Rải 3×3** — chín dấu khắp trang, khó bỏ hơn.

Dấu được vẽ **trên** nội dung trang.`,
  lk: ['m3-so', 'm3-nen', 'm4-ky']
},
{
  id: 'm3-pdf2img', mh: '3',
  t: '🖼 Đổi PDF thành ảnh JPG hoặc PNG',
  k: 'pdf thanh anh · pdf sang jpg · xuat trang pdf ra anh · chuyen pdf ra hinh',
  a: `Mỗi trang PDF thành một ảnh. Chọn **JPG** (nhẹ) hoặc **PNG** (không mất dữ liệu), và chọn
**độ nét**.

Tối đa **300 ảnh** một lượt. Nhiều ảnh thì app đóng thành một \`.zip\`.

Dùng khi cần dán trang PDF vào Word, gửi tin nhắn, hoặc nơi không nhận file PDF.`,
  lk: ['m3-img2pdf', 'm2-3nut', 'm3-doianh']
},
{
  id: 'm3-img2pdf', mh: '3',
  t: '📄 Ghép ảnh JPG/PNG thành một file PDF',
  k: 'anh thanh pdf · jpg sang pdf · ghep anh ra pdf · gop hinh thanh pdf',
  a: `Nhận nhiều ảnh, ra **một** file PDF — mỗi ảnh một trang. Chọn khổ trang:

- **Tự động** — trang vừa đúng khổ từng ảnh.
- **A4 dọc** / **A4 ngang** — ảnh được thu vừa trang, canh giữa.
- **Vừa khít ảnh** — không chừa lề.

Thứ tự trang theo danh sách file; dùng **▲ ▼** để sắp lại.

> Muốn ảnh **có dải tiêu đề, chú thích và logo PTI** thì đừng dùng công cụ này — dùng mục 1
> để lập bản ảnh giám định.`,
  lk: ['m3-pdf2img', 'm3-noi', 'tq-lagi']
},
{
  id: 'm3-doianh', mh: '3',
  t: '🔄 Đổi định dạng và nén ảnh',
  k: 'doi dinh dang anh · nen anh · jpg sang png · thu nho anh · giam dung luong anh',
  a: `Đổi **JPG ⇄ PNG**, hạ **chất lượng** để file nhẹ hơn, và **thu nhỏ kích thước** ảnh.

Dùng khi ảnh chụp bằng điện thoại quá nặng để gửi, hoặc khi cần ảnh PNG nền trắng từ ảnh JPG.`,
  lk: ['m3-pdf2img', 'm1-camera']
},
{
  id: 'm3-word', mh: '3',
  t: '📝 Đổi file Word (.docx) thành PDF',
  k: 'word sang pdf · docx sang pdf · chuyen word ra pdf · in word thanh pdf · han che word',
  a: `Nhận file **\`.docx\`** và dựng lại thành PDF ngay trong trình duyệt. Giữ được: khổ giấy
và lề, cỡ chữ, chữ đậm, gạch chân, căn lề, danh sách đánh số và gạch đầu dòng, bảng, ảnh nhúng.

**Những thứ KHÔNG dựng lại được** (đã nói rõ ở ngay trong công cụ, không phải lỗi):
- Chữ **nghiêng** in ra chữ đứng.
- **Đầu trang / chân trang**, khung chữ, nhiều cột, tab tự đặt.
- Chỗ **ngắt trang** do Word tự tính — nên số trang có thể lệch so với bản mở bằng Word.

> Cần in **đúng từng milimet** thì mở bằng Word rồi *Lưu thành PDF* — đó vẫn là cách chính
> xác nhất. Công cụ này để dùng khi máy **không có Word**.

Cần trình duyệt mới: Chrome/Edge 80+, Safari 16.4+, Firefox 113+.`,
  lk: ['m3-excel', 'm3-dung', 'tq-trinhduyet']
},
{
  id: 'm3-excel', mh: '3',
  t: '📊 Đổi file Excel (.xlsx) thành PDF',
  k: 'excel sang pdf · xlsx sang pdf · in bang tinh ra pdf · han che excel · bang rong qua trang',
  a: `Nhận file **\`.xlsx\`**. Giữ được: bề ngang cột, chữ và số, ngày tháng (đổi về
\`DD/MM/YYYY\`), bảng nhiều sheet.

**Bảng rộng hơn trang** thì app **chia thành khối cột** và in tiếp ở các trang sau.

**Những thứ KHÔNG giữ** (cố ý, không phải lỗi): màu nền, viền riêng từng ô, biểu đồ, ảnh, và
ô gộp — chữ dài chỉ **tràn sang các ô rỗng bên phải** như Excel vẫn làm.

Tối đa **3000 hàng** mỗi sheet; cắt bớt thì app nói rõ ở khối kết quả.`,
  lk: ['m3-word', 'm3-dung']
},
{
  id: 'm3-loi', mh: '3',
  t: 'Công cụ file báo lỗi hoặc không chạy',
  k: 'cong cu loi · khong chay · bao do o muc 3 · file khong nhan · qua gioi han',
  a: `Mọi lỗi đều hiện thành **dòng đỏ ngay trong công cụ**, không im lặng. Hay gặp:

- **Sai loại file** — mỗi công cụ chỉ nhận đúng đuôi của nó; app nói rõ cần đuôi gì.
- **Quá giới hạn** — tối đa 80 file / 120MB một lượt; PDF sắp xếp trang tối đa 150 trang;
  PDF → ảnh tối đa 300 ảnh.
- **File PDF có mật khẩu hoặc hỏng** — công cụ Nối sẽ bỏ qua và nêu tên; các công cụ khác báo
  lỗi.
- **Word/Excel → PDF không chạy** — trình duyệt quá cũ, xem [[m3-word]].
- **Máy hết RAM** với file rất lớn — chia nhỏ ra làm từng đợt.`,
  lk: ['m3-dung', 'm3-word', 's-cham']
},

/* ─────────────────────────── 4 · QUÉT TÀI LIỆU ─────────────────────────── */
{
  id: 'm4-lagi', mh: '4',
  t: 'Mục 4 · Quét tài liệu làm được gì?',
  k: 'quet tai lieu · muc 4 · may quet · camscanner · scan giay to · quet giay',
  a: `Biến **ảnh chụp giấy tờ** thành bản quét sạch như máy quét văn phòng, chạy hoàn toàn
trong trình duyệt:

- **Cắt viền** và **chỉnh thẳng** trang bị chụp xiên.
- **Làm rõ chữ** — bỏ bóng tay, bỏ vệt sáng đèn, nền ra trắng (6 bộ lọc).
- **Ký · ghi chú · đóng dấu** lên trang.
- **Xuất PDF hoặc JPG**, **chia sẻ** thẳng sang Zalo / email.
- **Đọc chữ (OCR)** thành \`.txt\`, \`.docx\` hoặc **PDF tìm kiếm được**.

Mục này **độc lập** với bản ảnh đang làm.

{{di:4|Mở mục 4 · Quét tài liệu}}`,
  lk: ['m4-nap', 'm4-cat', 'm4-ocr']
},
{
  id: 'm4-nap', mh: '4',
  t: 'Nạp trang vào máy quét',
  k: 'nap trang · chup giay · chon anh giay to · nap pdf vao quet · them trang',
  a: `Ba đường:

- **📷 Chụp** — mở camera, chụp từng trang. Trên điện thoại nên bấm **📱 Camera máy** cho nét.
- **Chọn ảnh** từ máy — nhiều ảnh một lượt.
- **Nạp file PDF** — mỗi trang PDF thành một trang quét.

Trang nạp vào được xử lý **lần lượt từng trang**, không song song — một trang A4 độ nét cao đã
chiếm hơn 20MB bộ nhớ.

**Trang mới luôn giữ trọn ảnh gốc**, app **không tự cắt mép** — xem [[m4-khongtudo]].

Lúc chưa có trang nào, màn hình hiện 6 ô giới thiệu việc làm được; nạp trang vào thì các thẻ
làm việc mới hiện ra.`,
  lk: ['m4-cat', 'm4-khongtudo', 'm1-cameramay']
},
{
  id: 'm4-cat', mh: '4',
  t: 'Cắt viền và bẻ thẳng một trang',
  k: 'cat vien · be thang · chinh thang · 4 goc · keo goc · nut cat · crop · trang bi xien',
  a: `Bấm nút **✂️** dưới ảnh nhỏ của trang (hoặc nút cắt trong khung xem to).

Trong màn hình cắt:
- **Kéo 4 góc** vào đúng 4 góc tờ giấy. Có **kính lúp** phóng to chỗ đang kéo.
- **🔍 Tự nhận diện** — app tự tìm mép giấy cho trang này.
- **⬛ Cả ảnh** — lấy lại trọn ảnh gốc.
- Nút xoay nếu trang bị ngược.
- **Esc** đóng.

Xong thì app **chỉnh thẳng phối cảnh**: trang chụp xiên thành hình chữ nhật vuông vắn, không
phải chỉ cắt. Vừa cắt viền vừa bẻ thẳng bằng **cùng một phép đo**, nên không có bước "dò góc
nghiêng" riêng.`,
  lk: ['m4-dolai', 'm4-khongtudo', 'm4-loc']
},
{
  id: 'm4-dolai', mh: '4',
  t: 'Nút 🔍 Tự tìm mép giấy & cắt viền',
  k: 'tu tim mep giay · tu dong cat vien · nut kinh lup · do lai mep · cat tat ca cac trang',
  a: `Nút này ở thanh công cụ của thẻ *Các trang* — nó chạy **một lượt dò mép giấy cho mọi trang**.

App dò bằng cách tìm các đường thẳng dài trong ảnh, rồi mỗi cạnh lấy **đường ngoài cùng trong
số những đường đủ mạnh** — vì mép giấy thường *mờ hơn* đường kẻ bảng bên trong, nhưng luôn
*nằm ngoài hơn*.

Mỗi cạnh tìm được còn phải qua **phép thử "đây có phải mép giấy không"**: bên trong phải sáng
như giấy, bên ngoài phải tối hơn rõ rệt. Cạnh nào **trượt** thì app **lấy mép khung ảnh** cho
cạnh đó, chứ **không dò tiếp vào trong** — thà để thừa một viền còn hơn cắt mất chữ.

> **Trang đến từ file PDF thì app không bao giờ dò**, dù bạn có bấm nút. Trang PDF vốn đã là
> một tờ giấy đầy đủ, không có mép nào để tìm — mọi đường bắt được đều là đường kẻ *bên trong*
> tài liệu.`,
  lk: ['m4-khongtudo', 'm4-cat']
},
{
  id: 'm4-khongtudo', mh: '4',
  t: 'Vì sao app không tự cắt viền sẵn khi nạp trang?',
  k: 'khong tu cat · vi sao khong tu dong · trang giu tron anh · cat mat chu · cat thieu',
  a: `**Cố ý.** Dò tự động hay cắt **thiếu**: mép giấy nhạt hơn đường kẻ bên trong, giấy sáng
màu trên mặt bàn sáng, bóng đổ ở góc, hoặc ảnh **đã là bản scan** phủ kín khung hình.

Mất một góc giấy thì **không lấy lại được**; còn giữ cả ảnh thì chỉ thừa một viền — và bạn
**nhìn thấy đủ ảnh gốc** trước khi cắt.

Nên trang mới nạp vào **giữ trọn ảnh**, và việc dò chỉ chạy khi bạn xin: nút **🔍 Tự tìm mép
giấy** cho cả loạt, hoặc **🔍 Tự nhận diện** trong màn hình cắt cho một trang.

Xoay một trang cũng đưa nó **về trọn ảnh** trên khung mới.`,
  lk: ['m4-dolai', 'm4-cat', 'm4-xoay']
},
{
  id: 'm4-loc', mh: '4',
  t: 'Sáu bộ lọc làm rõ chữ',
  k: 'bo loc · lam ro chu · 6 bo loc · tu dong · xam · den trang · mau · mau net ro · de nguyen',
  a: `Chọn trong khối **⚙ Bộ lọc & độ phân giải** — khối này nằm ở mục
**1 · Làm cho tất cả các trang** và **luôn hiện sẵn**, không phải mở gì. Đặt được cho
từng trang hoặc cho tất cả:

| Bộ lọc | Làm gì |
|---|---|
| **Tự động** | nền trắng, chữ rõ — bản dùng chung cho giấy tờ đen trắng |
| **Xám** | như trên nhưng giữ sắc độ xám, không ép trắng mạnh |
| **Đen trắng** | chỉ còn đen và trắng — file nhẹ nhất, **nhưng xoá mất dấu đỏ và chữ ký bút xanh** |
| **Màu** *(mặc định)* | giữ màu, bỏ bóng tối — **giữ được dấu đỏ, mực xanh, ảnh màu** |
| **Màu — nét rõ** | nền trắng tinh, chữ đen đậm hơn, dấu đỏ / bút xanh rõ màu hơn, và **xoá được vệt mờ / watermark** |
| **Để nguyên** | không xử lý gì |

Cốt lõi của mọi bộ lọc là **chia cho nền**: app ước lượng độ sáng của chính tờ giấy rồi lấy
ảnh chia cho nó — bóng tay, vệt sáng đèn và giấy ngà đều biến mất, nét mực giữ nguyên.`,
  lk: ['m4-locnao', 'm4-xemto', 'm4-cat']
},
{
  id: 'm4-locnao', mh: '4',
  t: 'Nên chọn bộ lọc nào?',
  k: 'chon bo loc nao · nen dung loc gi · loc tot nhat · mat con dau · mat con dau do · mat chu ky · quet mat dau do',
  a: `- **Giấy tờ xe có con dấu đỏ hoặc chữ ký bút xanh** → **Màu** *(mặc định)*. Nó không ép
  nền ra trắng nên không bao giờ ăn mất nét chữ nhạt, dấu đỏ hay mực xanh — thứ mà giấy tờ xe
  lúc nào cũng có.
- **Giấy có watermark, chữ "BẢN SAO" in mờ, nền hoa văn, giấy kẻ ô mờ** → **Màu — nét rõ**.
  Nó xoá vệt mờ mà giữ nét thật.
- **Văn bản đen trắng thuần, cần file nhẹ nhất** → **Đen trắng**.
- **Ảnh đã đẹp sẵn** → **Để nguyên**.

> **Đừng dùng Đen trắng cho giấy có dấu đỏ** — ngưỡng của nó coi mảng màu đều là nền và sẽ
> **xoá sạch con dấu và chữ ký bút xanh**.

Thử nhanh: mở **xem to** một trang rồi đổi bộ lọc ngay trong đó — xem [[m4-xemto]].`,
  lk: ['m4-loc', 'm4-xemto']
},
{
  id: 'm4-xemto', mh: '4',
  t: 'Xem to một trang và so với ảnh gốc',
  k: 'xem to · phong to trang · bam vao anh nho · so voi anh goc · doi bo loc trong khung xem',
  a: `**Bấm vào ảnh nhỏ** của trang là mở khung xem to. Ảnh trong đó **đúng file sẽ xuất ra**,
kể cả chữ ký và dấu đã đặt.

Trong khung xem:
- **Đổi bộ lọc ngay tại đây** — thấy ngay kết quả, không phải quay ra ngoài.
- **⇄ Ảnh gốc** — hiện ảnh chụp chưa cắt viền, chưa làm rõ. Đó là cách duy nhất thấy được
  bộ lọc làm được gì.
- Mức phóng: nút **−** / **Vừa khung** / **1:1** / **+** · lăn chuột · kéo để di chuyển.
- Phím **+** **−** **0** **1** **←** **→** **Esc**.

Ảnh nhỏ trong lưới chỉ rộng chừng 150px — nhìn vậy không biết được bộ lọc có ăn mất nét chữ
hay để lại vệt bẩn, nên hãy xem to trước khi xuất.`,
  lk: ['m4-locnao', 'm4-loc', 'm4-xuat']
},
{
  id: 'm4-xoay', mh: '4',
  t: 'Xoay trang quét',
  k: 'xoay trang · quay trang · trang bi nguoc · xoay tat ca · lat trang',
  a: `Nút xoay có ở ba chỗ: trên từng thẻ trang, trong màn hình cắt viền, và một nút **xoay tất
cả** trên thanh công cụ.

> Xoay một trang đưa nó **về trọn ảnh** trên khung mới (bỏ phần cắt viền đã làm) — vì 4 góc
> được đong theo khung *đã xoay*. Nên hãy **xoay trước, cắt viền sau**.`,
  lk: ['m4-khongtudo', 'm4-cat']
},
{
  id: 'm4-ky', mh: '4',
  t: 'Ký · ghi chú · đóng dấu lên trang quét',
  k: 'ky len trang quet · ghi chu · dong dau · ngay · dat chu ky · the ky',
  a: `Thẻ **✍️ Ký · ghi chú · đóng dấu** trên màn hình chính: chọn trang, bấm mở, rồi đặt vật
lên trang. Bốn loại vật: **chữ ký** · **ghi chú chữ** · **dấu** · **ngày**.

Trong màn hình đặt vật: kéo để di chuyển, kéo góc để đổi cỡ, có núm để nghiêng; chip ở dưới
liệt kê các vật đã đặt.

- Nút **✍️** màu xanh trên từng thẻ trang là **đường vào thứ hai**.
- Nút **xoá** trong thẻ chỉ bỏ các vật của **trang đang chọn**.
- Toạ độ ghi theo **tỉ lệ trang**, nên đổi độ phân giải xuất file thì chữ ký vẫn nằm đúng chỗ.

> **Chữ ký và dấu không bị nung vào ảnh trang** — sửa lại hay bỏ đi lúc nào cũng được, kể cả
> sau khi đổi bộ lọc hay cắt lại viền.

Đóng thân thẻ lại **không xoá** chữ ký hay dấu đã đặt.`,
  lk: ['m4-kyanh', 'm4-kymat', 'bb-ky']
},
{
  id: 'm4-kyanh', mh: '4',
  t: 'Dùng ảnh chữ ký có sẵn thay vì vẽ tay',
  k: 'tai anh chu ky · anh chu ky co san · ky bang anh co san · chu ky tren giay · bo nen trang · chu ky da chup',
  a: `Hai đường vào, cùng ra một kết quả:

- **Vẽ tay** — mở bảng ký và vẽ bằng chuột / ngón tay / bút.
- **Tải ảnh chữ ký** — chọn một ảnh chữ ký đã chụp hoặc scan.

Với ảnh có sẵn, app **tự bỏ nền giấy** và cắt sát nét, nên đặt lên trang không bị một khối
trắng che mất chữ bên dưới. Nó dùng **độ sáng nền từng vùng**, không phải một ngưỡng chung —
nhờ vậy **vệt bóng** ở một bên ảnh chụp bằng điện thoại cũng bị bỏ, không thành mảng xám đục.

**Màu nét mực giữ nguyên** (bút xanh vẫn ra xanh), chỉ phần nền bị bỏ.

App nhớ tối đa **6 chữ ký** trên máy này để lần sau chọn lại ngay.`,
  lk: ['m4-ky', 'bb-ky']
},
{
  id: 'm4-kymat', mh: '4',
  t: 'Nạp file xong là không thấy chức năng Ký nữa',
  k: 'mat chuc nang ky · khong thay the ky · the ky bi an · nap file thi mat ky',
  a: `Thẻ **✍️ Ký · ghi chú · đóng dấu** vẫn còn — nó **chỉ hiện khi đã có trang**, và **thân
thẻ đóng sẵn** cho gọn. Đầu thẻ luôn hiện, kèm chip đếm *n vật trên m trang*.

Gạt công tắc ở đầu thẻ để mở thân thẻ ra.

Đường vào thứ hai: nút **✍️** màu xanh trên từng thẻ trang trong lưới — nó cố ý khác màu để
không lẫn vào các nút xám.

Cùng cách đó, thẻ **🛠 Chỉnh sửa file PDF** cũng đóng thân sẵn.`,
  lk: ['m4-ky', 'm3-tuychon', 'm4-suapdf']
},
{
  id: 'm4-xuat', mh: '4',
  t: 'Xuất bản quét thành PDF hoặc JPG',
  k: 'xuat pdf quet · xuat jpg · luu ban quet · kho trang pdf · ten file quet',
  a: `Thẻ **Xuất & chia sẻ**, dải nút xuất **luôn hiện**:

- **PDF** — mọi trang trong một file.
- **JPG** — mỗi trang một ảnh; nhiều trang thì đóng \`.zip\`.

Trong khối **⚙ Tùy chọn** của thẻ: **khổ trang PDF** (A4, hoặc vừa đúng khổ ảnh), **độ nét**,
và **tên file**.

Chữ ký, ghi chú và dấu được vẽ lên khi xuất file.`,
  lk: ['m4-chiase', 'm4-luu', 'm4-ocr']
},
{
  id: 'm4-chiase', mh: '4',
  t: 'Chia sẻ bản quét sang Zalo, email, Drive',
  k: 'chia se · gui zalo · gui email · share · gui ban quet · airdrop',
  a: `Nút **📤 Chia sẻ** mở khung chia sẻ của chính hệ điều hành — Zalo, email, Drive, AirDrop.
File đi **thẳng từ máy bạn, không qua máy chủ nào**.

Máy không có khung chia sẻ (phần lớn máy tính) thì app **tải file về** để bạn tự gửi.

> **Không có đồng bộ đám mây và không có chia sẻ bằng liên kết** — hai việc đó cần máy chủ
> riêng. Đây là giới hạn cố ý của dự án, không phải thiếu sót.`,
  lk: ['m4-xuat', 'tq-dulieu', 'm4-luu']
},
{
  id: 'm4-ocr', mh: '4',
  t: 'Đọc chữ trên trang quét (OCR)',
  k: 'ocr · doc chu · nhan dang chu · trich chu · chuyen anh thanh chu · xuat ra word · txt',
  a: `Thẻ OCR ở cuối mục 4. Chọn **ngôn ngữ** (tiếng Việt / tiếng Anh) và **phạm vi trang**
trong khối ⚙ Tùy chọn, rồi bấm đọc.

Ba đường xuất:
- **\`.txt\`** — chữ thuần, mở được bằng Notepad đúng tiếng Việt.
- **\`.docx\`** — file Word.
- **PDF tìm kiếm được** — xem [[m4-ocr-pdf]].

Lần đầu cần mạng để tải bộ nhận dạng chữ và bộ dữ liệu ngôn ngữ về. **Ảnh và chữ không rời
khỏi máy** — chỉ mã thư viện là tải xuống.

> Nhận dạng chữ không bao giờ đúng 100%. Chữ càng rõ, trang càng thẳng, bộ lọc càng sạch thì
> càng đúng — nên **cắt viền và làm rõ trước khi đọc chữ**.`,
  lk: ['m4-ocr-pdf', 'm4-loc', 'm1-dan-anh']
},
{
  id: 'm4-ocr-pdf', mh: '4',
  t: 'PDF tìm kiếm được là gì?',
  k: 'pdf tim kiem duoc · searchable pdf · tim chu trong pdf · copy chu tu pdf · lop chu vo hinh',
  a: `Là file PDF **vẫn hiện ảnh trang như thường**, nhưng có thêm một **lớp chữ vô hình** đặt
đúng chỗ từng từ.

Nhờ đó bạn **tìm được chữ** bằng \`Ctrl+F\` và **copy chữ** ra khỏi file, mà trang vẫn trông
đúng như bản scan.

Đây là dạng nên dùng khi nạp hồ sơ vào hệ thống hoặc lưu trữ lâu dài.`,
  lk: ['m4-ocr', 'm4-xuat']
},
{
  id: 'm4-luu', mh: '4',
  t: 'Tài liệu đã lưu ở mục 4',
  k: 'tai lieu da luu · luu ban quet · mo lai ban quet · thu vien · xoa tai lieu',
  a: `Nút **🗂 Tài liệu đã lưu**: lưu cả bộ trang vào bộ nhớ trình duyệt, mở lại lúc nào cũng
được.

App lưu **cả ảnh gốc lẫn ảnh trang đã xử lý** — nhờ ảnh gốc mà mở lại vẫn **cắt viền và đổi
bộ lọc tiếp được**, nhờ ảnh đã xử lý mà mở ra thấy ngay.

Mở một tài liệu đã lưu sẽ **thay toàn bộ** các trang đang có trên màn hình.`,
  lk: ['m4-xuat', 'tq-dulieu', 's-hetcho']
},
{
  id: 'm4-suapdf', mh: '4',
  t: 'Chỉnh sửa file PDF từ mục 4',
  k: 'chinh sua pdf o muc 4 · the sua pdf · noi tach o muc 4 · nut chuyen sang muc 3',
  a: `Thẻ **🛠 Chỉnh sửa file PDF** ở mục 4 chỉ là **lối đi tắt**: mỗi nút đưa bạn sang mục 3 và
mở sẵn đúng công cụ — nối, tách, sắp xếp trang, nén, đánh số, đóng dấu.

Việc chỉnh sửa PDF **không được viết lại hai lần**; tất cả nằm ở mục 3. Thân thẻ này đóng sẵn,
gạt công tắc ở đầu thẻ để mở.

{{di:3|Sang mục 3 · Công cụ file}}`,
  lk: ['m3-lagi', 'm4-kymat']
},

/* ─────────────────────────── 5 · XỬ LÝ VIDEO ─────────────────────────── */
{
  id: 'm5-lagi', mh: '5',
  t: 'Mục 5 · Xử lý video làm được gì?',
  k: 'xu ly video · muc 5 · cat video · nen video · ghep video · lam gi voi video',
  a: `Bốn việc chính:

- **Cắt** — bỏ đoạn đầu, đoạn cuối, đoạn giữa, hoặc chỉ giữ một đoạn.
- **Ghép** nhiều video thành một.
- **Nén xuống dưới 10MB** để gửi được qua Zalo hoặc email.
- **Chèn chữ, logo PTI, phụ đề** và chụp ảnh từ video.

Việc nén do **chính trình duyệt** làm, không thư viện ngoài. Ba hệ quả phải biết trước:
xem [[m5-lau]] và [[m5-dinhdang]].

{{di:5|Mở mục 5 · Xử lý video}}`,
  lk: ['m5-cat', 'm5-nen', 'm5-khong']
},
{
  id: 'm5-nap', mh: '5',
  t: 'Nạp video vào mục 5',
  k: 'nap video · chon video · them video · video khong mo duoc · nhieu video',
  a: `Kéo thả hoặc bấm chọn file. Nạp được nhiều video một lượt; danh sách hiện ở thẻ đầu, bấm
vào một video để **chọn nó làm video đang sửa**.

**Mỗi video nhớ cài đặt riêng** — đổi video đang sửa thì mọi ô nhập đổi theo nó. Chỉ **logo**
và **phụ đề** là dùng chung cho mọi video.

Video nào trình duyệt không mở được thì bị đánh dấu đỏ trong danh sách; thường là định dạng
lạ — hãy đổi sang MP4 bằng một ứng dụng khác trước.

Lúc chưa nạp video, màn hình hiện 6 ô giới thiệu việc làm được.`,
  lk: ['m5-cat', 'm5-lagi']
},
{
  id: 'm5-cat', mh: '5',
  t: 'Cắt video',
  k: 'cat video · bo doan dau · bo doan cuoi · giu mot doan · chia video · moc a b',
  a: `Đặt **hai mốc A và B** trên thanh thời gian (phím **I** đặt A, **O** đặt B), rồi bấm một
trong các nút:

| Nút | Làm gì |
|---|---|
| ✅ **Chỉ giữ A → B** | bỏ hết, chỉ còn đoạn giữa hai mốc |
| ✂️ **Bỏ đoạn A → B** | cắt bỏ đoạn giữa hai mốc, nối hai phần còn lại |
| ⏮ **Cắt đầu** / ⏭ **Cắt cuối** | bỏ từ đầu tới A / từ B tới hết |
| ⬍ **Chia tại con trỏ** | tách thành hai đoạn tại chỗ con trỏ |
| ➕ **Giữ thêm A → B** | thêm một đoạn nữa vào danh sách giữ |
| ↺ **Lấy lại cả video** | bỏ mọi lát cắt |

Các đoạn **giữ lại** hiện thành dải màu trên thanh thời gian và thành chip ở dưới.

Phím: **Space** phát/dừng · **,** **.** lùi/tiến một khung hình · **←** **→** lùi/tiến 5 giây.

> Bỏ hết video thì app **chặn lại** — không để ra file rỗng.`,
  lk: ['m5-doan', 'm5-xuat', 'k-phimtat']
},
{
  id: 'm5-doan', mh: '5',
  t: 'Nhiều đoạn giữ lại thì ra một file hay nhiều file?',
  k: 'nhieu doan · moi doan mot file · noi cac doan · ghep lai · chia ra nhieu file',
  a: `Bạn chọn, ở thẻ Xuất:

- **Nối thành một file** *(mặc định)* — các đoạn được nối liền nhau trong một video.
- **Mỗi đoạn một file** — mỗi đoạn ra một file riêng.
- **Xử lý cả loạt** — áp dụng cho mọi video đã nạp, không chỉ video đang sửa.

Bấm **⬍ Chia tại con trỏ** thì app tự chuyển sang *mỗi đoạn một file* — chia ra mà vẫn nối lại
là vô nghĩa.

Chỗ nối hai đoạn được xử lý để **không bị đứng hình**.`,
  lk: ['m5-cat', 'm5-xuat', 'm5-dunghinh']
},
{
  id: 'm5-nen', mh: '5',
  t: 'Nén video xuống dưới 10MB',
  k: 'nen video · duoi 10mb · gui zalo · video qua nang · giam dung luong video · dung luong mong muon',
  a: `Thẻ **Nén**, mục ① **Dung lượng mong muốn** — luôn hiện, mặc định **10MB**. Chọn một cách:

- **Dung lượng mục tiêu** *(mặc định, 10MB)* — app tự tính chất lượng để vừa mức đó.
- **Giảm theo phần trăm** so với file gốc.
- **Nhập chất lượng tay** (bitrate).
- **Ba mức sẵn** (nhẹ / vừa / mạnh).
- **Không nén theo mục tiêu** — chỉ ghi lại theo khổ hình và chất lượng bạn chọn.

Khối **dự tính** ngay dưới cho biết trước: dung lượng, khổ hình, số khung hình và thời gian
xử lý. Nếu con số dự tính báo vàng thì **hãy cắt video ngắn bớt** — video càng dài thì mỗi
giây càng ít dữ liệu.

Xong, app so lại dung lượng thật; vượt mục tiêu quá 2% thì **tự nén lại** (tối đa 3 lượt).
Hết lượt vẫn vượt thì **nói rõ** chứ không im lặng.

Hai việc app tự làm để giữ nét: **hạ số khung hình** (60 → 30) **trước khi** hạ khổ hình — ảnh
giám định xe cần **nét** hơn là mượt.`,
  lk: ['m5-lau', 'm5-dinhdang', 'm5-xuat']
},
{
  id: 'm5-lau', mh: '5',
  t: 'Nén video rất lâu — có cách nào nhanh hơn?',
  k: 'nen lau · cham · bao lau · thoi gian nen · chay nhanh · tang toc · doi mai',
  a: `Nén chạy **theo thời gian thật**: video 3 phút thì mất khoảng 3 phút. Đó là cách
**chính trình duyệt** ghi file, không phải app chậm.

**Cách duy nhất để xong sớm là cắt ngắn.** Cắt 3 phút còn 40 giây thì nén mất 40 giây.

> **Không có chế độ "chạy nhanh 2–4×"**, và đừng mong có. Trình duyệt đóng dấu thời gian từng
> khung theo đồng hồ thật, nên đẩy tốc độ lên **chỉ làm file ra ngắn đi** đúng ngần ấy lần,
> không nén xong sớm hơn. App đã bỏ ô đó vì nó hứa sai.
>
> Muốn hẳn một bản **tua nhanh** thì dùng ô **Tốc độ phát** ở thẻ Nâng cao — nó nói rõ file ra
> sẽ ngắn đi bao nhiêu, và giữ được cao độ giọng nói.

Trong lúc nén: **đừng chuyển sang ứng dụng khác và đừng để màn hình tắt**. App tự xin giữ màn
hình sáng và tự tạm dừng khi trang bị ẩn, nhưng để nó chạy liền một mạch là nhanh nhất.`,
  lk: ['m5-dunghinh', 'm5-cat', 'm5-nangcao']
},
{
  id: 'm5-dunghinh', mh: '5',
  t: 'File video ra bị dừng hình từng đoạn',
  k: 'dung hinh · bi treo hinh · giat · khung dung im · video ra loi · doan bi dung',
  a: `Nguyên nhân hay gặp nhất: **bạn chuyển sang tab khác, thu nhỏ cửa sổ, hoặc màn hình điện
thoại tắt** trong lúc nén. Trình duyệt ngừng vẽ khi trang bị ẩn, nên cả quãng đó thành một
khung đứng im.

App đã xử lý: trang bị ẩn thì nó **tạm dừng cả video lẫn bộ ghi**, và chạy tiếp ngay khi bạn
quay lại. Khối kết quả cũng **nói rõ** lần chạy đó có bị tạm dừng hay không.

Nên để chắc chắn:
- **Để trang hiện trên màn hình** suốt lúc nén.
- Trên điện thoại, đừng tắt màn hình (app tự xin giữ sáng, nhưng vài máy vẫn tắt).
- Nén xong thì xem lại bằng **hai thẻ so sánh trước/sau** ngay trong app.`,
  lk: ['m5-lau', 'm5-xuat']
},
{
  id: 'm5-dinhdang', mh: '5',
  t: 'Chọn định dạng MP4, WebM hay MOV?',
  k: 'dinh dang video · mp4 · webm · mov · codec · chon dinh dang nao · thieu thoi luong',
  a: `Trong khối **⚙ Tùy chọn** của thẻ Nén, mục ③. App **chỉ hiện những định dạng trình duyệt
của bạn ghi được** — mỗi bản mỗi khác.

- **MP4** *(nên chọn)* — mở được ở mọi nơi, Zalo và email nhận tốt. Cần Chrome 130+.
- **MOV** — **dùng chung bộ khung với MP4**, chỉ khác đuôi file.
- **WebM** — luôn có, nhưng file do trình duyệt ghi **có thể thiếu tổng thời lượng**, nên vài
  ứng dụng hiện sai độ dài hoặc không tua được.

> Nếu xin MP4 mà máy chỉ ghi được WebM, app **tự lùi sang cặp chạy được** và **nói ra** điều
> đó ở khối kết quả — đuôi file luôn đúng với nội dung thật bên trong.

**Không** thêm bộ chuyển mã ngoài để có thêm định dạng — nó nặng khoảng 25MB và phá vỡ nguyên
tắc "không thư viện" của dự án.`,
  lk: ['m5-nen', 'm5-khong', 'tq-trinhduyet']
},
{
  id: 'm5-nangcao', mh: '5',
  t: 'Thẻ 🎨 Nâng cao — bật lên thế nào, gồm gì?',
  k: 'the nang cao · cong tac nang cao · cat khung · toc do phat · an di · ngung tac dung',
  a: `Thẻ 🎨 **Nâng cao** dài gấp mấy lần các thẻ khác, mà phần lớn hồ sơ chỉ cần **cắt + nén**.
Nên nó có một **nút gạt ở đầu thẻ**, và **mỗi lần mở ứng dụng thẻ luôn bắt đầu ở
*đang tắt · không bắt buộc*** — app **không nhớ** lần bật trước. Cần dùng thì gạt **Bật**.

Năm mục trong thẻ: **cắt khung hình** · **màu & tốc độ phát** · **chèn chữ / logo** ·
**phụ đề** · **📸 chụp ảnh từ video**.

> **Tắt công tắc thì mọi cài đặt trong thẻ cũng NGỪNG tác dụng** — ẩn một chức năng đi mà nó
> vẫn âm thầm cắt khung hay đóng dấu lên video là bẫy. Cài đặt **vẫn nằm nguyên**, bật lại là
> có ngay; đầu thẻ ghi *"đang tắt · n cài đặt chưa áp dụng"*.

Khác hẳn khối **⚙ Tùy chọn** của thẻ Nén: khối đó ẩn thì **vẫn có tác dụng**, vì khổ hình và
định dạng là *cách nén*, còn cắt khung và đóng dấu là *hiệu ứng thêm vào*.`,
  lk: ['m5-chuloga', 'm5-phude', 'm5-anh']
},
{
  id: 'm5-chuloga', mh: '5',
  t: 'Chèn chữ, ngày và logo PTI lên video',
  k: 'chen chu · dong dau video · logo pti · ngay tren video · ghi chu video · chu tren hinh',
  a: `Ở thẻ **🎨 Nâng cao** (phải bật công tắc). Bạn chọn **nội dung chữ**, **vị trí**, **cỡ**,
**màu** và độ mờ.

- **Ngày đóng dấu** lấy **ngày giám định đang nhập ở mục 1**; để trống thì lấy hôm nay. Đây là
  chỗ **duy nhất** mục 5 đọc dữ liệu của bản ảnh.
- **Logo PTI SOS** dùng luôn ảnh logo của bản ảnh.
- Chữ luôn có **viền tối** phía sau trước khi tô, nên chữ trắng trên hình sáng vẫn đọc được.

Chữ và logo được **nung vào hình** — không tách ra được sau khi xuất file.

Việc chỉnh sáng / tương phản của phần hình **không làm mờ chữ đóng dấu**: chữ được vẽ sau cùng.`,
  lk: ['m5-nangcao', 'm5-phude', 'm1-ngay']
},
{
  id: 'm5-phude', mh: '5',
  t: 'Ghép phụ đề .srt hoặc .vtt vào video',
  k: 'phu de · srt · vtt · sub · chen phu de · chu chay duoi video',
  a: `Ở thẻ **🎨 Nâng cao**: nạp file **\`.srt\`** hoặc **\`.vtt\`**, app đọc cả hai dạng.

Phụ đề được **nung vào hình**, nên file ra mở ở đâu cũng thấy chữ — không cần bật phụ đề.

Phụ đề dùng chung cho **mọi video** đã nạp, không riêng video đang sửa.`,
  lk: ['m5-chuloga', 'm5-nangcao']
},
{
  id: 'm5-anh', mh: '5',
  t: 'Chụp ảnh từ video',
  k: 'chup anh tu video · lay 1 khung hinh · anh dai dien · snapshot · xuat hinh tu clip',
  a: `Ba nút **📸** nằm trong thẻ **🎨 Nâng cao** — nên phải bật công tắc thẻ đó mới thấy.

Ảnh chụp được đi qua **chính đường vẽ của video**, nên nó khớp mọi cài đặt bạn đang đặt: cắt
khung, xoay, lật, màu, chữ và logo.

Xuất được **PNG** hoặc **JPG**.

Dùng khi cần một ảnh tĩnh của hiện trường từ clip quay bằng điện thoại — ảnh đó đưa thẳng vào
bản ảnh giám định ở mục 1 được.`,
  lk: ['m5-nangcao', 'm1-keotha']
},
{
  id: 'm5-xuat', mh: '5',
  t: 'Xuất video, gói .zip và chọn thư mục lưu',
  k: 'xuat video · tai video · zip video · chon thu muc luu · chia se video · ten file video',
  a: `Thẻ **Xuất**:

- Chọn **nối thành một file** / **mỗi đoạn một file** / **xử lý cả loạt** — xem [[m5-doan]].
- **Gói .zip** *(mặc định tích)* — nén xong thì đóng mọi file vừa ra vào **một file \`.zip\`**,
  để đính kèm email hoặc gửi Zalo. Zip kiểu *store*, **không nén lại** — video đã nén rồi.
  Tổng quá **512MB** thì app **bỏ qua việc gói và nói rõ lý do**.
- **Chọn thư mục lưu** — file ghi thẳng vào thư mục đó (Chrome/Edge máy tính).
- **📤 Chia sẻ** — gửi thẳng sang Zalo / email / Drive, không qua máy chủ nào.

**Tên file tự tạo** gồm: tên gốc · việc đã làm (\`cat\` / \`nen10MB\` / \`ghep\` / \`doan2\`) ·
**biển số** · ngày.

Sau khi xong, hai thẻ **so sánh trước / sau** cho bạn xem lại dung lượng, khổ hình và chất
lượng. **Lịch sử xử lý** chỉ ghi thông tin, **không giữ video** — mỗi video hàng chục MB.`,
  lk: ['m5-doan', 'm5-nen', 'm4-chiase']
},
{
  id: 'm5-khong', mh: '5',
  t: 'Mục 5 KHÔNG làm được những gì?',
  k: 'khong lam duoc · han che video · cat khong ma hoa lai · lossless · dung phim · hieu ung',
  a: `Ba việc cố ý không có, **đừng coi là thiếu sót**:

- **Cắt không mã hóa lại (lossless trim).** Mọi file ra đều được **mã hóa lại**, nên chất lượng
  giảm một nấc. Muốn cắt không mã hóa lại thì phải tự viết bộ tách/ghép MP4 — vài nghìn dòng,
  và vẫn không chạy cho mọi định dạng.
- **Đồng bộ đám mây / chia sẻ bằng liên kết** — cần máy chủ riêng.
- **Dòng thời gian nhiều lớp, chuyển cảnh, lọc màu nâng cao** — đây là bộ công cụ nghiệp vụ,
  không phải phần mềm dựng phim.

Và nhắc lại hai điều của chính trình duyệt: nén chạy **theo thời gian thật** ([[m5-lau]]), và
chỉ xuất được định dạng máy bạn ghi được ([[m5-dinhdang]]).`,
  lk: ['m5-lau', 'm5-dinhdang', 'm5-lagi']
},

/* ─────────────────────────── PHÍM TẮT ─────────────────────────── */
{
  id: 'k-phimtat', mh: 'k',
  t: 'Bảng phím tắt',
  k: 'phim tat · shortcut · to hop phim · ban phim · nhanh hon · f1 · esc · delete',
  a: `### Mọi lúc
- **F1** — mở hướng dẫn sử dụng
- **←** **→** — đi lại giữa mục 1 và mục 2 (**không** nhảy vào mục 3/4/5)
- **Esc** — đóng lớp đang mở, hoặc bỏ chọn ảnh

### Ở mục 1 · Lập bản ảnh
- **Ctrl/Cmd + A** — chọn tất cả ảnh
- **Delete** — xóa ảnh đã chọn
- **Tab** / **Shift+Tab** — sang ô chú thích kế tiếp / trước đó

### Đang xem ảnh lớn
- **←** **→** chuyển ảnh · **R** xoay · **Esc** đóng

### Đang chụp ảnh
- **Space** hoặc **Enter** chụp · **Esc** đóng

### Đang ký tay, đang cắt viền, đang đặt chữ ký
- **Esc** đóng

### Ở mục 5 · Xử lý video
- **Space** phát / dừng
- **I** đặt mốc A · **O** đặt mốc B
- **,** **.** lùi / tiến **một khung hình**
- **←** **→** lùi / tiến **5 giây**

### Đang xem to một trang quét
- **+** **−** **0** (vừa khung) **1** (1:1) · **←** **→** đổi trang · **Esc** đóng`,
  lk: ['m1-chonanh', 'm5-cat', 'tq-huongdan']
},

/* ─────────────────────────── SỰ CỐ ─────────────────────────── */
{
  id: 's-fontloi', mh: 's',
  t: 'Chữ tiếng Việt trên PDF bị sai dấu hoặc mất dấu',
  k: 'chu tieng viet loi · mat dau · sai dau · font loi · chu la · ky tu rac · dau bi hong',
  a: `Gần như luôn là vì **trang được mở bằng \`file://\`** (nhấp đôi vào file \`index.html\`).
Kiểu đó app **không tải được phông chữ tiếng Việt**.

Cách chữa: mở app bằng **một địa chỉ web** — xem [[tq-mo]].

Nếu đã mở bằng \`http\` mà vẫn lỗi:
1. **Làm mới trang** bằng \`Ctrl+F5\` (bỏ qua bộ nhớ đệm).
2. Kiểm tra mạng — lần đầu cần tải phông chữ về.
3. Thử trình duyệt khác.`,
  lk: ['tq-mo', 's-trang', 'tq-trinhduyet']
},
{
  id: 's-trang', mh: 's',
  t: 'PDF ra trang trắng, hoặc không có logo',
  k: 'trang trang · pdf rong · khong co logo · mat logo · anh khong hien tren pdf',
  a: `- **Trang trắng hoàn toàn** — kiểm xem đã bấm **Tạo file PDF** chưa, và đã có ảnh chưa.
  Đổi ảnh xong phải **bấm tạo lại**, file cũ không tự cập nhật.
- **Không có logo** — app không tải được \`assets/logo-ptisos.png\`. Mở bằng địa chỉ web
  ([[tq-mo]]) và kiểm tra file logo còn trong thư mục \`assets/\` không. Thiếu logo thì bản ảnh
  vẫn ra, chỉ khuyết huy hiệu.
- **Thiếu phông chữ của biên bản** thì biên bản vẫn ra, chỉ khác mặt chữ.
- **Vài ảnh trống** — ảnh đó có thể hỏng; mở **👁 Xem lớn** để kiểm, rồi dùng **🖼️ Thay ảnh**.`,
  lk: ['s-fontloi', 'tq-mo', 'm2-taopdf']
},
{
  id: 's-anhmo', mh: 's',
  t: 'Ảnh in ra mờ hoặc rỗ hạt',
  k: 'anh mo · ro hat · khong net · in ra mo · anh in ra bi mo · anh nho qua · chat luong anh kem',
  a: `App **không bao giờ phóng to quá ảnh thật** — ảnh gốc nhỏ thì phóng lên chỉ nhoè thêm và
file nặng hơn, không thêm một chi tiết nào. Nên nguyên nhân gần như luôn ở ảnh gốc:

1. **Ảnh chụp quá nhỏ.** Hộp chụp của app cảnh báo vàng khi ảnh sẽ rỗ nếu in A4. Hãy chụp lại
   bằng **📱 Camera máy** ở độ phân giải cao.
2. **Ảnh là ảnh chụp màn hình** hoặc ảnh tải từ Zalo (Zalo nén rất mạnh). Lấy ảnh gốc từ máy
   ảnh.
3. **Đang xem bản nén.** Bản in phải lấy từ **⬇ Tải file gốc** (300 DPI), không phải bản nén.
4. **Nhiều ảnh một trang** thì mỗi ảnh nhỏ lại. Hạ từ 9 xuống 6 hoặc 4 ảnh/trang.

Dùng **🖼️ Thay ảnh** để đổi ảnh mờ mà **giữ nguyên vị trí và chú thích**.`,
  lk: ['m2-3nut', 'm1-cameramay', 'm1-bocuc']
},
{
  id: 's-anhxoay', mh: 's',
  t: 'Ảnh in ra sai chiều (bị ngang / bị ngược)',
  k: 'anh sai chieu · anh bi ngang · anh nguoc · tu xoay · khac voi tren may · anh quay 90',
  a: `App **không bao giờ tự xoay ảnh** — chiều ảnh in ra **chỉ** do nút **↻ Xoay 90°** trên
thẻ ảnh quyết định. Nên nếu ảnh in sai chiều thì ảnh gốc đã sai chiều.

Cách chữa: bấm **↻** trên thẻ ảnh đó cho tới khi đúng, rồi xem lại ở **trang A4 xem trước** —
nó khớp bản in 100%.

> App cũng **không cắt mép ảnh**. Ảnh dọc trong ô ngang sẽ có hai dải trống hai bên — đó là
> đúng, không phải lỗi: thà thừa chỗ trống còn hơn mất mép ảnh giám định.`,
  lk: ['m1-thayanh', 'm1-luoi', 'm2-preview']
},
{
  id: 's-cham', mh: 's',
  t: 'App chạy chậm, treo, hoặc tab bị đóng',
  k: 'cham · treo · dung may · tab chet · het ram · lag · khong phan hoi · dong bang',
  a: `Nguyên nhân gần như luôn là **quá nhiều ảnh lớn cùng lúc trong một tab**.

1. **Đóng các tab khác** — mỗi tab có hạn bộ nhớ riêng.
2. **Chia hồ sơ lớn thành hai lần**: làm bản ảnh thiệt hại trước, tải file, bấm
   **🔄 Làm hồ sơ khác**, rồi làm bản ảnh giấy tờ.
3. Ở mục 3, **đừng đưa 80 file một lượt**; chia thành vài đợt.
4. Ở mục 4, các trang được xử lý **lần lượt**, nên nạp 60 trang thì phải đợi — xem vạch tiến
   trình, đừng bấm lại.
5. Ở mục 5, **nén một video một lần**; đừng mở ứng dụng nặng khác song song.
6. Máy yếu thì dùng **Chrome** và tránh chế độ tiết kiệm pin.

Bản nháp được lưu liên tục, nên tab có đóng thì mở lại vẫn còn — xem [[m1-nhap]].`,
  lk: ['m1-nhap', 'm3-loi', 's-hetcho']
},
{
  id: 's-hetcho', mh: 's',
  t: 'Máy báo hết dung lượng lưu',
  k: 'het dung luong · het cho luu · khong luu duoc ho so · quota · indexeddb day · bo nho day',
  a: `Bộ nhớ trình duyệt có hạn và nó phải chứa cả **bản nháp**, **hồ sơ đã lưu** và **tài liệu
quét đã lưu** — mỗi hồ sơ nhiều ảnh là hàng chục MB.

Dọn theo thứ tự:
1. **🗂️ Hồ sơ đã lưu** — xóa hồ sơ đã xong việc (đã tải PDF và gửi đi).
2. **🗂 Tài liệu đã lưu** ở mục 4 — xóa bản quét cũ.
3. **Xóa nháp** nếu thanh mời bản nháp vẫn còn.

> Hồ sơ cần giữ lâu thì **đừng dựa vào bộ nhớ trình duyệt** — tải file PDF về và lưu vào thư
> mục hồ sơ như thường. Xóa dữ liệu trình duyệt là mất hết những gì lưu trong app.`,
  lk: ['m2-hoso-mo', 'm4-luu', 'm1-nhap']
},
{
  id: 's-khongtai', mh: 's',
  t: 'Bấm tải mà không thấy file về máy',
  k: 'khong tai duoc · khong thay file · tai ve khong duoc · file di dau · chan tai xuong',
  a: `1. Xem **thư mục Tải xuống** (\`Downloads\`) — trình duyệt thường không hỏi mà tải thẳng vào
   đó.
2. **Trình duyệt chặn nhiều file một lúc** — khi tải nhiều ảnh JPG, Chrome có thể hỏi
   *"Cho phép tải nhiều file?"*. Bấm **Cho phép**. App cũng đã đóng nhiều file thành một
   \`.zip\` để tránh việc này.
3. **Phần mềm diệt virus** chặn file lạ — kiểm tra nhật ký của nó.
4. **Hết dung lượng ổ đĩa**.
5. Trên iPhone, file vào ứng dụng **Tệp (Files)**, không vào Ảnh.`,
  lk: ['m2-3nut', 's-cham']
},

/* ─────────────────────────── PYTHON ─────────────────────────── */
{
  id: 'p-lagi', mh: 'p',
  t: 'Bộ script Python trong dự án dùng để làm gì?',
  k: 'python · script · dong lenh · chay offline python · ghep_anh.py · khac web app the nao',
  a: `Đó là **cách dùng thứ hai**, chạy bằng dòng lệnh, cho **cùng một bố cục PDF** như web app.

Dùng nó khi:
- Cần chạy **hàng loạt hồ sơ** bằng một file \`.bat\`.
- Muốn đọc **biển số và tên ga-ra tự động từ file báo giá** (Excel hoặc ảnh) — việc này
  **chỉ có ở luồng Python**, web app nhập tay.

Quy trình hai giai đoạn: **đặt tên file** ([[p-b1]]) rồi **ghép ảnh** ([[p-b2]]).

> Người dùng thường nên dùng **web app** — không cần cài gì, có xem trước, có biên bản, có
> quét tài liệu và xử lý video. Luồng Python không có những thứ đó.`,
  lk: ['p-caidat', 'p-b1', 'p-b2']
},
{
  id: 'p-caidat', mh: 'p',
  t: 'Cài đặt để chạy được luồng Python',
  k: 'cai python · pip install · requirements · thu vien python · pillow reportlab',
  a: `Cần **Python 3** và bốn thư viện:

\`\`\`
pip install -r requirements.txt
\`\`\`

Nội dung: \`Pillow\` (ảnh) · \`reportlab\` (dựng PDF) · \`openpyxl\` (đọc Excel báo giá) ·
\`python-docx\`.

**Web app không cần gì cả** — chỉ trình duyệt.`,
  lk: ['p-lagi', 'p-b1', 'tq-caidat']
},
{
  id: 'p-b1', mh: 'p',
  t: 'Giai đoạn 1 — dat_ten_file.py',
  k: 'dat_ten_file · giai doan 1 · doi ten anh · thu muc renamed · mapping.json',
  a: `\`\`\`
python dat_ten_file.py
\`\`\`

Nó quét các thư mục con trong \`input/\` dạng \`{số}. {tên hạng mục}\`, sao chép ảnh sang
\`renamed/\` với tên \`{tên thư mục}_{thứ tự}.{ext}\`, và ghi \`renamed/mapping.json\` để
giai đoạn 2 biết ảnh nào thuộc hạng mục nào.

> **Thư mục \`renamed/\` được xóa sạch trước mỗi lần chạy.** Đừng để file riêng ở đó.`,
  lk: ['p-b2', 'p-lagi']
},
{
  id: 'p-b2', mh: 'p',
  t: 'Giai đoạn 2 — ghep_anh.py và các tham số',
  k: 'ghep_anh · giai doan 2 · tham so · --gdv · --loai · --layout · --so-anh · dong lenh ghep',
  a: `\`\`\`
python ghep_anh.py --gdv "Tên GĐV" --layout doc --ngay "05/12/2026"
\`\`\`

| Tham số | Ý nghĩa |
|---|---|
| \`--gdv\` *(bắt buộc)* | tên giám định viên |
| \`--loai\` | \`chitiet\` *(mặc định)* · \`hientruong\` · \`giayto\` · \`xacminh\` |
| \`--layout\` | \`doc\` *(mặc định)* hoặc \`ngang\` |
| \`--so-anh\` | số ảnh mỗi trang |
| \`--ma-ho-so\` · \`--ngay\` | số HSBT · ngày \`DD/MM/YYYY\` |
| \`--bks\` · \`--gara\` | truyền thẳng thay vì đọc từ file báo giá |
| \`--phong\` | tên phòng / khu vực, in ở chân trang |
| \`--chu-thich\` | \`hang-muc\` *(mặc định)* hoặc \`ten-file\` |
| \`--captions\` | file JSON ghi đè chú thích và góc xoay từng ảnh — xem [[p-captions]] |
| \`--output\` | đường dẫn file PDF ra |

File ra nằm ở \`output/\`, tên theo cùng bảng với web app — xem [[m2-tenfile]].`,
  lk: ['p-captions', 'p-bat', 'p-b1']
},
{
  id: 'p-captions', mh: 'p',
  t: 'File --captions ghi đè chú thích từng ảnh',
  k: 'captions json · ghi de chu thich · rot · xoay anh python · file json chu thich',
  a: `Một file JSON, khóa là **tên file ảnh trong \`renamed/\`**, giá trị là chuỗi hoặc một
object:

\`\`\`json
{
  "1. Capo lõm bẹp rách_1.jpg": "cản trước phải xước. nứt nhẹ ở mép",
  "1. Capo lõm bẹp rách_2.jpg": { "cap": "cận cảnh vết rách", "rot": 90 },
  "2. Đèn pha nứt, vỡ_1.jpg":   { "rot": 180 }
}
\`\`\`

- \`cap\` — chú thích, được tự sửa chính tả như web app.
- \`rot\` — 0 / 90 / 180 / 270. Đây là **thứ duy nhất** quyết định chiều ảnh in ra.`,
  lk: ['p-b2', 's-anhxoay']
},
{
  id: 'p-bat', mh: 'p',
  t: 'Hai file .bat chạy nhanh bằng nhấp đôi',
  k: 'bat · chay_doc · chay_ngang · nhap doi · chay nhanh · file bat',
  a: `\`chay_doc.bat\` và \`chay_ngang.bat\` — nhấp đôi là nó hỏi lần lượt: tên GĐV → kiểu bản
ảnh (1–4) → số ảnh mỗi trang → mã hồ sơ → ngày, rồi chạy **cả hai giai đoạn** và mở thư mục
\`output/\`.

Đây là cách dùng luồng Python mà không phải gõ dòng lệnh.`,
  lk: ['p-b2', 'p-b1', 'p-lagi']
}

];

/* ══════════════════════════════════════════════════════════════════════════════
   LỘ TRÌNH HỌC — mỗi bài là một chuỗi bước, có nút "Tiếp →"
   ══════════════════════════════════════════════════════════════════════════════ */
const BAI = [
{
  id: 'bai-1',
  t: '🎓 Làm xong bản ảnh đầu tiên (10 phút)',
  d: 'Từ thư mục ảnh tới file PDF tải về máy — 6 bước.',
  buoc: [
    { t: 'Bước 1 · Xếp ảnh trên máy trước',
      a: `Trước khi mở app, xếp ảnh của hồ sơ như sau — **một thư mục con cho mỗi hạng mục
thiệt hại**:

\`\`\`
14A-999.99/
├─ 0. Số khung xe/      ← số khung, số máy, ảnh tổng thể
├─ 1. Cốp sau lõm bẹp/
└─ 2. Đèn hậu phải vỡ/
\`\`\`

Con số đầu tên thư mục quyết định **thứ tự** các hạng mục trong file PDF.

Chưa xếp kịp cũng không sao — kéo ảnh lẻ vào, chúng vào nhóm *Ảnh chưa phân loại*.` },
    { t: 'Bước 2 · Điền 3 ô bắt buộc',
      a: `Ở **mục 1**, điền:

- **Khung ② · Biển kiểm soát** — ví dụ \`14A-999.99\`
- **Khung ③ · Tên ga-ra** — nơi giám định
- **Khung ③ · Giám định viên** — tên bạn; gõ một lần, lần sau app nhớ

Ngày giám định app đã điền sẵn hôm nay.

> Có màn hình hồ sơ bồi thường mở sẵn? Chụp màn hình rồi bấm
> **🖼️ Dán ảnh chụp màn hình hồ sơ** ở đầu khung ② thì khỏi gõ tay — xem [[m1-dan-anh]].` },
    { t: 'Bước 3 · Chọn kiểu và bố cục',
      a: `**Khung ① · Kiểu bản ảnh** — để **Chi tiết thiệt hại** nếu đây là ảnh thiệt hại xe.

**Khung ④ · Bố cục trang in** — để mặc định **A4 dọc · 6 ảnh/trang**. Đây là lựa chọn dùng
nhiều nhất.

Nhìn xuống **khối xem trước tiêu đề** ở cuối thẻ: nó hiện đúng mấy dòng sẽ in lên đầu mỗi
trang. Nếu thấy đúng là bạn đã điền xong.` },
    { t: 'Bước 4 · Kéo ảnh vào',
      a: `**Kéo cả thư mục hồ sơ** thả vào khung lớn giữa màn hình. Mỗi thư mục con thành một
**hạng mục** có tiêu đề riêng.

Soát nhanh:
- Ảnh nào bị ngang? Bấm **↻** cho tới khi đúng chiều.
- Ảnh nào mờ hoặc trùng? Bấm **🗑**.
- Ảnh nào cần nói rõ? Gõ vào ô chú thích ngay dưới ảnh; bỏ trống thì app dùng tên hạng mục.` },
    { t: 'Bước 5 · Sang mục 2 và tạo file',
      a: `Bấm **Tiếp tục →** ở thanh nút dưới cùng.

Ở **mục 2**, nhìn **trang A4 xem trước** bên trái — nó **khớp bản in 100%**. Soát tiêu đề,
chú thích, thứ tự ảnh.

Rồi bấm **⚡ Tạo file PDF** ở thẻ đầu cột phải (thẻ nền vàng). Đợi vạch tiến trình chạy xong.` },
    { t: 'Bước 6 · Tải về và làm hồ sơ sau',
      a: `Ba nút tải hiện ra:

- **⬇ Tải file gốc** — bản để **in và nạp hệ thống**. Lấy bản này.
- **⬇ Tải bản nén** — để gửi Zalo / email.
- **⬇ Tải ảnh JPG** — khi cần ảnh rời.

Xong rồi thì:
- Muốn mở lại hồ sơ này sau → **💾 Lưu vào máy**.
- Làm hồ sơ tiếp → **🔄 Làm hồ sơ khác →** (nút sáng vàng sau khi bạn đã tải file).

**Bạn đã làm xong một bản ảnh giám định.** 🎉` }
  ]
},
{
  id: 'bai-2',
  t: '🎓 Bản ảnh giấy tờ xe đúng chuẩn',
  d: 'Đặt tên file theo tiền tố để app tự xếp trang — 4 bước.',
  buoc: [
    { t: 'Bước 1 · Hiểu vì sao phải đánh số tên file',
      a: `Giấy tờ xe mỗi loại một khổ: đăng ký xe nhỏ, đăng kiểm khổ A5, bảo hiểm khổ A4. Xếp
chung một bố cục thì cái thì bé tí, cái thì tràn trang.

Nên với kiểu **giấy tờ xe**, app đọc **con số đầu tên ảnh** rồi **tự chọn bố cục cho từng
nhóm** — trộn được trang ngang và trang dọc trong cùng một file PDF.

Việc của bạn chỉ là **đặt tên file đúng số**.` },
    { t: 'Bước 2 · Đánh số theo bảng',
      a: `| Tiền tố | Giấy tờ | Ra bố cục |
|---|---|---|
| \`1.1\` \`1.2\` | Đăng ký xe — mặt trước / sau | 4 ảnh/trang A4 **ngang** |
| \`1.3\` \`1.4\` | Bằng lái — mặt trước / sau | ghép cùng trang trên |
| \`1.5\` \`1.6\` | CCCD lái xe | 4 ảnh/trang A4 **ngang** |
| \`2.1\` \`2.2\` | Đăng kiểm, bảo hiểm khổ **A5** | 2 ảnh/trang A4 **dọc** |
| \`3.1\` … | Ảnh xác minh bằng lái | 4 ảnh/trang A4 **dọc** |
| \`4\` trở lên | Bảo hiểm A4, kiểm định XCG, biên bản bàn giao… | **1 ảnh/trang** A4 dọc |

Ví dụ 7 file sau ra đúng **3 trang**:

\`\`\`
1.1 Dang ky xe.jpg   1.2 Dang ky xe.jpg
1.3 Bang lai.jpg     1.4 Bang lai.jpg     → trang 1 (A4 ngang, 4 ảnh)
2.1 Dang kiem.jpg    2.2 Bao hiem.jpg     → trang 2 (A4 dọc, 2 ảnh)
4.1 Bien ban ban giao.jpg                 → trang 3 (A4 dọc, 1 ảnh)
\`\`\`` },
    { t: 'Bước 3 · Chọn kiểu giấy tờ xe trên app',
      a: `Ở **khung ① · Kiểu bản ảnh**, chọn **Giấy tờ xe**. Lúc này:

- Khung kéo thả nhận thêm **file PDF** — mỗi trang PDF thành một ảnh.
- Ngay dưới droplist có **bảng tra tiền tố** (đóng sẵn, bấm để mở) để bạn đối chiếu.
- Khung ④ **chỉ còn áp dụng cho ảnh không có tiền tố**.

Để nguồn chú thích ở **Tự động** — app sẽ tự đặt chú thích theo tên giấy tờ
(*Đăng ký xe (mặt trước)*…).` },
    { t: 'Bước 4 · Kéo vào và kiểm tra',
      a: `Kéo cả thư mục giấy tờ vào, rồi sang **mục 2** và **xem trước**.

Soát: trang 1 phải là A4 **ngang** 4 ảnh; trang đăng kiểm phải là A4 **dọc** 2 ảnh. Nếu không
đúng, kiểm lại tên file — thường là thiếu dấu chấm (\`11 Dang ky\` thay vì \`1.1 Dang ky\`).

> Chỉ nhận tiền tố **1–2 chữ số**, nên tên máy ảnh \`20261114_123.jpg\` không bị hiểu nhầm.

Xong thì **⚡ Tạo file PDF** như bình thường.` }
  ]
},
{
  id: 'bai-3',
  t: '🎓 Lập biên bản giám định và ký',
  d: 'Từ công tắc ở khung ⑤ tới file biên bản đã ký — 5 bước.',
  buoc: [
    { t: 'Bước 1 · Bật công tắc',
      a: `Ở **mục 1**, kiểu bản ảnh phải là **Chi tiết thiệt hại** — khung ⑤ *(khung vàng)* mới
hiện.

Gạt công tắc **Lập biên bản giám định**.

Lập tức có thêm: bốn ô thông tin ở khung ⑤, dải nút phương án dưới mỗi ảnh, và thẻ biên bản
ở mục 2.` },
    { t: 'Bước 2 · Điền 4 ô của khung ⑤',
      a: `- **Tên chủ xe / Lái xe**
- **Loại xe** — ví dụ \`Toyota Vios 1.5G\`
- **Ngày tổn thất** — ngày xảy ra tai nạn, khác ngày giám định
- **Điện thoại GĐV** — nhớ theo tên giám định viên, lần sau tự điền

> Ô nào bỏ trống thì biên bản in một **dòng chấm** để điền tay — nên biên bản trắng vẫn in ra
> ký giấy được.` },
    { t: 'Bước 3 · Bấm phương án dưới từng ảnh',
      a: `Đây là bước quan trọng nhất: **bảng hạng mục của biên bản được dẫn xuất từ chính các
nút này**, không nhập tay.

Dưới mỗi ảnh hạng mục có ba nút:
- **Thay thế** — phải thay mới
- **Sửa chữa** — sửa lại được
- **Không** *(mặc định)* — ảnh chỉ minh họa, **không** vào bảng

Nhiều ảnh cùng hạng mục và cùng phương án sẽ **gộp thành một dòng**.

Ví dụ: 3 ảnh trong hạng mục *Cốp sau lõm bẹp* đều bấm **Thay thế** → biên bản ra **một dòng**
\`Cốp sau lõm bẹp · Thay thế · Thu hồi: Có\`.` },
    { t: 'Bước 4 · Soát bảng và cột Thu hồi',
      a: `Sang **mục 2**, cuộn tới thẻ **Biên bản giám định**.

Bảng 4 cột hiện đúng những gì sẽ in: \`STT · CHI TIẾT THIỆT HẠI · PHƯƠNG ÁN · THU HỒI\`.

Cột **Thu hồi** là thứ duy nhất bạn còn sửa được: mặc định *Thay thế → Có*, *Sửa chữa → Không*.
Bấm vào ô để đổi, kể cả để trống (**—**).

Bấm nút **xem trước** — bản hiện ra **chính là file sẽ tải về**.` },
    { t: 'Bước 5 · Ký và tải',
      a: `Hai ô chữ ký ở cuối thẻ, mỗi ô một nút **Ký**. Vẽ bằng chuột, ngón tay hoặc bút;
**Xóa** để vẽ lại, **Xong** để chốt.

Chữ ký được cắt sát nét và nền trong suốt, nên nó lấp đầy ô trên biên bản.

Rồi bấm tải — file tên \`Bien ban giam dinh xe {BKS}.pdf\`, **riêng** với file bản ảnh.

> Muốn ký giấy thì bỏ qua bước ký: tải file ra, in, điền và ký bằng bút.` }
  ]
},
{
  id: 'bai-4',
  t: '🎓 Quét giấy tờ thành PDF sạch',
  d: 'Chụp bằng điện thoại → bản quét như máy scan — 5 bước.',
  buoc: [
    { t: 'Bước 1 · Chụp cho dễ cắt',
      a: `Vào **mục 4 · Quét tài liệu**, bấm **📷 Chụp** (hoặc chọn ảnh đã chụp).

Chụp thế nào cho dễ:
- Đặt giấy trên **mặt bàn khác màu giấy** — mép giấy càng rõ càng dễ cắt.
- Chụp **thẳng từ trên xuống**, lấy trọn tờ giấy và chừa một viền nhỏ quanh.
- Tránh **bóng tay** đổ lên giấy; nếu có thì bộ lọc vẫn bỏ được.
- Trên điện thoại nên bấm **📱 Camera máy** cho nét.` },
    { t: 'Bước 2 · Cắt viền và bẻ thẳng',
      a: `**Trang mới nạp vào giữ trọn ảnh gốc** — app cố ý **không tự cắt**, vì cắt thiếu một
góc giấy là không lấy lại được.

Bấm **✂️** dưới ảnh nhỏ, rồi:
- **Kéo 4 góc** vào đúng 4 góc tờ giấy. Có kính lúp phóng to chỗ đang kéo.
- Hoặc bấm **🔍 Tự nhận diện** rồi chỉ sửa lại góc nào lệch.

App **chỉnh thẳng phối cảnh**, nên trang chụp xiên ra hình chữ nhật vuông vắn, không chỉ cắt.

> Trang cần xoay thì **xoay trước, cắt sau** — xoay làm trang trở về trọn ảnh.` },
    { t: 'Bước 3 · Chọn bộ lọc đúng',
      a: `Khối **⚙ Bộ lọc & độ phân giải** ở mục **1 · Làm cho tất cả các trang** luôn hiện
sẵn. Mặc định là **Màu** — và với giấy tờ xe thì cứ để vậy: nó **giữ được con dấu đỏ và
chữ ký bút xanh**.

Đổi khi:
- Giấy có **watermark / chữ "BẢN SAO" in mờ / nền hoa văn** → **Màu — nét rõ**.
- Văn bản **đen trắng thuần**, cần file nhẹ nhất → **Đen trắng**.

> ⚠️ **Đừng dùng Đen trắng cho giấy có dấu đỏ** — nó sẽ **xoá sạch con dấu và chữ ký bút xanh**.

**Bấm vào ảnh nhỏ** để xem to, và đổi bộ lọc ngay trong khung xem. Nút **⇄ Ảnh gốc** cho thấy
bộ lọc đã làm được gì.` },
    { t: 'Bước 4 · Ký và đóng dấu (nếu cần)',
      a: `Thẻ **✍️ Ký · ghi chú · đóng dấu** — gạt công tắc ở đầu thẻ để mở thân thẻ.

Chọn trang, bấm mở, rồi đặt lên trang: **chữ ký** · **ghi chú chữ** · **dấu** · **ngày**.
Kéo để di chuyển, kéo góc để đổi cỡ.

Có ảnh chữ ký chụp sẵn trên giấy? Bấm **Tải ảnh chữ ký** — app **tự bỏ nền giấy**, giữ nguyên
màu mực.

> Chữ ký và dấu **không bị nung vào ảnh trang**, nên sửa hay bỏ lúc nào cũng được — kể cả sau
> khi đổi bộ lọc.` },
    { t: 'Bước 5 · Xuất, chia sẻ, đọc chữ',
      a: `Thẻ **Xuất & chia sẻ**:
- **PDF** — mọi trang một file. Khổ trang và tên file đặt trong khối ⚙ Tùy chọn.
- **JPG** — mỗi trang một ảnh.
- **📤 Chia sẻ** — gửi thẳng sang Zalo / email / Drive, **không qua máy chủ nào**.

Cần **tìm chữ trong file** thì xuống thẻ OCR, chọn tiếng Việt, rồi xuất
**PDF tìm kiếm được** — file vẫn trông như bản scan nhưng \`Ctrl+F\` tìm được chữ.

Muốn mở lại sau thì bấm **🗂 Tài liệu đã lưu → Lưu**.` }
  ]
},
{
  id: 'bai-5',
  t: '🎓 Nén video hiện trường xuống dưới 10MB',
  d: 'Clip 180MB thành file gửi được qua Zalo — 4 bước.',
  buoc: [
    { t: 'Bước 1 · Cắt trước, nén sau',
      a: `Vào **mục 5 · Xử lý video**, nạp clip.

**Cắt trước đã.** Hai lý do:
- Nén chạy **theo thời gian thật**: 3 phút video mất khoảng 3 phút nén. Cắt còn 40 giây thì
  nén mất 40 giây.
- Cùng một mức 10MB, video càng ngắn thì mỗi giây càng được nhiều dữ liệu, tức **càng nét**.

Cách cắt: đặt mốc **A** (phím **I**) và **B** (phím **O**), rồi bấm **✅ Chỉ giữ A → B**.
**Space** để phát/dừng, **,** **.** để lùi/tiến từng khung hình.` },
    { t: 'Bước 2 · Đặt dung lượng mong muốn',
      a: `Thẻ **Nén**, mục ① — để **Dung lượng mục tiêu** và **10MB** (đã là mặc định).

Nhìn khối **dự tính** ngay dưới: nó cho biết trước **dung lượng**, **khổ hình**, **số khung
hình** và **thời gian xử lý**.

Nếu khối dự tính **báo vàng**, nghĩa là video còn quá dài cho mức 10MB — **quay lại cắt ngắn
bớt**. App sẽ tự hạ số khung hình (60 → 30) trước khi hạ khổ hình, vì ảnh giám định cần **nét**
hơn là mượt.` },
    { t: 'Bước 3 · Chọn định dạng',
      a: `Mở khối **⚙ Tùy chọn** của thẻ Nén, mục ③ **Định dạng & codec**.

Chọn **MP4** nếu có — nó mở được ở mọi nơi và Zalo nhận tốt. App chỉ hiện những định dạng
**trình duyệt của bạn ghi được**.

Không có MP4 (Chrome cũ hơn 130) thì chỉ còn WebM; file WebM do trình duyệt ghi **có thể
thiếu tổng thời lượng**, nên vài ứng dụng hiện sai độ dài.

Nếu xin MP4 mà máy chỉ ghi được WebM, app **tự lùi và nói ra** — đuôi file luôn đúng nội dung
thật.` },
    { t: 'Bước 4 · Nén và kiểm tra',
      a: `Bấm nén, rồi **để trang hiện trên màn hình cho tới khi xong**.

> ⚠️ Chuyển sang tab khác, thu nhỏ cửa sổ hay để màn hình điện thoại tắt sẽ làm file ra
> **dừng hình** từng đoạn. App tự tạm dừng và chạy tiếp, nhưng để nó chạy liền một mạch là
> chắc nhất.

Xong thì:
- Xem **hai thẻ so sánh trước / sau** — dung lượng, khổ hình, chất lượng.
- Thẻ **Xuất**: ô **Gói .zip** đang tích sẵn, tiện đính kèm email. Hoặc bấm **📤 Chia sẻ** để
  gửi thẳng sang Zalo.

Tên file app tự đặt gồm tên gốc · \`nen10MB\` · **biển số** · ngày.` }
  ]
}
];

window.TL_KB = { mang: MANG, tudien: TUDIEN, boqua: BOQUA, muc: MUC, bai: BAI };

})();
