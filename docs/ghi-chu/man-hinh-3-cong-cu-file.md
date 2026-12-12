# Màn hình 3 — Công cụ file (`#panel3`)

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
