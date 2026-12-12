# Dán ảnh chụp màn hình hồ sơ bồi thường (`#pasteModal`) · mã GĐV

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
