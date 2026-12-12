# Kiểm thử ngoài trình duyệt — `tests/`

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

Bộ test **nằm trong repo**: `cd tests && npm install && npm test` (xem `tests/README.md`).
Nó **trích ba khối `<script>` cuối của `index.html`** — tìm theo dấu mốc `MÀN HÌNH 3` /
`MÀN HÌNH 4` / `MÀN HÌNH 5` trong chú thích, **không** lấy theo thứ tự — rồi chạy bằng
**Node + `vm.runInThisContext`** với `$`/`document` giả lập; không có bản sao mã nguồn nào,
nên sửa app là test theo ngay. Riêng `test6.mjs` cắt **hai đoạn giữa** khối màn hình 1–2 —
`DÁN THÔNG TIN TỪ MÀN HÌNH HỒ SƠ BỒI THƯỜNG` → `Hộp thoại dán`, và
`Dán ẢNH CHỤP MÀN HÌNH hồ sơ` → `Kéo một ảnh thả thẳng vào khung dán` — vì phần còn lại của
khối đó (và hai dòng gắn listener kéo-thả ở cuối đoạn sau) đụng DOM ngay lúc nạp.
`test7.mjs` thì **không phải cắt gì** — trợ lý nằm ở file riêng, nó nạp thẳng
`assets/tro-ly-kb.js` + `assets/tro-ly.js` với một DOM giả có `readyState === 'loading'`,
nên cửa sổ chat không được dựng mà `window.TroLy` vẫn đủ để kiểm.

`test8.mjs` cắt **THEO TÊN**, không theo dấu mốc: các hàm lõi của màn hình 1–2 nằm rải
trên ba khối script và xen giữa rất nhiều mã đụng DOM, nên cắt theo đoạn là không được.
Hàm `grab(name)` của nó dựa vào một nếp **có thật của `index.html`**: mọi khai báo
top-level bắt đầu ở **cột 0** và khối của nó kết thúc bằng một dòng mở đầu `}` / `};` / `];`
cũng ở cột 0 — đúng nếp mà `check.py` đã dựa vào để tìm tên trùng. Nhờ vậy không cần một
bộ phân tích cú pháp JavaScript, và **đổi tên hàm trong app thì test báo lỗi ngay**
(`khong tim thay khai bao "…"`) thay vì âm thầm kiểm một bản cũ. DOM giả chỉ cần
`$(id).value`, `state`, `bb` và `esc` — đó là tất cả những gì nhóm hàm này đụng tới.

> **Giữ nếp cột 0 cho các khai báo top-level.** Thụt lề một `function` top-level vào
> trong, hoặc đóng khối bằng một dòng có thụt lề, thì `grab()` không tìm thấy chỗ kết
> thúc và `test8.mjs` **đứng ngay ở bước nạp**. `check.py` cũng mất khả năng báo tên trùng.

| File | Kiểm gì |
|---|---|
| `test.mjs` | hàm tiện ích · đọc ZIP · Word/Excel → PDF (pdf-lib **giả lập**, ghi lại mọi lệnh vẽ) |
| `test2.mjs` | 6 công cụ PDF + Office → PDF + luồng giao diện (pdf-lib **thật** + font thật) · **công tắc gấp gọn `tzOpt`** (mặc định ẩn · nhớ vào `localStorage` · `split`/`pages` luôn mở) — 23 mục |
| `test3.mjs` | nén PDF · PDF→ảnh · ảnh→PDF · đổi định dạng ảnh (**node-canvas** + **pdfjs-dist**) — 13 mục |
| `test4.mjs` | **màn hình 4**: ma trận phối cảnh · tìm mép giấy (kèm **bản scan sẵn: không cắt theo đường kẻ bảng**) · chỉnh thẳng · 4 bộ lọc còn được chọn (riêng `cbw` có 2 phép thử: con dấu đỏ · xoá watermark + giữ nét nguyên bản — hai phép thử này gọi thẳng `scEnhance(…,'bw'/'color')` làm mốc so sánh) · **hai bộ lọc đã bỏ** (`bw`/`color` không còn trong `SC_FILTS`, không còn `<option>` viết tay, tài liệu cũ lùi về mặc định) · nạp trang → xuất PDF/JPG · dấu & ghi chú · .txt/.docx/PDF tìm kiếm được · **nạp PDF giữ trọn trang** · **bộ nhớ trang đã chỉnh thẳng (khớp từng byte)** · xoay trang · chạy thử hai lớp phủ · **trang mới giữ trọn ảnh gốc + 🔍 dò lại cắt đúng tờ giấy** · **bộ lọc mặc định** · **thẻ Ký · ghi chú · đóng dấu** · **tải ảnh chữ ký có sẵn** (bỏ nền giấy kể cả chỗ có bóng · giữ PNG trong suốt · từ chối đuôi lạ) · **hai khối tùy chọn gấp gọn** (mặc định ẩn · `scRender()` không đóng mất khối đang mở) · **khối ⚙ Bộ lọc & độ phân giải luôn hiện** (không còn `scPgOpt{On,Bd,Tag}` trong `index.html`) · **hai thẻ gấp gọn cả thân** (*Ký · ghi chú · đóng dấu* và *Chỉnh sửa file PDF*: thân đóng sẵn, đầu thẻ + chip ở lại) — 43 mục |
| `test5.mjs` | **màn hình 5**: mốc thời gian (kể cả bẫy làm tròn 12,999s) · đại số các đoạn cắt · luồng cắt đầu/cuối/giữa/chia/nhiều đoạn · khổ hình ra (crop · xoay · cạnh ngắn · cạnh chẵn · không phóng to) · quy dung lượng mục tiêu ra bitrate (+ kiểm ngược, sàn bitrate, tự hạ khổ hình) · dò định dạng-codec với `isTypeSupported` giả lập · đọc .srt/.vtt · danh sách việc xuất (ghép · cả loạt · mỗi đoạn một file) · tên file tự tạo · **vẽ một khung hình** bằng node-canvas (cắt khung · xoay · lật · giữ tỷ lệ · chữ · phụ đề) · chụp ảnh · lịch sử · **công tắc ẩn/hiện thẻ Nâng cao** (tắt thì cắt khung/xoay/chữ/phụ đề/tốc độ ngừng tác dụng · cài đặt không bị xóa · đầu thẻ ở lại · **không nhớ vào localStorage**, mặc định là `đang tắt · không bắt buộc`) · **nhịp khung & chất lượng** (vdAutoFps hạ 60→30 FPS để giữ khổ hình · sàn 30 FPS · vdProg giữ vạch) · **gói .zip** (đọc lại bằng tzUnzip, khớp từng byte, kiểu store · tên file · ngưỡng VD_ZIP_MAX) · **thời lượng file ra** (đã bỏ ô Chạy nhanh: không còn khóa `turbo` lẫn ô #vdTurbo · tắt tiếng không rút ngắn file · chỉ `o.speed` mới rút ngắn · dự tính thời gian xử lý = thời lượng file ra) · **khối tùy chọn gấp gọn `vdEncOpt`** (mặc định ẩn · ẩn mà ô *Độ phân giải* VẪN có tác dụng — khác công tắc Nâng cao) — 82 mục |
| `test6.mjs` | **màn hình 1 · dán ẢNH chụp màn hình hồ sơ**: 3 dạng chữ hay gặp (nhãn:giá trị · nhãn trên/giá trị dưới · bảng có tab + 2 cặp một dòng) · 4 nhãn gài bẫy (*Điện thoại GĐV* · *Điện thoại chủ xe* · *Địa chỉ chủ xe* · *Địa điểm tổn thất*) · cả một màn hình hồ sơ 21 dòng ra đúng 10 ô · biển số (9 dạng, kể cả `29A12345` và `14B1-234.56`) · mã hồ sơ giữ nguyên dấu phân cách · ngày (6 dạng) · điện thoại (5 dạng) · **hộp dán chỉ nhận ảnh** (không còn `pasteSrc` lẫn `openPaste(txt)` · có `#pstDrop`/`#pstShots` · listener không tách chữ nữa) · **đúng màn hình hồ sơ PTI** (dòng *Số hồ sơ + Mã GĐV* · ô *Diễn biến tai nạn* ra tên lái xe · bốn nhãn chứa chữ “Gara” · bôi đen cả trang chỉ còn nhãn thì không nhận bừa · **trọn màn hình “Tiếp nhận hồ sơ và báo giá” ra đúng 5 ô người dùng đòi** · *Ngày nhập Call* không chen vào ô Ngày giám định) · **bảng mã GĐV** (7 mã ra 7 tên · chép hoa/thường lẫn lộn · OCR chen dấu cách vào giữa mã · mã lạ trả rỗng · tên người thật giữ nguyên) · **bảng mã người dùng tự gán** (thắng bảng cài sẵn · mã có gạch nối · có tác dụng ngay trong `pstParse` · `_pstGdvMiss` nhớ mã lạ và đặt lại mỗi lượt đọc) · **đọc ảnh chụp màn hình** (gộp từ thành ô · tách ô theo khoảng trống · ghép nhãn-trên/giá-trị-dưới đúng cột · giá trị cách quá xa thì không ghép · bỏ từ đọc kém · ảnh → `pstParse` ra 3 ô · **ô nhập canh phải vẫn ghép đúng cột** · cột có hai ô thì không ghép) · **Số HSBT dài** (7 đường vào: có/không dấu hai chấm · dính mã GĐV · dấu cách quanh `/` · không nhãn · nhãn hỏng · nhãn trên giá trị dưới; `Ngày nhập Call` vẫn bị chặn; ô chữ tự do không bị cắt bừa) · **mã GĐV cùng dòng với số hồ sơ** (9 đường vào: 1 hay 2+ dấu cách · mất dấu hai chấm · nhãn trên mã dưới · mã trơ trọi · dấu cách giữa mã; mã lạ vẫn mời gán tên · 5 dòng chữ tự do không bị băm · ga-ra cần phép thử tên doanh nghiệp) · **mã hoa/thường lẫn lộn không thành tên** · **hộp hỏi tên cho mã lạ** (lưu mã + tên · chip tên đã có · một tên nhiều mã · mở từ bảng dán thì quay lại · Bỏ qua/tên trống thì không lưu) · **dãy số hồ sơ bị OCR tách rời** (6 kiểu tách · cặp ghép chỉ có nửa dãy thì vá lại từ cả khối · nửa sau cũng vá được · 5 chốt an toàn: nhãn dính liền · ngày đứng sau · dãy số bên cạnh) · **mã GĐV không có chữ số** (`SONPT` · `SonPT` · `SON PT` · nhãn nói "mã" thì chữ thường cũng là mã · tên một tiếng và tên hai tiếng không dấu **không** thành mã · `_pstGdvSrc` nhớ mã đã đọc) — 85 mục |
| `test7.mjs` | **trợ lý hướng dẫn (chatbot)**: kho hỏi đáp toàn vẹn (131 mục, không trùng mã, **mọi `[[id]]` · `lk` · `{{bai:…}}` đều có đích**, không mảng nào rỗng) · bỏ dấu (kể cả `đ`) · tách từ · khái niệm đồng nghĩa · **59 câu hỏi tự do ra đúng mục, câu nào cũng *chắc*** · mọi mục tự tìm lại được bằng chính câu hỏi của nó · lọc theo mảng · **không đoán bừa** (chữ vô nghĩa và câu ngoài phạm vi phải ra *chưa chắc*; `TL_COV ≥ 0,45`; 4 câu từng bị một mục dài cướp) · markdown-lite (bảng · khối mã · trích dẫn · dòng tiếp của một mục · 4 thẻ hành động · **không lọt thẻ HTML** · dấu `*` trong `` `mã` `` không thành chữ đậm · dựng cả kho ra ~100KB HTML) · `window.TroLy` đủ hàm · ba trang đều nạp `assets/tro-ly.js` — 26 mục |
| `test8.mjs` | **màn hình 1–2 · phần LÕI của cả dự án**: phân trang (13 ảnh → 3 trang · ghép liên tục qua nhiều hạng mục · `chitiet` xếp y `hientruong` vì tiền tố `0.` đã bỏ · số ảnh/trang lạ lùi về mặc định · **bảng `GRID` chốt nguyên văn** và **lưới thuận chiều trang** — `cols×rows = per` một mình KHÔNG đủ, 4×3 cũng bằng 12) · số thứ tự ảnh liên tục qua các trang + `capLine` + `printNoMap` khớp nhau · **bố cục tự động `giayto`** (đúng ví dụ 7 file → 3 trang của `huong-dan.html` mục A4 · 2.x · 3.x · ≥4 · dồn chung trang khác hạng mục · tiền tố lấy từ tên thư mục · ảnh không tiền tố xuống cuối · tên máy ảnh `20261114_…` không thành tiền tố) · chú thích mặc định (`capName` bỏ chữ số · 3 nguồn `capSrc` · chú thích tự gõ thắng · `GIAYTO_NAMES` giữ "A4"/"A5" · đổi tên hạng mục thì tên đó thắng · **mặc định KHÔNG chạy AutoCorrect**) · header 3 dòng (cỡ 15/14/14 · dòng 2–3 cùng nhóm `b` · `Địa điểm tại Gara` chỉ ở `chitiet` · thiếu mã hồ sơ/ngày thì bỏ hẳn đoạn · chế độ xem trước `{…}`) · `normLoai` · `footerText` · **bảng hạng mục biên bản** (gộp theo `tên|phương án` · thứ tự ảnh · `UNGROUPED` lấy `capOf` · `bbSyncRows` giữ cả lựa chọn `—` rỗng · `bbSyncRows(true)` đặt lại) — 50 mục |
| `check.py` | **chạy** `node --check` từng khối `<script>` · báo tên khai báo trùng giữa các khối · soát **mọi thứ dùng chung** giữa `index.html` và `ghep_anh.py`: **14 hằng** thiết kế PDF (`FOOTER_FS` · `FOOT_SKEW` · `SITE_URL` · lề · header · chân trang · chú thích · khoảng cách ô · logo · `HEAD_X` · `SEG_GAP` · `HEAD_PAD` · `LINE_SP`) · **6 bảng** (`GRID` · `PERPAGE_DEFAULT` · `GIAYTO_RULES` · `GIAYTO_BIG` · `PDF_NAME` ↔ `PDF_NAME_MAP` · `LOAI_MAP` ↔ `LOAI_GD_MAP`) · **màu in `#1976D2` ở cả 7 chỗ** (token `--print` · 3 rule CSS của trang A4 xem trước · `BLUE()` · `BLUE_HEADER` · `BLUE_CAPTION`) |
| `check_ids.py` | mọi `$('id')` của màn hình 3, **4 và 5** có id thật · mọi `onclick=` có hàm thật |

**Năm bẫy đã sửa, đừng lặp lại:**
1. **Phải dùng `runInThisContext`, không dùng `vm.createContext`** ở `test2`/`test3`/`test4` — pdf-lib kiểm
   `instanceof Array`, mà mảng tạo trong realm khác sẽ không qua được phép kiểm đó. Riêng `test.mjs`
   dùng pdf-lib giả lập nên `createContext` vẫn được.
2. **File mẫu trong `docs/` đều bị gitignore** (tài liệu nội bộ; `bien_ban_giam_dinh.pdf` có dữ liệu
   khách thật), nên bản clone từ GitHub không có. Thiếu file mẫu phải **in dấu `–` rồi bỏ qua**,
   không được tính là lỗi và không được `process.exit(1)`. Mọi file kết quả ghi vào **`tests/.out/`**
   (đã gitignore) — chúng dẫn xuất từ tài liệu có dữ liệu thật, đừng để lọt lên repo public.
3. Nhận diện định danh JS phải dùng **`(?![\w$])` chứ không phải `\b`** — `$` không phải ký tự chữ
   nên `\b` không thấy biên giới sau nó, và `check_ids.py` từng báo oan là hàm `$` thiếu định nghĩa.
4. **`localStorage` và `navigator` của Node 24 là thuộc tính chỉ đọc của `globalThis`** —
   `Object.assign(globalThis, {…})` ném lỗi, phải đặt bằng `Object.defineProperty`.
5. **`scIntake()` tự gọi `scRunQueue()`**, nên gọi `scRunQueue()` lần nữa trả về ngay (cờ
   `_scRunning`). Phép thử phải đợi `scn.busy` hạ xuống bằng `waitIdle()` của `test4.mjs`.

**Màn hình 5 chỉ kiểm được phần toán và phần luật**: `MediaRecorder`, `canvas.captureStream()`
và `AudioContext` là của trình duyệt, Node không có — việc nén thật, tiếng và tiến trình
**phải thử bằng mắt trong Chrome**.

`npm run t3`, `npm run t4` và `npm run t5` cần biên dịch node-canvas; máy không có bộ build C++ thì bỏ chúng
và kiểm các phần cần canvas bằng mắt trong trình duyệt. `package-lock.json` **được commit** để ghim `pdfjs-dist`
đúng bản `PDFJS_VER` mà app nạp từ CDN.
