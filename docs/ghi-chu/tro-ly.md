# Trợ lý hướng dẫn (chatbot)

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
