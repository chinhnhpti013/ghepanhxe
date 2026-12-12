# Màn hình 4 — Quét tài liệu (`#panel4`)

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
