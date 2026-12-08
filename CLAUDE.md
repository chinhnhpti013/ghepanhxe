# Dự án: Ảnh Giám Định Xe Theo Tên File

## Mục đích
Ghép ảnh hiện trường xe ô tô thành file PDF khổ A4 chuẩn cho Phòng Cứu hộ & Giám định tại khu vực Quảng Ninh.

Có **2 cách dùng song song**, cùng một bố cục PDF:
- **Web app `index.html`** (v2.0) — khuyến nghị. Chạy hoàn toàn trong trình duyệt, không cần cài Python.
- **Script Python** — chạy offline bằng dòng lệnh, quy trình 2 giai đoạn: đặt tên file → ghép ảnh.

---

## Cấu trúc thư mục

```
anh-giam-dinh-vcx-theo-ten-file/
├── index.html                    ← WEB APP v2.0 (toàn bộ UI + logic trong 1 file)
├── huong-dan.html                ← HƯỚNG DẪN SỬ DỤNG (trang độc lập, mở bằng nút `📖 Hướng dẫn sử dụng` / F1)
├── tro-ly.html                   ← TRANG CHAT của trợ lý hướng dẫn (bản toàn màn hình)
├── input/                        ← ảnh gốc + file báo giá (CHỈ dùng cho luồng Python)
│   ├── 1. Số khung xe/           ← ảnh hạng mục (prefix 1, 2, 3...)
│   ├── 2. Cốp sau lõm bẹp/       ← thứ tự hạng mục theo con số đầu tên
│   ├── Bao_gia.xlsx              ← nguồn BKS + tên ga-ra (chỉ luồng Python)
│   └── Bao-gia.jpg               ← ảnh báo giá → Gemini Vision OCR (chỉ luồng Python)
├── renamed/                      ← ảnh đã đổi tên (do dat_ten_file.py tạo)
│   └── mapping.json              ← tên file → tên thư mục gốc (chú thích)
├── output/                       ← PDF kết xuất
├── assets/tro-ly.js              ← TRỢ LÝ HƯỚNG DẪN: bộ tìm kiếm + cửa sổ chat (xem mục riêng)
├── assets/tro-ly-kb.js           ← kho hỏi đáp của trợ lý (131 mục + 5 bài học) — CHỈ dữ liệu
├── assets/tro-ly.css             ← giao diện trợ lý, dùng chung cho bong bóng và trang chat
├── assets/logo-ptisos.png        ← huy hiệu vuông, header BẢN ẢNH
├── assets/logo-pti-insurance.png ← logo "pti Insurance", góc trái BIÊN BẢN
├── assets/bb-footer.png          ← dải cam chân trang BIÊN BẢN
├── assets/logo-pti-bienban.png   ← logo PTI SOS ngang (dự phòng cho biên bản)
├── docs/bien_ban_giam_dinh.pdf   ← MẪU GIẤY của biên bản (gitignore: có dữ liệu khách thật)
├── fonts/BeVietnamPro-{Regular,Bold}.ttf   ← chữ của BẢN ẢNH
├── fonts/Tinos-{Regular,Bold}.ttf          ← chữ của BIÊN BẢN (= Times New Roman)
├── fonts/Tinos-OFL.txt                     ← giấy phép SIL OFL của Tinos
├── dat_ten_file.py               ← Giai đoạn 1 (Python)
├── ghep_anh.py                   ← Giai đoạn 2 (Python)
├── chay_doc.bat / chay_ngang.bat ← chạy nhanh bằng double-click
├── tests/                        ← kiểm thử màn hình 3 + 4 + 5, bộ tách thông tin dán của
│                                   màn hình 1 và trợ lý hướng dẫn, bằng Node (mục riêng ở cuối)
└── requirements.txt
```

---

## Web app — `index.html` (v2.0)

File HTML đơn, không cần build. Phải mở qua **địa chỉ web** (GitHub Pages / Render / `python -m http.server`),
**không mở trực tiếp bằng `file://`** — vì cần `fetch()` font tiếng Việt và logo.

App có **5 màn hình**: `1 · Lập bản ảnh` → `2 · Xem & Xuất` (một luồng tuần tự), rồi
`3 · Công cụ file` (bộ công cụ PDF/Office), `4 · Quét tài liệu` (máy quét giấy tờ:
cắt viền · chỉnh thẳng · làm rõ · OCR · ký) và `5 · Xử lý video` (cắt · ghép · nén < 10MB ·
chèn chữ/logo) — **ba mục sau độc lập**, vào tự do, mỗi mục có một phần riêng ở cuối
tài liệu này.

Thư viện CDN: `pdf-lib` + `@pdf-lib/fontkit` (dựng PDF) nạp sẵn ở `<head>`;
`pdf.js` (`PDFJS_VER`, cdnjs) **nạp lười** bởi `loadPdfjs()` ở lần đầu người dùng nạp file PDF
(và bởi các công cụ của màn hình 3);
`firebase-app` + `firebase-database` (ESM, gstatic) **nạp lười** cho bộ đếm lượt truy cập, và
**chỉ khi `FB_CFG` đã được điền** — xem *Bộ đếm lượt truy cập*;
`tesseract.js` (`SC_TESS`, jsDelivr) **nạp lười** cho nhận dạng chữ của màn hình 4 **và** cho
việc đọc ảnh chụp màn hình hồ sơ ở màn hình 1, chỉ khi người dùng bấm nút / dán ảnh.
**Ngoài 5 thư viện đó thì không dùng thư viện nào khác** — tesseract.js là ngoại lệ có chủ ý,
xem *Màn hình 4 → Nhận dạng chữ* và *Dán ẢNH CHỤP MÀN HÌNH hồ sơ*.
**Trợ lý hướng dẫn không thêm thư viện nào** — bộ tìm kiếm tự viết, linh vật là SVG nội tuyến,
đọc / nghe bằng Web Speech API **có sẵn trong trình duyệt**; xem *Trợ lý hướng dẫn (chatbot)*.

**Hướng dẫn sử dụng** nằm ở `huong-dan.html` — trang HTML độc lập, tự chứa CSS, không phụ thuộc
`index.html`. Nút `📖 Hướng dẫn sử dụng` (ngoài cùng bên phải thanh tiêu đề, cạnh 🌙) và phím `F1` mở nó trong
hộp thoại `#guideModal` qua iframe `huong-dan.html?theme={sáng|tối}`; `openGuide()` chỉ dựng
iframe một lần và nạp lại khi đổi sáng/tối. Trang này cũng mở trực tiếp được bằng link hoặc
in ra giấy (có `@media print`). Hướng dẫn **chỉ nói về web app**; phần luồng
Python đã bỏ khỏi hướng dẫn, chỉ còn tài liệu ở CLAUDE.md. **Sửa tính năng thì phải sửa `huong-dan.html` kèm theo** —
bảng tiền tố giấy tờ, bảng lưới ảnh/trang và danh sách phím tắt được nhắc lại ở đó.
Chấm cam trên nút Hướng dẫn hiện khi `localStorage.pti_guide_seen !== APP_BUILD`, nên **tăng `APP_BUILD`
mỗi lần cập nhật hướng dẫn** để người dùng thấy nhắc.

**Bản đồ mục của hướng dẫn** — cần khi trỏ tới một mục, và phải giữ đúng sơ đồ này khi sửa:

| Mục | Nội dung |
|---|---|
| *(mở đầu)* | Ứng dụng làm được gì — 4 ô `.mini` cho 4 việc, cộng khối `.ex` **💬 hỏi trợ lý** |
| **A · Lập bản ảnh** | **A1** mở app + quy ước đọc màu + bong bóng 💬 Trợ lý · **A2** 5 khung thông tin (Điện thoại GĐV ở khung ⑤) + dán ẢNH chụp màn hình hồ sơ + tự đặt mã GĐV + 3 kiểu bản ảnh + bảng lưới ảnh/trang · **A3** đưa ảnh vào (kéo thả · thư mục · camera · PDF) · **A4** bảng tiền tố giấy tờ · **A5** sửa ảnh + chú thích + dải nút Thay thế/Sửa chữa/Không · **A6** xem trước & 3 nút tải + 4 mức nén · **A7** biên bản giám định & ký tay · **A8** hồ sơ · bản nháp · tạo bản mới · **A9** phím tắt |
| **B · Công cụ file** | **B1** cách dùng + khung **⚙ Tùy chọn** đóng sẵn · **B2** bảng 11 công cụ · **B3** lưu ý Word/Excel/nén |
| **C · Quét tài liệu** | **C1** nạp trang · **C2** cắt viền · **C3** bộ lọc (khung ⚙ **luôn hiện**) + xem to · **C4** ký & đóng dấu · **C5** xuất · chia sẻ · OCR (ngôn ngữ trong khung ⚙) |
| **D · Xử lý video** | **D1** nạp · **D2** cắt · **D3** nén 10MB + định dạng & tiếng (trong khung ⚙) · **D4** thẻ Nâng cao (**luôn mở ở trạng thái tắt**) · **D5** xuất file |
| **E · F · G** | bản ảnh in ra trông thế nào · xử lý sự cố · câu hỏi thường gặp (**câu đầu của G nói về trợ lý 💬**) |

**Văn phong của hướng dẫn — ba luật, giữ đúng khi sửa** (soạn lại 02/12/2026 theo yêu cầu
"ngắn gọn, bỏ từ kỹ thuật, cho ví dụ"; từ 16.240 còn 9.670 chữ):
1. **Ngắn và không dùng từ kỹ thuật.** Nói "độ nét chuẩn in" chứ không "300 DPI", "kiểu nén hình"
   chứ không "codec", "số khung hình mỗi giây" chứ không "FPS"; không nhắc IndexedDB,
   localStorage, SHA-256, bitrate, unsharp, Hough… Người đọc là giám định viên.
2. **Chỗ khó hiểu thì cho ví dụ**, trong khối **`.ex`** (nền xanh lá `--green-soft`, tiêu đề
   `.ex-h`): cây thư mục một hồ sơ · 7 file giấy tờ ra 3 trang · chú thích in ra trông thế nào ·
   chụp màn hình hồ sơ rồi dán cả ảnh · tự đặt mã giám định viên ·
   bấm nút phương án nào thì biên bản ra sao · khi nào cần bấm ✂️ · cắt video 3 phút còn 40 giây ·
   nén video 180MB xuống 10MB. **Thêm tính năng khó hiểu thì thêm một khối `.ex`.**
3. **Không giải thích vì sao app làm thế** — phần "vì sao" thuộc CLAUDE.md. Hướng dẫn chỉ nói
   người dùng **phải làm gì** và **sẽ thấy gì**.

> **Web app không có OCR báo giá.** BKS và tên ga-ra nhập tay ở đầu bước 1.
> Gemini Vision OCR và đọc `Bao_gia.xlsx` **chỉ còn ở luồng Python** (`get_bks_garage()` trong `ghep_anh.py`).
> Web app **không cần bước build** nào — `index.html` không còn placeholder khóa API,
> nên biến `GEMINI_API_KEY` và script inject khóa (`build.sh`) đã được **xóa khỏi dự án**.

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

#### Dán ẢNH CHỤP MÀN HÌNH hồ sơ bồi thường (`#pasteModal`, tiền tố `pst`)

Đầu khung ② có dải `.pst-row` + nút **🖼️ Dán ảnh chụp màn hình hồ sơ** (`openPaste()`): người
dùng chụp màn hình hồ sơ bồi thường, dán ảnh vào hộp, app **đọc chữ trên ảnh ngay tại máy** rồi
tách ra và điền cho **khung ② + ③** (và 3 ô của khung ⑤ nếu ảnh có). Toàn bộ mã nằm trong khối
`<script>` của màn hình 1–2, **ngay sau `syncNgayTtPicker()`**.

> ### Hộp này CHỈ nhận ẢNH — đường dán CHỮ đã bỏ hẳn (06/12/2026)
> Màn hình hồ sơ bồi thường giữ mọi giá trị **bên trong `<input>`**, nên bôi đen cả trang rồi
> Ctrl+C chỉ ra **tên trường**. Người dùng dán chữ đi dán lại mà không ra gì, còn copy từng ô
> thì một hồ sơ cả chục ô. Ảnh chụp màn hình là đường **duy nhất** lấy được trọn một hồ sơ
> trong một lần, nên đó là đường duy nhất app còn giữ.
>
> Đã bỏ: `<textarea id="pasteSrc">` · `openPaste(txt)` (nay **không tham số**) · nhánh chữ của
> listener `paste` (`cb.getData('text')` → `pstParse` → mở hộp) · nhánh `onlyLabels` của
> `pasteScan()` · `pasteFromClip()` đọc **chữ** (nay đọc **ảnh** bằng `navigator.clipboard.read`).
> **Đừng dựng lại.** `tests/test6.mjs` mục 5 soát trên chính `index.html` rằng chúng không còn.
>
> `pstParse()` và cả họ hàm tách chữ **vẫn nguyên** — chúng chạy trên chữ do OCR dựng lại.

Nguồn chữ là **dải ảnh đã đọc**: `pstShots[] = {url, txt}`, `pstSrcText()` nối `txt` của mọi
ảnh lại cho `pstParse()`. Giữ chữ **theo từng ảnh** chứ không gộp một chuỗi, nhờ vậy bấm ✕ trên
một ảnh đọc hỏng là bỏ đúng chữ của nó; `pstRenderShots()` vẽ dải `.pst-shots`, `pstDelShot(i)`
xóa một ảnh (và `revokeObjectURL`), `pstWipe()` xóa sạch.

**Luôn đi qua bảng soát lại, KHÔNG điền thẳng vào biểu mẫu.** Nhãn trên mỗi màn hình mỗi khác và
OCR không bao giờ đúng 100%; đoán sai mà điền thẳng thì người dùng không biết ô nào vừa bị thay.
`pasteScan()` dựng mỗi ô nhận được thành một dòng `.pst-r` = ô tích + nhãn (kèm
`⚠️ đang có "…" — sẽ bị thay` nếu ô đó đang có chữ) + ô nhập **sửa được giá trị**; `pasteApply()`
chỉ điền những dòng còn tích. Ô vừa bị đổi **nháy xanh** 1,8s (class `.pst-hit`) — không nháy thì
không ai thấy app vừa làm gì.

| Hàm | Việc |
|---|---|
| `PST_FIELDS` | **nguồn sự thật duy nhất**: 10 ô (`{k, id, sec, lbl, note, cl, al, no}`). `al` = nhãn nhận ra (đã bỏ dấu), `no` = nhãn chứa chữ này thì bỏ qua. **Thứ tự mảng = thứ tự dò nhãn**, nên ô có nhãn chung chung (ga-ra) phải để sau |
| `pstKey` | bỏ dấu + hạ chữ thường + bỏ ký tự lạ — chỉ để **so nhãn**, không để hiển thị |
| `pstParse` | khối chữ → `{tên ô: giá trị}` |
| `pstField` | nhãn → ô nào (dùng "có chứa" + loại theo `no`) |
| `pstNextIsLabel` | dòng kế tiếp là **nhãn khác**, không phải giá trị? Dấu hiệu: trùng khít một nhãn · có `*`/`:` ở cuối · tên ô nằm ở **cuối** dòng (`Phone Gara`). Giá trị thì tên ô nằm ở **đầu** (`Gara Hòa Bình`) |
| `pstLooksLabel` `pstCutLabel` | cắt phần `Nhãn khác:…` lỡ dính vào sau một giá trị |
| `pstStory` | câu kể của ô *Diễn biến tai nạn* → tên lái xe + ngày tổn thất |
| `PST_GDV_CODES` `pstGdvKey` `pstGdvName` `pstGdvVal` | **mã giám định viên của hệ thống → TÊN người** (`CHINH05` → *Nguyễn Hồng Chinh*). `PST_GDV_CODES` chỉ là bảng **cài sẵn**; bảng **người dùng tự gán** thắng nó — xem *Mã GĐV do người dùng định nghĩa* |
| `pstBks` `pstCode` `pstHsbt` `pstDate` `pstPhone` | lọc giá trị theo hình dạng; không đúng dạng thì trả **rỗng** (ô đó không được đề nghị) |
| `pstHsbt` | **số hồ sơ DÀI của hệ thống** theo hình dạng: ≥ 4 nhóm chữ-số ngăn bằng `/`, dài ≥ 15 ký tự. Gộp luôn dấu cách OCR chen quanh `/` **và chen vào giữa một nhóm** (`pstGlueChain`). Ngày `03/12/2026` (3 nhóm) không lọt |
| `pstGlueChain` `PST_GLUE` `PST_CH` `PST_CHAIN` | gộp dấu cách mà OCR chen vào **giữa một nhóm** của dãy (`…/BT/002- KDBH5/XO/2026`) — xem *Dãy số hồ sơ bị tách rời* |
| `pstHsbtAll` | **mọi** dãy trong khối, **dài nhất đứng trước** — dùng cho bước vá dãy bị cắt cụt |
| `pstLabIsCode` | nhãn (đã qua `pstKey`) có nói giá trị của nó là một **mã**? (`ma giam dinh vien`) |
| `pstLinePairs` `PST_MID` | **MỌI cặp nhãn→giá trị trên MỘT dòng**, nhãn nằm ở đâu cũng bắt. Nhãn phải **trùng khít** một bí danh (không phải "có chứa") để biết đúng chỗ cắt; giá trị chạy tới nhãn kế tiếp. `PST_MID` là bộ lọc **chặt hơn `cl`**, chỉ cho 7 ô có hình dạng riêng; `no` soát trên **cả dòng** |
| `pstGdvCodeTok(v, isCode)` | giá trị có đúng hình dạng **mã GĐV**? (`CHINH05` · `TUNGHX` · `CHINH 05` · `SonPT` · `SON PT`). Không có chữ số thì đòi **nhãn nói "mã"** hoặc **có chữ HOA ở giữa cụm** — xem *Mã không có chữ số* |
| `_pstGdvSrc` | **mã đã đọc được** ở lượt này, kể cả mã đã có tên → bảng soát lại in `đọc được mã: …` |
| `pstShowRaw` | khối `👁 Xem chữ ứng dụng đọc được` (đóng sẵn) dưới dải ảnh |
| `pstPicked` `pasteCount` | các dòng còn tích → nút *Điền vào biểu mẫu* bật/tắt theo số đó |
| `pstSrcText` `pstShots` `pstRenderShots` `pstDelShot` | dải ảnh đã đọc; chữ của mọi ảnh nối lại cho `pstParse` |
| `pstWipe` | bỏ hết ảnh (và `revokeObjectURL`) — gọi sau khi điền xong và trong `resetApp()` |

`pstParse()` nhận **ba dạng** mà OCR hay dựng ra (và vốn là ba dạng hay gặp khi copy từ màn
hình hệ thống): `Nhãn: giá trị` · nhãn một
dòng rồi giá trị ở dòng dưới · `nhãn<TAB>giá trị`. Nó còn tách thêm ở chỗ **2+ khoảng trắng đứng
trước một "Nhãn:" khác** để hai cặp nằm cùng một dòng (copy từ bảng) không dính vào nhau, và
**dò lại trên cả khối** cho `bks` + `maHs` khi không nhãn nào nhận ra (copy đúng một dòng bảng
thì chỉ còn giá trị). Số điện thoại đi kèm tên GĐV (`Trần Văn Bình - 0987654321`) được tách
sang ô Điện thoại GĐV.

#### Màn hình hồ sơ thật (btxcg.pti.com.vn → `ClaimCar/DetailClaim`)

Những gì đong được từ chính màn hình đó — **đừng thiết kế lại theo phỏng đoán**:

| Sự thật | App làm gì |
|---|---|
| **Giá trị nằm trong `<input>`/`<textarea>`**, nên bôi đen cả trang rồi Ctrl+C **chỉ ra tên trường**, không có nội dung | `pstNextIsLabel()` chặn lấy nhãn này làm giá trị của nhãn kia; khối kết quả nói thẳng lý do và chỉ cách copy **từng ô** (bấm vào ô → Ctrl+A → Ctrl+C). Hướng dẫn mục A2 có khối ⚠️ riêng |
| Chữ thường copy được: dòng `Số hồ sơ: 0043216/000-013/0005678/BT/013-04/XO/2026` + `Mã giám định viên: HUNG09` **nằm cùng một dòng** | `pstCutLabel()` cắt phần `Nhãn khác:…` dính sau giá trị; nhãn `Mã giám định viên` **được nhận**, và `pstGdvVal()` đổi mã ra tên theo `PST_GDV_CODES` — mã **không có trong bảng nào** thì trả **rỗng** (ô đó không được đề nghị), vì bản ảnh và biên bản in tên người chứ không in mã, nhưng bảng soát lại **mời gán tên cho mã đó** |
| Ô ngày của màn hình là **`Ngày nhập`** — không có ô nào tên *Ngày giám định* | `ngay` nhận thêm nhãn `ngay nhap`, kèm `no:['call']` để **`Ngày nhập Call`** (của tổng đài) không chen vào |
| Biển số lưu **liền một dãy**: `14A99999` | `pstBks()` tách `14A-999.99` **chỉ khi** dãy 5 số không có dấu phân cách nào; `29A-12345` đã có dấu gạch thì giữ nguyên |
| **Tên lái xe không có ô riêng** — chỉ nằm trong câu kể của ô *Diễn biến tai nạn* | `pstStory()` lấy tên giữa `anh/chị/ông/bà/lái xe/tài xế` và `điều khiển`, cộng ngày sau chữ `ngày`. Chỉ chạy khi khối chữ có từ chỉ dấu (`PST_STORY`), kẻo mọi ngày trong hồ sơ thành ngày tổn thất |
| Chép riêng một ô thì **không có nhãn nào đi kèm** (`14A99999` · `Công Ty TNHH Ô Tô Minh Phát`) | biển số bắt theo hình dạng; tên ga-ra bắt theo **chữ mở đầu tên doanh nghiệp** (`PST_GARA_HEAD`: công ty · cty · gara · xưởng · DNTN · chi nhánh…), và chỉ khi ô ga-ra còn trống |
| Bốn nhãn cùng chứa chữ "Gara": `Mã Gara sửa chữa` · `Tên Gara` · `Phone Gara` · `Email Gara` · `Thanh toán qua Gara` | chỉ `Tên Gara` được nhận; số còn lại nằm trong `no` của ô ga-ra |
| Màn hình không có ô *Phòng / Khu vực*, *Loại xe* | không cố đoán — hai ô đó vẫn nhập tay / lấy từ bộ nhớ (`pti_phong_last`) |

`pasteApply()` đi đúng đường của các hàm có sẵn, **không gán tay**: `fGdv` → `fillGdvTel()` rồi
mới đến `fSdtGdv` → `rememberGdvTel()` (ngược lại thì số vừa dán bị số đã nhớ ghi đè) ·
`fPhong` → `rememberPhong()` · hai ô ngày ghi vào input ẩn rồi `syncNgayPicker()` /
`onDatePick()` đúng nếp mở hồ sơ · cuối cùng `updateLoaiPreview()` + `updateSummaries()` +
`scheduleDraftSave(false)` + `bbTouch()`.

**Ctrl+V một ẢNH ngay trên một ô** của khung ②/③/⑤ (`PST_INPUT_IDS`) cũng mở hộp này — dán ảnh
vào một ô chữ vốn chẳng làm được gì. Bộ nhớ tạm **không có ảnh** thì listener nhả phím cho
trình duyệt: cướp `Ctrl+V` của chữ là làm người dùng không dán nổi một giá trị lẻ. Dán chữ
khi hộp đang mở thì chỉ hiện một dòng nhắc *hộp này chỉ nhận ảnh*.

#### Mã GĐV do NGƯỜI DÙNG định nghĩa (`pti_gdv_codes`)

Hồ sơ bồi thường chỉ ghi **mã** (`CHINH05`), không ghi tên — mà bản ảnh và biên bản in tên.
Bảng `PST_GDV_CODES` trong mã nguồn chỉ là **mức cài sẵn**; người dùng tự gán mã cho từng tên
trong hộp **⚙️ Danh sách giám định viên** (`#gdvModal`), nên có người mới thì **không phải sửa
mã nguồn**. Hình dạng khóa: `{ "CHINH05": "GĐV Nguyễn Hồng Chinh" }` — **một tên nhận nhiều mã**,
nên khóa là *mã*, không phải tên.

| Hàm | Việc |
|---|---|
| `getGdvCodes` `setGdvCodes` | đọc/ghi `pti_gdv_codes`; không phải object thì coi như rỗng |
| `gdvCodesOf(name, map?)` | các mã đang trỏ về một tên — dựng giá trị cho ô nhập của dòng đó |
| `gdvCodeOk(c)` | mã hợp lệ: 2–16 chữ/số và **phải có ít nhất một chữ cái** |
| `setGdvCode(i, raw)` | gán lại **toàn bộ** mã của tên thứ `i`: tách theo dấu phẩy / khoảng trắng, bỏ hết mã cũ của tên đó rồi gán lại. Để trống = bỏ mã. Mã đang của người khác thì **chuyển sang tên này** và nói ra |
| `pstGdvKey(v)` | chuẩn hóa mã để so khớp: viết hoa rồi bỏ mọi ký tự không phải chữ/số (OCR hay chen dấu cách hoặc gạch vào giữa mã) |
| `pstGdvName(v)` | hỏi **bảng người dùng trước**, rồi mới tới `PST_GDV_CODES` |
| `_pstGdvMiss` `pstGdvMissHtml()` | mã lạ gặp trong khối dán (đặt lại ở đầu `pstParse()`) → dòng mời **⚙️ Gán tên cho mã…** trong bảng soát lại |
| `gdvAsk(code)` `gdvAskSave` `gdvAskUse` `gdvAskSkip` `_gdvAskBack` | hộp **👤 Mã giám định viên chưa có tên** (`#gdvAskModal`) — xem mục ngay dưới |
| `pstAddGdvCode(code)` | đóng hộp dán → `gdvAsk()`; lưu xong **mở lại hộp dán** (chữ đã đọc vẫn còn nên mã lần này ra tên) |

##### Gặp mã lạ thì HỎI TÊN ngay (`#gdvAskModal`)

Trước đây mã lạ chỉ để lại một dòng mời nhỏ trong bảng soát lại; bấm *Điền vào biểu mẫu* xong
là ô **Giám định viên / Thụ lý** trống trơn, không ai biết app đã đọc được mã hay chưa — người
dùng báo đúng việc đó (06/12/2026). Nay `pasteApply()` kết thúc bằng: còn `_pstGdvMiss` **và** ô
`#fGdv` vẫn trống → `setTimeout(gdvAsk, 280)` (chờ hộp dán đóng hẳn).

Hộp chỉ có một ô tên, cộng **dải chip tên đã có** (`#gdvAskPick`) — phần lớn trường hợp người đó
đã nằm trong danh sách, chỉ thiếu cái mã, nên bấm một nhát hơn là gõ lại tên có dấu.
`gdvAskSave()` ghi `pti_gdv_list` + `pti_gdv_codes`, rồi:

| Mở từ đâu | Lưu xong làm gì |
|---|---|
| bảng soát lại (`pstAddGdvCode`, cờ `_gdvAskBack`) | **mở lại hộp dán** — `pasteScan()` chạy lại nên dòng Giám định viên lần này ra tên |
| sau khi đã điền (`pasteApply`) | ghi thẳng `#fGdv` → `fillGdvTel()` → `pstFlash(['fGdv','fSdtGdv'])` |

Hộp **danh sách GĐV** (`#gdvModal`) không còn dính vào luồng dán: cờ `_gdvFromPaste` và nhánh
của nó trong `openGdvMgr()` / `addGdv()` **đã bỏ**. Hai hộp cùng lớp `.ov` nên vẫn phải **đóng
hộp dán trước** rồi mới mở hộp hỏi tên.

> **Mã viết hoa/thường lẫn lộn vẫn là MÃ.** `pstGdvVal()` từng thử bằng `PST_GDV_CODE_RE`
> (`/^[A-Z]{2,12}\d{0,3}$/`, **chỉ chữ hoa**), nên mã OCR đọc ra `Hung09` không khớp và bị coi là
> **tên người** — nó rơi thẳng vào ô Giám định viên, đúng thứ người dùng nhìn thấy. Nay dùng
> `pstGdvCodeTok()`, và hằng `PST_GDV_CODE_RE` **đã bỏ**. Đừng dựng lại phép thử chỉ-chữ-hoa.

> ### Mã KHÔNG có chữ số (`SONPT`) — hai dấu hiệu để biết đó là mã
> `CHINH05` có chữ số nên không lẫn vào đâu được; `SONPT` thì trông y như một cái tên viết
> không dấu, mà **ô Giám định viên in tên người** nên đoán sai là điền thẳng mã vào bản ảnh —
> người dùng báo đúng lỗi đó (06/12/2026, mã `SonPT` rơi vào ô tên). `pstGdvCodeTok(v, isCode)`
> nhận **một trong hai** dấu hiệu:
>
> | Dấu hiệu | Ví dụ | Vì sao đủ tin |
> |---|---|---|
> | **nhãn nói "mã"** (`isCode`, từ `pstLabIsCode`) | `Mã giám định viên: sonpt` | nhãn đã khẳng định; hoa/thường không còn nói lên gì |
> | **có chữ HOA ở giữa cụm** | `SONPT` · `SonPT` · `SONPt` | tên người viết **một tiếng** không bao giờ như vậy, mà OCR thì rất hay đọc lẫn hoa/thường |
>
> Hai cụm chữ rời (`SON PT`) **chỉ** được gộp khi nhãn nói "mã": tên hai tiếng viết không dấu
> (`Van Binh`) cũng đúng hình dạng đó. Vì vậy `put()` và `pstLinePairs()` phải **truyền nhãn**
> (`lab`, đã qua `pstKey`) xuống `f.cl(v, lab)` — đừng gỡ tham số thứ hai đó.
>
> Mã lạ vẫn trả **rỗng** như trước (bản ảnh in tên người, không in mã) nhưng nay **chắc chắn**
> đi vào hộp *👤 Mã giám định viên chưa có tên* thay vì lặng lẽ thành một cái tên sai.
> Và `_pstGdvSrc` nhớ lại **mã đã đọc** kể cả khi mã đó đã có tên, để bảng soát lại in
> `đọc được mã: SONTT` — OCR đọc `SONPT` thành `SONTT` thì phải **thấy mã** mới biết tên vừa
> nhận là của người khác.

- `pstGdvName()` hỏi `getGdvCodes` qua **`typeof ... === 'function'`**: `tests/test6.mjs` nạp
  riêng đoạn dán, khối danh sách GĐV (đụng DOM) không có mặt ở đó.
- `pstFlash(ids)` là chỗ duy nhất làm hiệu ứng nháy xanh — `pasteApply()` và `gdvAskSave()`
  dùng chung.
- **`delGdv()` phải xóa luôn mã trỏ về tên vừa xóa**, kẻo dán hồ sơ lại điền một cái tên
  không còn trong danh sách.
- Hai hộp `#gdvModal` và `#pasteModal` cùng lớp `.ov` và `#pasteModal` đứng **sau** trong DOM,
  nên **không chồng lên nhau được** — phải đóng hộp dán trước khi mở hộp GĐV, rồi mở lại.
- `openGdvMgr()` **tự hạ cờ `_gdvFromPaste`**, nên `pstAddGdvCode()` phải bật cờ **sau** khi gọi nó.

#### Dán ẢNH CHỤP MÀN HÌNH hồ sơ (cùng hộp `#pasteModal`)

Màn hình hồ sơ giữ giá trị trong `<input>`, nên **đường duy nhất lấy được trọn một hồ sơ trong
một lần** là chụp màn hình. Ảnh dán vào hộp được đọc chữ **ngay trên máy** bằng `tesseract.js`
(chính thư viện màn hình 4, `scLoadTess()` + `scOcrWords()`, nạp lười) rồi **dựng lại thành khối
`Nhãn: giá trị`** và đi tiếp qua đúng `pstParse()` như chữ dán tay — không có nhánh song song nào.

| Hàm | Việc |
|---|---|
| `pstClipImage(dt)` | lấy ảnh từ `clipboardData` / `dataTransfer` (xét cả `items` và `files`) |
| `pstImgCv(file)` | ảnh → canvas **xám**, phóng to tới `PST_OCR_W` (2400px) nhưng **≤ 2,4×** và ≤ `PST_OCR_MAXP` (14 triệu điểm ảnh) |
| `pstOcrLines(words)` | từ + khung bao → **dòng**, mỗi dòng chia thành **ô** khi khoảng trống ngang > `max(10, cao dòng × 1,1)`; bỏ từ có `confidence < 40` |
| `pstOcrPairs(lines)` | ô **nhãn** ở trên ghép với ô ngay **dưới** chồng cột ≥ 45% → `"Nhãn: giá trị"`. Không chồng chút nào thì xét theo **cột** của nhãn (từ mép trái nhãn tới chỗ bắt đầu ô kế tiếp cùng hàng), và chỉ nhận khi cột đó có **đúng một** ô |
| `pstOcrText(words, raw)` | các cặp ghép được đặt **TRƯỚC** (vì `pstParse` lấy lần đầu), rồi tới toàn văn dựng lại theo dòng/ô |
| `pstReadImage(file)` | cả lượt: canvas → worker → `pstOcrText` → **thêm một ảnh** vào `pstShots` → `pasteScan()`; `finally` luôn `worker.terminate()` |

**Vì sao phải ghép theo TOẠ ĐỘ, không đọc theo dòng chữ:** biểu mẫu đặt nhãn **ở trên** ô nhập và
xếp nhiều cột, nên "một dòng chữ" của ảnh là nhiều ô của những trường khác nhau. Nối cả dòng
thành một chuỗi thì nhãn cột này dính giá trị cột kia (`Biển số: Công Ty TNHH…`). Hai ngưỡng
giữ cho việc ghép không bừa: cột phải **chồng ≥ 45%**, và hàng giá trị phải cách nhãn **≤ 2,6 lần
chiều cao dòng** — xa hơn là một nhóm khác của biểu mẫu, thà **bỏ** còn hơn ghép sai.

**Ô nhập của hệ thống hay CANH PHẢI**, nên nhãn và giá trị của *cùng một trường* có thể **không
chồng nhau chút nào**: ô `Ngày nhập` rộng gấp ba nhãn, ngày nằm sát mép phải. Vì vậy khi phép đo
chồng cột trượt hẳn, `pstOcrPairs()` lùi về **cột của nhãn** — khoảng từ mép trái nhãn tới chỗ
bắt đầu ô kế tiếp trên cùng hàng — và chỉ ghép khi trong khoảng đó có **đúng một** ô ở hàng dưới.
Hai ô trở lên là đoán, thà bỏ. Thiếu nhánh này thì ảnh chụp màn hình **không bao giờ ra được ô
Ngày giám định**.

Phóng to ảnh là **bắt buộc**: chữ giao diện chỉ cao 12–16px, không phóng thì đọc sai rất nhiều.
Nhưng chặn ở 2,4× và 14MP, kẻo ảnh 4K làm nghẽn tab. Ảnh đổi sang **xám** trước khi đọc.

`_pstOcrBusy` chặn hai lượt đọc chồng nhau và **khoá nút *Điền vào biểu mẫu*** trong lúc đọc
(`pasteCount()` xét nó) — điền dở khi bảng còn đang thay là mời sai dữ liệu.
Ảnh mới **cộng thêm** vào dải chứ không ghi đè, nên chụp nhiều vùng rồi dán lần lượt được.

> **Ảnh không rời khỏi máy** — không máy chủ, không khóa API, đúng nếp OCR của màn hình 4.
> Đây vẫn là **cùng một ngoại lệ có chủ ý** về thư viện ngoài, không phải thư viện thứ hai.

**Bốn bẫy đã sửa, đừng lặp lại** (`tests/test6.mjs` giữ phép thử cho cả bốn):
1. Ở **dạng nhãn-trên-giá-trị-dưới**, nhận nhãn bằng "có chứa" thì mất đúng những giá trị có
   chứa lại tên nhãn (tên ga-ra gần như luôn bắt đầu bằng chữ "Gara"); còn so **khít** thì
   `Tên Gara` lại nuốt ngay `Phone Gara` của dòng dưới làm giá trị. Phải là `pstNextIsLabel()`
   — xét cả `*`/`:` cuối dòng và **vị trí** của tên ô trong dòng.
2. Nhãn *Điện thoại GĐV* có chứa `gdv` → ô `sdt` phải dò **trước** ô `gdv`, và `gdv` có
   `no:['dien thoai','sdt',…]`; để ngược thì số điện thoại biến mất.
3. Nhãn *Điện thoại chủ xe* / *Địa chỉ chủ xe* có chứa `chu xe`, *Địa điểm tổn thất* có chứa
   `dia diem` → phải có danh sách `no`, kẻo số điện thoại khách hàng bị điền vào ô tên lái xe
   và hiện trường tai nạn bị điền vào ô ga-ra.
4. `pstBks()` chỉ được nhận chữ số sau khối chữ (biển `14B1-234.56`) khi **sau nó có dấu phân
   cách**; không thì `29A12345` ra `29A1-2345`. `pstCode()` **giữ nguyên** dấu phân cách của hệ
   thống (`XCG-2026-0042` vẫn ra dấu gạch), đừng chuẩn hóa về dấu chấm.

> **Ô Số HSBT có BA đường vào, phải giữ đủ cả ba** (`tests/test6.mjs` mục 7 kiểm 7 tình huống).
> Dùng chữ dán tay thì chỉ cần đường ①; đọc từ ảnh thì OCR hỏng chỗ nào cũng được, miễn còn
> một đường:
> ① nhãn có dấu hai chấm → `pstParse` như thường · ② nhãn **mất dấu hai chấm** (OCR nuốt mất,
> hoặc dòng dính thêm `Mã giám định viên …` nên dài quá 60 ký tự mà `pstField` bỏ qua) →
> `pstSplitLabel()` · ③ nhãn **đọc hỏng hẳn** → `pstHsbt(raw)` nhận theo hình dạng trên cả khối.
>
> Thiếu ② và ③ thì ảnh chụp màn hình thật **không bao giờ ra được ô Số HSBT** — người dùng đã báo
> đúng lỗi này (06/12/2026). Đừng bỏ đường nào.

> ### Dãy số hồ sơ bị TÁCH RỜI — nhận ra nhãn rồi vẫn ra dãy cắt cụt
> `0076782/000-002/0002036/BT/002-KDBH5/XO/2026` dài 44 ký tự, nhận dạng chữ **tách nó thành
> nhiều "từ"** rồi nối lại bằng dấu cách (`…/BT/002- KDBH5/XO/2026`, `…/002-KDBH 5/…`), có khi
> thành **hai ô** của cùng một dòng. Chuỗi khớp dừng ngay ở dấu cách, nên ô Số HSBT nhận phải
> `0076782/000-002/0002036/BT/002-` — người dùng báo đúng lỗi này (06/12/2026). Hai lớp chữa:
>
> | Lớp | Làm gì |
> |---|---|
> | **`pstGlueChain()`** trong `pstHsbt` | gộp dấu cách chen vào **giữa một nhóm**, chạy lại tới khi yên (dãy bị tách ở hai chỗ liền nhau) |
> | **bước vá ở cuối `pstParse`** | cặp nhãn→giá trị do `pstOcrPairs()` ghép chỉ lấy được **một ô**, nên nửa sau của dãy chỉ còn ở dòng toàn văn — mà `put()` lấy lần đầu. Vá bằng `pstHsbtAll(raw)`: dãy nào **dài hơn** mà vẫn **bắt đầu (hoặc kết thúc) bằng đúng nửa đã có** thì chính là nó |
>
> **Hai chốt của phép gộp, đừng nới:** ① chữ **trước** dấu cách phải là một nhóm có `/` ngay
> trước — nhờ vậy nhãn dính liền dãy (`Số hồ sơ 0076782/…`) không bị gộp vào giá trị ·
> ② chữ **sau** dấu cách phải còn `/` của chính dãy **trong tầm 2 từ** — nhờ vậy
> `…/XO/2026 Mã giám định viên: SONPT` và `…/XO/2026 Ngay nhap 02/12/2026` không bị hút vào.
> Bước vá cũng **phải** đòi "nửa kia khớp" chứ không lấy dãy dài nhất, kẻo hồ sơ có hai dãy thì
> ô Số HSBT nhận phải dãy của việc khác. `tests/test6.mjs` mục 10 giữ 15 phép thử cho cả hai lớp.

> ### Hai cặp trên MỘT dòng — `pstParse()` chạy HAI vòng
> Màn hình hồ sơ in `Số hồ sơ: … Mã giám định viên: HUNG09` **cùng một dòng**. Vòng tách dòng sẵn
> có chỉ cắt được khi giữa hai cặp có **2+ dấu cách VÀ cặp sau có dấu hai chấm**; chữ đọc từ ảnh
> thì hay chỉ còn một dấu cách hoặc mất hẳn dấu `:`, lúc đó cặp sau bị nuốt vào giá trị của cặp
> đầu và **mã GĐV mất trắng** (người dùng báo 06/12/2026).
>
> Nên `pstParse()` có **vòng 2**: `pstLinePairs()` quét nhãn ở **giữa dòng** cho 7 ô của `PST_MID`.
> `put()` bỏ qua ô đã có nên vòng 2 **chỉ bù vào chỗ trống**, không ghi đè gì của vòng 1 — đó là
> thứ giữ cho nó không phá được những đường đã chạy đúng.
>
> Ba chốt an toàn, **đừng nới**: ① nhãn phải **trùng khít** bí danh · ② chỉ ô trong `PST_MID`, và
> giá trị phải qua được bộ lọc hình dạng của ô đó (ga-ra đòi mở đầu bằng *Công ty / Gara / Xưởng…*,
> mã GĐV đòi một tiếng viết hoa hoặc có chữ số) · ③ `no` soát trên **cả dòng**. Gỡ chốt nào thì
> câu kể của ô *Diễn biến tai nạn* sẽ bị băm thành dữ liệu — `tests/test6.mjs` mục 8 giữ 5 phép
> thử cho đúng chuyện đó.
>
> Mã GĐV **trơ trọi, không nhãn** thì chỉ nhận khi mã đó **đã có tên** trong bảng; mã lạ mà đoán
> theo hình dạng thì một mẩu chữ bất kỳ cũng thành mã.

> **Số hồ sơ của hệ thống phải vào ô Số HSBT NGUYÊN VẸN.** Trong
> `0043216/000-013/0005678/BT/013-04/XO/2026` có đoạn `BT/013-04` khớp y hệt dạng mã hồ sơ,
> nên `pstCode()` từng cắt cụt cả dãy còn đúng mảnh đó. Nay `pstCode()` **bỏ qua mảnh nằm giữa
> một dãy dài** — có dấu phân cách / chữ số đứng ngay trước, hoặc có `/` ngay sau — rồi
> `pstOneLine()` giữ trọn số hồ sơ. Đừng nới `pstCode()` rộng lại, cũng đừng siết nó chặt tới
> mức chặn luôn nhánh dự phòng `pstCode(raw)` trên cả khối.

*Phần ảnh* — xem chi tiết bên dưới.

Nút **Tiếp tục** luôn bấm được; thiếu gì thì báo đúng chỗ đó và cuộn tới ô cần sửa
(`validateInfo()` cho thông tin, `hasImages()` cho ảnh).

`missingInfo()` là **nguồn sự thật duy nhất** về "ô bắt buộc nào còn trống" → `{id, msg}`;
`validateInfo()` (bước 1→2), `startGenerate()` và `openSaveRecord()` đều gọi nó. Thiếu dữ liệu ở
**bước 2** thì `showMissingOnStep2()` in lỗi lên `#alertErr3` kèm nút **← Quay lại màn hình 1 để nhập**
(`backToInfo(id)`: về bước 1, cuộn tới ô và focus — phải chờ ~160ms vì `goStep(1)` có lệnh cuộn lên
đầu trang sẽ đè lên). `resetGenerate()` xóa lỗi này mỗi lần vào lại bước 2.

**Bước 2 — Xem & Xuất**
- **Preview A4 trực tiếp** (cột trái) đúng tỷ lệ, header, chú thích và cách cắt ảnh như PDF thật
  (ảnh preview đi qua chính hàm `processImage()` của PDF nên khớp 100%).
  Độ phân giải ảnh preview do **`pvScale()`** quyết định: `(PV_BASE/A4.w) × pvZoom × devicePixelRatio`,
  kẹp trong `[0.9, 2.6]`. **Phải đong theo cỡ hiển thị thật, đừng hằng số hóa** — ô preview rộng
  ~0,79 px CSS mỗi point ở zoom 100%, nên màn hình 2× cần 1,58 px/pt mới sắc; hằng `0.55` của bản
  cũ bị phóng gần 3 lần khi vẽ lên màn, đó chính là lý do người dùng thấy preview mờ.
  **Mức zoom nằm trong khóa `_pvCache`** (hậu tố `|s{scale}`), nếu không thì zoom to lên vẫn lấy
  lại bản thưa của mức trước. Cache có hạn `PV_CACHE_MAX` = 220 ảnh (mỗi mức zoom một bản),
  quá thì bỏ bản cũ nhất
- Cột phải xếp **theo thứ tự việc cần làm**: `⚡ Xuất PDF` → `📋 Tóm tắt` → `💾 Hồ sơ lưu trên máy`.
  Thẻ Xuất PDF mang class **`.card.act`** (đầu thẻ nền vàng) vì đó là việc chính của màn hình —
  trước đây nó nằm **dưới** Tóm tắt nên nút `Tạo file PDF` bị đẩy khỏi tầm nhìn đầu tiên
- **Tóm tắt** (`#sumRows3`) — chỉ hiển thị ở bước này, không còn ở bước 1. `updateSummaries()` dùng
  **`rowIf()`** cho các dòng không bắt buộc (Mã hồ sơ, 3 dòng tổn thất): **trống thì không in dòng**.
  Dòng `Chú thích` chỉ in khi `capSrc !== 'auto'`, dòng `Biên bản giám định` chỉ in khi `bbEnabled()`
- Tạo PDF → tải xuống → tùy chọn **lưu hồ sơ trên máy**
- **`🔄 Làm hồ sơ khác →`** (`#nextDocRow` / `#btnNextDoc`, đáy `#stateDone`) — gọi `resetApp()`.
  Nó **chỉ sáng lên** (class `.ready`: khung vàng + dòng nhắc lưu hồ sơ) khi `markDownloaded()`
  chạy, tức là người dùng **thật sự tải được một file** — gọi từ cả 3 đường: `downloadPDF()`,
  `downloadSmallPDF()` (cả nhánh cache `state.smallBytes`) và `downloadJPG()`.
  `resetGenerate()` gỡ class. Tạo PDF xong mà chưa tải thì nút vẫn bấm được nhưng để màu trung
  tính — mời xóa sạch màn hình trước khi file về máy là mời mất việc
- **Biên bản giám định** (`#cardBienBan`) — xem mục riêng bên dưới

---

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

### Biên bản giám định (`#cardBienBan`, bước 2)

Lập **file PDF RIÊNG** theo mẫu `BM.PTI.CG.02.08a` (`BB_FORM`), tên
`Bien ban giam dinh xe {BKS}.pdf` (`BB_PDF_NAME`) — **không nằm trong bản ảnh**.
Toàn bộ mã nằm ở **khối `<script>` cuối cùng** của `index.html`.

> **Mẫu gốc** là `docs/bien_ban_giam_dinh.pdf` (xuất từ `docs/BM.PTI.CG.02.08a Bien ban giam dinh.docx`).
> Mọi số đo trong `BBC` đong từ chính file đó, nên bản dựng ra đặt chồng lên mẫu là khớp.
> Sửa bố cục thì mở lại file mẫu mà đối chiếu, đừng ước lượng.

**Một trang A4 gồm:** logo `pti Insurance` góc trái + tiêu đề `BIÊN BẢN GIÁM ĐỊNH` (cam `#ED7D31`,
căn giữa **khoảng trống bên phải logo**, không phải giữa trang) · mục **I · THÔNG TIN CƠ BẢN**
(cam đậm `#C65911`) · mục **II · THÔNG TIN THIỆT HẠI** + bảng 4 cột · hai ô chữ ký · số trang
`n/m` · **dải cam chân trang** (ảnh `assets/bb-footer.png`).

**Chỉ có khi `bbEnabled()`** = `fLoai === 'chitiet'` **và** `state.bbOn`. `applyBbVisible()` là nơi
duy nhất bật/tắt: ẩn/hiện `#bbSwitchRow` (cả khung ⑤ ở bước 1), **`#ttRow` + `#ttHint`**
(4 ô thông tin tổn thất và dòng ghi chú của chúng ở bước 1), `#cardBienBan` (bước 2)
và class `bb-on` trên `<body>` (dải nút phương án dưới mỗi ảnh).
Gọi từ `onLoaiChange()` và `setBbOn()`.

**Xem trước = file thật.** `bbRenderPreview()` dựng PDF bằng `bbBuild()` rồi vẽ lại bằng **pdf.js**
(`loadPdfjs()`, cùng thư viện với `downloadJPG()`), nên bản xem trước **chính là** file sẽ tải về.
Lần đầu phải bấm nút (cần mạng để tải pdf.js); sau đó `_bbAuto = true` và mọi thay đổi **tự dựng
lại sau 900ms** qua `bbTouch()`. `_bbSeq` chặn lượt dựng cũ ghi đè lượt mới.

**Ba mục của thẻ**: ① bảng hạng mục (dẫn xuất) · ② xem trước PDF · ③ hai ô chữ ký.
Không còn mục xác thực và **không còn ô tích "Tôi đã đọc và đồng ý"** — `bb.agree` luôn `true`,
nút **Ký** của cả hai bên luôn bấm được, `sigConfirm('cus')` ghi `bb.agreeAt` làm dấu thời điểm.

**Dữ liệu** nằm trong object `bb` (không phải `state`), lưu kèm hồ sơ/bản nháp qua
`currentInfo().bb = bbSnapshot()` và phục hồi bằng `bbRestore(i.bb)` trong `loadRecord()` /
`restoreDraft()`; `resetApp()` gọi `bbReset()`. Hồ sơ cũ không có khóa `bb` → `bbRestore(undefined)`
trả về trạng thái trống; khóa thừa của bản cũ (`yKien`, `gdvTel`, `gps`, `contentHash`…) bị bỏ qua.

**Ô bỏ trống thì in dòng chấm** để điền tay (`fld()`), nên biên bản trắng vẫn in ra ký giấy được.
Bảng hạng mục in **đúng số hạng mục đã tích**; **chưa tích ảnh nào** thì mới in `BB_MIN_ROWS` = 10
dòng trống (mẫu giấy không có dòng thừa — đừng thêm lại).

#### Nguồn dữ liệu mục I
| Dòng in ra | Ô nhập | Nằm ở |
|---|---|---|
| `Tên chủ xe/Lái xe:` | `#fLaiXe` | khung ⑤ |
| `Biển số:` | `#fBks` | khung ② |
| `Loại xe:` | **`#fLoaiXe`** | khung ⑤ |
| `Ngày tai nạn:` | `#fNgayTt` | khung ⑤ |
| `Ngày giám định:` | `#fNgay` | khung ② |
| `Tên GĐV:` | `#fGdv` | khung ③ |
| `Điện thoại GĐV:` | **`#fSdtGdv`** | khung ⑤ |

`#fSdtGdv` nằm ở **khung ⑤**, cùng với ba ô tổn thất: đó là nhóm *"chỉ in lên biên bản, không in
lên bản ảnh"*, nên nó hiện/ẩn theo đúng `bbEnabled()` — không lập biên bản thì không có ô nào
mời nhập một thứ chẳng dùng tới. (Trước đây ô này ở khung ③ cạnh tên GĐV; đã chuyển theo yêu cầu
của người dùng. Đừng chuyển lại.)

Số vẫn nhớ **theo tên GĐV** chứ không theo hồ sơ, dù ô nằm ở khung khác:
`pti_gdv_tel` (`getGdvTelMap()`) nhớ **số theo từng tên GĐV**, `rememberGdvTel()` ghi khi rời ô,
`fillGdvTel()` điền lại khi đổi tên — gọi từ `change` của `#fGdv`, từ `pickCombo('fGdv')`
(bấm droplist **không** sinh `change`) và từ `useGdv()`. `fillGdvTel()` **chỉ ghi đè** khi ô số
đang trống hoặc đang giữ số của một GĐV khác trong bộ nhớ, kẻo đang sửa tay thì bị nhảy số.

Ga-ra, Số HSBT, Phòng/Khu vực **không in lên biên bản** — mẫu giấy không có chỗ cho chúng.
**Địa điểm tổn thất** (`#fDdTt`) đã **bỏ hẳn** khỏi cả ô nhập lẫn biên bản: mẫu không có dòng
đó. Hồ sơ/bản nháp cũ còn khóa `ddTt` thì khóa đó bị bỏ qua — đừng dựng lại ô này.

#### Bảng hạng mục — DẪN XUẤT từ ảnh, không nhập tay
`bbRowsFromImages()` duyệt `state.groups[].items[]` **theo đúng thứ tự ảnh**; ảnh có
`paOf(it) ∈ {sua, thay}` thành một dòng, ảnh `khong` bị bỏ. Tên dòng = **tên hạng mục** qua
`capName()` (nhóm `UNGROUPED` thì lấy `capOf(it, g)`), nên nhiều ảnh cùng hạng mục + cùng phương án
gộp thành một dòng (khóa `tên|phương án`).

Bảng có **4 cột** — `STT · CHI TIẾT THIỆT HẠI · PHƯƠNG ÁN · THU HỒI` (`BBC.TCOL`), cột Phương án và
Thu hồi in **chữ** (`BB_PA_LBL` / `BB_HV_LBL`), **không** phải 6 cột đánh dấu `x` như bản cũ.
Bảng trên màn hình 2 (`.bb-tb` + `bbRenderRows()`) dùng đúng 4 cột đó cho khớp bản in.

Cột **Thu hồi** có **mặc định theo phương án** — `bbHvDefault(pa)`:
`thay` → `'co'` · `sua` → `'khong'`. Đây là thứ duy nhất người dùng còn chỉnh được trong bảng.

`bbSyncRows()` dựng lại `bb.rows` nhưng **giữ cột `hv`** theo cùng khóa. Phải dùng
`old.has(key)` chứ **không** phải `old.get(key) || mặc định`: chọn `—` (rỗng) là một lựa chọn thật
của người dùng, `||` sẽ hiểu nhầm thành "chưa đặt" rồi điền lại giá trị mặc định.
Gọi từ: `setItemPa()`, `setBbOn(true)`, `goStep(2)`, `bbRestore()` và **đầu `bbBuild()`**
(bảng luôn khớp ảnh lúc xuất file). Riêng `bbReloadRows()` (nút *🔄 Lấy lại từ ảnh*) gọi
`bbSyncRows(true)` — **đặt lại** cột `hv` về mặc định; đó là đường duy nhất lấy lại mặc định
sau khi đã tự đổi, và để hồ sơ lưu từ bản cũ (cột thu hồi còn trống) điền lại được.

> `capName()` **bỏ hết chữ số**, nên hai hạng mục chỉ khác nhau ở con số
> (`Hạng mục 1` / `Hạng mục 2`) sẽ gộp thành một dòng. Đúng như chú thích ảnh — không phải lỗi.

#### Màn hình ký tay (`#sigModal`)
HTML5 Canvas + **Pointer Events** (chạy chung cho chuột, cảm ứng và bút) — không dùng thư viện ngoài.
- Lớp phủ `.sig-ov` dùng **màu cố định tối** như khối `.cam`, **đổi hệ màu không phải sửa khối này**.
- `sigInit()` đặt canvas theo kích thước thật × `devicePixelRatio` rồi `setTransform(dpr,…)` để vẽ
  theo toạ độ CSS px. **Không bao giờ tô nền** — nhờ vậy ảnh xuất ra là **PNG nền trong suốt**.
- `sigExport()` quét kênh alpha tìm khung bao nét mực rồi **cắt sát** trước khi `toDataURL('image/png')`,
  nên chữ ký lấp đầy ô trên biên bản thay vì thành một chấm nhỏ giữa khoảng trắng.
- Nút *Xong* chỉ bật khi `_sigDirty`. `openSign()` **không còn chặn** — ô tích `#bbAgree` đã bỏ.
- Nhánh phím tắt của `#sigModal` nằm **đầu** handler `keydown` (trước nhánh `#camModal`), nếu không
  `←` `→` sẽ nhảy bước trong lúc đang ký.
- Dưới mỗi ô ký, **tên chỉ in sẵn khi bên đó đã ký điện tử**. Mẫu ghi *"(Ký và ghi rõ họ tên)"* —
  ký giấy thì người ký tự viết tên, in sẵn là sai mẫu.

#### Đã BỎ khỏi biên bản (đừng dựng lại)
| Thứ đã bỏ | Ghi chú |
|---|---|
| Khối `DẤU VẾT KIỂM CHỨNG ĐIỆN TỬ` | kèm theo: GPS (`bbGetGps`), `bb.device`, `bb.contentHash`, `bbPayload()` |
| Mục ① *Thông tin bổ sung* | `bbGdvTel` `bbLxTel` `bbGplx` `bbGaraAddr` `bbGaraTel` `bbPhuLuc` |
| Toàn bộ phần chữ của mẫu cũ | `Hôm nay, ngày … tại :` · `Chúng tôi gồm có:` · `1/ …` `2/ …` · `1. Thông tin tai nạn` · `2. Hạng mục giám định` · `3. Ý kiến các bên` (`BB_YKIEN`, `bb.yKien`) · `4. Đơn vị sửa chữa` · phần kết — mẫu mới chỉ còn mục **I** và **II** |
| Hàm dựng chữ của mẫu cũ | `para()` `wrap()` `cols2()` `dotted()` → thay bằng `put()` `fld()` `row1()` `row2()` `heading()` |
| Khối chữ đầu trang (tên TCT + địa chỉ + tel) | `BB_HEAD_GAP` đã bỏ; thông tin đó nằm trong **ảnh dải cam chân trang**. `BB_ORG`/`BB_ADDR`/`BB_TEL` **chỉ còn là phương án dự phòng** khi thiếu `assets/bb-footer.png` |
| Chân trang `Quy trình giám định … – BM.PTI.CG.02.08a` | thay bằng dải cam + số trang `n/m` |
| Nhập tay bảng hạng mục | `bbFromGroups` `bbAddRow` `bbDelRow` `bbClearRows` → thay bằng `bbSyncRows` |
| Mục ④ *Xác thực thông tin trước khi ký* | `#bbRecap` bỏ khỏi HTML — hàm `bbRecap()` **giữ lại** vì `bbTouch()`/`bbRestore()` vẫn gọi, tự thoát khi không có ô chứa |
| Ô tích **Tôi đã đọc và đồng ý** `#bbAgree` | kèm `bbSetAgree()`; `bb.agree` luôn `true` |

`bb.fileHash` (SHA-256 của chính bytes file) **vẫn giữ** — hiện ở dòng nhỏ dưới nút tải, **không in
lên biên bản**. `pdfDoc.setCreationDate()/setModificationDate()` ghim theo thời điểm ký (không có thì
`2020-01-01`) để **cùng nội dung luôn cho cùng `fileHash`**. `crypto.subtle` cần ngữ cảnh bảo mật →
mở bằng `http` LAN thì `sha256Hex()` trả rỗng, mọi thứ còn lại vẫn chạy.

#### Bố cục PDF biên bản (`BBC`)
| Hằng | Giá trị | Ý nghĩa |
|---|---|---|
| `ML` `MR` `MT` `MB` | `48.6` `32.5` `30` `42` | lề; `MB` chừa chỗ cho dải cam (23,2pt) + dòng số trang |
| `COL2` | `316` | mốc cột phải của mục I (Loại xe · Ngày GĐ · SĐT GĐV) |
| `FS` `LH` | `13` `16.3` | cỡ chữ & giãn dòng phần chữ thường |
| `H1` `H2` `HIND` | `16` `13` `36` | tiêu đề lớn · `I.`/`II.` · thụt đầu dòng tên mục |
| `TL` `TCOL` | `30.9` `[34.8, 297, 100.4, 99.7]` | bảng **tràn ra ngoài lề chữ** cả hai bên, đúng như mẫu |
| `TFS` `THFS` | `14` `13` | cỡ chữ hàng dữ liệu / hàng tiêu đề bảng |
| `THH` `TRH` | `29.9` `18.9` | cao hàng tiêu đề / hàng dữ liệu bảng |
| `LOGO_W` `LOGO_R` | `62` `1.0923` | logo `pti Insurance`: bề ngang + tỷ lệ `w/h` của file PNG |
| `FOOT_H` | `23.2` | dải cam chân trang |

Màu: `BB_ORANGE()` `#ED7D31` (tiêu đề) · `BB_ORANGE2()` `#C65911` (`I.` `II.`) ·
`BB_BLUE()` `#5B9BD5` (nền hàng tiêu đề bảng, chữ trắng). `WHITE()` **dùng chung** với khối dựng
bản ảnh — đã khai báo ở đó, khai lại là lỗi `Identifier 'WHITE' has already been declared`
(các `<script>` cổ điển dùng chung một phạm vi toàn cục).

`bbBuild()` tự **chảy nội dung qua nhiều trang** bằng `need(h)` → `newPage()`; bảng tràn trang thì
`drawHead()` vẽ lại đầu bảng. Dải cam + số trang vẽ **sau cùng** cho mọi trang vì lúc đó mới biết
tổng số trang.

**Bẫy đã sửa, đừng lặp lại:**
1. `fld()` phải cộng lại `' '` sau nhãn — `T()` gộp khoảng trắng nên `T('Biển số: ')` mất dấu cách
   cuối và in ra `Biển số:15K-547.64` dính liền.
2. Giá trị dài (loại xe, tên hạng mục) phải **tự co cỡ chữ** (tới 7,5pt) **trước khi** cắt bớt.
3. **Mọi cỡ chữ và mốc dọc của biên bản đong từ file mẫu**, không ước lượng. Cách đo:
   `fitz.open(...)[0].get_text('dict')` cho cỡ chữ + baseline từng dòng, `get_drawings()`
   cho khung bảng. Sửa xong thì dựng lại file rồi so y-baseline với mẫu — hiện lệch ≤ 0,8pt.

**Hai ảnh riêng của biên bản** (`embedAssets(pdfDoc, 'bb')`):
- `assets/logo-pti-insurance.png` — logo `pti Insurance` 426×390 (PNG bảng màu 96 màu, ~25KB).
  Cắt sát nét từ ảnh logo gốc; `LOGO_R` = 1,0923 là tỷ lệ `w/h` của **chính file này** —
  thay logo thì phải đo lại số đó.
  Thiếu file thì lùi về `logo-pti-bienban.png` (logo PTI SOS bản cũ), thiếu nốt thì huy hiệu vuông.
- `assets/bb-footer.png` — dải cam 1260×49, **lấy nguyên từ file mẫu** nên khớp 100%.
  Thiếu file thì `bbBuild()` tự vẽ lại dải cam bằng `BB_ORG` / `BB_ADDR` / `BB_TEL`.

`embedAssets(pdfDoc, want)` nạp **một cặp font** + **đúng một** logo, dùng chung cho
`generatePDF()` (`want` bỏ trống → Be Vietnam Pro + huy hiệu vuông) và `bbBuild()`
(`'bb'` → Tinos + logo + dải cam).
**Đừng nhúng cả hai logo** — logo vuông là PNG 614×614 nên mỗi biên bản sẽ cõng thêm ~130KB chết.

#### Chữ của biên bản = Times New Roman
Mẫu giấy in bằng **Times New Roman**, nên biên bản dùng **Tinos** (`fonts/Tinos-{Regular,Bold}.ttf`):
bộ chữ chân có **bề ngang trùng khít từng ký tự** với Times New Roman — đã đo trên toàn bộ chữ
Latin + dấu tiếng Việt, lệch 0/267 ký tự — nhưng giấy phép **SIL OFL** (`fonts/Tinos-OFL.txt`)
nên gửi kèm repo public được. **`C:\Windows\Fonts\times.ttf` là font bản quyền Monotype —
đừng bao giờ chép vào dự án.** Hai file đã được cắt gọn (subset) còn Latin + tiếng Việt:
59KB + 77KB, nhẹ hơn cặp Be Vietnam Pro.

Nhờ in đúng mặt chữ của mẫu nên **cỡ chữ cũng lấy thẳng số của mẫu**: chữ thường 13 · `I.`/`II.`
13 đậm · tiêu đề 16 đậm · hàng tiêu đề bảng 13 đậm · hàng dữ liệu 14 · khối ký 12 · số trang 9.
Thiếu file Tinos thì `embedAssets()` tự lùi về Be Vietnam Pro — biên bản vẫn ra, chỉ khác mặt chữ.
Mẫu in dòng *(Ký và ghi rõ họ tên)* và số trang bằng **chữ nghiêng**; bản dựng để chữ đứng vì
nhúng thêm `Tinos-Italic` sẽ cõng thêm ~60KB cho đúng một dòng.

### Màn hình 3 — Công cụ file (`#panel3`)

Bộ công cụ PDF / Office **độc lập hoàn toàn** với luồng lập bản ảnh: không đọc `state.groups`,
không ghi hồ sơ / bản nháp, không gọi `scheduleDraftSave()`. Toàn bộ mã nằm ở **khối `<script>`
cuối cùng** của `index.html` (sau khối Bộ đếm lượt truy cập), mọi tên mang tiền tố **`tz` / `TZ`**
— các `<script>` cổ điển dùng chung một phạm vi toàn cục, khai lại tên đã có là lỗi cú pháp.

**Mục 3 trên thanh bước vào TỰ DO.** Nó là một tab riêng, không phải bước nối tiếp:
- `goStep()` kẹp `n` trong `1..3` và chỉ chạy `validateInfo()` / `hasImages()` khi `n === 2`;
- nút `#stp3` mang class `.stp.free` (viền chấm) và tách khỏi 1–2 bằng `.stp-sep` (vạch dọc),
  **không dùng `.stp-line`** — vạch nối có nghĩa "bước kế tiếp";
- ở mục 3 thì `#stp1`/`#stp2` về trạng thái thường, **không** đánh dấu `done`;
- phím `←` `→` chỉ đi lại giữa bước 1 và 2 (`state.step === 1` / `=== 2`), không nhảy vào mục 3;
- nút `← Quay lại` của thanh dưới gọi **`abGoBack()`** → từ mục 3 về **thẳng bước 1**
  (gọi `goStep(2)` sẽ bị chặn vì chưa nhập hồ sơ);
- `closeTopLayer()` coi "đang mở một công cụ" là một lớp phủ: Back lần đầu → `tzHome()`.

> `updateActionBar()` (khối script thứ 2) hỏi **`typeof tzBarMeta === 'function'`** chứ không gọi
> thẳng: lúc `init()` chạy thì khối script cuối chưa thực thi. Cũng vì vậy `closeTopLayer()` đặt
> `state.step === 3` **trước** `typeof tzTool` — `tzTool` khai bằng `const`, chạm vào nó trong
> vùng chết (TDZ) thì ngay cả `typeof` cũng ném lỗi.

#### Khung chung
| Thành phần | Vai trò |
|---|---|
| `TOOLS` | **nguồn sự thật duy nhất** của mọi công cụ: `{ico, grp, name, desc, tip, exts, multi, min, go, opts(), optsNeed, run()}` |
| `renderToolGrid()` | dựng 2 lưới ô công cụ (`#tgPdf` nhóm `pdf`, `#tgConv` nhóm `conv`), chỉ dựng một lần |
| `tzOpen(id)` / `tzHome()` | đổi giữa lưới `#toolHome` và vùng làm việc `#toolWork` |
| `tzAddFiles()` | **cửa duy nhất** nhận file: lọc theo `T.exts`, giới hạn `TZ_MAXF`=80 file / `TZ_MAXMB`=120MB |
| `tzRenderList()` | danh sách file + nút ▲▼🗑 + chip thông tin; bật/tắt nút chạy theo `T.min` |
| `tzRun()` | bọc `T.run()` trong `try/catch` — mọi lỗi hiện ở `#tzAlert`, không rơi ra Console im lặng |
| `tzProg()` · `tzDone()` · `tzErr()` | tiến trình · khối kết quả (mỗi phần tử một nút tải) · báo lỗi |
| `tzPack(items, zipName)` | **1 file → tải thẳng · nhiều file → một ZIP** bằng `zipStore()` có sẵn |
| `tzFonts(doc)` | cặp Be Vietnam Pro cho các công cụ phải vẽ chữ |

**`tzFonts()` chứ KHÔNG dùng `embedAssets()`** — `embedAssets()` nhúng kèm logo PNG, cõng thêm
~130KB chết vào mỗi file kết quả. `_tzFontBuf` nhớ bytes font để chỉ `fetch` một lần cho cả phiên.

`tzErr()` bật/tắt bằng **class `.show`**, không phải `style.display` — `.alert` mặc định là
`display:none` (giống `#alertErr2` / `#alertErr3`).

#### Khối tùy chọn GẤP GỌN — dùng chung cho màn hình 3, 4 và 5

Mọi khối tùy chọn "không bắt buộc" của ba màn hình này nằm trong một khối gấp gọn
**mặc định ẨN**: phần lớn hồ sơ chạy đúng với giá trị mặc định, bày hết ra chỉ làm rối.
Mã nằm ở **khối script màn hình 3** (chạy trước 4 và 5 nên mọi tên đã sẵn sàng), tiền tố
`fold` / `FOLD`.

| Hàm / hằng | Việc |
|---|---|
| `FOLD_KEY` = `pti_fold` | localStorage: `{id khối: 1}` — **chỉ ghi khối đang MỞ**, nên mặc định là ẩn |
| `foldOpen(id)` | khối đang mở? |
| `foldSet(id, on)` | hiện/ẩn rồi ghi nhớ — gọi từ `onchange` của công tắc |
| `foldPaint(id, reset)` | dựng lại thân · công tắc · thẻ chú. `reset` = đo lại mốc "mặc định" |
| `_foldSnap` / `_foldFields` / `_foldSegs` | chụp giá trị mọi ô trong khối để **đếm số ô đã đổi** |

**Mỗi khối cần đúng 3 id**: `{id}On` (công tắc `.sw`) · `{id}Bd` (thân) · `{id}Tag` (thẻ chú —
**không bắt buộc**, thiếu thì `foldPaint()` thoát sớm, dùng cho khối không có "ô" để mà đếm).
Khung ngoài là `.ofold` + `.ofold-h` (xem CSS cuối khối màn hình 3) — **hoặc** chính `.card-hd` +
`.card-bd` của một thẻ, khi cả thân thẻ được gấp gọn (thêm class `.sc-foldhd` cho đầu thẻ).

| id khối | Ở đâu | Khung |
|---|---|---|
| `tzOpt` | tùy chọn của từng công cụ, màn hình 3 | `.ofold` |
| `scExpOpt` · `scOcrOpt` | khổ trang PDF & tên file · ngôn ngữ OCR | `.ofold` |
| **`scSignFold`** · **`scEditFold`** | **cả thân thẻ** *✍️ Ký · ghi chú · đóng dấu* và *🛠 Chỉnh sửa file PDF* | `.card-bd` |
| `vdEncOpt` | ba mục Hình ảnh · Định dạng & codec · Âm thanh của thẻ Nén, màn hình 5 | `.ofold` |

> **Hai thẻ gấp gọn cả thân thì ĐẦU THẺ phải luôn hiện** — tên chức năng và chip `#scSignTag`
> (*n vật trên m trang*) là thứ duy nhất nói rằng app có việc ký. Giấu luôn đầu thẻ là tái hiện
> đúng lỗi người dùng đã báo: *"nạp file xong là mất chức năng ký"*. Đóng thân thẻ **không** xóa
> chữ ký hay dấu đã đặt trên trang — `page.ovs` nằm ở dữ liệu trang, không ở thẻ này. Nút `✍️`
> của từng trang trong lưới vẫn là đường vào thứ hai, không phụ thuộc công tắc này.

> **Ẩn ở đây CHỈ LÀ ẨN** — ô vẫn giữ giá trị và **vẫn có tác dụng**. Khác hẳn công tắc
> 🎨 **Nâng cao** của màn hình 5, nơi tắt là **ngừng tác dụng** (`vdEffO`). Lý do: các ô này là
> khổ giấy, chất lượng, codec, bộ lọc… tức là **CÁCH làm việc chính**, không phải hiệu ứng thêm
> vào — ép chúng về trung tính khi ẩn thì người dùng mất luôn quyền chọn. Chính vì vậy thẻ chú
> **phải nói ra** `n ô đã đổi · vẫn có tác dụng` (class `.fd-ch`, chữ vàng), kẻo đóng khối lại rồi
> không hiểu vì sao file ra khác thường. **Đừng đổi thành "ẩn là ngừng tác dụng".**

**Bốn bẫy đã sửa, đừng lặp lại:**
1. `foldPaint(id, true)` phải chạy **SAU** khi droplist trong khối đã có `<option>` và sau các
   lệnh tô dải nút (`tzSpMode` / `tzCpMode` / `scFillFiltSelects` / `vdFillFmt`) — đo trước thì
   giá trị rỗng / nút chưa sáng bị tính thành "người dùng đã đổi".
2. `_foldSegs()` đếm **mỗi dải `.segm` một giá trị** (chỉ số nút đang sáng), không đếm từng nút:
   đổi lựa chọn làm 2 nút đổi class, đếm từng nút sẽ ra "2 ô đã đổi". Phải có nó vì *Mức nén* của
   công cụ Nén PDF **chỉ là 3 nút**, không phải ô nhập.
3. Ghi thẳng vào ô mà không sinh sự kiện thì listener của `foldPaint` không bắt được → phải gọi
   `foldPaint(id)` tay: `scRender()` (mở tài liệu đã lưu ghi vào `#scName`) và `vdFillOpts()`
   (đổi video đang sửa).
4. `_foldFields()` phải chịu được DOM **không có `querySelectorAll`** (bộ kiểm thử ngoài trình
   duyệt dùng DOM giả) và `localStorage` **không tồn tại** — đếm ô chỉ là việc phụ, không được
   làm `tzOpen()` ném lỗi.

#### 11 công cụ
| id | Tên | Nhận | Ghi chú cài đặt |
|---|---|---|---|
| `merge` | 🔗 Nối PDF | PDF + JPG/PNG, ≥2 | `copyPages()`; ảnh đi qua `tzImgPage()`. File hỏng bị **bỏ qua và nêu tên**, không làm hỏng cả lượt |
| `split` | ✂️ Tách PDF | 1 PDF | 3 chế độ `_tzSpMode`: `ranges` / `every` / `each`; tối đa 200 file. **`optsNeed: true`** |
| `pages` | 🗂 Sắp xếp & xoá trang | 1 PDF ≤ `TZ_PG_MAX`=150 trang | `tzPgLoad()` raster hóa ảnh nhỏ bằng pdf.js; `tz.pages[] = {i, rot, gone}`. **`optsNeed: true`** |
| `compress` | 🗜 Nén PDF | PDF | `TZ_CP` 3 mức (dpi + chất lượng JPEG); **mất lớp chữ** |
| `number` | #️⃣ Đánh số trang | PDF | dạng chữ dùng token **`{n}` / `{t}`** |
| `wmark` | 💧 Đóng dấu chữ | PDF | 1 dấu giữa trang hoặc rải 3×3; tự co cỡ chữ cho vừa đường chéo trang |
| `pdf2img` | 🖼 PDF → JPG/PNG | PDF | tối đa `TZ_IMG_MAX`=300 ảnh |
| `img2pdf` | 📄 JPG/PNG → PDF | JPG/PNG | khổ `auto`/`a4`/`a4l`/`fit` |
| `imgconv` | 🔄 Đổi định dạng / nén ảnh | JPG/PNG | `tzReencode()` qua canvas |
| `doc2pdf` | 📝 Word → PDF | .docx | xem *Đọc Office* |
| `xls2pdf` | 📊 Excel → PDF | .xlsx | xem *Đọc Office* |

**`optsNeed: true`** = tùy chọn **chính là nội dung công việc** → khối không gấp gọn, luôn mở,
không có công tắc (`tzOpen()` ẩn `#tzOptHd` và đổi khung sang `.ofold.plain`). Chỉ `split`
(phải nhập khoảng trang) và `pages` (lưới trang chính là màn hình làm việc) được khai cờ này —
gấp gọn hai công cụ đó là làm chúng không dùng được.

**Dạng chữ của số trang dùng `{n}` và `{t}`**, không phải `n`/`t` trơn — `'Trang n'.replace('n', …)`
sẽ thay đúng chữ `n` trong từ "Trang".

**`tzDisp()` / `tzMap()`** quy đổi toạ độ "như mắt người xem thấy" sang toạ độ thật của trang,
kèm `rotate: degrees(R)`. Thiếu cặp này thì số trang và dấu đóng trên trang có `/Rotate 90`
(rất hay gặp, vì chính công cụ `pages` sinh ra) sẽ nằm sai cạnh.

#### Đọc Office (.docx / .xlsx) — tự viết, KHÔNG thêm thư viện
`.docx` và `.xlsx` là ZIP chứa XML. App đã có `zipStore()`/`crc32()` để **ghi** zip; để **đọc**,
`tzUnzip()` tự dò mục lục trung tâm (EOCD) từ cuối file rồi `tzInflate()` giải nén bằng
**`DecompressionStream('deflate-raw')` của chính trình duyệt** (Chrome/Edge 80+, Safari 16.4+,
Firefox 113+ — thiếu thì báo rõ cho người dùng). XML duyệt theo **`localName`**
(`tzKid` / `tzKids` / `tzAt` / `tzPath`) nên không phụ thuộc tiền tố namespace `w:` `a:` `r:`.

**Word → PDF** (`tzDocxToPdf`): đọc `word/document.xml` + `styles.xml` + `numbering.xml` +
`_rels/document.xml.rels`, dựng lại bằng `tzWriter()` (bộ đổ trang có lề, tự sang trang),
`tzLayout()` (dàn run thành dòng, mỗi run giữ cỡ chữ / đậm / gạch chân riêng) và `tzDrawLine()`.
Khổ giấy + lề lấy từ `<w:sectPr>`. Bảng `<w:tbl>` vẽ bằng `tzDocxTable()` theo `<w:tblGrid>`.
Ảnh nhúng nhận qua `rId` → `word/media/*`, **nhúng một lần cho mỗi `rId`**.

**Excel → PDF** (`tzXlsxOpen` / `tzXlsxSheet` / `tzXlsxDraw`): `workbook.xml` + `sharedStrings.xml`
+ `styles.xml`; `tzXlsxDateXf()` nhận ra ô định dạng ngày để `tzSerialDate()` đổi số serial thành
`DD/MM/YYYY`. Bề ngang cột lấy từ `<cols>` (1 ký tự ≈ 7px, +5px lề trong, px → pt là ×0,75).
Bảng rộng hơn trang thì **chia thành khối cột in ở các trang sau**. Tối đa
`TZ_XL_MAXROW`=3000 hàng mỗi sheet, cắt bớt thì nói rõ ở khối kết quả.

**Bẫy đã sửa, đừng lặp lại:**
1. **`tzDrawLine()` phải GỘP các đoạn liền nhau cùng mặt chữ rồi vẽ MỘT lần, kể cả đoạn chỉ có
   dấu cách.** Vẽ từng đoạn rời và bỏ qua dấu cách thì bản in vẫn đúng, nhưng file PDF không chứa
   ký tự dấu cách nào — chép chữ ra là dính liền (`CỔPHẦN`, `Số95`).
2. `tzLayout()` phải **bỏ dấu cách thừa ở cuối dòng** trước khi chốt dòng, kẻo canh giữa / canh
   phải lệch đi nửa dấu cách.
3. Lịch Excel coi **29/02/1900 là ngày thật** (lỗi của chính Excel), nên serial ≤ 60 lệch một ngày:
   `tzSerialDate()` dùng mốc 25568 cho `n < 61` và 25569 từ 61 trở lên.
4. `tzClean()` **bắt buộc** cho mọi chữ trước khi đưa vào `drawText` — font của dự án không có
   glyph cho emoji / chữ Hán, để nguyên thì pdf-lib ném lỗi và mất cả trang.
5. Đánh số danh sách phải theo `numFmt` của Word (`tzNumLbl`): `upperRoman` → `I.`,
   `lowerLetter` → `a)`… In cứng `1.` thì mục "I. THÔNG TIN" của mẫu PTI ra sai.

**Giới hạn CỐ Ý** (đã ghi rõ cho người dùng ở `tip` của công cụ, ở khối kết quả và ở
`huong-dan.html` mục B3 — **đừng coi là lỗi**): chữ nghiêng in ra chữ đứng (dự án không có
font Italic, nhúng thêm chỉ vì một kiểu chữ là không đáng); đầu/chân trang, khung chữ, nhiều cột,
tab tự đặt và chỗ ngắt trang do Word tự tính đều không dựng lại; Excel không giữ màu nền, viền
riêng, biểu đồ, ảnh và ô gộp (chữ dài chỉ **tràn sang các ô rỗng bên phải** như Excel vẫn làm).
Người dùng được chỉ sang "mở bằng Word rồi Lưu thành PDF" khi cần in đúng từng milimet.

#### Kiểm thử ngoài trình duyệt — `tests/`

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

#### CSS
Khối CSS của màn hình 3 nằm **cuối `<style>`, ngay trước `@media print`** — sau phần Biên bản,
nên media query riêng của nó (`≤700px`, `≤400px`) đặt ở cuối khối là đúng thứ tự.
Class chính: `.tool-grid` / `.tool-tile` (lưới ô công cụ) · `.tz-dz` (vùng kéo thả) · `.tz-f`
(một dòng file) · `.tz-opt` (lưới tùy chọn) · `.tz-run` · `.tz-out` (khối kết quả, nền xanh lá)
· `.pg-grid` / `.pg` (lưới trang PDF) · `.stp-sep` / `.stp.free` (mục 3 **và 4** của thanh bước)
· **`.ofold` / `.ofold-h` / `.ofold-bd`** (khối tùy chọn gấp gọn, **dùng chung với màn hình 4 và
5** — viền **chấm** là quy ước "lối đi tắt, không bắt buộc" như `.stp.free` và `.pst-row`;
`.ofold.plain` là biến thể không viền cho công cụ `optsNeed`).
Tất cả dùng design token, trừ `.pg-cv` cố ý nền trắng — ảnh nhỏ của trang PDF là tờ giấy trắng.

### Màn hình 4 — Quét tài liệu (`#panel4`)

Máy quét giấy tờ kiểu CamScanner, chạy **hoàn toàn trong trình duyệt**. Độc lập với luồng
lập bản ảnh: không đọc `state.groups`, không ghi hồ sơ / bản nháp, không gọi
`scheduleDraftSave()`. Toàn bộ mã nằm ở **khối `<script>` cuối cùng** của `index.html`
(sau khối màn hình 3), mọi tên mang tiền tố **`sc` / `SC`**.

> `scheduleDraftSave` cũng bắt đầu bằng "sc" — đừng gọi nó từ đây. Mục 4 cố ý không ghi gì
> vào bản nháp của bản ảnh.

**Mục 4 vào TỰ DO như mục 3**: `goStep()` kẹp `n` trong `1..4`, `#stp4` mang class `.stp.free`
và tách khỏi `#stp3` bằng `.stp-sep`; `abGoBack()` từ mục 3 **hoặc 4** về thẳng bước 1;
phím `←` `→` vẫn chỉ đi lại giữa bước 1 và 2. `updateActionBar()` hỏi
**`typeof scBarMeta === 'function'`** chứ không gọi thẳng — lúc `init()` chạy thì khối
script cuối chưa thực thi (đúng như `tzBarMeta`).

**Hai khối tùy chọn GẤP GỌN, mặc định ẩn** (cơ chế chung: xem *Khối tùy chọn gấp gọn* ở màn hình 3):
`scExpOpt` (Khổ trang PDF & tên file, thẻ *Xuất & chia sẻ* — **dải nút xuất vẫn luôn hiện**) ·
`scOcrOpt` (Ngôn ngữ & phạm vi quét, thẻ OCR) — cộng **hai thẻ gấp gọn cả thân**: `scSignFold`
(*✍️ Ký · ghi chú · đóng dấu*) và `scEditFold` (*🛠 Chỉnh sửa file PDF*), đầu thẻ luôn hiện.
`scRender()` gọi `foldPaint()` cho **cả bốn**: thẻ chú *"n ô đã đổi"* phải khớp (mở tài liệu đã
lưu ghi thẳng vào `#scName` nên không có sự kiện nào cho listener bắt), và `scSignRender()` bật
`#scSignCard` lên theo số trang nên thân thẻ phải đúng trạng thái ngay lúc đó.
Mốc "mặc định" đo **sau `scFillFiltSelects()`** trong IIFE khởi tạo.

> **Khối ⚙ Bộ lọc & độ phân giải của mục ① KHÔNG gấp gọn — nó LUÔN HIỆN** (yêu cầu của người
> dùng, 05/12/2026; `scPgOpt` đã bị bỏ khỏi cả HTML lẫn hai danh sách `foldPaint`). Đổi bộ lọc
> là việc hay làm nhất của màn hình này, bắt gạt một công tắc mới thấy ô chọn là thêm một bước
> vô ích. `tests/test4.mjs` soát trên chính `index.html` rằng ba id `scPgOpt{On,Bd,Tag}` không
> còn — `$()` của bộ test là DOM giả, nó tự dựng phần tử cho mọi id nên không chứng minh được
> gì. **Đừng dựng lại công tắc này.**

#### Đường đi của MỘT trang quét
```
ảnh gốc (page.src)
  → xoay theo page.rot            scSrcCv()
  → 4 góc của trang              scInitQuad()     MẶC ĐỊNH = TRỌN ẢNH, không tự dò
       (chỉ dò khi người dùng bấm 🔍)  scDetectQuad()   Sobel + biến đổi Hough
  → chỉnh thẳng phối cảnh         scHomo + scWarp()  nội suy song tuyến tính
  → [nhớ lại ở _scWarpCache]      scWarpKeep()     bản CHƯA qua bộ lọc
  → làm rõ chữ                    scEnhance()      chia cho nền + giãn tương phản
  → page.out                      ảnh JPEG sạch, CHƯA có chữ ký / dấu
  → scComposite()                 in chữ ký · ghi chú · dấu lên BẢN SAO
  → xuất PDF / JPG / OCR
```

**Hai đường TẮT trong `scProcess()` — đừng gỡ, cả hai đều đã đo:**

| Đường tắt | Khi nào | Được gì |
|---|---|---|
| **`asIs`** — bỏ hẳn `scWarp()` | `scIsFullQuad(quad)` **và** khổ ra đúng bằng ảnh nguồn (mọi trang PDF, nút *⬛ Cả ảnh*) | warp lúc đó chỉ là lấy mẫu lại y nguyên: tốn thời gian mà còn làm nhoè nét chữ |
| **`_scWarpCache`** — nhớ MỘT trang đã chỉnh thẳng, chưa qua bộ lọc | lần `scProcess()` sau trên **cùng** `id/rot/quad/khổ/kích thước file` — tức là người dùng chỉ đổi bộ lọc | khỏi giải mã ảnh gốc + warp lại; đo trên trang xiên 900×1100: **2,4–3,9× nhanh hơn**, ảnh ra **khớp từng byte** ở cả 5 bộ lọc |

`scWarpTake()` trả **bản sao** (vì `scEnhance()` sửa thẳng canvas được đưa cho nó) và
`scWarpKeep()` cũng cất **bản sao**. Một ô nhớ là đủ — người dùng thử các bộ lọc trên *cùng*
một trang rồi mới sang trang khác; giữ cả tập là ~22MB mỗi trang, 60 trang thì hết RAM tab.
`scWarpDrop()` phải được gọi ở **`scDel()` · `scClearAll()` · `scLibOpen()`** (mọi chỗ xoá sạch
trang), kẻo một canvas ~22MB nằm lại vô ích.

#### Trang mới nạp GIỮ TRỌN ẢNH GỐC — không tự dò mép giấy

**`scInitQuad(page, cv)` là nơi duy nhất đặt 4 góc cho trang chưa có `quad`**, và nó
trả **`scFullQuad()`** — cả ảnh. Việc dò mép giấy **chỉ chạy khi người dùng xin**:
cờ `page.det` được **🔍 Tự tìm mép giấy & cắt viền** (`scRedetectAll()`) bật lên, và
`scInitQuad()` **hạ cờ ngay** — một lần bấm = một lượt dò. Nút **🔍 Tự nhận diện**
trong màn hình cắt viền gọi thẳng `scDetectQuad()` nên không cần cờ.

> **Vì sao.** Dò tự động hay cắt **thiếu**: mép giấy nhạt hơn đường kẻ bên trong,
> giấy sáng màu trên mặt bàn sáng, bóng đổ ở góc, ảnh đã là bản scan phủ kín khung
> hình… Mất một góc giấy thì **không lấy lại được** (người dùng báo đúng lỗi này),
> còn giữ cả ảnh thì chỉ thừa một viền — và người dùng **nhìn thấy đủ ảnh gốc**
> trước khi cắt. Đừng đảo lại thành "tự dò rồi để người dùng sửa" — ai cũng tin
> vào khung máy vẽ ra, không ai so lại với ảnh gốc.

Xoay trang (`scRot` / `scRotAll` / `scCropRot`) đặt `quad = null` → trang **trở lại trọn ảnh**
trên khung mới (trước đây là dò lại).

#### Trang đến từ file PDF — không bao giờ dò, kể cả khi xin
`scPdfPages()` raster hóa mỗi trang PDF thành một File JPEG; `scIntake()` chuyển tiếp cờ
`pdf: true` vào `scMkPage(file, fromPdf)` → `page.pdf`. `scInitQuad()` đọc cờ này:
**trang PDF lấy thẳng `scFullQuad()`** dù `det` có bật hay không.

> **Vì sao.** Trang PDF vốn đã là một tờ giấy chữ nhật đầy đủ — *không có* mép giấy nào để tìm,
> nên mọi thứ `scDetectQuad()` bắt được đều là đường kẻ bảng hay khung chữ **bên trong** tài
> liệu. Đo thật trên một báo giá A4 raster 1413×2000: trước đây ra `[4,15]–[1405,1989]` (97,9%,
> mất một dải mép trên và dưới), nay ra đúng 100% và **khổ ra đúng bằng ảnh nguồn**
> (1413×2000 thay vì 1420×2000 — không lấy mẫu lại nên không mất nét).
> Kèm đường tắt `asIs`: **642ms → 210ms mỗi trang PDF (3,06×)**.

Nút ✂️ và **🔍 Tự nhận diện** trong màn hình cắt viền vẫn chạy bình thường — ai muốn cắt thật
thì vẫn cắt được. Cờ `pdf` được lưu kèm tài liệu (`scDoSave`) và đọc lại ở `scLibOpen()`, nên
xoay trang sau khi mở lại cũng không làm nó quay về dò mép.
Chữ ký và dấu **không nung vào `page.out`**, nhờ vậy sửa lại hay bỏ đi lúc nào cũng được —
kể cả sau khi đổi bộ lọc hay cắt lại viền. Chúng chỉ được vẽ lên khi dựng ảnh nhỏ,
khi xem và khi xuất file.

**Lúc chưa có trang nào** thì ba thẻ `#scPagesCard` · `#scExpCard` · `#scOcrCard` đều ẩn —
rỗng không thì chúng vô nghĩa. Vì vậy phải có khối **`#scEmpty`** (6 ô giới thiệu việc làm được)
hiện thay vào chỗ đó, kẻo màn hình trông như chỉ có mỗi ô nạp file và người dùng **không biết là
còn ký, OCR, chia sẻ**. `scRender()` là nơi duy nhất bật/tắt nó. Đã mắc đúng lỗi này ở bản đầu —
**đừng bỏ `#scEmpty` đi.**

**Mô hình dữ liệu**: `scn.pages[] = {id, name, src, rot, quad, filt, out, ow, oh, sw, sh,
thumb, ovs[], dirty, busy, err}` — sửa trực tiếp như `state.groups`, không dựng lại từ danh
sách file. `quad` đong theo **khung ĐÃ xoay**, nên `scRot()` phải đặt `quad = null` để tìm lại.

**Hàng đợi `scRunQueue()`** xử lý **lần lượt** từng trang có `dirty`, không song song: một
trang 2000×2800 đã chiếm ~22MB `ImageData`, chạy song song 5 trang là hết RAM tab. Cờ
`_scRunning` chặn gọi chồng — vì vậy `scIntake()` đã gọi `scRunQueue()` rồi thì gọi lại
sẽ **trả về ngay**, muốn đợi xong phải xem `scn.busy` (bộ test có `waitIdle()`).

#### Tìm mép giấy (`scDetectQuad`) — chỉ chạy khi người dùng bấm 🔍
Làm trên ảnh thu nhỏ còn `SC_DET` = 420px cho nhanh rồi quy toạ độ về ảnh gốc:
Sobel → ngưỡng tự nới dần cho tới khi đủ ~700 điểm mép → **biến đổi Hough**
(θ 0–179°, ρ bước 1px) → chặn đỉnh lân cận → chia hai nhóm đường **dọc** (θ≈0/180) và
**ngang** (θ≈90) → mỗi cạnh lấy đường **ngoài cùng trong số các đường đủ mạnh**
(≥ 55% số phiếu cao nhất của nửa ảnh đó).

> Vì sao "ngoài cùng trong số đủ mạnh" chứ không phải "nhiều phiếu nhất": mép giấy thường
> **yếu hơn** đường kẻ bảng hay mép ảnh in bên trong tài liệu, nhưng luôn **nằm ngoài hơn**.

**Phép thử mép giấy (`scEdgeIsPaper`) — bắt buộc.** Đường ngoài cùng tìm được mới chỉ là
*ứng viên*; nó phải chứng minh mình là mép giấy: lấy 29 mẫu dọc khúc giữa (15–85%) của đường,
cách đường `SC_EDGE_OFF` = 2,2% cạnh ngắn về **hai phía**, rồi đòi cả ba điều —
`trong − ngoài ≥ SC_EDGE_DIFF` (12 bậc xám) · `ngoài ≤ SC_EDGE_OUT` (0,85) × mức giấy ·
`trong ≥ SC_EDGE_IN` (0,72) × mức giấy. "Mức giấy" = phân vị 90% của ảnh thu nhỏ đã làm mờ.
Bên trong lấy mẫu ở **2 độ sâu** (1× và 2,5×) rồi chọn bên sáng hơn, để dải bóng sát mép giấy
không làm hỏng phép đo.

- **Trượt phép thử ⇒ lấy luôn mép KHUNG ẢNH cho cạnh đó, KHÔNG dò tiếp vào trong.** Trượt nghĩa
  là bên ngoài đường ấy *vẫn là giấy*, tức mép thật còn ở xa hơn mà không bắt được. Dò vào trong
  là sai hẳn: với một trang có dải tiêu đề tối ở đầu, cạnh **trong** của dải đó qua phép thử rất
  dễ (trong trắng / ngoài tối) và app sẽ cắt mất chính cái tiêu đề.
- Cả 4 cạnh đều trượt → trả `null` (giữ nguyên cả ảnh). Chỉ vài cạnh trượt thì các cạnh còn lại
  vẫn cắt bình thường.

> **Bẫy đã sửa, đừng gỡ phép thử này.** Ảnh **đã là bản scan sẵn** (CamScanner, bản chụp màn
> hình, PDF raster hóa) có tờ giấy **phủ kín khung hình** nên *không còn mép giấy nào*. Lúc đó
> đường mạnh nhất và ngoài cùng ở nửa dưới chính là **đường kẻ đáy bảng**, và app cắt mất nửa
> dưới trang — đúng chỗ có con dấu và chữ ký. Đã đo trên ảnh thật 866×1280: không có phép thử thì
> tứ giác ra `[60,8]–[790,708]` (46% ảnh), có phép thử thì `[3,10]–[860,1273]` (97,7%).
> `tests/test4.mjs` giữ một phép thử tái hiện đúng tình huống đó.

Hough chịu được giấy quay nghiêng và chụp xiên, nên vừa cắt viền vừa chỉnh thẳng bằng cùng
một phép đo — **không cần bước "dò góc nghiêng" riêng**.

Kiểm tra trước khi nhận: tứ giác **lồi**, diện tích 12–130% ảnh, 4 góc không ra ngoài ảnh
quá 9%, mỗi cạnh ≥ 18% cạnh tương ứng. Trượt bất kỳ điều kiện nào → **trả `null`**, và
`scProcess()` lấy cả ảnh. **Thà không cắt còn hơn cắt bừa mất chữ.**

Góc tìm được được **thu vào tâm 0,6%**: đường Hough nằm đúng trên mép giấy, cắt sát mép thì
trang quét còn một viền sẫm của mặt bàn mà bước làm rõ lại tô đậm thêm.

#### Chỉnh thẳng phối cảnh (`scHomo` + `scWarp`)
`scHomo(dst, src)` giải hệ 8 ẩn bằng khử Gauss có chọn trụ (`scSolve`), cho ma trận đưa
4 góc **ĐÍCH** về 4 góc **NGUỒN** — tức là đi **ngược**. Phải đi ngược mới duyệt được từng
điểm ảnh của trang kết quả rồi lấy mẫu ở ảnh gốc; đi xuôi thì ảnh ra **rỗ lỗ chỗ** vì nhiều
điểm đích không ai ghi.

`scWarp()` hạ độ phân giải **nguồn** xuống 1,35× mức cần trước khi `getImageData` (ảnh 12MP
đọc nguyên là ~48MB mà lấy mẫu xuống cũng không nét thêm), rồi chạy theo dải 96 hàng và
`await scYield()` giữa các dải để tab không đứng cả giây.

`scOutSize()` suy khổ trang từ chiều dài trung bình hai cặp cạnh đối, và **không phóng to quá
kích thước thật** (`cap = min(target, cạnh dài × 1,15)`).

#### Làm rõ nội dung (`scEnhance`)
Cốt lõi là **chia cho nền**: ước lượng độ sáng của chính tờ giấy rồi lấy ảnh chia cho nó —
bóng tay, vệt sáng đèn và giấy ngà đều biến mất, nét mực giữ nguyên.

`scBg()` ước lượng nền bằng **LỌC CỰC ĐẠI** (local max) rồi làm mượt, **không phải trung bình**:

> Trung bình (mờ hộp) bị nét mực kéo xuống, nên chỗ chữ dày cho nền thấp hơn chỗ lề trắng —
> chia xong thì **lề ra xám mà vùng chữ ra trắng**, bản in trông bẩn từng mảng. Đã mắc đúng
> lỗi này ở bản đầu, `tests/test4.mjs` bắt được (nền 188 so với chữ 136).

Lọc cực đại chạy trên ảnh đã thu nhỏ bằng max-pooling (còn ~220px) nên rẻ, rồi nội suy
song tuyến tính phóng lại. Có **sàn** `= phân vị 97% × 0,5`: vùng tối nguyên khối (ảnh dán
trên trang, ô đen) có cực đại thấp, không chặn sàn thì nó bị kéo bật lên thành trắng bệch.

| Bộ lọc | Cách làm |
|---|---|
| `auto` | chia cho nền → giãn tương phản phân vị 4,5%–90% → gamma 0,82 |
| `gray` | như trên, phân vị 1,2%–98,5%, không gamma |
| `cbw` *(**mặc định** của trang mới, hằng `SC_FILT_DEF`)* | **Màu — nét rõ**: nền trắng tinh, nét sắc hơn `bw`, **chữ đen đậm hơn** và **dấu đỏ / mực xanh rõ màu hơn** nhưng **không ép nét thành đen tuyền**, và **vệt mờ / watermark bị xoá** |
| `none` | để nguyên |

> ### Hai bộ lọc ĐÃ BỎ khỏi droplist (08/12/2026) — đừng dựng lại
> Người dùng yêu cầu bỏ **`bw`** (*Đen trắng — nét nhất, nhẹ nhất*) và **`color`**
> (*Màu — giữ màu, bỏ bóng tối*) khỏi khối ⚙ *Bộ lọc & độ phân giải*. Vì `SC_FILTS` là
> **nguồn duy nhất** của cả 3 droplist cộng droplist của từng thẻ trang, chỉ cần bỏ hai khoá
> đó khỏi bảng là chúng mất khỏi toàn bộ giao diện. Danh sách còn lại: `auto` · `gray` ·
> `cbw` · `none`.
>
> **Hai nhánh `mode === 'bw'` và `mode === 'color'` trong `scEnhance()` thì GIỮ** — chúng là
> **mốc so sánh** của hai phép thử `cbw` trong `tests/test4.mjs`: `cbw` phải sắc ngang `bw`
> (đếm điểm xám nhờ nhờ), phải giữ màu con dấu trong khi `bw` xoá sạch, phải xoá được vệt mờ
> mà `color` còn để lại, và phải **không** ép chữ mực nhạt thành đen như `bw`. Không đường nào
> của giao diện gọi tới chúng nữa; tài liệu đã lưu còn ghi `filt: 'bw'` / `'color'` thì
> `scLibOpen()` lùi về `SC_FILT_DEF` như với mọi tên bộ lọc lạ.

**`cbw` — cách làm:** ba việc một lượt — ① nền **trắng tinh** · ② nét chữ **đậm và sắc**
(chữ đen đậm thêm, dấu đỏ / bút xanh rõ màu thêm, mép chữ sắc hơn — nhưng **bề dày nét không đổi**
và **không ép nét nào thành đen tuyền**) · ③ **xoá vệt mờ** (watermark, chữ "BẢN SAO" in mờ,
nền hoa văn, giấy kẻ ô mờ).

Vẫn **HAI mặt nạ**, vì nét chữ và mảng màu cần hai cách vẽ khác hẳn:

| Mặt nạ | Bắt gì | Vẽ thế nào |
|---|---|---|
| **`aT` — nét chữ** | ngưỡng theo **vùng** y như `bw`, chuyển tiếp chỉ **`SC_INK_EDGE` = 4,5 bậc xám** | sắc độ đã chia nền + giãn levels (20→0 / 235→255), rồi **hạ độ sáng theo gamma `SC_INK_G`** và **đậm sắc màu `SC_INK_SAT` lần** |
| **`aR` / `aRf` — mảng lớn** | vùng tối nguyên khối `(175−L)/70` · vùng có màu `(sat−.26)/.26`; bản `aRf` dùng cho điểm **xa nét thật**, đòi đậm hơn: `(128−L)/56` · `(sat−.42)/.20` | **sắc độ thật**, để ảnh không bệt thành mảng phẳng |

Việc ③ làm bằng phép lọc **"nét thật" kiểu Canny**, nhờ vậy không cần dò watermark theo hình dạng:

- `str[i] = (loc[i] − flat[i]) ≥ **SC_DEEP** (26)` — độ sâu nét đủ lớn ⇒ chắc chắn là mực.
  Đong trên ảnh quét thật: chữ in đen ~200 · chữ in nhạt ~90 · watermark mờ ~10–20 · kẻ ô mờ ~20.
- `strD = scDil(str, …)` giãn `str` ra `max(2, cạnh/650)` điểm ảnh (hàm **`scDil`**, max 2 lượt
  một chiều, thoát sớm vì mặt nạ chỉ 0/255).
- Điểm **nằm ngoài `strD`** thì `aT = 0` và dùng `aRf` thay cho `aR`. Nét mờ **đứng một mình**
  (watermark, hoa văn) ra trắng; nét mờ **sát nét thật** là mép chữ đã khử răng cưa nên vẫn giữ.

Ghép: `tone = 255 − aR·(255 − (lum + dv·sk))` rồi `out = tone + (ink − tone)·aT` —
chữ luôn thắng. Với `dv = v − lum` (lệch màu so với độ sáng) và **ba số điều chỉnh nét**:

| Hằng | Giá trị | Làm gì |
|---|---|---|
| `SC_INK_G` | `1.40` | gamma hạ **độ sáng của NÉT**: `gl = 255·(lum/255)^G`. Đường cong liên tục nên nét đậm thì đậm thêm nhiều, nét nhạt chỉ đậm thêm ít — mực đen ~60 → ~36, còn `#8C8C8C` (ra 156 sau khi chia nền) → ~131, **vẫn nhìn ra là nhạt**. Chỉ ăn vào phần mặt nạ `aT`; mảng lớn (ảnh dán trên trang) giữ nguyên sắc độ, nếu không ảnh sẽ tối sì |
| `SC_INK_SAT` | `1.38` | đậm **sắc màu** của nét/mảng có màu thật: `sk = 1 + (SAT−1)·cW`. Con dấu đỏ và bút bi xanh rõ màu hơn; `cW = (sat−.10)/.12` nên chữ đen và nền giấy **không bị nhuộm màu** |
| `SC_INK_EDGE` | `4.5` | bề rộng dải chuyển tiếp của `aT`, tính bằng bậc xám. Hẹp lại thì **mép chữ sắc hơn mà bề dày nét không đổi** — điểm 50% vẫn ở `dep = 10` |

`ink = gl + dv·cW·sk` — nét gần như không màu (`cW→0`) bị kéo về **xám thuần** để bỏ **viền màu
giả** do JPEG sinh quanh chữ đen. `tone` dùng `dv·sk` mà **KHÔNG nhân `cW`**: ảnh dán trên trang
có nhiều vùng gần như không màu, nhân `cW` vào đó là làm ảnh xám đi. `scC8()` kẹp mọi mặt nạ về byte.

Đo trên hai ảnh thử của `tests/test4.mjs` (trước → sau khi có ba hằng trên):
chữ đen **14 → 4** · con dấu **R255 G43 B43 → R255 G19 B19** · bút xanh **B−R 66 → 81** ·
chữ mực nhạt **156 → 131** (vẫn trong khoảng 95–200 mà phép thử đòi) · điểm xám nhờ nhờ **0 → 0**.

> **Ba bẫy đã sửa, đừng lặp lại:**
> 1. Bản đầu dùng **một** mặt nạ mềm dùng chung (chuyển tiếp ~67 bậc) → nét chữ **xám nhờ nhờ**,
>    người dùng báo "mờ, không nét". **Đừng gộp hai mặt nạ lại.** `tests/test4.mjs` đếm số điểm
>    xám nhờ nhờ trên vùng chữ đen và bắt `cbw` phải **ngang `bw`** (hiện cả hai đều 0).
> 2. Bản thứ hai chữa lỗi trên bằng cách **đậm màu nét** (luỹ thừa 1,6 + bảng tra 256 ô, nét
>    không màu ép **đen tuyền**) → chữ "béo" ra, **chữ mực nhạt và bút chì bị ép thành đen**,
>    người dùng báo "không cần đậm, giữ chữ nguyên bản". **Đừng quay lại cách đó.** Bản hiện tại
>    làm đậm bằng **một gamma liên tục** (`SC_INK_G`) nên không có mốc nào bị ép về đen:
>    `test4.mjs` kiểm dòng chữ `#8C8C8C` phải ra **100–200** (hiện 131) trong khi `bw` ép xuống 36.
> 3. Người dùng sau đó xin **"chữ đen hơn, dấu đỏ hơn, nét rõ hơn"** — đó là lý do có
>    `SC_INK_G` / `SC_INK_SAT` / `SC_INK_EDGE`. Ba số này là **cách duy nhất** được phép làm đậm:
>    đừng thêm bảng tra, luỹ thừa trên từng kênh, hay giãn nét (dilate) — giãn nét là thứ làm
>    chữ "béo" ra.

> `aR` **không** đi qua phép lọc nét thật theo cách của `aT` (chỉ đổi sang `aRf`): vùng tối
> nguyên khối lớn (ảnh dán, ô tô đen) có độ sâu nét ~0 ở giữa, áp `strD` lên nó là **xoá mất ảnh**.

> `bw` thì **xoá sạch con dấu đỏ và chữ ký bút xanh** (giữa một mảng màu đều, ngưỡng vùng coi
> là nền) — phép thử kiểm đúng điều đó để chứng minh `cbw` khác `bw` ở chỗ nào.

**Bộ lọc mặc định là `SC_FILT_DEF = 'cbw'`** (“Màu — nét rõ, nền trắng, xoá vệt mờ”), dùng bởi
`scDefFilt()` khi ô *Bộ lọc làm rõ cho tất cả* để ở “giữ riêng từng trang”, và làm
phương án dự phòng khi đọc hồ sơ cũ có tên bộ lọc lạ. Sau khi bỏ `color`, đây là bộ lọc
**giữ màu duy nhất còn lại**, nên nó là mặc định: giấy tờ xe lúc nào cũng có con dấu đỏ và
mực bút xanh, mà `cbw` giữ được cả hai — cộng thêm nền trắng tinh và xoá vệt mờ.
(Trước 08/12/2026 mặc định là `color`, chọn vì nó không ép nền ra trắng.)
Đổi hằng này thì phải sửa `huong-dan.html` mục C3 (đang ghi *mặc định của trang mới*) và
dòng `.hint` dưới ô `#scFiltAll`.

**3 droplist bộ lọc dựng từ `SC_FILTS` bằng `scFillFiltSelects()`** (`#scFiltAll` · `#scCropFilt` ·
`#scPvFilt`, cộng droplist của từng thẻ trang do `scRender()` dựng). Trước đây 2 chỗ viết tay
`<option>` trong HTML và đã lệch nhau — **đừng viết tay lại**.

Mốc đen bị ép xuống dưới mốc trắng ít nhất **70 bậc** (`lo = min(lo, hi - 70)`): trang gần
như trắng trơn thì phân vị dưới cũng rơi vào phần giấy, không chặn thì nền ra lốm đốm.

`scBlur()` là mờ hộp hai chiều bằng **tổng chạy**, cố ý **không dùng ảnh tích phân**: trang
2000×2800 cần `Float64` mới đủ chính xác cho tổng tích phân (tổng tới ~1,4 tỷ, vượt xa 24 bit
của `Float32`) → tốn 45MB.

#### Thẻ ✍️ Ký · ghi chú · đóng dấu (`#scSignCard`) — đừng bỏ đi

Việc ký phải có **một thẻ riêng trên màn hình chính**, hiện/ẩn cùng lúc với lưới trang
(`scSignRender()`, gọi từ `scRender()`): ô chọn trang `#scSignPg` · nút `scSignOpen()` →
`scPlOpen(i)` · nút `scSignClear()` (xoá `page.ovs` của trang đang chọn) · chip `#scSignTag`
đếm số vật đã đặt.

> **Bẫy đã sửa.** Trước đó đường vào duy nhất sau khi nạp file là nút `✍️` nhỏ trong
> lưới 6 nút của từng thẻ trang, trong khi `#scEmpty` — **chỗ duy nhất nói rằng app có
> chức năng ký** — lại tắt đi ngay khi có trang. Người dùng báo đúng câu đó:
> *"nạp file thì chức năng Ký, ghi chú, đóng dấu lại bị ẩn mất"*. Nút `✍️` của từng trang
> nay mang class **`.sg`** (chữ màu `--brand`, đậm) để không lẫn vào 6 nút xám.

#### Vật đặt lên trang (`page.ovs`) — ký · ghi chú · dấu · ngày
Toạ độ ghi theo **tỉ lệ trang (0..1)**, không theo điểm ảnh, nhờ vậy đổi độ phân giải trang
quét thì chữ ký vẫn nằm đúng chỗ. Khoá bắt đầu bằng `_` (`_img`, `_ar`) là **tạm** — ảnh đã
giải mã — và `scOvPlain()` **phải** bỏ chúng trước khi ghi IndexedDB, vì `structuredClone`
không nhân bản được đối tượng `Image`.

`scLoadOvs()` phải chạy **trước** mọi lần vẽ: `drawImage` không chờ ảnh tải xong và sẽ vẽ ra
khoảng trắng.

Màn hình đặt vật (`#scPlaceOv`) dùng Pointer Events; bắt điểm bằng cách **đưa điểm bấm về hệ
toạ độ của vật đã nghiêng** rồi so với khung bao, và dò **từ vật trên cùng xuống**.

**Chữ ký điện tử** nhớ trong `localStorage` (`pti_sign_list`, tối đa `SC_SIGMAX` = 6).
Có **hai đường vào**, cả hai cùng kết thúc ở `scSigDone(url)` (nhớ vào máy → vẽ lại
droplist → đặt luôn lên trang đang mở):
- **Vẽ tay** — dùng chung bảng ký `#sigModal` của biên bản qua `openSign('scan')`;
  `sigConfirm()` có nhánh `who === 'scan'` gọi `scSigDone(url)` và **thoát sớm**, không đụng
  gì tới object `bb`.
- **Tải ảnh có sẵn** (`#scSigFile` → `scSigUpload()` → `scSigFromFile()`) — xem ngay dưới.

**`scSigFromFile(file)` — ảnh chữ ký có sẵn → PNG nền TRONG SUỐT, cắt sát nét.**
Chữ ký vẽ trong app vốn là PNG nền trong suốt, còn ảnh người dùng có sẵn thường là ảnh
chụp / scan chữ ký trên giấy **trắng** — đặt nguyên tấm đó lên trang quét thì khối trắng
che mất chữ bên dưới, nên **phải bỏ nền trước khi nhớ vào máy**.

| Bước | Cách làm |
|---|---|
| Ảnh đã có alpha (> 2% điểm trong suốt) | giữ nguyên, chỉ cắt sát |
| Ảnh đầy đủ (JPG / PNG nền trắng) | alpha = `(SC_SIG_HI − L/nền) / (SC_SIG_HI − SC_SIG_LO)` với **nền CỤC BỘ** từ `scBg()` |
| Cắt sát | `scSigTrim(cv)` — khung bao điểm có alpha > 8, cộng 4% lề (đúng việc `sigExport()` làm cho nét vẽ) |
| File nặng | `SC_SIG_KB` = 900KB — vượt thì thu nhỏ ×0,72 rồi xuất lại, tối đa 4 lượt (localStorage chỉ ~5MB) |

> **Dùng nền CỤC BỘ, đừng dùng một ngưỡng chung cho cả ảnh.** Ảnh chụp bằng điện thoại
> luôn tối dần về một bên (bóng tay, bóng máy); ngưỡng chung sẽ giữ lại cả vệt bóng đó
> thành mảng xám đục dán lên trang. `tests/test4.mjs` dựng đúng một ảnh có bóng
> (`#FFFFFF` → `#B9B4AA`) và đòi alpha ở vùng bóng phải bằng 0.

Màu nét mực **giữ đúng nguyên bản** (bút xanh vẫn ra xanh), chỉ kênh alpha đổi — cùng
một nguyên tắc với bộ lọc `cbw`. `scPlAdd('sig')` **luôn hiện `#scPlSigRow`** kể cả khi
chưa lưu chữ ký nào, kẽo đóng bảng vẽ rồi là không còn thấy nút *Tải ảnh chữ ký* ở đâu.

#### Xem & phóng to trang đã lọc (`#scPvOv`)

Ảnh nhỏ trong lưới chỉ rộng ~150px — nhìn vậy không biết được bộ lọc có ăn mất nét chữ hay
để lại vệt bẩn. **Bấm ảnh nhỏ nay mở lớp phủ này** (trước đây mở thẳng màn hình cắt viền;
cắt viền vẫn có nút ✂️ riêng ngay dưới ảnh và một nút nữa trong chính lớp phủ này).

- Ảnh hiển thị đi qua **`scFinalJpeg()`** — đúng file sẽ xuất ra, kể cả chữ ký và dấu đã đặt.
- **Đổi bộ lọc ngay trong khung xem** (`scPvFiltChange()`): đặt `p.filt` → `scTouch()` →
  chờ `p.dirty`/`p.busy` hạ xuống → nạp lại ảnh. Có hạn 120 giây và kiểm lớp phủ còn mở không,
  kẻo đóng rồi mà vòng chờ vẫn chạy.
- **`⇄ Ảnh gốc`** hiện thẳng `page.src` — ảnh chụp chưa cắt viền, chưa làm rõ. Đó là cách duy
  nhất thấy được bộ lọc làm được gì.
- `scPv.seq` chặn lượt nạp cũ ghi đè lượt mới (đổi trang nhanh tay), `scPv.zoomed` nhớ việc
  người dùng đã tự chỉnh mức phóng để lần nạp sau không tự co về "vừa khung".
- Mức phóng: nút −/Vừa khung/1:1/+ · lăn chuột (**giữ nguyên điểm dưới con trỏ**) · kéo để
  di chuyển · phím `+` `−` `0` `1` `←` `→` `Esc`.
- CSS `.sc-pvst` phải là **flex + `margin:auto` trên ảnh**: đó là cách duy nhất vừa căn giữa
  lúc ảnh nhỏ hơn khung vừa cuộn được tới sát mép lúc ảnh lớn hơn — `justify-content:center`
  sẽ cắt mất đầu ảnh khi cuộn.

#### Camera dùng chung với bản ảnh (`camMode`)
Mục 4 **không có bộ mã camera riêng**. Biến `camMode ∈ {photo, scan}` quyết định ảnh chụp
được đi về đâu; khung ngắm, đèn flash, đổi camera, nháy trắng và nút *Camera máy* giữ nguyên.
Các chỗ có nhánh `scan`: `openCamera(gid, mode)` (ẩn `#camGrpRow`, đổi nhãn) ·
`camShoot()` → `camShootScan()` → `scCamShot()` · `camUndo()` → `scCamUndo()` ·
`useNativeCam()` (bấm `#scNative`) · `camRenderStrip()` · `closeCamera()` (đặt lại
`camMode = 'photo'`).

#### Nhận dạng chữ (OCR) — thư viện ngoài DUY NHẤT của dự án
`tesseract.js` (`SC_TESS`, jsDelivr), **nạp lười** đúng như pdf.js — chỉ tải khi người dùng
bấm nút, nên ai không dùng OCR thì app vẫn nhẹ và vẫn chạy ngoại tuyến. Nhận dạng chữ là việc
không thể tự viết lại trong vài trăm dòng; đây là ngoại lệ **có chủ ý** của quy tắc
"không dùng thư viện nào khác". Ảnh và chữ vẫn không rời khỏi máy — chỉ mã thư viện và bộ dữ
liệu ngôn ngữ là tải về.

`scOcrWords()` nhận **cả hai dạng** kết quả: `data.words` (bản cũ) và cây
`blocks → paragraphs → lines → words` (v5).

Ba đường xuất:
- **`.txt`** — có **BOM UTF-8** để Notepad trên Windows mở ra đúng tiếng Việt.
- **`.docx`** — `scOcrDocx()` tự ghi file Word tối thiểu (3 phần: `[Content_Types].xml`,
  `_rels/.rels`, `word/document.xml`) bằng chính **`zipStore()`** đã có. Word nhận ZIP kiểu
  *store* (không nén) bình thường, nên **không phải thêm thư viện nào**.
- **PDF tìm kiếm được** — ảnh trang + lớp chữ **vô hình** (`drawText` với `opacity: 0`) đặt
  đúng chỗ từng từ. Trang để đúng tỉ lệ ảnh, **cạnh dài bằng cạnh dài A4 (842pt)** nên toạ độ
  từ quy đổi bằng MỘT hệ số, không lệch khi trang ngang và dọc lẫn nhau. Mọi chữ phải qua
  `tzClean()`, và `drawText` của từng từ bọc `try/catch` — hỏng một từ không được mất cả trang.

#### Lưu trữ & chia sẻ
- **IndexedDB**: store `scans` (`{id, name, ts, n, pages[]}`), thêm ở **v3** của `openDB()`
  (nay DB đã lên v4 vì màn hình 5 thêm store `vlogs`).
  Tên store ghi **thẳng chuỗi `'scans'`** trong `onupgradeneeded` chứ không qua hằng `SC_STORE`:
  hằng đó khai ở khối script cuối, lúc `openDB()` chạy lần đầu thì khối ấy có thể chưa thực thi.
  Lưu **cả ảnh gốc lẫn ảnh trang đã xử lý** — nhờ ảnh gốc mà mở lại vẫn cắt viền / đổi bộ lọc
  tiếp được, nhờ ảnh đã xử lý mà mở ra thấy ngay.
- **Chia sẻ**: `navigator.share({files})` — gửi thẳng sang Zalo / email / Drive / AirDrop,
  không qua máy chủ nào. Không có khung chia sẻ thì tải file về.
- **KHÔNG có đồng bộ đám mây và chia sẻ bằng liên kết** — hai việc đó cần máy chủ riêng.
  Đã nói rõ ở thẻ *Xuất & chia sẻ* và ở `huong-dan.html` mục C5; **đừng coi là thiếu sót**.

#### Chỉnh sửa PDF: KHÔNG viết lại
Nối · tách · sắp xếp · xóa trang · nén · đánh số · đóng dấu chữ đều đã có ở màn hình 3.
Thẻ `#scEditCard` chỉ có các nút `scGoTool(id)` → `goStep(3)` + `tzOpen(id)`.
Mục 4 cũng **dùng lại** `tzImgPage()` · `tzPack()` · `tzFonts()` · `tzClean()` · `tzUnzip()`
của màn hình 3 (khối script của nó chạy trước nên mọi tên đã sẵn sàng).

#### CSS
Khối CSS của màn hình 4 nằm **cuối `<style>`, ngay trước `@media print`** — sau phần màn hình 3,
nên media query riêng của nó (`≤700px`, `≤400px`) đặt ở cuối khối là đúng thứ tự.
Class chính: `.ofold` (khối tùy chọn gấp gọn, khai ở khối CSS màn hình 3) ·
**`.sc-foldhd`** (đầu thẻ có công tắc mở/đóng thân thẻ — cùng nếp `.vd-advhd` của màn hình 5) ·
`.sc-grid` / `.sc-pg` / `.sc-pv` / `.sc-a` (lưới trang) · `.sc-exp` (dải nút xuất)
· `#scEmpty` / `.sc-feat` (6 ô giới thiệu lúc màn hình trống)
· `.sc-ov` / `.sc-ovt` / `.sc-stage` / `.sc-ovb` / `.sc-ovopt` (hai lớp phủ) · `.sc-loupe`
(kính lúp) · `.sc-items` / `.sc-it` (chip vật đặt lên trang) · `.sc-lib` / `.sc-lb`.

- `.sc-a` là **lưới 3 cột** (`display:grid`), không phải một hàng flex: thẻ trang trên điện
  thoại chỉ rộng ~142px, 6 nút một hàng thì mỗi nút còn 23px — không bấm nổi.
- **Nút xóa phải ĐỎ + ĐẬM sẵn**, không chỉ khi hover: `.sc-a .x{color:var(--red);font-weight:800}`.
  Sáu nút cùng một màu xám thì không ai nhận ra đâu là nút phá, và trên cảm ứng thì
  **không có hover** để mà biết. Hai nút xóa còn lại (*🗑 Xóa hết trang*, *🗑 Xóa* trong
  🗂 Tài liệu đã lưu) dùng **`btn-r`** — đúng nếp của mọi nút xóa khác trong dự án
  (`delGdv` · `delRecord` · `deleteSelected`).
- **Nút `✍️` của mỗi trang mang class `.sg`** (`color:var(--brand);font-weight:800`) —
  đó là đường tắt tới việc duy nhất của màn hình này không phải là xử lý ảnh.
- `.sc-ov` dùng **màu cố định tối** như `.cam` và `.sig-ov` — ảnh giấy tờ phải nằm trên nền tối
  mới nhìn rõ mép giấy; **đổi hệ màu sáng/tối không phải sửa khối này**.
- `z-index` của `.sc-ov` là **920**: trên `.ov` (900) nhưng **dưới `.sig-ov` (950)**, để bảng ký
  mở đè lên được màn hình đặt chữ ký.

**Bẫy đã sửa, đừng lặp lại:**
1. **Đừng viết thẻ `script` nguyên văn trong chú thích HTML.** Bộ kiểm thử tách các khối script
   bằng biểu thức chính quy; một thẻ lạc trong chú thích sẽ cắt ra một "khối" giả và test đứng
   ngay dòng đầu. Viết "khối script cuối file" là đủ.
2. `scProcess()` phải đặt `page.sw`/`page.sh` **sau khi** giải mã ảnh — `scFullAll()` dựa vào
   hai số đó để dựng tứ giác "cả ảnh".
3. `scFinalJpeg()` trả thẳng `page.out` khi trang **không có vật nào** đặt lên và chất lượng
   ≥ 0,9 — giải mã rồi nén lại một lần nữa chỉ làm mất nét.
4. Mọi thay đổi trang đều phải xoá `scn.pdf` (bộ nhớ bản PDF đã dựng), kẻo nút
   *📤 Chia sẻ* gửi đi bản cũ.

### Màn hình 5 — Xử lý video (`#panel5`)

Bộ cắt · ghép · nén video, chạy **hoàn toàn trong trình duyệt**. Độc lập với luồng lập bản ảnh:
không đọc `state.groups`, không ghi hồ sơ / bản nháp, không gọi `scheduleDraftSave()`.
Toàn bộ mã nằm ở **khối `<script>` cuối cùng** của `index.html` (sau khối màn hình 4), mọi tên
mang tiền tố **`vd` / `VD`**.

**Mục 5 vào TỰ DO như mục 3 và 4**: `goStep()` kẹp `n` trong `1..5`, `#stp5` mang class
`.stp.free` và tách khỏi `#stp4` bằng `.stp-sep`; `abGoBack()` từ mục 3, 4 **hoặc 5** về thẳng
bước 1; phím `←` `→` vẫn chỉ đi lại giữa bước 1 và 2. `updateActionBar()` hỏi
**`typeof vdBarMeta === 'function'`** chứ không gọi thẳng — lúc `init()` chạy thì khối script
cuối chưa thực thi (đúng như `tzBarMeta` / `scBarMeta`).
`goStep(n)` với `n !== 5` còn **dừng video và tắt vòng vẽ xem trước** — để chạy tiếp thì vừa tốn
CPU vừa phát tiếng trong khi người dùng đã sang màn hình khác.

#### Đường đi của MỘT lần xuất file
```
<video> (file gốc, blob URL)
  → tua tới đầu đoạn                 vdSeek()
  → vẽ từng khung lên <canvas>       vdPaint()   cắt khung · xoay · lật · sáng/tương phản/màu
  → chữ · logo · phụ đề              vdPaintOv() vẽ NGOÀI ctx.filter của phần hình
  → canvas.captureStream(fps)        hình
  → AudioContext → MediaStreamDestination        tiếng (âm lượng · tắt tiếng)
  → MediaRecorder(mime, bitrate)     nén
  → Blob → tải về / ghi vào thư mục đã chọn
```

**KHÔNG dùng thư viện ngoài** — việc nén do **chính trình duyệt** làm (`MediaRecorder`). Ba hệ quả
phải biết, đã nói rõ cho người dùng ở thẻ đầu màn hình và ở `huong-dan.html` mục D:

| Hệ quả | Vì sao | Ứng dụng làm gì |
|---|---|---|
| Nén chạy **theo thời gian thật**, và **không rút ngắn được** | `MediaRecorder` đóng dấu thời gian từng khung theo đồng hồ thật, nên **thời lượng file ra = thời gian ghi**. Đẩy `playbackRate` lên không làm nén xong sớm hơn, nó chỉ làm file ra ngắn đi đúng ngần ấy lần | Nói thẳng điều đó ở thẻ đầu màn hình, ở phần ④ Âm thanh và ở `huong-dan.html` mục D. Muốn xong sớm thì **cắt ngắn**. Muốn một bản tua nhanh thì dùng ô **Tốc độ phát** (`o.speed`) của thẻ Nâng cao — `vdOutDur()` đã tính nó vào thời lượng file ra |
| Chỉ xuất được định dạng/codec mà trình duyệt ghi được | `MediaRecorder.isTypeSupported()` mỗi bản mỗi khác (Chrome 130+ mới có MP4/H.264) | `vdDetect()` dò lúc khởi tạo rồi **chỉ hiện đúng những thứ đó** trong 2 droplist |
| File WebM/MKV do trình duyệt ghi có thể **thiếu tổng thời lượng** | bản ghi phát trực tiếp không biết trước độ dài | Nói rõ ở `vdCodecNote()` và khuyên chọn MP4 |

> **MOV dùng chung bộ khung với MP4** (`box: 'video/mp4'`, chỉ khác đuôi `.ext`) — đó là sự thật
> về ISOBMFF, không phải mẹo. `vdCodecNote()` nói thẳng điều này cho người dùng.
> **Đừng thêm ffmpeg.wasm** để có thêm định dạng: nó ~25MB và phá vỡ quy tắc "không thư viện".

#### Mô hình dữ liệu
```js
vd.clips[] = {id, file, el, url, w, h, dur, fps, audio, ok, err, segs[], A, B, o}
```
Sửa trực tiếp như `state.groups` / `scn.pages`, **không dựng lại từ danh sách file**.
`vd.curId` là **video đang sửa** — ba thẻ cắt / nén / nâng cao luôn áp cho nó, và **mỗi video nhớ
cài đặt riêng** (`clip.o`). `vdReadOpts(o)` đọc toàn bộ ô nhập vào `o`, `vdFillOpts(o)` ghi ngược
ra khi đổi video đang sửa. Logo (`vd.logo`) và phụ đề (`vd.subs`) **dùng chung** cho mọi video.

**Thẻ `<video>` ẩn của mỗi clip PHẢI nằm trong cây DOM** (`vdPool()` đẩy nó ra
`left:-9999px`, **không** `display:none` và không để rời cây): nhiều trình duyệt không dựng khung
hình cho media element như vậy, và canvas chỉ bắt được một mảng đen.
Thẻ `#vdVideo` (khung xem) là một element **khác**, dùng chung blob URL — vòng vẽ xem trước
`vdFxLoop()` phải vẽ từ `$('vdVideo')`, còn `vdRender1()` vẽ từ `t.src.el`.

#### Các đoạn cắt — một nguồn sự thật duy nhất
`clip.segs` = danh sách đoạn **GIỮ LẠI**; **rỗng = giữ cả video** (`vdSegsOf()` tự trả
`[{a:0,b:dur}]`). Mọi việc cắt quy về thêm/bớt trên danh sách đó:

| Nút | Hàm | Làm gì với `segs` |
|---|---|---|
| ✅ Chỉ giữ A → B | `vdKeepAB` | `= [AB]` |
| ✂️ Bỏ đoạn A → B | `vdCutAB` | `vdSubSeg(segs, a, b)` |
| ⏮ Cắt đầu / ⏭ Cắt cuối | `vdTrimStart` / `vdTrimEnd` | `vdSubSeg` với `[0,A]` / `[B,dur]` |
| ⬍ Chia tại con trỏ | `vdSplitHere` | tách đoạn chứa con trỏ thành hai |
| ➕ Giữ thêm A → B | `vdAddAB` | `segs.concat([AB])` |
| ↺ Lấy lại cả video | `vdResetSegs` | `= []` |

`vdNormSegs()` kẹp vào `[0,dur]`, xếp thứ tự, **gộp đoạn chồng nhau** và bỏ đoạn < 0,05s.
`vdSetSegs()` gọi nó, rồi **rút về `[]`** khi kết quả đúng bằng cả video.

> **`vdSplitHere()` và `vdSegSet()` gán thẳng `c.segs`, KHÔNG qua `vdSetSegs()`** — chia là
> cố ý tách hai đoạn *liền nhau*, mà `vdNormSegs()` sẽ gộp chúng lại ngay. `tests/test5.mjs`
> kiểm đúng điều này.

Bỏ hết video thì **bị chặn** (`'Làm vậy thì không còn gì để xuất'`), không để ra file rỗng.
`vdSplitHere()` còn tự chuyển `o.split` sang `'each'` — chia ra mà vẫn nối lại là vô nghĩa.

#### Quy dung lượng mục tiêu ra bitrate (`vdPlanVbr`)
| `o.mode` | Công thức |
|---|---|
| `size` *(mặc định, 10MB)* | `mb × 8192 × VD_SAFE / dur − abr` (1MB = 8192 kbit) |
| `pct` | `bitrate file gốc × (1 − pct/100) − abr` |
| `vbr` | đúng số người dùng nhập |
| `lvl` | `bitrate file gốc × VD_LVL[lvl]` (.70 / .45 / .25) |
| `none` | `w × h × fps × VD_BPP × VD_QF[qual] × VD_CEF[codec]` |

`VD_SAFE` = 0,94 chừa chỗ cho khung bao và những đoạn hình động hơn trung bình. Phần còn thiếu
do **vòng nén lại** trong `vdRun()` lo: file ra vượt mục tiêu > 2% thì hạ `vbr` theo đúng tỷ lệ
vượt (× 0,95) và ghi lại, tối đa `VD_TRIES` = 3 lượt; hết lượt vẫn vượt thì **nói rõ ở khối kết
quả** chứ không im lặng.

**Bitrate chạm sàn `VD_MIN_VBR` (120 kbps)** → bật cờ `floor`, khối dự tính báo vàng và mời người
dùng cắt ngắn bớt. **Bitrate quá thấp cho khổ hình** → `vdAutoRes()` **tự hạ khổ hình** để giữ
`VD_BPP_MIN` = 0,045 bit/điểm ảnh: *thà 480p nét còn hơn 1080p bết thành mảng màu*. Cả hai đều
được nêu tên trong `vdEstimate()` và trong `notes` của khối kết quả.

`vdGeom()` suy khổ hình ra: sau cắt khung → sau xoay → hạ theo độ phân giải đo **theo cạnh
NGẮN** (1080p = cạnh ngắn 1080), **không phóng to quá cỡ thật**, và **cạnh luôn CHẴN** (codec
hình nào cũng đòi chia hết cho 2).

#### Vẽ một khung hình (`vdPaint`)
Giữ **đúng tỷ lệ gốc** (contain), phần thừa để đen — **không cắt mép, không bóp méo**, cùng một
nguyên tắc với ảnh trong bản ảnh PDF. Thứ tự: nền đen → `ctx.filter` (sáng/tương phản/màu) →
`translate` tâm → `rotate` → `scale` lật → `drawImage` vùng đã cắt.
Trong hệ toạ độ **đã xoay**, ảnh vẽ ở khổ `cr.w × k` và `cr.h × k` với
`k = min(W/ow, H/oh)` — xoay 90° rồi thì rect đó phủ đúng `Dw × Dh`.

`vdPaintOv()` vẽ chữ · logo · phụ đề **sau `ctx.restore()`** và đặt lại `ctx.filter = 'none'`:
chỉnh sáng/tương phản của phần hình **không được làm mờ chữ đóng dấu**. Chữ luôn có
`strokeText` viền tối trước `fillText` — chữ trắng trên hình sáng thì mất hẳn nếu không có.

Ngày đóng dấu (`vdDateText()`) lấy **ngày giám định đang nhập ở màn hình 1** (`#fNgay`), trống thì
lấy hôm nay — đây là chỗ **duy nhất** màn hình 5 đọc dữ liệu của luồng bản ảnh (chỉ đọc, và cả
`#fBks` cho tên file tự tạo).

#### Tiếng (`vdANode`)
`createMediaElementSource(el)` **chỉ gọi được MỘT LẦN cho mỗi thẻ video**, nên node được nhớ ở
`src._anode`. Từ lúc có node đó, tiếng của thẻ video **không ra loa nữa** trừ khi nối tới
`actx.destination` — vì vậy luôn giữ một đường "nghe thử" `src._mon` và chỉ **hạ nó về 0 trong
lúc ghi file**, rồi trả lại 1 ở `finally`. Node được tạo **lười** (lần ghi đầu tiên), để trước
đó khung xem vẫn phát tiếng theo đường thường của thẻ `<video>`.

#### Ghi file (`vdRender1`)
`rec.pause()` / `rec.resume()` quanh mỗi lần tua là **thứ duy nhất** làm nhiều đoạn (và nhiều
video khi ghép) nối liền nhau: `MediaRecorder` tính theo đồng hồ thật, không treo đồng hồ thì
thời gian tua thành một quãng đứng hình trong file ra. Trình tự mỗi take:
`rec.pause()` → `vdSeek()` → **vẽ ngay khung đầu** (kẻo `resume()` ghi phải khung cuối của đoạn
trước) → đặt `playbackRate` → `rec.resume()` → `el.play()` → vòng `requestAnimationFrame` vẽ tới
`t.b`. Hết mọi take thì `await vdWait(260)` cho những khung cuối chảy hết vào recorder rồi mới
`rec.stop()`.

`vdJobs()` dựng danh sách việc: `job = {takes:[{src,a,b}], o, base, dur}` — takes nối tiếp nhau
trong **cùng một file ra**. Ghép nhiều video → một job lấy take từ mọi video · *mỗi đoạn một
file* → mỗi đoạn một job · *xử lý cả loạt* → mỗi video một (hoặc nhiều) job.

`vdExtOf()` lấy đuôi file theo **mime THẬT của blob**, không theo thứ đã xin: `MediaRecorder` có
thể trả loại khác (xin MP4 mà máy chỉ ghi được WebM). `vdBestMime()` lùi dần sang cặp chạy được
và bật cờ `fell` để `vdRun()` **nói ra** trong `notes`.

#### Nhịp khung & chất lượng — vì sao file ra từng bị "dừng hình"

Ba thứ dưới đây đều đã đo và đều có phép thử; **đừng gỡ cái nào.**

**① Trang bị ẩn thì TẠM DỪNG cả video lẫn recorder.** Đây là nguyên nhân chính của
"nhiều đoạn bị dừng hình" mà người dùng báo. Trang bị ẩn (chuyển tab · thu nhỏ · tắt màn
hình điện thoại) thì trình duyệt **ngừng chạy vòng vẽ**, nhưng thẻ `<video>` vẫn chạy và
`MediaRecorder` vẫn ghi — cả quãng đó thành **đúng một khung đứng im** trong file ra, và
file còn dài thêm bằng đúng thời gian người dùng đi vắng. Vòng vẽ trong `vdRender1()` nay
đọc `document.hidden` mỗi nhịp: ẩn thì `el.pause()` + `rec.pause()` và chỉ thăm dò lại mỗi
250ms; hiện lại thì `rec.resume()` + đẩy ngay một khung + `el.play()`.

> Trang ẩn lâu thì Chrome bóp hẹn giờ xuống **1 lần mỗi phút**, nên không chờ nhịp hẹn giờ:
> có thêm một listener `visibilitychange` (`wake()`) chạy tiếp **ngay** khi trang hiện lại.
> `stop()` phải gỡ listener đó, kẻo mỗi đoạn để lại một listener.

Kèm theo: `vdWake()` xin **Screen Wake Lock** trong lúc nén (điện thoại không tự tắt màn
hình), cờ `vd.hidSeen` để khối kết quả nói rõ lần chạy đó có bị tạm dừng hay không, và
`vdProg(pct < 0)` = *giữ nguyên vạch, chỉ đổi dòng chữ* (kéo vạch về 0 lúc tạm dừng thì
người dùng tưởng mất hết công đã nén).

**② Tự đẩy từng khung thay cho để trình duyệt tự lấy mẫu.**
`cv.captureStream(fps)` để trình duyệt tự lấy mẫu canvas: vẽ nhanh hơn `fps` thì nó lấy
thừa (bitrate chia cho nhiều khung hơn → mỗi khung mờ đi), vẽ chậm hơn thì nó **không lấy
gì cả** → chỗ đó thành một khung dài hàng giây. Nay dùng
**`cv.captureStream(0)` + `track.requestFrame()`**:

| Việc | Cách làm |
|---|---|
| nhịp đều | vòng vẽ chạy bằng `setTimeout` có **bù trôi** (`nextAt += ival`), không phải `requestAnimationFrame` — rAF theo nhịp màn hình (60/120Hz), không phải nhịp file ra, và **đứng hẳn khi trang bị ẩn** |
| không đẩy quá tay | `pushPaced()` chỉ đẩy khi đã qua `ival − 1,5ms` |
| không có lỗ | `guard` (`setInterval`) đẩy **lại khung cũ** khi quá 1,5 nhịp chưa khung nào đi — thà một khung lặp còn hơn một lỗ dài |
| chỗ nối hai đoạn | `pushNow()` ngay sau `rec.resume()`, kẻo chỗ nối giữ khung cuối của đoạn trước |
| tụt quá xa | `d < −ival × 3` thì **bỏ nợ** — vẽ dồn một tràng khung cho kịp nhịp chỉ làm máy kẹt thêm |

Trình duyệt không có `requestFrame` (Firefox / Safari cũ) thì tự lùi về `captureStream(fps)`;
vòng vẽ theo nhịp `setTimeout` vẫn cho nó đúng `fps` lần đổi canvas mỗi giây.

**③ `vdAutoFps()` — hạ số khung TRƯỚC khi hạ khổ hình.** Điện thoại hay quay 50/60 FPS.
Bitrate không đủ cho ngần ấy khung thì hạ xuống `VD_FPS_FLOOR` = 30: mỗi khung được gấp đôi
số bit mà **vẫn giữ nguyên khổ hình**. Ảnh giám định xe cần **nét** hơn là mượt. Đo thật ở
1080p/1150 kbps (mục tiêu 10MB cho 60 giây): **1230×692 thay vì 870×490**.
`vdRun()` gọi nó trước `vdAutoRes()` rồi gắn `geo.fps` để `vdRender1()` ghi theo số đó;
`vdEstimate()` gọi đúng thứ tự ấy nên khối dự tính khớp file thật.

Cộng thêm `ctx.imageSmoothingQuality = 'high'` cho canvas ghi hình: hạ 4K xuống 1080p bằng
`drawImage` mà để lọc mặc định thì mép chữ và biển số bị răng cưa, rồi bộ nén lại phải tốn
bit để tả chính cái răng cưa đó.

> **Đã BỎ ô “Chạy nhanh 2–4×” (`o.turbo` · `#vdTurbo` · `#vdRowTurbo`) — đừng dựng lại.**
> Nó hứa “nén nhanh hơn” nhưng `MediaRecorder` đóng dấu thời gian theo đồng hồ thật, nên thứ
> duy nhất nó làm được là **rút ngắn chính file ra** đúng 2–4 lần — người dùng báo đúng lỗi
> này. Không có cách nào vừa nén nhanh hơn vừa giữ nguyên thời lượng nếu còn dùng
> `MediaRecorder`; muốn vậy phải chuyển sang `VideoEncoder` (WebCodecs) **và tự viết bộ đóng
> gói MP4/WebM** — vài nghìn dòng, đúng thứ dự án từ chối.
>
> Việc “tua nhanh” thật sự đã có ở ô **Tốc độ phát** (`o.speed`, thẻ Nâng cao): nó làm **đúng
> một việc** như turbo nhưng **khai báo đầy đủ** — `vdOutDur()` = `kept / speed`, khối dự tính
> in đúng thời lượng và thời gian xử lý, và `#vdPitch` giữ cao độ giọng nói. Vì vậy
> `vdRender1()` nay lấy `rate = vdClamp(o.speed, …)` **và không nhân thêm hệ số nào**;
> `vdEstimate()` tính `mins = dur / 60` (thời gian xử lý = đúng thời lượng file ra).

#### Gói .zip cho file vừa xuất (`vdMakeZip`)

Ô **`#vdZip`** (mặc định tích) ở thẻ Xuất: nén xong thì đóng luôn mọi file vừa ra vào **một
file `.zip`**, để đính kèm email hoặc gửi Zalo / Drive mà không bị nén lại lần nữa.

- Dùng thẳng **`zipStore()`** của bản ảnh — kiểu *store*, **không nén lại**: video đã nén rồi,
  cho qua deflate lần nữa chỉ tốn thời gian chứ không nhỏ đi byte nào.
- `vdZipName()`: một file → đúng tên video đổi đuôi; nhiều file → `Video da nen - n file -
  {BKS} - {ngày}.zip` qua `vdSafeName()`.
- `VD_ZIP_MAX` = 512MB: gói .zip phải dựng **trọn trong RAM** (một bản sao byte của mọi file
  ra, cộng chính file zip). Vượt mức thì **bỏ qua và nói rõ lý do** ở khối kết quả, chứ không
  để tab chết vì hết RAM.
- Có chọn thư mục lưu thì `.zip` cũng được ghi vào đó; `vdShare()` gửi **đúng một file .zip**
  khi ra nhiều file (khung chia sẻ của nhiều ứng dụng chỉ nhận một tệp).
- `tests/test5.mjs` gói rồi **đọc lại bằng chính `tzUnzip()`** của màn hình 3 và so **từng byte**.

#### Những thứ KHÁC đã có
| Việc | Hàm / nơi |
|---|---|
| Chụp ảnh từ video (PNG/JPG) · ảnh đại diện | `vdFrameCv` · `vdSnap` · `vdThumb` — đi qua chính `vdPaint()` nên khớp cài đặt |
| Ghép phụ đề `.srt` / `.vtt` | `vdParseSubs` (một hàm đọc cả hai, chỉ khác dấu phân cách phần giây) · `vdCueAt` — **nung vào hình** |
| Logo PTI SOS | `vdLogoPti()` dùng luôn `assets/logo-ptisos.png` của bản ảnh |
| Thư mục lưu đầu ra | `vdPickDir()` → `showDirectoryPicker()`; `vdSaveOut()` ghi thẳng, hỏng thì lùi về tải file |
| Chia sẻ | `navigator.share({files})` — **không qua máy chủ nào**, giống `scShare()` |
| Tên file tự tạo | `vdAutoBase()` = tên gốc · việc (`cat` / `nen10MB` / `ghep` / `doan2`) · biển số · ngày, qua `vdSafeName()` |
| So sánh trước/sau | hai thẻ `<video>` cạnh nhau (`#vdCmpA` / `#vdCmpB`) + dung lượng, khổ hình, bitrate |
| Lịch sử xử lý | store `vlogs` — **chỉ thông tin, không giữ video** (mỗi video hàng chục MB) |

**Lúc chưa nạp video** thì bốn thẻ `#vdListCard` · `#vdCutCard` · `#vdEncCard` · `#vdAdvCard` ·
`#vdExpCard` đều ẩn, và khối **`#vdEmpty`** (6 ô giới thiệu việc làm được) hiện thay vào chỗ đó —
đúng nếp `#scEmpty` của màn hình 4, và vì cùng một lý do: rỗng không thì màn hình trông như chỉ
có ô nạp file. `vdRender()` là nơi **duy nhất** bật/tắt chúng.

#### Khối tùy chọn gấp gọn của thẻ Nén (`vdEncOpt`)

Ba mục **② Hình ảnh · ③ Định dạng & codec · ④ Âm thanh** của `#vdEncCard` nằm trong **một** khối
gấp gọn mặc định ẩn (cơ chế chung: xem *Khối tùy chọn gấp gọn* ở màn hình 3). Mục **① Dung lượng
mong muốn** và khối dự tính `#vdEst` **luôn hiện** — đó là việc chính của màn hình.
Mốc "mặc định" đo **sau `vdFillFmt()`** (hai droplist định dạng/codec do nó dựng), và
`vdFillOpts()` gọi `foldPaint('vdEncOpt')` vì đổi video đang sửa là ghi thẳng vào ô, không sinh
sự kiện nào.

> **Đừng lẫn với công tắc 🎨 Nâng cao ngay dưới đây.** `vdEncOpt` ẩn thì **vẫn có tác dụng**;
> `#vdAdvOn` tắt thì **ngừng tác dụng**. Khác nhau vì nội dung khác nhau: khổ hình và codec là
> *cách nén*, còn cắt khung / đóng dấu / phụ đề là *hiệu ứng thêm vào video*.

#### Công tắc ẩn/hiện thẻ Nâng cao (`#vdAdvOn`)

Thẻ 🎨 **Nâng cao** dài gấp mấy lần mọi thẻ khác (5 mục: cắt khung · màu & tốc độ · chữ/logo ·
phụ đề · chụp ảnh), mà phần lớn hồ sơ chỉ cần **cắt + nén**. Một **nút gạt `.sw` ở ĐẦU thẻ**
(`#vdAdvOn` → `vdSetAdv()`) ẩn/hiện toàn bộ thân thẻ `#vdAdvBd`.

**Mỗi lần mở ứng dụng thẻ LUÔN bắt đầu ở `đang tắt · không bắt buộc`** — trạng thái công tắc
**không còn được nhớ** (yêu cầu của người dùng, 05/12/2026; `VD_ADV_KEY` / `pti_vd_adv` /
`vdAdvLoad()` đã bị bỏ, `vd.advOn` khởi tạo bằng `false`). Vì tắt là **ngừng tác dụng**, một
phiên trước bật lên rồi để đó chính là mời xuất video bị cắt khung / đóng dấu mà không hiểu vì
sao. Thẻ chú tĩnh trong HTML cũng ghi đúng câu đó cho khớp. **Đừng dựng lại việc nhớ trạng
thái.** Cài đặt vẫn nằm nguyên trong `clip.o` trong suốt phiên, bật lại là có ngay.

**Tắt thì mọi cài đặt trong thẻ cũng NGỪNG tác dụng** — ẩn một chức năng đi mà nó vẫn âm thầm
cắt khung hay đóng dấu lên video là bẫy: người dùng sẽ không còn chỗ nào để hiểu vì sao hình bị
cắt. Đúng nếp công tắc `#fBbOn` của Biên bản giám định.

Làm bằng **một hàm duy nhất**, không rải điều kiện khắp nơi:

```js
vdEffO(o)   // o nguyên bản nếu vd.advOn, ngược lại Object.assign({}, o, VD_ADV_OFF)
```

`VD_ADV_OFF` là **giá trị trung tính** của mọi tùy chọn thuộc thẻ đó (đúng bản mặc định của
`vdDefOpts()`), cộng cờ `advOff:true`. **Thêm một ô nhập mới vào thẻ Nâng cao thì phải thêm tên
vào `VD_ADV_OFF` và vào `vdAdvNum()`.**

Cài đặt vẫn nằm nguyên trong `clip.o` — **tắt công tắc không xóa gì**, bật lại là có ngay.

| Gọi `vdEffO()` ở | Vì sao đủ |
|---|---|
| đầu `vdGeom()` và `vdPaint()` | mọi đường vẽ/đo khổ hình (xem trước, chụp ảnh, ghi file) đều đi qua hai hàm này |
| `vdJobs()` → `job.o` | cả đường ghi file (`vdRun` · `vdRender1` · `vdPlanVbr`) nhận `o` từ job, nên `o.speed` và `o.pitch` tự theo |
| `vdOutDur()` và `vdEstimate()` | thời lượng & khối dự tính phải khớp file sẽ ra |

Logo và phụ đề nằm ở `vd.logo` / `vd.subs` (dùng chung cho mọi video) nên không có trong `o` —
`vdPaintOv()` đọc **cờ `o.advOff`** để bỏ chúng.

Đầu thẻ **luôn hiện** (chỉ `#vdAdvBd` ẩn) để còn chỗ bật lại, và thẻ chú `#vdAdvTag` ghi
`đang tắt · n cài đặt chưa áp dụng` (`vdAdvNum()`, đổi màu bằng class `.vd-dim`) — gõ xong cả
loạt tùy chọn rồi để nó im lặng không áp dụng cũng là một bẫy.

> **Ba nút 📸 chụp ảnh nằm trong thẻ này**, nên chúng cũng ẩn theo. Đã nói rõ ở
> `huong-dan.html` mục D4.

#### KHÔNG có (đừng coi là thiếu sót)
- **Cắt không mã hóa lại (lossless trim).** Muốn vậy phải tự viết bộ tách/ghép MP4 — vài nghìn
  dòng, và vẫn không làm được cho mọi codec. Mọi file ra đều được **mã hóa lại**.
- **Đồng bộ đám mây / chia sẻ bằng liên kết** — cần máy chủ riêng, đúng như màn hình 4.
- **Chỉnh sửa theo dòng thời gian nhiều lớp, chuyển cảnh, lọc màu nâng cao** — đây là bộ công cụ
  nghiệp vụ, không phải phần mềm dựng phim.

#### CSS
Khối CSS của màn hình 5 nằm **cuối `<style>`, ngay trước `@media print`** — sau phần màn hình 4,
nên media query riêng của nó (`≤700px`, `≤560px`, `≤360px`) đặt ở cuối khối là đúng thứ tự.
Class chính: `.ofold` (khối tùy chọn gấp gọn, khai ở khối CSS màn hình 3) ·
`.vd-stage` (khung xem, **nền đen cố định** vì video có viền đen thật quanh hình) ·
`.vd-ctl` · `.vd-tl` / `.vd-keep` / `.vd-mk` / `.vd-head` (thanh thời gian) · `.vd-acts` ·
`.vd-segs` / `.vd-sg` · `.vd-est` · `.vd-run` · `.vd-cmp` · `.tz-f.vd-on` / `.vd-bad`
(dùng lại `.tz-f` của màn hình 3, thêm trạng thái đang chọn / không mở được).

**Bẫy đã sửa, đừng lặp lại:**
1. `vdFmtT()` phải quy về **tổng centigiây rồi mới tách**; làm tròn từng phần thì 12,999s in ra
   `00:00:12.00` — mất tròn một giây, vì phần trăm tròn lên thành 100.
2. Canvas xem trước nằm **đè** lên `<video>` (`.vd-stage.fx video{opacity:0}`), **không** thay nó:
   thẻ video vẫn phải chạy vì nó là nguồn hình.
3. `vdIntake` · `vdDel` · `vdClearAll` đều **chặn khi `vd.busy`** — xóa clip giữa lúc đang ghi
   thì recorder mất nguồn hình và file ra đứt giữa.
4. Đừng gọi `scheduleDraftSave()` từ đây: tên nó cũng bắt đầu bằng "sc", nhưng mục 5 cố ý không
   ghi gì vào bản nháp của bản ảnh.

### Trợ lý hướng dẫn (chatbot) — `assets/tro-ly.js` · `tro-ly-kb.js` · `tro-ly.css` · `tro-ly.html`

Cửa sổ chat trả lời câu hỏi về **toàn bộ dự án** (cả 5 màn hình + luồng Python), chạy
**hoàn toàn trong trình duyệt**: không máy chủ, không khóa API, **không thêm thư viện nào**.
Câu hỏi của người dùng không rời khỏi máy. Nạp vào trang bằng **đúng một dòng**:

```html
<script src="assets/tro-ly.js" defer></script>
```

`tro-ly.js` tự nạp `tro-ly.css` + `tro-ly-kb.js` theo `TL_BASE` (suy từ `document.currentScript.src`,
thiếu thì `'assets/'`), nên đặt dòng đó ở đâu cũng được và **không phải sửa `<head>`**.
Ba nơi đang nạp: `index.html` · `huong-dan.html` · `tro-ly.html`.

| File | Việc |
|---|---|
| `assets/tro-ly-kb.js` | **CHỈ dữ liệu**: `window.TL_KB = {mang, muc, bai, tudien, boqua}` |
| `assets/tro-ly.js` | bộ tìm kiếm + dựng câu trả lời + cửa sổ chat + `window.TroLy` |
| `assets/tro-ly.css` | giao diện, **dùng chung** cho bong bóng nổi và trang chat |
| `tro-ly.html` | **trang chat toàn màn hình** — tự chứa bảng design token như `huong-dan.html` |

**Hai hình dáng, một bộ mã.** Mặc định là **bong bóng nổi** góc dưới-phải. Đặt
`window.TL_PAGE = '#id'` **trước** thẻ script thì nó gắn bảng chat vào ô đó và **không** dựng
bong bóng (`tro-ly.html` làm đúng vậy). Vào trang chat từ: nút `💬 Trợ lý` trong hộp thoại
Hướng dẫn của `index.html`, và các liên kết trong `huong-dan.html`.

#### Kho hỏi đáp (`TL_KB`)
`131 mục` hỏi đáp · `9 mảng` chủ đề · `5 bài` học theo bước · `45` nhóm đồng nghĩa ·
`44` từ bỏ qua. Mã mảng: `0` tổng quan · `1` lập bản ảnh · `2` xuất file/biên bản ·
`3` công cụ file · `4` quét tài liệu · `5` xử lý video · `k` phím tắt · `s` sự cố · `p` Python.

```js
muc[] = { id, mh, t, k, a, lk }   // t: câu hỏi · k: các cách hỏi khác, cách nhau '·'
                                  // a: markdown-lite · lk: mã các mục liên quan
bai[] = { id, t, d, buoc: [{t, a}] }        // bai-1…bai-5 (6·4·5·5·4 bước)
```

> **Kho hỏi đáp phải khớp `huong-dan.html`.** Hai bên nói cùng một việc cho cùng một người đọc;
> sửa tính năng thì sửa **cả hai**. Khác nhau ở chỗ: hướng dẫn xếp theo mục lục để đọc từ đầu,
> kho hỏi đáp xếp theo **câu người dùng sẽ hỏi**. Vì vậy mỗi mục phải có `k` — các cách hỏi
> khác — và cách hỏi mới nên **thêm vào `k`** chứ không nên đi nới hằng số của bộ tìm kiếm.

#### Bộ tìm kiếm — BM25F + thưởng khái niệm
`tlKey()` bỏ dấu bằng NFD rồi **thay `đ → d` riêng** (chữ `đ` không tách ra dấu dưới NFD, bỏ
bước này thì "đổi tên" và "doi ten" không gặp nhau). `tlTok()` tách từ và bỏ `boqua`.

| Hằng | Giá trị | Ý nghĩa |
|---|---|---|
| `TL_FW` | `{t:3.4, k:4.2, a:1.0}` | trọng số 3 trường; `k` **nặng hơn** `t` vì nó chính là cách người dùng hỏi |
| `TL_B` `TL_K1` | `0.60` `1.30` | chuẩn hóa độ dài · bão hòa tần số của BM25 |
| `TL_CON_TK` `TL_CON_A` | `2.2` `0.7` | thưởng **khái niệm** (nhóm đồng nghĩa) ở `t`/`k` · ở `a` |
| `TL_MIN` `TL_COV` | `1.15` `0.45` | điểm sàn · tỷ lệ từ của **chính câu hỏi** phải có mặt |
| `TL_DIEM_CAO` `TL_DIEM_VUA` | `10` `6` | 3 mức huy hiệu *khớp cao · khớp vừa · khớp một phần* |

Cộng thêm: `+3.2` khi `t` chứa trọn câu hỏi · `+min(4.6, 1.2 + 0.9 × số từ)` khi một cách hỏi
khác nằm trong câu hỏi · `+1.6` khi cách hỏi chứa câu hỏi · `+1.15` mỗi **cặp từ liền** trùng.

**Đồng nghĩa là THƯỞNG CÓ TRẦN, không phải nhồi từ.** Bản đầu bơm mọi từ đồng nghĩa vào chỉ số;
mục nào dài nhất liền trúng mọi câu ("tách pdf", "xoay ảnh", "lộ trình học" đều ra một mục nói
về dữ liệu). Nay `tlKhaiNiem()` chỉ trả **tập chỉ số nhóm** và phần thưởng bị kẹp ở
`2 × TL_CON_TK`, nên đồng nghĩa chỉ **xếp lại thứ tự** những mục đã liên quan, không tự tạo
ra liên quan.

**Không chắc thì nói là không chắc.** `tlTim()` trả `{kq, chac}`; `chac` đòi **cả hai**:
điểm ≥ `TL_MIN` **và** độ phủ ≥ `TL_COV`. Không chắc thì `tlAsk()` in *"chưa chắc"* kèm **4 mục
gần nhất** + dải 9 chủ đề + nút mở hướng dẫn — **đừng đổi thành đoán một câu rồi trả lời chắc
nịch**: trả lời sai mà tự tin là thứ tệ hơn cả không trả lời.

**Năm bẫy đã sửa, đừng lặp lại** (`tests/test7.mjs` giữ phép thử cho cả năm):
1. **Nhồi từ đồng nghĩa** → thưởng có trần, như trên.
2. **`'anh'` và `'chi'` KHÔNG được làm từ bỏ qua**, dù chúng là đại từ: bỏ dấu thì "ảnh" ra đúng
   `anh` và "chi tiết" ra `chi tiet`. Bỏ `anh` đi thì "ảnh in ra bị mờ" mất hết từ khóa.
3. **`'bot'` không được là từ đồng nghĩa của trợ lý**: "làm sao cho file **nhẹ bớt**" bỏ dấu ra
   `nhe bot` và nhảy sang mục nói về chính con trợ lý.
4. **Thưởng cho cách hỏi khác phải theo SỐ TỪ** của nó: một con số cố định thì cụm 4 từ khớp
   nguyên văn vẫn thua một mục dài trúng vài từ lẻ.
5. **`TL_COV = 0.30` là quá thấp** — "giá vàng hôm nay" khớp đúng một từ mà vẫn ra *chắc*.
   `0.45` là mức đã đo trên 58 câu hỏi thật.

> **Giới hạn thật, không phải lỗi:** đây là tìm kiếm theo từ khóa trên máy, nên **không có
> ngưỡng điểm nào** tách được câu một từ đúng phạm vi ("mờ", điểm ~0,9) khỏi câu dài ngoài phạm
> vi (có thể tới ~5,8). Vì vậy app chọn cách **khai báo độ chắc** bằng huy hiệu và mời chọn chủ
> đề, thay vì giả vờ chắc chắn.

#### Câu trả lời — markdown-lite tự viết
`tlMd()` **escape HTML trước**, rồi mới dựng thẻ — không có đường nào để chữ trong kho biến
thành thẻ thật. Hỗ trợ: tiêu đề `##`/`###`, danh sách có/không số (kể cả dòng tiếp của một mục),
bảng, trích dẫn `>`, khối mã (ba dấu nháy ngược) và `` `mã` `` (giữ bằng ô trống `\0n\0` nên dấu `*` trong mã
không thành chữ đậm), `**đậm**`. Bốn **thẻ hành động** riêng của dự án:

| Viết trong `a` | Ra cái gì |
|---|---|
| `[[id\|nhãn]]` | chip mở mục hỏi đáp khác |
| `{{di:N\|nhãn}}` | nút **đi tới màn hình N** — `goStep(N)` nếu đang ở trong app, không thì mở `index.html?muc=N` (`tlJump()` đọc tham số đó) |
| `{{hd:anchor\|nhãn}}` | nút mở `huong-dan.html#anchor` — `openGuide()` rồi đặt hash của iframe, hỏng thì mở tab mới |
| `{{bai:id\|nhãn}}` | nút bắt đầu một bài học theo bước |

Chip được dựng **sau** khi trang nạp, nên cả bảng chat dùng **một handler `click` duy nhất**
(uỷ quyền sự kiện), không gắn listener cho từng chip.

#### Linh vật NỀN TRONG SUỐT là SVG nội tuyến (`tlBotSvg()`)
Vẽ bằng mã ngay trong `tro-ly.js`: **trong suốt do bản chất**, không có file ảnh để đi kèm,
không thêm một lượt tải mạng, và **chạy được cả khi mở bằng `file://`**. Đừng thay bằng file
PNG/WebP: nền trong suốt khi đó lại phụ thuộc vào chính file đó, và trang hướng dẫn in ra giấy
sẽ đi tìm một ảnh không có.

#### Cỡ bảng chat (`.tl-panel`)
`width: 376px` · `height: min(658px, calc(100vh - 162px))` — **hẹp hơn 10mm và cao hơn 10mm**
so với bản đầu (414px / 620px; 10mm = 37,8px ở 96dpi), theo yêu cầu của người dùng 05/12/2026:
khung cao thì đọc câu trả lời dễ hơn, mà bớt bề ngang thì che ít nội dung của app hơn.
Đổi số thì **đổi cả hai dòng của `height`** cho khớp. Bản **trang chat toàn màn hình**
(`.tl-page .tl-panel`) ghi đè cả hai, nên thay đổi này chỉ ăn vào bong bóng nổi.

#### Máy chưa có giọng tiếng Việt → nói thẳng ra
Windows mặc định **không có giọng tiếng Việt**. `speechSynthesis` vẫn đọc, nhưng mượn giọng
tiếng khác nên **mọi dấu đều sai** — người dùng tưởng app hỏng. Vì vậy thanh 🔊 có dòng
`#tlVoiceNote` (`.tl-vnote`, nội dung ở hằng **`TL_VI_NOTE`**) chỉ đường cài:
*Cài đặt → Thời gian & ngôn ngữ → Giọng nói → Thêm giọng tiếng Việt*.

`fill()` trong `tlVoiceInit()` bật/tắt nó bằng `note.hidden = vi.length > 0`, và chỉ xét
**sau khi `getVoices()` đã có danh sách** — Chrome nạp giọng chậm, lần gọi đầu trả mảng rỗng
rồi mới nổ `voiceschanged`; xét lúc đó thì máy nào cũng bị mách nước oan.
Kho hỏi đáp có mục **`tq-giong`** nói cùng một việc.

#### Chỗ đứng trên màn hình — đừng để nó che gì
- `.tl-fab` dùng `bottom: calc(var(--tl-b, 74px) + env(safe-area-inset-bottom))`. Biến
  **`--tl-b`** là chiều cao dải nút cố định `.actbar` của `index.html`; trang nào không có dải
  nút đó thì giá trị dự phòng `74px` là đủ.
- `z-index` **840** (bong bóng) và **845** (bảng chat) — **dưới mọi lớp phủ của app**
  (`.ov` 900 · `.sc-ov` 920 · `.sig-ov` 950 · `.cam` 985). Trợ lý là thứ phụ, không được nằm
  trên màn hình chụp ảnh hay bảng ký.
- `Esc` bắt ở **pha capture** kèm `stopPropagation()`, nhưng chỉ khi `tlBlocked()` nói là
  **không** có lớp phủ nào của app đang mở (`TL_OV`). Thiếu phép kiểm đó thì `Esc` đóng trợ lý
  trong lúc người dùng muốn đóng màn hình cắt viền.
- **Chặn iframe**: `tlStart()` thoát ngay khi `window.self !== window.top`. `huong-dan.html`
  được `index.html` nhúng vào iframe, không chặn thì có **hai** bong bóng chồng nhau.
- `@media print` ẩn cả bong bóng và bảng chat.

#### Nhớ gì vào máy
| Khóa | Giữ gì |
|---|---|
| `pti_tl_seen` | `TL_BUILD` đã xem — khác thì bong bóng có **chấm cam** mời xem |
| `pti_tl_voice` | bật/tắt **tự đọc** câu trả lời |

**Tăng `TL_BUILD` mỗi lần sửa kho hỏi đáp** — đúng nếp `APP_BUILD` của hướng dẫn.
Đọc / nghe dùng `speechSynthesis` và `SpeechRecognition` của trình duyệt; máy nào không có thì
`tlVoiceInit()` / `tlMicInit()` **ẩn luôn nút** chứ không để một nút bấm vào không ăn.

#### `window.TroLy` — cũng là cửa cho `tests/test7.mjs`
`mo` `dong` `batTat` `hoi(q)` `mucLuc(id)` `loTrinh(id)` (giao diện) ·
`tim` `key` `tach` `khaiNiem` `coCum` `md` `tron` `mucId` `baiId` `nguong` (**thuần toán, không
đụng DOM** nên kiểm được bằng Node) · `build` · `_dung`.
Phần toán tách khỏi phần DOM là **có chủ ý**: nhờ vậy `test7.mjs` nạp hai file thật bằng
`vm.runInThisContext` với một DOM giả có `readyState === 'loading'` — cửa sổ chat không bao giờ
được dựng, mà bộ tìm kiếm vẫn kiểm được trọn vẹn.

### Thanh bước (`.stepper-wrap`) — 5 mục, tên LUÔN hiện

- **Dính ngay DƯỚI thanh tiêu đề**: `.stepper-wrap{top:var(--abh)}`. Trước đây cả `.appbar` và
  `.stepper-wrap` cùng `top:0`, appbar `z-index 60 > 50` nên cuộn vài chục px là thanh bước
  **chui xuống dưới appbar và biến mất** — tên 4 mục mất đúng lúc đang làm việc.
- **`--abh` / `--sth`** = chiều cao thật của appbar / thanh bước, do **`syncBarHeights()`** đo và
  **`watchBarHeights()`** (ResizeObserver + `orientationchange`) cập nhật; giá trị trong `:root`
  chỉ là khởi đầu cho tới khi JS chạy. **Phải đo, không hằng số hóa**: chiều cao đổi theo bề
  ngang màn hình (nhãn xuống 2 dòng ở ≤560px), theo `safe-area-inset-top` của iPhone và theo cỡ
  chữ hệ thống. Hai token này cũng nuôi `.sticky-side{top}` và `scroll-margin-top` của `.card`
  (thiếu cái sau thì `scrollIntoView({block:'start'})` đưa thẻ chui xuống dưới 2 thanh dính).
- **TÊN 5 MỤC KHÔNG BAO GIỜ BỊ ẨN.** Màn hình hẹp thì **đổi cách xếp**, không giấu chữ:
  **≤760px** bỏ nhãn phụ (`.stp-lbl span`) · **≤560px** `.stp` chuyển `flex-direction:column`
  (chấm số trên, tên dưới, mỗi mục `flex:1 1 0`), `.stp-line` ẩn đi vì nó sẽ cắt ngang giữa hai
  cột · **≤360px** hạ cỡ chữ thêm một nấc. Năm cột × ~57px vẫn vừa máy 320px — khối CSS của
  **màn hình 5** (cuối `<style>`, nên thắng) rút thêm vách `.stp-sep` và cỡ chữ một nấc nữa.
  (Bản cũ ẩn hẳn nhãn từ ≤520px, chỉ còn vòng tròn số — không ai đoán được mục 3, 4, 5 làm gì.)
- Dấu "1 và 2 đi liền nhau" ở chế độ cột không còn `.stp-line`, nhưng vẫn đọc được vì **chỉ 2|3,
  3|4 và 4|5 mới có vách `.stp-sep`**.
### Thu gọn CẢ HAI thanh dính khi cuộn (`body.tight`)

`onScrollShrink()` (listener `scroll` `passive`) bật/tắt class **`tight` trên `<body>`** —
trên body chứ không trên từng thanh, vì cả `.appbar` lẫn `.stepper-wrap` cùng co theo nó.
Hai thanh đều dính nên chúng ăn chiều cao suốt phiên làm việc; đo thật ở 1080px:
**141px → 89px** (appbar 73→49, thanh bước 68→40).

| | Bị bỏ ở `.tight` | Ở lại |
|---|---|---|
| Thanh tiêu đề | khẩu hiệu `.ab-txt p` · huy hiệu `.ab-ver` · bộ đếm `.ab-cnt` · logo 46→34px · nút 38→32px | logo, tên app, **cả 4 nút kèm nhãn chữ** |
| Thanh bước | nhãn phụ `.stp-lbl span` · chấm số 30→23px · lề | **tên cả 4 mục** |

- **Bộ đếm phải ẩn**, không chỉ cho gọn: nó `position:absolute` trong phần lề dưới vừa bị cắt,
  không ẩn thì nó đè lên dải nút.
- Ở chế độ cột (≤560px) **vẫn giữ cột** khi thu gọn, chỉ rút chấm số và lề (~78px → ~58px) —
  xếp ngang lại thì 4 tên không vừa máy 320px.
- Hai ngưỡng **khác nhau** (`TIGHT_ON` 56px / `TIGHT_OFF` 18px) là **có chủ ý**: một ngưỡng duy
  nhất làm thanh nhấp nháy khi người dùng dừng tay đúng mốc đó, vì chính việc thu gọn đẩy nội
  dung dịch lên vài chục px.
- **Không gói trong `requestAnimationFrame`**: đọc `scrollY` và đổi class đều không ép trình
  duyệt tính lại bố cục. Bản đầu có gói, và cờ chặn gọi chồng của nó làm lần cuộn đầu tiên
  không ăn khi khung hình bị hoãn.
- `init()` gọi một lần để F5 giữa trang là thu gọn ngay. Chiều cao đổi → `ResizeObserver` trong
  `watchBarHeights()` tự đo lại `--abh` / `--sth`, nên `.stepper-wrap{top}` và `.sticky-side{top}`
  đi theo mà không phải chỉnh tay.

### Dải nút thanh tiêu đề (`.ab-acts`)

Bốn nút, chia **2 nhóm** bằng vạch dọc `.ab-sep`:
`🔄 Tạo bản mới` · `🗂️` **┊** `🌙` · `📖 Hướng dẫn sử dụng` — trái là việc với **hồ sơ đang làm**,
phải là **cài đặt & trợ giúp**. Thứ tự giữ nguyên như bản cũ (Hướng dẫn ngoài cùng bên phải,
cạnh 🌙) để người quen tay không phải tìm lại nút và để `#abCnt` bên dưới không đụng ai.

- **`Tạo bản mới` ở lại thanh tiêu đề** (lý do: `.stepper-wrap` trượt xuống dưới `.appbar` khi
  cuộn — xem chú thích CSS), **nhưng không còn tô vàng**. Trong dự án vàng = "việc chính / cần
  để ý"; đây là việc hiếm nhất (mỗi hồ sơ một lần) và là nút duy nhất xóa dữ liệu, tô nổi nhất
  màn hình thì vừa sai thứ tự ưu tiên vừa mời bấm nhầm. `resetApp()` vẫn hỏi lại một lần.
  **Giữ chữ "Tạo bản mới"** — để trơ mỗi 🔄 thì bị hiểu là "tải lại trang".
- **Nhãn nút hướng dẫn có 3 mức**, đổi bằng ẩn/hiện `<span>` chứ **không** đổi `textContent`
  (chấm cam `::after` và `openGuide()` không phải biết gì về chuyện này):
  `📖 Hướng dẫn sử dụng` → **≤1100px** `📖 Hướng dẫn` (`.gd-sh`) → **≤560px** chỉ `📖`.
  Rule ≤1100px phải viết **trước** khối ≤560px, cùng độ ưu tiên thì rule sau thắng.

### Bộ đếm lượt truy cập (`#abCnt`)

Dòng chữ mờ ở **góc dưới-phải nền thanh tiêu đề**: `{tổng} lượt · {n} đang dùng`.
Toàn bộ mã nằm trong **IIFE ở khối `<script>` cuối cùng** của `index.html` (sau khối Biên bản),
không để lọt biến nào ra phạm vi toàn cục.

- **Vị trí**: `position:absolute` neo vào `.appbar-in` (đã thêm `position:relative`), nằm trong
  khoảng trống **dưới** dải nút. **Đừng đưa nó vào `.ab-acts`** — `🌙` và nút Hướng dẫn phải giữ nguyên
  vị trí ngoài cùng bên phải. Trên ≤700px `.appbar-in` được nới `padding-bottom` lên `15px`
  để có chỗ riêng cho dòng này (logo 38px quyết định chiều cao, chỉ còn ~11px trống là không đủ).
- **Màu**: `rgba(255,255,255,.38)` — cố ý mờ để "ẩn mà mắt thường vẫn nhìn ra"; hover lên `.88`.
  Hạ thấp hơn nữa là mất hẳn. Không theo token sáng/tối vì luôn nằm trên nền xanh của appbar.
- `.ab-cnt` là `display:flex` nên phải có rule `.ab-cnt[hidden]{display:none}` — dự án **không có
  rule `.hidden` chung** (xem bẫy droplist ở mục *Khác*). Thiếu nó thì lúc chưa có số vẫn hiện
  `– lượt · – đang dùng`.

**Hai chế độ, tự chọn ở `boot()`:**

| | Nguồn | Tổng lượt | Đang dùng |
|---|---|---|---|
| **CHUNG** | Firebase Realtime DB, nhánh `pti_ghepanh_counter` | `runTransaction` trên `/total` | số con của `/online`, dọn bằng `onDisconnect().remove()` |
| **CỤC BỘ** (dự phòng) | `localStorage` + `sessionStorage` | `pti_vis_total` | số tab trên **máy này**, nhịp 20s vào `pti_vis_online` |

Chế độ CHUNG chỉ chạy khi `FB_CFG.apiKey` + `FB_CFG.databaseURL` **đã điền** và
`window.isSecureContext`; nhập/ghi hỏng ở bất cứ bước nào thì `catch` lùi về CỤC BỘ.
Hướng dẫn tạo project + **Rules cần dán** nằm trong khối chú thích HTML ngay trên khối script đó.
Rule `total` chỉ cho **tăng đúng 1 đơn vị** mỗi lần nên không ai đặt số bừa được;
`apiKey` của Firebase client là khóa **công khai** — chỗ chặn thật là Rules, đừng tìm cách che nó.

**Bẫy đã sửa, đừng lặp lại:**
1. "Lượt truy cập" = **một phiên tab** (`firstHit()` dùng `sessionStorage`), nên F5 không cộng thêm.
   Mã phiên `pti_vis_sid` cũng giữ trong `sessionStorage` để F5 không đẻ thêm bản ghi `/online`.
2. Ở chế độ cục bộ, handler `storage` **chỉ vẽ lại**, tuyệt đối không ghi tiếp — hai tab ghi qua
   ghi lại sẽ thành vòng lặp sự kiện vô tận.
3. `onDisconnect()` phải đăng ký **trước** `set()` đầu tiên, kẻo mất mạng ngay sau đó là để lại
   một "người đang dùng" ảo vĩnh viễn. Vẫn lọc thêm bản ghi quá `STALE_MS * 4` cho trường hợp
   trình duyệt bị tắt cứng.
4. `boot()` chạy trong `requestIdleCallback` — bộ đếm là thứ phụ, không được làm chậm lúc mở app.

Dòng này **không có trong `huong-dan.html`**: nó cố ý kín đáo, và không phải thao tác người dùng
cần biết. Vì vậy sửa nó **không cần** tăng `APP_BUILD`.

### Hệ màu giao diện — xanh nhạt + vàng nhạt

Toàn bộ giao diện chạy bằng **design token** ở đầu `<style>`; muốn đổi màu thì sửa token,
**không sửa rải rác từng rule**. Bảng token tồn tại ở **cả `index.html` và `huong-dan.html`**
(trang hướng dẫn tự chứa CSS) nên **đổi màu phải đổi ở cả 2 file**, kể cả 3 khối của
`huong-dan.html`: `:root`, `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])`
và `:root[data-theme="dark"]`.

> **Đã từng trôi thật — soát lại khi đổi màu.** Rà soát 07/12/2026 thấy **7 token nền tối**
> (`--brand` · `--brand-d` · `--brand-soft` · `--green` · `--green-soft` · `--red` · `--red-soft`)
> và **2 bóng đổ nền sáng** của `huong-dan.html` lệch khỏi `index.html`. Nhìn thấy được:
> `openGuide()` mở hướng dẫn trong **iframe ngay bên trong app** với `?theme=tối`, nên ở nền
> tối người dùng thấy xanh/lục/đỏ của hướng dẫn khác hẳn app bao quanh nó. Bóng đổ của hướng
> dẫn khi đó còn dùng `rgba(15,23,42)` trong khi `--text` của chính nó là `#102A43`
> = `rgb(16,42,67)`. Đã đồng bộ. Cách soát nhanh: trích token của cả hai file bằng regex
> `(--[a-z0-9-]+)\s*:\s*([^;}]+)` rồi so từng khóa — nhanh hơn và chắc hơn đọc bằng mắt.

| Nhóm token | Giá trị sáng | Dùng ở đâu |
|---|---|---|
| `--brand` `--brand-d` `--brand-m` `--brand-soft` | `#1565C0` `#0D47A1` `#1976D2` `#E3F2FD` | Màu nhấn của **giao diện**: nút, viền, đầu thẻ |
| `--print` | `#1976D2` (tối: `#5B9DF0`) | **Màu in ra PDF** — nền dải tiêu đề + nền chú thích ảnh, chữ trắng. Dùng ở `.title-prev`; xem *Màu in của bản ảnh* bên dưới |
| `--sky` `--sky-2` `--sky-b` | `#DCEBFA` `#EFF6FE` `#C7DEF5` | Nền trang · `.card-hd` · `.grp-hd` · `.th-acts` · `.rec` · `.pv-scroll` · viền thẻ |
| `--sand` `--sand-2` `--sand-b` `--sand-tx` | `#FFFCF2` `#FFF6DC` `#EBD9A8` `#7A5B0B` | `.toolbar` · `.dz` · `.sum` · `.pv-bar` · `.tipbox` · `#emptyState` |
| `--bg-grad` | chuyển sắc xanh dọc trang | `body{background-image}` + `background-attachment:fixed` |
| `--r` `--r-sm` `--r-xs` | `16px` `11px` `8px` | bo góc (đã nới từ 14/9/6) |

**Khung thông tin `.fsec`** — mỗi nhóm ô nhập nằm trong MỘT khung có màu, thay cho một dải ô
rời rạc: `.fsec` (xanh nhạt `--sky-2`) = dữ liệu sẽ in ra bản ảnh · `.fsec.warm` (vàng nhạt
`--sand-2`) = tùy chọn / cần để ý. Tiêu đề khung là `.fsec-h` với huy hiệu số `.n`, phần đuôi
`.tag` (chữ mờ, giải thích ngắn) và `.sp` đẩy `.tag` sang phải. Ô nhập **vẫn nền trắng** trong
khung màu, đúng quy ước đọc màu bên dưới.

**Dải nút `.segm`** — chọn 1 trong N bằng một dải nút liền nhau, nút đang chọn mang class `on`
(nền `--brand`). Dùng cho nguồn chú thích; **ưu tiên nó hơn nhiều công tắc loại trừ nhau**.
Trên ≤700px mỗi nút chiếm trọn một hàng (`flex:1 1 100%` + viền trên thay viền trái).

**Khối gấp gọn `details.fold`** — bảng tra cứu dài (bảng tiền tố giấy tờ trong `#giaytoNote`)
để **đóng sẵn**, `summary` nền `--sky-2` có mũi `▾` tự xoay. Bảng bên trong dùng `.gt-tb`.

**Thẻ việc chính `.card.act`** — đầu thẻ tô vàng (`--sand-2` → `--sand`) thay cho xanh, dành cho
thẻ mang hành động chính của màn hình (hiện chỉ `⚡ Xuất PDF` ở bước 2).

**Dải mời dán `.pst-row`** — viền **chấm** màu `--brand` trên nền `--brand-soft`, đặt ở đầu
khung ②. Viền chấm là quy ước "lối đi tắt, không bắt buộc" (giống `.stp.free` của thanh bước);
bảng soát lại trong hộp thoại dùng `.pst-r` (lưới ô tích · nhãn · ô sửa giá trị), `.pst-r.off`
cho dòng đã bỏ tích và `.pst-hit` là nháy xanh trên ô vừa được điền.

**Quy ước đọc màu** (giải thích cho người dùng ở `huong-dan.html` mục A1):
xanh nhạt = khung chứa dữ liệu · ô nhập liệu luôn **nền trắng** trong khung xanh ·
vàng nhạt = khối cần thao tác hoặc cần để ý ·
xanh dương nhạt `--print` = màu sẽ in ra PDF (khối `#loaiPreview` và preview trang A4).
Mọi hạng mục dùng **chung một kiểu** — class `.grp.is-cover` (tiêu đề nền vàng của hạng mục
tiền tố `0.`) đã **bỏ hẳn**, xem ghi chú *Tiền tố `0.`* ở mục **Kiểu bản ảnh & logic phân trang**.

**Màu in của bản ảnh** — nền dải tiêu đề và nền chú thích ảnh là `#1976D2`, chữ trắng
(tương phản 4,60:1, vừa đạt WCAG AA — **nhạt hơn nữa là chữ trắng mờ**, lúc đó phải đổi chữ
sang xanh đậm). Màu này nằm ở **4 nơi và phải luôn khớp nhau**:

| Nơi | Thứ cần sửa |
|---|---|
| `index.html` — token | `--print` ở `:root` (và bản sáng hơn ở `:root[data-theme="dark"]`) |
| `index.html` — preview A4 | hằng số `#1976D2` trong `.pvh` · `.pv-cap` · `.pvf .pn` — **cố ý ghi thẳng mã màu**, không theo token, vì trang A4 xem trước là bản sao của tờ giấy nên không được đổi theo sáng/tối |
| `index.html` — PDF | `BLUE()` (dùng cho dải tiêu đề, nền chú thích và số trang ở chân trang) |
| `ghep_anh.py` — PDF | `BLUE_HEADER` / `BLUE_CAPTION` |

**Độ tương phản**: mọi cặp chữ/nền đã kiểm ≥ 4.5:1 (WCAG AA). Đáng chú ý —
`--text-3` phải là `#5A7691` (4.74:1 trên trắng); giá trị xám-xanh nhạt hơn như `#89A2BB`
chỉ đạt 2.6:1 nên **không dùng cho chữ**. `--amber` đã đổi từ cam `#E65100` sang vàng-nâu
`#9A6700` để đọc được trên nền vàng nhạt.

**Vạch vàng `#F2C86A`** dày 3px ở đáy `.appbar` (và `.hd` của trang hướng dẫn) là điểm nhấn
duy nhất dùng màu vàng đậm — chấm "hướng dẫn mới" trên nút Hướng dẫn dùng `#FFC94D` cho nổi trên
nền xanh của appbar (trước đây dùng `var(--amber)`, sau khi đổi sang vàng-nâu thì bị tối).

### Bố cục trên điện thoại

Các điểm ngắt: **≤980px** (bỏ cột phải) · **≤760px** (`fgrid3` 2 cột, `lay-wrap` 1 cột) ·
**≤700px** (khối RESPONSIVE chính: nút cao ≥42px, ô nhập 16px để iOS không tự phóng to,
`.toolbar`/`.draft-bar` ẩn `.sp` cho nút xếp 2 cái/hàng, `#btnCam` lên đầu `.dz-btns`,
`.fsec` thu lề trong, `.segm` xếp dọc mỗi nút một hàng) ·
**≤620px** (bảng hạng mục + thanh ký) ·
**≤480px** (`fgrid3` 1 cột, thumbnail 132px,
`#btnCam` chiếm trọn một hàng, **bảng hạng mục bỏ `min-width` để vừa màn hình, không phải vuốt
ngang**) · **≤400px** (ẩn dòng phụ của appbar) ·
**≤760px** (thanh bước bỏ **nhãn phụ**) · **≤560px** (thanh bước xếp dọc — xem mục dưới) ·
**`max-height:560px` + landscape** (bỏ `max-height` của `.pv-scroll` / `.bb-pv`).

> **Bẫy thứ tự CSS:** khối RESPONSIVE chung nằm **trước** phần CSS của Biên bản (`.bb-*`,
> `.sig-box`) trong `<style>`. Cùng độ ưu tiên thì **rule viết sau thắng**, nên media query
> cho `.bb-*` phải đặt **sau** khai báo gốc của chúng — có một khối
> *"RESPONSIVE cho khối BIÊN BẢN + MÀN HÌNH KÝ"* riêng ở cuối phần đó. Đừng gộp lên trên.

`huong-dan.html` có điểm ngắt riêng **≤900px** (bỏ mục lục dính) và **≤560px** (thu gọn header,
section, bảng còn `min-width:430px`).

### Khác
- **Dark mode** (nút 🌙, lưu localStorage, mặc định theo hệ điều hành)
- Danh sách GĐV lưu localStorage (`pti_gdv_list`) và danh sách **Phòng / Khu vực** (`pti_phong_list`);
  tên mới nhập được tự thêm vào. Phòng/khu vực là dòng in ở **chân mỗi trang bản ảnh** (`footerText()`)
- **Mã GĐV của hệ thống** (`pti_gdv_codes`) do người dùng tự gán trong hộp ⚙️ Danh sách GĐV —
  xem *Mã GĐV do người dùng định nghĩa* ở phần Dán thông tin từ hồ sơ
- **Số điện thoại GĐV** (`pti_gdv_tel`) nhớ theo **tên GĐV** chứ không theo hồ sơ — xem
  *Nguồn dữ liệu mục I* ở phần Biên bản giám định
- **Không có "phòng mặc định"** (hằng `PHONG_DEFAULT` đã bỏ) — lần đầu dùng app thì ô Phòng
  **để trống**. Thay vào đó `pti_phong_last` nhớ tên dùng lần gần nhất: `rememberPhong()` ghi
  (gọi từ sự kiện `change` của `#fPhong`, từ `pickCombo()` vì bấm droplist **không** sinh `change`,
  từ `usePhong()` và từ `startGenerate()`) · `getLastPhong()` đọc khi khởi tạo, khi `resetApp()`
  và khi mở hồ sơ/bản nháp **không có** `phong`. `delPhong()` xóa luôn bộ nhớ nếu xóa đúng tên
  đang được nhớ, kẻo phiên sau lại tự điền tên vừa xóa
- Hai ô đó dùng **droplist tự dựng** (`COMBOS`, `openCombo/renderCombo/pickCombo/placeCombo`),
  **không dùng `<datalist>`** — datalist của trình duyệt luôn lọc theo chữ đang có trong ô nên bấm
  mũi tên hay ra rỗng (ô Phòng thường đã có tên được nhớ từ phiên trước). Bấm ▼ hiện **cả danh sách**; gõ trong khi đang
  mở mới lọc, so sánh **bỏ dấu** (`cmbNorm`). Popup dùng `position:fixed` + `placeCombo()` vì
  `.card` có `overflow:hidden`; `refreshGdvDatalist()` / `refreshPhongDatalist()` giữ tên cũ nhưng
  giờ chỉ vẽ lại droplist đang mở
  - **Hai bẫy đã sửa, đừng lặp lại:** (1) dự án **không có rule `.hidden` chung** (chỉ `.viewer.hidden`
    và `.ov.hidden`), nên popup cần rule riêng `.combo-pop.hidden{display:none}` — thiếu nó thì
    droplist lúc đóng vẫn hiện ra một ô rỗng nhỏ bo tròn ở đáy màn hình (do `position:fixed`), và
    `pickCombo()` bấm vào không ăn vì `comboShow` đã bị `closeCombo()` xóa rỗng.
    (2) Bấm ▼ khi con trỏ đang ở trong ô sẽ `blur` ô **trước** khi `click` chạy → lệnh đóng hẹn giờ
    160ms của handler `blur` sẽ đóng ngay droplist vừa mở. Phải giữ `comboBlurT` và
    `clearTimeout(comboBlurT)` ở đầu `openCombo()`; lần mở đầu tiên không dính lỗi này nên triệu
    chứng là "chỉ chọn được 1 lần"
- Phím tắt: `Ctrl/Cmd+A` chọn tất cả · `Delete` xóa ảnh đã chọn · `Esc` bỏ chọn · `←` `→` chuyển
  giữa 2 bước (**không** nhảy vào mục 3 / 4 / 5)
- Khi đang ở mục 5: `Space` phát/dừng · `I` `O` đặt mốc A/B · `,` `.` lùi/tiến một khung hình ·
  `←` `→` lùi/tiến 5 giây. Nhánh này là **listener riêng** ở khối script cuối, chỉ chạy khi
  `state.step === 5` và không có lớp phủ nào mở — xem *Màn hình 5*
- Khi đang xem ảnh lớn: `←` `→` chuyển ảnh · `R` xoay · `Esc` đóng
- Khi đang ở màn hình ký tay: `Esc` đóng (nhánh này nằm **trước** nhánh màn hình chụp)
- Khi đang cắt viền (`#scCropOv`) hoặc đặt chữ ký (`#scPlaceOv`) ở mục 4: `Esc` đóng. Hai nhánh
  này nằm **sau** nhánh màn hình chụp và **trước** nhánh xem ảnh lớn
- Khi đang ở màn hình chụp: `Space` / `Enter` chụp · `Esc` đóng. Nhánh này nằm **đầu** handler
  phím tắt và bỏ qua cả `BUTTON` (không chỉ ô nhập), kẻo `Enter` trên nút *Xong* vừa chụp vừa đóng

---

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

## Giai đoạn 1 — `dat_ten_file.py`

**Chạy:** `python dat_ten_file.py`

- Quét thư mục con trong `input/` dạng `{số}. {tên hạng mục}`
- Sao chép sang `renamed/` với tên `{tên thư mục}_{thứ tự}.{ext}`
- **Tự động xóa sạch** `renamed/` trước mỗi lần chạy
- Lưu `renamed/mapping.json`: `{ "tên file mới": "tên thư mục gốc" }`

## Giai đoạn 2 — `ghep_anh.py`

```bash
python ghep_anh.py --gdv "Tên GĐV" --layout doc                       # dọc, 6 ảnh/trang
python ghep_anh.py --gdv "Tên GĐV" --layout ngang --so-anh 6          # ngang, 6 ảnh/trang (3×2)
python ghep_anh.py --gdv "Tên GĐV" --loai giayto                      # bố cục tự động
python ghep_anh.py --gdv "Tên GĐV" --loai xacminh --chu-thich ten-file
python ghep_anh.py --gdv "Tên GĐV" --ma-ho-so "XCG.2026.001234" --ngay "06/06/2026"
```

| Tham số | Ý nghĩa |
|---|---|
| `--gdv` *(bắt buộc)* | Tên giám định viên |
| `--loai` | `chitiet` (mặc định) · `hientruong` · `giayto` · `xacminh` |
| `--layout` | `doc` (mặc định) hoặc `ngang` — với `--loai giayto` chỉ áp dụng cho ảnh không có tiền tố |
| `--so-anh` | Số ảnh/trang (xem bảng trên) — với `--loai giayto` chỉ áp dụng cho ảnh không có tiền tố |
| `--ma-ho-so` | Mã hồ sơ — dùng đặt tên file PDF |
| `--ngay` | Ngày giám định `DD/MM/YYYY` — hiển thị cùng dòng GĐV |
| `--bks` / `--gara` | Truyền thẳng thay vì đọc từ Excel |
| `--phong` | Tên Phòng / khu vực giám định — in ở chân mỗi trang |
| `--chu-thich` | `hang-muc` (mặc định) hoặc `ten-file` — tên cũ `--thuyet-minh` vẫn nhận |
| `--captions` | File JSON ghi đè từng ảnh (xem dưới) |
| `--output` | Đường dẫn PDF đầu ra |

Tên file mặc định: `output/{tên theo kiểu} {BKS}.pdf` — bảng tên nằm ở `PDF_NAME_MAP`
(Python) / `PDF_NAME` (web) và **phải khớp nhau**:

| Kiểu | Tên file |
|---|---|
| `chitiet` | `Anh GD chi tiet xe {BKS}.pdf` |
| `hientruong` | `Anh GD hien truong xe {BKS}.pdf` |
| `giayto` | `Anh GD giay to xe {BKS}.pdf` |
| `xacminh` | `Anh xac minh hien truong xe {BKS}.pdf` |

Tên không dấu cho dễ gửi email / nạp hệ thống. Biển số giữ nguyên như người dùng gõ, chỉ thay
ký tự Windows cấm (`\ / : * ? " < > |`) bằng khoảng trắng. Không có BKS thì lấy mã hồ sơ,
không có cả hai thì `Ban anh`.

**File `--captions`** — ghi đè chú thích và góc xoay từng ảnh, mỗi mục nhận 1 trong 2 dạng:

```json
{
  "1. Capo lõm bẹp rách_1.jpg": "cản trước phải xước. nứt nhẹ ở mép",
  "1. Capo lõm bẹp rách_2.jpg": { "cap": "cận cảnh vết rách", "rot": 90 },
  "2. Đèn pha nứt, vỡ_1.jpg":   { "rot": 180 }
}
```

Chú thích trong file này được chạy qua `normalize_caption()` (AutoCorrect — giống hàm
`normalizeCaption()` của web); chú thích lấy từ tên hạng mục thì giữ nguyên.
`rot` nhận 0/90/180/270, áp dụng **sau** EXIF và là **thứ duy nhất** quyết định chiều ảnh in ra.

**Kiến trúc:** `load_images_with_captions()` → `build_pages()` → `create_pdf()`.
`build_pages()` là **nguồn sự thật duy nhất** về phân trang (tương ứng hàm cùng tên trong `index.html`);
mỗi trang tự mang khổ giấy riêng nên `giayto` trộn được trang ngang và dọc.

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

## Cách dùng nhanh (double-click)

`chay_doc.bat` / `chay_ngang.bat` — hỏi tên GĐV → kiểu bản ảnh (1–4) → số ảnh/trang → mã hồ sơ → ngày,
rồi chạy cả 2 giai đoạn và mở thư mục `output/`.

## Làm lại hồ sơ mới

```powershell
Remove-Item output\*.pdf -Force          # renamed/ tự xóa khi chạy dat_ten_file.py
# Đặt ảnh mới vào input/, cập nhật Bao_gia.xlsx nếu cần
python dat_ten_file.py
python ghep_anh.py --gdv "Tên GĐV" --layout doc --ngay "DD/MM/YYYY"
```

## Dependencies (chỉ cho luồng Python)

```
Pillow>=10.0
reportlab>=4.0
openpyxl>=3.1
python-docx>=1.1
```

Cài: `pip install -r requirements.txt` — web app không cần gì cả.
