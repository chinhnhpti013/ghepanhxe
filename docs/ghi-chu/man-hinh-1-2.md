# Màn hình 1–2 — Lập bản ảnh · Xem & Xuất

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

### Quy trình 2 bước

**Bước 1 — Lập bản ảnh** (một cột, toàn chiều rộng; thông tin ở trên cùng rồi tới ảnh)

*Thẻ "Thông tin giám định"* chia thành **5 khung `.fsec` có đánh số**, mỗi khung một nhóm
thông tin (xem *Khung thông tin `.fsec`* ở phần hệ màu):
1. **Kiểu bản ảnh** (`#fLoai`, 3 lựa chọn: chi tiết thiệt hại · hiện trường/xác minh · giấy tờ xe)
   — `<select>` nằm **thẳng trong `.fsec`**, không bọc `.fg`, nên bộ style ô nhập phải kể thêm
   `.fsec > select`. Khung này chứa luôn `#giaytoNote`
2. **Hồ sơ & xe** — Số HSBT / Mã hồ sơ · Biển kiểm soát · Ngày giám định *(3 cột)*
3. **Nơi giám định & người thực hiện** — Tên ga-ra · Giám định viên · Phòng / Khu vực *(3 cột)*
4. **Bố cục trang in** (`#layoutSection`) — A4 dọc/ngang · Số ảnh trên mỗi trang *(2 cột)*;
   `#layoutHint` giờ là `<span class="tag">` nằm trong `.fsec-h`
5. **Biên bản giám định** (`#bbSwitchRow`, `.fsec.warm` nền vàng) — công tắc **`#fBbOn`** +
   **Tên Lái/chủ xe · Loại xe · Ngày tổn thất · Điện thoại GĐV** (`#ttRow`, lưới 3 cột nên ô
   thứ 4 xuống hàng) + dòng ghi chú `#ttHint`.
   Cả khung chỉ hiện khi `fLoai === 'chitiet'`; `#ttRow`/`#ttHint` chỉ hiện khi `bbEnabled()`.
   `updateSummaries()` cũng gọi `bbEnabled()` trước khi in các dòng tổn thất vào tóm tắt
   (bỏ tích rồi thì tóm tắt không được in lại tên lái xe đã gõ trước đó)

> Khung ⑤ đặt **cuối cùng** (sau Bố cục) chứ không phải ngay dưới Kiểu bản ảnh, để khi nó bị ẩn
> thì số thứ tự ①–④ của các khung còn lại không bị nhảy cóc.

Dưới cùng thẻ là khối **xem trước tiêu đề bản in** (`#loaiPreview`) — hiện đúng các dòng
sẽ in lên đầu mỗi trang PDF, cập nhật ngay khi gõ.

Ngày giám định dùng **một ô chọn ngày** (`#fNgayPick`) + nút *Hôm nay* / *Xóa*.
`#fNgay` là input **ẩn** giữ giá trị chuẩn `DD/MM/YYYY` dùng cho header, tóm tắt, hồ sơ và bản nháp —
hai ô luôn đồng bộ qua `onDatePick()` và `syncNgayPicker()`.
**Mặc định là ngày hôm nay** (bớt một thao tác mỗi hồ sơ): `init()` gọi **`fillTodayQuiet()`**,
`resetApp()` gọi `setToday()`. Phải dùng bản *quiet* lúc khởi động vì `setToday()` → `onDatePick()`
→ `scheduleDraftSave()`, mà lúc đó **chưa có ảnh** nên 1,5 giây sau `doDraftSave()` chạy nhánh
"không còn ảnh → xóa nháp" và **xóa đúng bản nháp `checkDraft()` vừa mời mở**.
**Ngày tổn thất** dùng đúng nếp đó: `#fNgayTtPick` + `#fNgayTt` (ẩn) + `onDateTtPick()` /
`clearDateTt()` / `syncNgayTtPicker()`.

### Nguồn ảnh từ camera (`#camModal`)
Nút `📷 Chụp ảnh` ở `.dz-btns` (trên ≤700px có `order:-1` + tô màu `--brand` vì ngoài hiện trường
đây là việc hay làm nhất) và nút `📷 Chụp thêm` ở thanh công cụ mỗi hạng mục đều gọi
`openCamera(gid?)`. Lớp phủ `.cam` dùng **màu cố định tối**, không theo token sáng/tối, vì khung
ngắm phải tối mới nhìn rõ hình camera — nên **đổi hệ màu không phải sửa khối này**.

> **Hộp này dùng chung với màn hình 4.** `openCamera(gid, mode)` nhận thêm `mode = 'scan'` và
> biến `camMode ∈ {photo, scan}` quyết định ảnh chụp được đi về đâu — xem
> *Màn hình 4 → Camera dùng chung*. Sửa hộp chụp thì phải thử cả hai đường.

Hai đường chụp dùng chung một hộp thoại:
- **Khung ngắm trong app** — `camStart()` xin `getUserMedia` với `{width/height: {ideal: CAM_IDEAL}}`,
  thử lần lượt từ ràng buộc chặt xuống lỏng (`deviceId` → `facingMode` → `true`) và **chạy 2 lượt**
  (lượt 2 sau 450ms) vì camera vừa bị nhả ở lần mở trước thường còn báo `NotReadableError`.
  `camShoot()` vẽ `videoWidth × videoHeight` ra canvas rồi `toBlob('image/jpeg', CAM_JPEG_Q)`.
  **Nháy trắng `.cam-flash` phải chạy NGAY khi bắt được khung hình**, không chờ `toBlob` —
  nén ảnh 8–12MP mất hơn 1 giây, nháy sau thì người dùng tưởng máy không nhận.
  `camUpdateInfo()` hiện kích thước ảnh sẽ chụp và cảnh báo vàng khi cạnh dài < `CAM_MIN_PX`
  (in A4 sẽ rỗ); nút đèn flash chỉ hiện khi `track.getCapabilities().torch`.
  **`closeCamera()`/`camStop()` phải `track.stop()`**, kẻo đèn camera sáng mãi sau khi đóng hộp.
- **`📱 Camera máy`** — `useNativeCam()` nhả camera rồi bấm `#camInput`
  (`<input capture="environment">`). Ảnh nét nhất (đủ cảm biến, có lấy nét/HDR) và là **đường duy
  nhất chạy được khi trang mở bằng `http://` trong mạng LAN** — `getUserMedia` đòi
  `isSecureContext` (https hoặc localhost), nên `openCamera()` kiểm tra trước và báo rõ cho
  người dùng thay vì để trình duyệt im lặng từ chối.

**Ảnh chụp được đặt tên theo nếp của `dat_ten_file.py`** — `{tên hạng mục}_{thứ tự}.jpg`
(`camNextName()`, nhóm `UNGROUPED` → `Anh chup_{n}.jpg`) — nhờ vậy **tiền tố số của hạng mục vẫn
quyết định bố cục và chú thích** y như ảnh chọn từ máy. Ô `#camGrp` chọn hạng mục đích, value là
**`g.src`** (không phải `g.id`) nên dựng lại droplist sau khi xóa ảnh/nhóm vẫn đúng;
`__new__` mở ô `#camGrpNew` để gõ tên mới (kèm tiền tố nếu cần), `camTargetGroup()` trả `null`
khi chưa gõ tên và `deleteEmptyGroup()` dọn hạng mục vừa tạo mà chụp lỗi. `_camLastSrc` nhớ hạng
mục dùng lần gần nhất. `addCapturedFiles()` vẫn đi qua **`intakeFiles()`** như mọi nguồn ảnh khác,
rồi `mkItem(f, '__cam/{src}/{seq}_{tên}')`. Dải `#camStrip` hiện ảnh vừa chụp, dấu ✕ gọi
`camUndo()` → `deleteOne()` để bỏ ngay ảnh chụp lỗi.

### Nguồn ảnh nhận file PDF (chỉ kiểu `giayto`)
`extAccepted()` / `pdfAllowed()` mở thêm đuôi `.pdf` khi `fLoai === 'giayto'`; `onLoaiChange()`
đổi `accept` của 4 input file, nhãn `#dzFmt` và nhãn `#btnPickImg`.
`intakeFiles()` là **cửa duy nhất** mọi file đi qua trước khi vào `state.groups`
(dùng bởi `mergeFiles()`, `#insertFile`, `#replaceFile`) — nó raster hóa PDF bằng
`pdfToImages()`: **một trang PDF = một File ảnh JPEG** (`PDF_RENDER_W`, nền trắng vì trang PDF
trong suốt). Nhờ vậy toàn bộ phần sau (thumbnail, chọn, xoay, chú thích, preview, `processImage`)
dùng chung một đường đi với ảnh thường — preview luôn khớp PDF xuất ra, và trang PDF được lưu
vào hồ sơ/bản nháp dưới dạng ảnh nên mở lại không cần pdf.js.

`pdfPageName()`: PDF nhiều trang có tiền tố đầy đủ `{chính}.{phụ}` thì trang `n` nhận tiền tố phụ
`{phụ}+n-1` (`1.1 Dang ky xe.pdf` 2 trang → `1.1 …(trang 1)` + `1.2 …(trang 2)` → chú thích
"mặt trước"/"mặt sau"). Chỉ đổi **chú thích**, không đổi bố cục vì mọi tiền tố cùng số đầu
dùng chung một luật `GIAYTO_RULES`. Đường dẫn ảnh có hậu tố `#p{n}` để không trùng `it.path`.

### Chi tiết phần ảnh (bước 1)
- Kéo thả / chọn thư mục (File System Access API, fallback `webkitdirectory`), chọn ảnh lẻ,
  hoặc **chụp thẳng bằng camera** (`📷 Chụp ảnh` → `#camModal`, xem mục riêng bên dưới)
- Mỗi **thư mục con = một hạng mục**; ảnh lẻ vào nhóm `Ảnh chưa phân loại`
- Chọn ảnh: **ô tick `.th-ck` luôn hiện ở góc trên-phải mỗi thẻ ảnh** (bấm = thêm/bớt,
  Shift+bấm = chọn dải qua `selRangeTo()`) · **ô tick 3 trạng thái `.grp-ck`** ở tiêu đề hạng mục
  (`toggleGroupSel()` / `paintGroupChecks()`: trống · `–` một phần · `✓` cả nhóm) ·
  nhấp vùng ảnh / Ctrl+nhấp / Shift+nhấp vẫn chọn như cũ. Một nút duy nhất `#btnSelAll`
  (`toggleSelectAll()`) tự đổi nhãn **Chọn tất cả (n) ⇄ Bỏ chọn (n)** trong `updateSelUI()`.
  **Đã bỏ hẳn chế độ khoanh chọn (marquee) và phím `L`** — nó là một *mode* vô hình, chỉ chạy bằng
  `mousedown` nên không dùng được trên cảm ứng; ô tick hiện sẵn tự nói lên là ảnh chọn được.
  Vùng chọn chỉ phục vụ **2 việc**: chú thích gộp và xóa nhiều ảnh
- Mỗi thẻ ảnh có 5 nút: 🖼️ **thay ảnh** (giữ nguyên vị trí + chú thích) · ↻ **xoay 90°** ·
  ＋ **chèn ảnh ngay sau** · 👁 **xem kích thước lớn** · 🗑 **xóa**
- **Ô nhập chú thích ngay dưới mỗi ảnh** — gõ trực tiếp, `Tab`/`Shift+Tab` sang ô kế tiếp,
  bỏ trống = dùng chú thích mặc định (hiện ở placeholder)
- **Dải nút phương án `.th-pa`** dưới mỗi ảnh — **Thay thế · Sửa chữa · Không** (`it.pa`,
  mặc định `'khong'`; `paOf(it)` chuẩn hóa giá trị cũ/thiếu). Ẩn/hiện bằng **class `bb-on` trên
  `<body>`** chứ không vẽ lại gallery. Đây là **nguồn duy nhất** của bảng hạng mục trong biên bản.
  Dải nút là **lưới 3 cột bằng nhau** (`display:grid`) và cho chữ xuống dòng, **không phải**
  `flex` + `white-space:nowrap` — thẻ ảnh trên điện thoại chỉ rộng ~150px nên chữ "Thay thế" dài
  hơn ô nút và tràn đè lên nút bên cạnh
- **Chú thích gộp** cho nhiều ảnh cùng lúc, có xem trước **AutoCorrect**
- **Một thanh công cụ duy nhất** (`.toolbar`) cho cả 3 nút `#btnSelAll` · `#btnBulkCap` ·
  `#btnDelSel` + chip `#chipSel`; nguồn chú thích mặc định tách ra khung `.fsec` riêng ở trên
- **Đã bỏ băng `#alertStats`** (`✅ n hạng mục — m ảnh`): con số đó đã có ở chip `#chipSrc` của thẻ
  *Nguồn ảnh* ngay phía trên và ở `#abMeta` dưới thanh nút. Phần duy nhất chưa có chỗ khác —
  số ảnh nhận dạng `0.` — nay ghép thẳng vào `#chipSrc`. `checkDraft()` cũng không còn ghi vào đó
  (lời mời mở bản nháp đã nằm ngay trên `.draft-bar`)

**Nguồn chú thích mặc định** — `state.capSrc ∈ {auto, file, folder}`, chọn bằng **dải nút
`.segm#capSrcSeg`** (3 nút *Tự động · Theo tên file ảnh · Theo tên hạng mục*) đặt trong một khung
`.fsec` riêng trên danh sách ảnh. **`setCapSrc(src)` nhận MỘT tham số** (trước đây là 2 công tắc
`#swFileName`/`#swFolderName` loại trừ nhau, phải tắt cả hai mới ra `auto` — không ai đoán được).
`syncCapSrcSwitches()` giữ nguyên tên nhưng giờ tô lại dải nút; **`init()` phải gọi nó** để nút
*Tự động* sáng ngay từ đầu. Hồ sơ cũ chỉ có `useFileName` → đọc thành `capSrc`; vẫn ghi cả 2 khóa.

**Chú thích mặc định** (`defaultCapOf`, dùng bởi cả placeholder và `capOf`):
`capSrc='file'` → tên file · `capSrc='folder'` → tên hạng mục · `capSrc='auto'` →
**tên giấy tờ theo tiền tố** `GIAYTO_NAMES` (chỉ kiểu `giayto`, và chỉ khi tên hạng mục còn tiền tố
số hoặc là `UNGROUPED` — đổi tên hạng mục thành tên không có tiền tố thì tên đó thắng) → tên hạng mục.

**Tên hạng mục / tên file làm chú thích phải qua `capName()`** — `lettersOnly()` đổi mọi ký tự
không phải chữ (chữ số, dấu câu, `_`) thành khoảng trắng rồi gộp lại; rỗng thì giữ tên gốc để
chú thích không trống. Số thứ tự vẫn do `capLine()` sinh ở đầu, nên `1. Cốp sau lõm bẹp, rách_2`
→ `5. Cốp sau lõm bẹp rách`. **Không áp dụng** cho `GIAYTO_NAMES` (chứa "A4"/"A5") và cho chú thích
người dùng tự gõ. Python: `letters_only()` / `cap_name()` gọi trong `load_images_with_captions()`
(cả `--thuyet-minh hang-muc` và `ten-file`, không áp cho `--captions`).

**Số thứ tự ảnh**: `buildPages()` bọc `buildPagesRaw()` và gán `cell.no` chạy liên tục qua các trang
(trái→phải, trên→dưới). `capLine(cell)` = `"{no}. {cap}"` dùng cho **cả PDF và preview**;
`printNoMap()` cho thẻ ảnh bước 1 **hiện đúng số sẽ in**. Python: `build_pages()` bọc
`_build_pages_raw()` và trả cell 4 phần tử `(fpath, cap, rot, no)`; `draw_image_grid()` ghép
`f"{no}. {caption}"`.

**Xuất file ở bước 2** — `generatePDF(opts)` nhận `{scale, jpegQ, onProg}` và **trả về bytes**
(không còn tự gán `state.pdfBytes`):
- *file gốc*: `scale = PDF_DPI/72` (**300 DPI**, chuẩn in) + `jpegQ = PDF_JPEG_Q` (**0,95**) →
  `embedJpg`. Nghe ngược mà đúng: PNG của ảnh chụp nặng ~2 byte/điểm ảnh, nên 300 DPI dạng PNG
  cho file hàng chục MB và dựng rất chậm; JPEG 0,95 ở 300 DPI vừa **nét gấp đôi** bản cũ
  (`scale 2` = 144 DPI) vừa cho file **gần như cùng dung lượng** (đo trên ảnh như ảnh chụp,
  một ô 272×190pt: PNG 144 DPI 314KB → JPEG 0,95 300 DPI 399KB, mà số điểm ảnh gấp 4).
  Nền trong suốt của PNG không mất gì: trang PDF vốn trắng, mà `processImage()` tô trắng đúng
  màu trang trước khi vẽ. Nhánh PNG (`jpegQ: 0`) **vẫn còn** cho ai cần bản không mất dữ liệu;
- *PDF nén*: **4 mức người dùng tự chọn** ở droplist `#smallLvl`, nguồn sự thật là hằng
  `SMALL_LEVELS` (`vua` 180 DPI/0,90 · `tb` 130 DPI/0,82 · `manh` 90 DPI/0,72 · `auto`).
  `fillSmallLevels()` dựng droplist (gọi ở `init()`), `onSmallLvl()` viết dòng `#smallHint`,
  `smallLvl()` trả mức đang chọn. Mức `auto` là đường cũ: chạy lại `generatePDF` theo
  `SMALL_STEPS` (6 mức hạ dần), **dừng ở mức đầu tiên** ≤ `MAX_SMALL` (10MB).
  3 mức cố định **có thể cho file trên 10MB** — nói rõ ở `#dlNote` chứ **không nén tiếp**,
  vì người dùng đã tự chọn chất lượng. Mỗi mức cache riêng ở **`state.smallCache[lv]`**
  (khóa `state.smallBytes` cũ đã bỏ), tên file mang hậu tố `_nen-{sfx}.pdf`;
- *ảnh JPG*: `downloadJPG()` raster hóa **chính file PDF** bằng pdf.js ở `JPG_DPI` nên khớp 100%
  bản in; 1 trang → tải thẳng `.jpg`, nhiều trang → `zipStore()` (ZIP store, `crc32` tự viết,
  cờ UTF-8 cho tên file tiếng Việt). Luôn `state.pdfBytes.slice()` khi đưa cho pdf.js vì worker
  có thể lấy quyền sở hữu buffer.

**Thu ảnh & làm nét — `processImage()`** (dùng chung cho PDF *và* preview, nên preview luôn
khớp bản in):
1. **Không bao giờ phóng to quá ảnh thật** — `SCALE` bị kẹp bởi `max(srcW/targetWpt, srcH/targetHpt)`.
   Ảnh scan 600px hay ảnh chụp màn hình dựng ở 300 DPI chỉ cho một bản phóng to nhoè và một file
   nặng gấp mấy lần, không thêm một chi tiết nào. Đo thật: ảnh 300×200 → canvas 300×210 (4KB)
   thay vì 1133×792 (~50KB).
2. **`fitCanvas()` hạ dần TỪNG NỬA** rồi mới về khổ cuối. `drawImage` thu một lượt từ 2400px
   xuống 560px chỉ lấy mẫu thưa → ảnh nhoè và rỗ moiré. Đo trên ảnh kẻ sọc 1px, so với phép
   trung bình hộp chính xác: **RMS 26,9 → 18,4**.
3. **`sharpenCanvas(cv, IMG_SHARPEN)`** — unsharp mask bán kính 1px, chạy trên canvas **đục**
   ngay sau khi thu và **trước** khi cắt bo góc (làm sau thì phép làm mờ kéo nền trong suốt ở 4
   góc thành vệt sẫm). Chỉ chạy khi ảnh bị thu đáng kể (`k < .92`). Đo: độ lệch chuẩn độ sáng
   55,6 → 74,3 mà sai số so với trung bình hộp gần như không đổi (18,4 → 18,7).

**AutoCorrect chú thích** (`normalizeCaption`): gộp khoảng trắng thừa, viết hoa chữ đầu và
chữ đầu sau dấu `. ! ? …`. Chạy khi rời ô nhập và khi áp dụng chú thích gộp.
**KHÔNG chạy cho chú thích mặc định** lấy từ tên file / tên hạng mục — tên viết thường thì
in ra vẫn viết thường, vì đó là tên người dùng tự đặt cho thư mục, không phải câu họ gõ.
`tests/test8.mjs` khóa đúng điều này; đừng "sửa cho đẹp" bằng cách gọi thêm `normalizeCaption()`
trong `defaultCapOf()`.

Bản Python (`normalize_caption`) dùng `[\W_]` chứ **không** phải `[^\w]`: dấu gạch dưới nằm
trong `\w` của Python, nên `[^\w]` làm chú thích mở đầu bằng `_` không được viết hoa, lệch
với `[^\p{L}\p{N}]` của bản web. Đã đo trên 7 chuỗi — hai bên giờ ra **y hệt nhau**.

**Mô hình dữ liệu ảnh**: `state.groups[].items[] = {id, bid, file, path, cap, rot, pa}` — sửa trực tiếp,
**không dựng lại từ danh sách file**, nhờ vậy giữ được thứ tự chèn, ảnh đã thay, góc xoay và chú thích riêng.
`bid` đổi mỗi lần thay file, dùng làm khóa lưu ảnh của bản nháp.

**Bản nháp tự lưu**: mọi thay đổi được ghi vào IndexedDB sau 1,5 giây (debounce).
Ảnh (blob) nằm ở store `draft_blobs` ghi **một lần cho mỗi `bid`**; phần mô tả nằm ở `draft_meta`
và chỉ vài KB — nhờ vậy gõ chú thích không phải ghi lại toàn bộ ảnh. Blob mồ côi được dọn khi
tập ảnh thay đổi. Mở lại app mà còn bản nháp thì có thanh mời **Mở bản nháp** / **Xóa nháp**.

### Lưu hồ sơ trên máy (IndexedDB)
- DB `pti_ghepanh` (**v4**) với 5 store: `records` (hồ sơ lưu tay) · `draft_meta` + `draft_blobs`
  (bản nháp tự lưu) · `scans` (tài liệu của màn hình 4) · `vlogs` (lịch sử xử lý video của
  màn hình 5 — **chỉ thông tin, không giữ video**) — xem mục riêng của từng màn hình
- **`openDB()` phải có cả `onblocked` và `onversionchange`.** Một tab khác còn giữ bản DB cũ
  thì `indexedDB.open()` phát **`blocked`** và **không** phát `success` lẫn `error` — thiếu
  nhánh đó thì Promise treo mãi, nên hồ sơ, bản nháp, tài liệu quét và lịch sử video đều
  **lặng lẽ không nạp mà không báo gì**. `onblocked` nay `reject` kèm câu mời đóng các tab
  khác; `onversionchange` thì `close()` để chính tab này không chặn tab đang xin nâng bản.
  App vốn khuyến khích nhiều tab (bộ đếm đếm số tab đang mở), nên đây là tình huống thật.
  Các nhánh `onupgradeneeded` đều hỏi `contains()` trước nên nâng từ bản nào cũng chạy đúng
- Lưu thông tin + ảnh (Blob) ngay trong trình duyệt, **không tải lên internet**
- Mở lại / tìm kiếm (theo mã hồ sơ, BKS, ga-ra, GĐV) / xóa qua nút 🗂️
- Hồ sơ lưu kèm `loaiXe` + `sdtGdv` (hồ sơ cũ thiếu `sdtGdv` thì lấy lại từ `pti_gdv_tel`
  theo tên GĐV), và kèm `cap`, `rot`, `pa` của từng ảnh; khi mở lại dùng đường dẫn giả
  `{chỉ số nhóm}/{tên hạng mục}/{tên file}` để vẫn thêm/bớt ảnh tiếp được
