# Màn hình 5 — Xử lý video (`#panel5`)

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
