# Kiểu bản ảnh · phân trang · thông số thiết kế PDF · bẫy kỹ thuật

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

## Kiểu bản ảnh & logic phân trang

| Kiểu (`--loai`) | Tiêu đề header | Phân trang |
|---|---|---|
| `chitiet` | Giám định chi tiết xe ô tô BKS | Toàn bộ ảnh ghép liên tục (web app). **Python vẫn tách prefix `0.` ra trang đầu riêng** — xem ghi chú dưới bảng |
| `hientruong` | Giám định hiện trường xe ô tô BKS | Toàn bộ ảnh ghép liên tục |
| `giayto` | Giám định giấy tờ xe ô tô BKS | **Bố cục tự động theo tiền tố số** — trộn được trang ngang và dọc trong cùng file |
| `xacminh` | Ảnh xác minh hiện trường xe ô tô BKS | Toàn bộ ảnh ghép liên tục |

> Droplist của web app chỉ còn **3 lựa chọn**: `chitiet` · `hientruong` (gộp hiện trường + xác minh
> hiện trường) · `giayto`. Kiểu `xacminh` chỉ còn dùng cho luồng Python (`--loai xacminh`) và cho
> hồ sơ/bản nháp cũ — mở lại thì `normLoai()` trong `index.html` gộp về `hientruong`.

> ### Tiền tố `0.` — web app đã BỎ, Python thì chưa
> Người dùng yêu cầu (05/12/2026) **bỏ hẳn việc tự nhận diện thư mục con `0.`** ở khung
> *Nguồn ảnh*: **thứ tự hạng mục bắt đầu từ thư mục `1.`**. Vì vậy trong `index.html` không còn
> `/^0/.test(g.src)` ở bất cứ đâu — mất cả ba thứ đi kèm: trang đầu riêng của `chitiet`
> (`buildPagesRaw` nay dùng chung nhánh "ghép liên tục" với `hientruong`/`xacminh`), class
> **`.grp.is-cover`** (tiêu đề hạng mục nền vàng + vạch xanh lá) và chip *"0. Nhận dạng"* /
> hai dòng tóm tắt *"Ảnh nhận dạng xe (0.)"* + *"Ảnh hạng mục"* (tóm tắt `chitiet` nay in
> **`Tổng ảnh`** như `hientruong`). Chip `#chipSrc` cũng không còn đoạn
> `(n nhận dạng + m hạng mục)`.
>
> `sortGroupsOrder()` **không đổi**: nó vẫn xếp theo con số đầu tên, nên thư mục `0.` còn sót
> lại chỉ đứng đầu như một hạng mục thường — đúng ý "bỏ chức năng tự nhận diện".
>
> **`ghep_anh.py` thì GIỮ NGUYÊN** nếp cũ (`build_pages()` còn tách `cover`/`main`), vì yêu cầu
> nói đúng về khung *Nguồn ảnh* của web app, mà luồng Python không có khung đó. Đây là chỗ
> **duy nhất** hai bản phân trang khác nhau — đừng "sửa cho khớp" bên nào mà không hỏi lại.

Bố cục tự động của `giayto` — đọc tiền tố `{chính}.{phụ}` của **tên ảnh**
(không có thì lấy tiền tố **tên thư mục**); tiền tố phụ bỏ trống được coi như `.1`:

| Tiền tố | Giấy tờ | Bố cục |
|---|---|---|
| `1.1`–`1.4` | Đăng ký xe, bằng lái (mặt trước/sau) | 4 ảnh/trang **A4 ngang** (2×2) |
| `1.5`–`1.6` | Căn cước công dân lái xe | 4 ảnh/trang **A4 ngang** (2×2) |
| `2.x` | Giấy chứng nhận đăng kiểm / bảo hiểm khổ A5 | 2 ảnh/trang **A4 dọc** (1×2) |
| `3.x` | Ảnh xác minh bằng lái | 4 ảnh/trang **A4 dọc** (2×2) |
| `4` trở lên | Bảo hiểm A4, kiểm định XCG, biên bản bàn giao, xác nhận ngân hàng… | 1 ảnh/trang **A4 dọc** |
| không có tiền tố | Giấy tờ khác — chú thích nhập tay | bố cục **người dùng tự chọn** (`layout` + số ảnh/trang) |

- **Ảnh cùng bố cục được dồn chung trang**, kể cả khi ở khác hạng mục — nhờ vậy `1.1`→`1.4`
  (mỗi loại 1 ảnh) nằm gọn trên MỘT trang 4 ảnh/trang ngang, `1.5`/`1.6` ghép tiếp vào trang sau.
  Thứ tự các khối trang theo tiền tố nhỏ nhất của khối, ảnh không tiền tố xuống cuối.
- Chỉ nhận tiền tố **1–2 chữ số** để tên máy ảnh kiểu `20261114_123.jpg` không bị hiểu là tiền tố.
- Tên giấy tờ theo tiền tố (`GIAYTO_NAMES` / bảng trên) chỉ dùng làm **chú thích mặc định cho
  ảnh chưa thuộc hạng mục nào**; ảnh nằm trong thư mục có tên thì vẫn lấy tên thư mục.

Chỉ `chitiet` có dòng 3 là `Địa điểm tại Gara : {ga_ra}`; 3 loại còn lại in thẳng `{ga_ra}`.

### Số ảnh trên mỗi trang → lưới (cols × rows)

| Layout | Số ảnh hợp lệ |
|---|---|
| `doc` (A4 dọc) | 1(1×1) · 2(1×2) · 3(1×3) · 4(2×2) · **6(2×3) mặc định** · 8(2×4) · 9(3×3) · 12(3×4) |
| `ngang` (A4 ngang) | 1(1×1) · 2(2×1) · **4(2×2) mặc định** · 6(3×2) · 8(4×2) · 9(3×3) |

Bảng này tồn tại **2 nơi và phải luôn khớp nhau**: hằng `GRID` trong `index.html` và trong `ghep_anh.py`.
Bảng bố cục tự động của `giayto` cũng vậy: `GIAYTO_RULES` / `GIAYTO_BIG` ở cả 2 file, cùng với
`getPrefixPair()` (web) ↔ `file_prefix()` (Python) và `giaytoSpec()` ↔ `giayto_spec()`.

---

## Thông số thiết kế PDF

| Tham số | Giá trị |
|---|---|
| Font | Be Vietnam Pro (Regular + Bold) |
| Màu header / caption | `#1976D2` (xanh dương nhạt), chữ trắng |
| Header | `20mm`, **dán sát mép trên trang** (không chừa lề) · khoảng trắng header→ảnh `3mm` |
| Logo PTI SOS | `17mm × 17mm`, góc trái header (vừa trong 20mm) |
| Ảnh trong ô | **Thu vừa khung (contain), canh giữa, không cắt mép, không tự xoay** |
| Độ phân giải ảnh (web) | `PDF_DPI` = **300 DPI** · `PDF_JPEG_Q` = **0,95** · thu từng nửa (`fitCanvas`) + unsharp 1px (`IMG_SHARPEN` = 0,42) · **không phóng to quá ảnh thật**. Python vẫn nạp ảnh gốc qua `ImageReader` nên không có tham số tương ứng |
| Bo góc ảnh | 4% cạnh ngắn của vùng ảnh vẽ ra · khoảng cách ô `2mm` · lề `8mm` |
| Footer | **Ba đoạn, tất cả CHỮ NGHIÊNG**: tên **Phòng / Khu vực** (xám trái) · **`Website : {SITE_URL}`** (xám giữa) · `{trang}/{tổng trang}` (xanh phải). `C.FOOTER_FS` / `FOOTER_FS` = **13 × 2/3 × 2/3 ≈ 5,78pt** — xem *Chân trang* bên dưới |
| Caption | 14pt, tự thu nhỏ nếu tràn |
| Tiêu đề header | **căn trái**, cách mép phải logo `C.HEAD_X` / `HEAD_X_MM` = **12mm** · **3 dòng**: ① `{loại} : {BKS}  -  Ngày: {ngày}` 15pt Bold · ② `Số HSBT: {mã hồ sơ}` + **cách 10mm** + `{GĐV}` (cùng một dòng, 14pt) · ③ `{ga-ra}` 14pt |
| Khoảng cách 2 đoạn trên dòng 2 | `C.SEG_GAP` / `HEAD_SEG_MM` = **10mm** — giữ nguyên khi dòng bị co |
| Thu nhỏ tiêu đề | tự co theo `headerMetrics()` / `fit` để vừa 20mm — khối 3 dòng (15+14+14) cao ~47,8pt nên `fit` = 1 (không co theo chiều dọc). Riêng **dòng 1 trên A4 dọc luôn dài hơn vùng chữ** nên tự hạ cỡ chữ (chitiet ~14,5pt · hientruong/xacminh ~13,5pt). **Đừng giảm `HEAD_X` để chữa**: muốn giữ đủ 15pt thì `chitiet` cần `HEAD_X` ≤ 4,7mm, còn `hientruong`/`xacminh` cần số âm — tự co là bắt buộc. A4 ngang thì luôn đủ 15pt |
| Dòng 2 & 3 co chung | hai dòng mang `grp:'b'` (web) / nhóm `"b"` (Python) → **luôn cùng một cỡ chữ**: đo riêng từng dòng rồi lấy **cỡ nhỏ nhất** của nhóm. Ga-ra dài làm cả dòng Số HSBT/GĐV nhỏ theo, và ngược lại |
| Giãn dòng header | **2 point** (không phải 2mm) — xem bẫy kỹ thuật #5 |

### Chân trang bản ảnh — ba đoạn, chữ nghiêng, cỡ 5,78pt

Vẽ ở `generatePDF()` (web, khối script bản ảnh) và `draw_footer()` (`ghep_anh.py`).
**Hai bên phải cho ra cùng một dòng** — `tests/check.py` soát ba hằng dùng chung và
`exit 1` khi lệch:

| Hằng | index.html | ghep_anh.py | Giá trị |
|---|---|---|---|
| cỡ chữ | `C.FOOTER_FS` | `FOOTER_FS` | `13 × 2/3 × 2/3` ≈ **5,78pt** |
| độ nghiêng | `C.FOOT_SKEW` | `FOOT_SKEW_DEG` | **12°** |
| địa chỉ web | `SITE_URL` | `SITE_URL` | `https://chinhnhpti013.github.io/ghepanhxe/` |

**Chữ nghiêng là nghiêng GIẢ (faux italic), không phải font Italic.** Dự án chỉ nhúng
Be Vietnam Pro Regular + Bold; thêm một file font chỉ để in một dòng chân trang là không
đáng (cùng lý do với biên bản giám định, xem *Chữ của biên bản*). Cả hai bên xô ma trận
`(1, 0, tan 12°, 1)` — đỉnh chữ đổ sang phải, chân chữ đứng yên:

- **web**: `page.drawText(..., { ySkew: PDFLib.degrees(C.FOOT_SKEW) })`. pdf-lib dựng
  `Tm = [1, tan(xSkew), tan(ySkew), 1, x, y]`, mà `c` (ô thứ ba) mới là hệ số đổ ngang —
  nên phải là **`ySkew`**. Đặt nhầm `xSkew` thì chữ nằm ngửa chứ không nghiêng.
- **Python**: `_draw_italic()` — `translate(x, y)` **trước** rồi mới `transform(1,0,k,1,0,0)`.
  Xô quanh gốc trang thì chữ bị đẩy ngang thêm `y · tan θ`, tức lệch khỏi chỗ cần vẽ.

**Đoạn giữa căn giữa TRANG, có chặn trái** `max((w − siteW)/2, leftEnd + 6)`: ở 5,78pt ba
đoạn chỉ chiếm ~302/550pt trên A4 dọc (đo thật với tên phòng 46 ký tự) nên mốc giữa gần như
luôn thắng, nhưng tên Phòng dài bất thường cũng không bị chồng chữ.
Preview A4 khớp bằng `.pvf{font-style:italic}` + `.pvf .st{flex:1;text-align:center}`.

### Bẫy kỹ thuật đã gặp — đừng lặp lại

1. **Ảnh phải nạp qua bộ nhớ**, không qua file tạm: ReportLab/pdf-lib cache ảnh theo đường dẫn,
   dùng file tạm trùng tên sẽ khiến ảnh trang 1 lặp lại ở mọi trang sau.
   Python dùng `BytesIO + ImageReader`; web dùng `canvas.toBlob() → embedPng` cho từng ảnh.
2. **Vị trí dòng trong `draw_header`**: mỗi bước dịch `start_y` chỉ trừ `font size dòng hiện tại + spacing`,
   không trừ thêm font size dòng kế tiếp. Sai công thức sẽ đẩy dòng 2–3 ra ngoài khung header.
3. **Phải bọc UTF-8 cho cả `sys.stdout` lẫn `sys.stderr`** ở đầu `ghep_anh.py`,
   nếu không mọi thông báo lỗi tiếng Việt sẽ thành ký tự rác trên Windows.
4. **Ảnh KHÔNG được tự xoay và KHÔNG được cắt.** Trước đây `fit_image_landscape()` /
   `needRotate` tự xoay ảnh dọc thành ngang rồi cắt giữa theo tỷ lệ ô — gây 2 lỗi:
   bản in khác chiều với ảnh trên màn hình, và mất mép ảnh. Nay:
   - chiều ảnh **chỉ** do `it.rot` / `--captions.rot` quyết định (sau `exif_transpose`);
   - ảnh **thu vừa khung** (contain) theo `k = min(cellW/srcW, imgH/srcH)` rồi canh giữa ô;
   - `processImage()` (web) trả canvas đúng cỡ ô, **nền trong suốt** (PNG alpha) nên nền trang
     hiện qua phần trống; `draw_image_grid()` (Python) vẽ ảnh đúng `draw_w × draw_h` tại tâm ô.
   Hai bên phải cho **cùng một kết quả**: ô 272,1 × 220,2pt → ảnh 3:4 ra 165,1 × 220,2pt,
   ảnh 4:3 ra 272,1 × 204,1pt. Thẻ ảnh bước 1 (`.th-img img`) và ô preview (`.pv-img img`)
   dùng `object-fit:contain` / `fill` trên nền trắng cho khớp bản in.
5. **Giãn dòng header phải tính bằng point, không phải mm.** Khối 3 dòng (15+14+15) với giãn 2pt
   cao ~48pt — vừa khung 20mm (≈56,7pt). Nếu dùng `_pts(2)` (2mm ≈ 5,7pt) thì khối phình thêm
   ~7pt và dòng cuối thò xuống dưới nền xanh.
6. **Đoạn "Số HSBT" chỉ in khi có mã hồ sơ**, nên số dòng/đoạn của header thay đổi theo dữ liệu —
   `draw_header()` và `headerLines()` phải tính chiều cao khối động rồi mới canh giữa, không hard-code.
   Mỗi dòng header là một **danh sách đoạn** (`segs` / tuple `(segs, size, bold)`), cách nhau
   `C.SEG_GAP` = 10mm. Việc dựng header chia 2 bước: **đo trước** (`prep` / `prepared`) để tìm cỡ
   chữ vừa bề ngang của từng dòng — tính cả khoảng cách giữa các đoạn — rồi các dòng cùng nhóm
   lấy cỡ nhỏ nhất, **sau đó mới vẽ** (`drawLeft()` / `_draw_left()`, chỉ cắt bớt **đoạn cuối**
   nếu vẫn tràn). Bước xuống dòng vẫn dùng **cỡ khai báo**, không dùng cỡ đã co, để khối chữ
   giữ đúng chiều cao mà `headerMetrics()` đã tính.
7. **`loadThumbs()` bỏ qua ảnh có `offsetParent` rỗng**, nên phải hiện thẻ gallery (`display:''`)
   TRƯỚC khi gọi nó, nếu không ảnh đại diện hạng mục sẽ trắng cho tới lần render sau.
8. **Chiều cao khối chữ header phải tính theo kích thước THỊ GIÁC**, không phải tổng cỡ chữ:
   `span giữa các baseline + 0,78×cỡ dòng đầu (đỉnh chữ) + 0,22×cỡ dòng cuối (nét thòng)`.
   Chỉ cộng cỡ chữ thì nét thòng của dòng cuối (g, y, ă…) sẽ lòi ra ngoài nền xanh.
   Xem `headerMetrics()` trong `index.html` và biến `raw_vis` trong `draw_header()`.
9. **Header dán sát mép trên** nên vùng ảnh chỉ trừ MỘT lề (lề dưới):
   `area_h = page_h - header_h - header_gap - margin - footer_h`. Trừ `2 * margin` như trước
   sẽ để thừa một khoảng trắng 8mm ở đáy trang.
10. **Độ nét của ảnh không phải việc của `drawImage`.** Thu một lượt từ 2400px xuống 560px cho
   ảnh nhoè và rỗ moiré (`imageSmoothingQuality:'high'` chỉ đỡ được trên Chrome). Phải hạ dần
   **từng nửa** (`fitCanvas`) rồi làm nét bằng unsharp 1px (`sharpenCanvas`). Và làm nét **trước**
   khi cắt bo góc, trên một canvas đục — làm sau thì phép làm mờ hút nền trong suốt ở 4 góc vào
   và để lại vệt sẫm theo đúng đường cong bo góc.
11. **Dung lượng PDF không tỷ lệ với độ nét.** Bản cũ dùng PNG 144 DPI vì "PNG không mất dữ liệu",
   nhưng PNG của ảnh chụp nặng ~2 byte/điểm ảnh: muốn 300 DPI dạng PNG thì file phình gấp 4.
   JPEG 0,95 ở 300 DPI cho ảnh **gấp 4 số điểm ảnh** mà file chỉ nhích ~27% (315KB → 399KB mỗi ô).
   Nền trong suốt bỏ được vì trang PDF vốn trắng. Và nó **nhanh hơn**, không chậm hơn: đo một ô
   272×190pt, **232ms → 162ms** mỗi ảnh — khâu nén PNG của ảnh chụp đắt hơn cả việc dựng ảnh
   gấp 4 điểm ảnh rồi nén JPEG.

---
