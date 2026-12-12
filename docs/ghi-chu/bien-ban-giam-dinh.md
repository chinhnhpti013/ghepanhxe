# Biên bản giám định (`#cardBienBan`)

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
