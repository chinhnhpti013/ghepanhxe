# Giao diện — thanh bước · hệ màu · bố cục điện thoại · bộ đếm · khác

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
