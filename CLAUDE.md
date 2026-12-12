# Dự án: Ảnh Giám Định Xe Theo Tên File

## Mục đích
Ghép ảnh hiện trường xe ô tô thành file PDF khổ A4 chuẩn cho Phòng Cứu hộ & Giám định tại khu vực Quảng Ninh.

Có **2 cách dùng song song**, cùng một bố cục PDF:
- **Web app `index.html`** (v2.0) — khuyến nghị. Chạy hoàn toàn trong trình duyệt, không cần cài Python.
  Phải mở qua **địa chỉ web** (GitHub Pages / `python -m http.server`), **không** `file://` — cần `fetch()` font + logo.
- **Script Python** — chạy offline bằng dòng lệnh, 2 giai đoạn: `dat_ten_file.py` → `ghep_anh.py`.

---

## Cấu trúc thư mục

```
anh-giam-dinh-vcx-theo-ten-file/
├── index.html                    ← WEB APP (toàn bộ UI + logic trong 1 file, 5 màn hình)
├── huong-dan.html                ← HƯỚNG DẪN SỬ DỤNG (trang độc lập, nút 📖 / F1)
├── tro-ly.html                   ← TRANG CHAT của trợ lý hướng dẫn (toàn màn hình)
├── assets/tro-ly.{js,css}        ← trợ lý: bộ tìm kiếm + cửa sổ chat + giao diện
├── assets/tro-ly-kb.js           ← kho hỏi đáp của trợ lý — CHỈ dữ liệu
├── assets/logo-ptisos.png        ← huy hiệu vuông, header BẢN ẢNH
├── assets/logo-pti-insurance.png · bb-footer.png · logo-pti-bienban.png   ← của BIÊN BẢN
├── fonts/BeVietnamPro-{Regular,Bold}.ttf   ← chữ của BẢN ẢNH
├── fonts/Tinos-{Regular,Bold}.ttf          ← chữ của BIÊN BẢN (= Times New Roman) + OFL
├── docs/ghi-chu/*.md             ← GHI CHÚ CHI TIẾT (bảng mục lục ngay dưới)
├── docs/bien_ban_giam_dinh.pdf   ← MẪU GIẤY của biên bản (gitignore: có dữ liệu khách thật)
├── input/ · renamed/ · output/   ← chỉ luồng Python (gitignore)
├── dat_ten_file.py · ghep_anh.py · chay_doc.bat · chay_ngang.bat
├── tests/                        ← kiểm thử bằng Node + check.py (xem docs/ghi-chu/kiem-thu.md)
└── requirements.txt
```

---

## Ghi chú chi tiết — ĐỌC FILE TƯƠNG ỨNG TRƯỚC KHI SỬA

CLAUDE.md cố ý chỉ giữ phần dùng chung. Mọi quyết định thiết kế, số đo đã đong và
**"bẫy đã sửa, đừng lặp lại"** nằm trong `docs/ghi-chu/`. **Sửa phần nào thì đọc đúng file của
phần đó trước, và cập nhật nó sau khi sửa** — đừng đoán lại những gì đã đong.

| Sắp sửa gì | Đọc file |
|---|---|
| Thư viện CDN · bản đồ mục + văn phong của `huong-dan.html` | `docs/ghi-chu/web-app-va-huong-dan.md` |
| Màn hình 1–2: 5 khung thông tin · nguồn ảnh (kéo thả · camera · PDF) · chú thích · bản nháp · hồ sơ IndexedDB · xuất PDF/JPG · `processImage` | `docs/ghi-chu/man-hinh-1-2.md` |
| Hộp dán ảnh chụp màn hình hồ sơ (`pst*`) · bảng mã GĐV | `docs/ghi-chu/dan-ho-so.md` |
| Biên bản giám định (`bb*`, `BBC`, `#sigModal`) | `docs/ghi-chu/bien-ban-giam-dinh.md` |
| Màn hình 3 — Công cụ file (`tz*`, 11 công cụ, đọc .docx/.xlsx) | `docs/ghi-chu/man-hinh-3-cong-cu-file.md` |
| Màn hình 4 — Quét tài liệu (`sc*`, cắt viền · bộ lọc · ký · OCR) | `docs/ghi-chu/man-hinh-4-quet-tai-lieu.md` |
| Màn hình 5 — Xử lý video (`vd*`, cắt · nén · nâng cao) | `docs/ghi-chu/man-hinh-5-video.md` |
| Trợ lý hướng dẫn (`tl*`, `TL_KB`, bộ tìm kiếm BM25F) | `docs/ghi-chu/tro-ly.md` |
| Thanh bước · hệ màu & design token · bố cục điện thoại · bộ đếm lượt truy cập · droplist · phím tắt | `docs/ghi-chu/giao-dien.md` |
| Kiểu bản ảnh · phân trang · thông số thiết kế PDF · chân trang · 11 bẫy kỹ thuật | `docs/ghi-chu/pdf-phan-trang-va-bay.md` |
| Luồng Python (tham số dòng lệnh · `--captions` · .bat) | `docs/ghi-chu/luong-python.md` |
| Bộ kiểm thử `tests/` (8 file test + `check.py` + `check_ids.py`) | `docs/ghi-chu/kiem-thu.md` |

---

## Quy tắc chung của cả dự án

**5 màn hình**: `1 · Lập bản ảnh` → `2 · Xem & Xuất` (một luồng tuần tự), rồi `3 · Công cụ file`,
`4 · Quét tài liệu`, `5 · Xử lý video` — **ba mục sau vào tự do**, độc lập hoàn toàn với luồng bản
ảnh: không đọc `state.groups`, không ghi hồ sơ / bản nháp, **không gọi `scheduleDraftSave()`**
(tên nó cũng bắt đầu bằng "sc" — đừng gọi từ màn hình 4/5).

**Tiền tố tên biến theo màn hình** — các `<script>` cổ điển dùng **chung một phạm vi toàn cục**,
khai lại tên đã có là lỗi cú pháp: màn hình 3 → `tz`/`TZ` · 4 → `sc`/`SC` · 5 → `vd`/`VD` ·
hộp dán → `pst`/`PST` · biên bản → `bb`/`BB` · trợ lý → `tl`/`TL`.
Khối script của 3 chạy trước 4 trước 5, nên 4 và 5 **dùng lại được** `tzPack` · `tzFonts` ·
`tzClean` · `tzUnzip` · `zipStore` · khối gấp gọn `fold*`. Ngược lại thì phải hỏi
`typeof tzBarMeta === 'function'` (lúc `init()` chạy, khối script cuối chưa thực thi).

**Chỉ 5 thư viện, và đều nạp từ CDN**: `pdf-lib` + `@pdf-lib/fontkit` (nạp sẵn) ·
`pdf.js` (nạp lười, `loadPdfjs()`) · `firebase-app` + `firebase-database` (nạp lười, chỉ khi
`FB_CFG` đã điền) · `tesseract.js` (nạp lười — **ngoại lệ có chủ ý** cho OCR của màn hình 4 và
cho việc đọc ảnh chụp màn hình hồ sơ ở màn hình 1). **Ngoài ra không thêm thư viện nào** — đọc
.docx/.xlsx, ghi zip, ký tay, nén video, trợ lý… đều tự viết. Đừng thêm ffmpeg.wasm.

**Không có máy chủ, không khóa API, dữ liệu không rời khỏi máy.** Hồ sơ / bản nháp / tài liệu quét
nằm ở IndexedDB `pti_ghepanh` (**v4**, 5 store: `records` · `draft_meta` · `draft_blobs` ·
`scans` · `vlogs`); chia sẻ bằng `navigator.share({files})`. **Không có đồng bộ đám mây và chia
sẻ bằng liên kết** — đã nói rõ với người dùng, **đừng coi là thiếu sót**.
Web app **không cần bước build** nào và **không có OCR báo giá** (BKS + ga-ra nhập tay);
Gemini Vision OCR và đọc `Bao_gia.xlsx` **chỉ còn ở luồng Python**.

**Sửa tính năng thì phải sửa kèm 2 chỗ tài liệu cho người dùng:**
1. `huong-dan.html` — và **tăng `APP_BUILD`** để chấm cam mời xem lại hiện lên.
2. `assets/tro-ly-kb.js` — kho hỏi đáp của trợ lý, và **tăng `TL_BUILD`**.
   Cách hỏi mới thì **thêm vào `k` của mục**, đừng đi nới hằng số của bộ tìm kiếm.

**Hằng dùng chung `index.html` ↔ `ghep_anh.py` phải LUÔN khớp nhau** — `tests/check.py` soát và
`exit 1` khi lệch: 14 hằng thiết kế PDF (lề · header · `HEAD_X` · `SEG_GAP` · `LINE_SP` ·
`FOOTER_FS` · `FOOT_SKEW` · `SITE_URL` · logo · chú thích…) · 6 bảng (`GRID` ·
`PERPAGE_DEFAULT` · `GIAYTO_RULES` · `GIAYTO_BIG` · `PDF_NAME` ↔ `PDF_NAME_MAP` ·
`LOAI_MAP` ↔ `LOAI_GD_MAP`) · màu in `#1976D2` ở cả 7 chỗ.
Chỗ **duy nhất** hai bản cố ý khác nhau: tiền tố `0.` (web đã bỏ, Python còn giữ) —
đừng "sửa cho khớp" bên nào mà không hỏi lại.

**Giữ nếp cột 0 cho mọi khai báo top-level** của `index.html` (và đóng khối bằng `}` / `};` /
`];` cũng ở cột 0): `tests/test8.mjs` cắt hàm theo nếp đó, thụt lề vào là test đứng ở bước nạp,
và `check.py` mất khả năng báo tên trùng.

**Chạy kiểm thử**: `cd tests && npm install && npm test` (thêm `npm run t3/t4/t5` cần node-canvas);
`python tests/check.py` và `python tests/check_ids.py`. File mẫu trong `docs/` bị gitignore nên
bản clone không có — thiếu thì test in `–` rồi bỏ qua, **không** tính là lỗi.
Màn hình 5 chỉ kiểm được phần toán và phần luật (`MediaRecorder`, `captureStream`, `AudioContext`
là của trình duyệt) — việc nén thật **phải thử bằng mắt trong Chrome**.

**Hệ màu bằng design token** ở đầu `<style>`; bảng token tồn tại ở **cả `index.html` và
`huong-dan.html`** (3 khối: `:root`, `prefers-color-scheme: dark`, `[data-theme="dark"]`) nên
**đổi màu phải đổi cả 2 file** — đã trôi thật một lần. Chi tiết: `docs/ghi-chu/giao-dien.md`.

**Repo này PUBLIC**: dữ liệu mẫu trong tài liệu / test phải **bịa**, không lấy hồ sơ khách thật.
`docs/*.pdf` `*.docx` `*.xlsx` và `tests/.out/` đã gitignore — đừng để lọt lên repo.

---

## Lệnh hay dùng (luồng Python)

```bash
pip install -r requirements.txt          # Pillow · reportlab · openpyxl · python-docx
python dat_ten_file.py                   # Giai đoạn 1: input/ → renamed/
python ghep_anh.py --gdv "Tên GĐV" --layout doc --ngay "DD/MM/YYYY"
```
Tham số đầy đủ, bảng tên file PDF và file `--captions`: `docs/ghi-chu/luong-python.md`.
