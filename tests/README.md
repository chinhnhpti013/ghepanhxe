# Kiểm thử màn hình 1 · 2 · 3 · 4 · 5 và trợ lý hướng dẫn

Chạy **phần lõi lập bản ảnh** (phân trang · chú thích · header · bảng hạng mục biên bản),
**bộ tách thông tin dán từ màn hình hồ sơ**, **11 công cụ file**, **bộ quét tài liệu**,
**bộ xử lý video** và **trợ lý hướng dẫn** của
[`index.html`](../index.html) bằng Node, không cần mở Chrome.

Cách làm: trích **ba khối `<script>` cuối** của `index.html` — tìm theo dấu mốc
`MÀN HÌNH 3` / `MÀN HÌNH 4` / `MÀN HÌNH 5` trong chú thích, **không** lấy theo thứ tự — rồi chạy chúng
với một DOM tối giản (`$()` giả, mỗi `id` là một ô nhập có `value`/`checked`). Nhờ đọc thẳng
`index.html` nên bộ test **không có bản sao mã nguồn nào** — sửa app là test theo ngay,
không bao giờ lệch bản.

> ⚠️ Vì vậy **đừng viết thẻ `script` nguyên văn trong chú thích HTML** của `index.html`:
> biểu thức chính quy tách khối sẽ cắt nhầm và test đứng ngay từ dòng đầu.

Riêng `test8.mjs` cắt **theo TÊN khai báo**, không theo khối: các hàm lõi của màn hình 1–2
nằm rải trên ba khối script và xen giữa rất nhiều mã đụng DOM. Nó dựa vào một nếp có thật
của `index.html` — mọi khai báo top-level bắt đầu ở **cột 0** và khối kết thúc bằng một dòng
mở đầu `}` / `};` / `];` cũng ở cột 0.

> ⚠️ Vì vậy **đừng thụt lề một khai báo top-level** (và đừng đóng khối bằng dòng có thụt lề):
> `test8.mjs` sẽ không tìm được chỗ kết thúc và đứng ngay ở bước nạp. Đổi tên một hàm lõi thì
> test báo `khong tim thay khai bao "…"` — đó là có chủ ý, để không bao giờ kiểm một bản cũ.

## Chạy

```bash
cd tests
npm install        # lần đầu
npm test           # cả 8 bộ
npm run t2         # chỉ một bộ
npm run check      # kiểm cú pháp + kiểm id (cần Python)
```

| Lệnh | Kiểm gì | Thư viện |
|---|---|---|
| `t1` · `test.mjs` | hàm tiện ích, đọc ZIP, Word/Excel → PDF | pdf-lib **giả lập** (ghi lại mọi lệnh vẽ) |
| `t2` · `test2.mjs` | nối · tách · sắp xếp trang · đánh số · đóng dấu · Office → PDF · luồng giao diện | pdf-lib **thật** + font thật |
| `t3` · `test3.mjs` | nén PDF · PDF→ảnh · ảnh→PDF · đổi định dạng ảnh | pdf-lib + **node-canvas** + **pdfjs-dist 3.11.174** |
| `t4` · `test4.mjs` | **màn hình 4**: ma trận phối cảnh · tìm mép giấy · chỉnh thẳng · 5 bộ lọc làm rõ · nạp trang → xuất PDF/JPG · dấu & ghi chú · .txt/.docx/PDF tìm kiếm được · xoay trang · chạy thử hai lớp phủ | pdf-lib + **node-canvas** + **pdfjs-dist** |
| `t5` · `test5.mjs` | **màn hình 5**: mốc thời gian · đại số các đoạn cắt · khổ hình ra · quy dung lượng mục tiêu ra bitrate · dò định dạng/codec · đọc .srt/.vtt · tên file tự tạo · vẽ một khung hình (cắt khung · xoay · lật · chữ · phụ đề) · chụp ảnh · lịch sử | **node-canvas** |
| `t6` · `test6.mjs` | **màn hình 1**: tách khối thông tin dán từ màn hình hồ sơ (3 dạng chữ · nhãn gài bẫy · **đúng màn hình hồ sơ PTI**: dòng *Số hồ sơ + Mã GĐV*, ô *Diễn biến tai nạn*, bốn nhãn chứa chữ "Gara", bôi đen cả trang chỉ còn nhãn · biển số · mã hồ sơ · ngày · điện thoại · **đọc ảnh chụp màn hình**: gộp từ thành ô, ghép nhãn-trên/giá-trị-dưới đúng cột, bỏ từ đọc kém) | — |
| `t7` · `test7.mjs` | **trợ lý hướng dẫn (chatbot)**: kho hỏi đáp toàn vẹn (mã không trùng, mọi `[[id]]` · `lk` · `{{bai:…}}` có đích, không mảng nào rỗng) · bỏ dấu & tách từ · khái niệm đồng nghĩa · **58 câu hỏi tự do ra đúng mục** · mọi mục tự tìm lại được bằng chính câu hỏi của nó · không đoán bừa (chữ vô nghĩa và câu ngoài phạm vi phải ra *chưa chắc*) · markdown-lite (bảng, khối mã, chip liên kết, **không lọt thẻ HTML**) · ba trang đều nạp `assets/tro-ly.js` | — |
| `t8` · `test8.mjs` | **màn hình 1–2 · phần LÕI**: phân trang mọi kiểu (kể cả bố cục tự động của *giấy tờ xe* — đúng ví dụ 7 file → 3 trang in trong hướng dẫn) · bảng `GRID` chốt nguyên văn + lưới thuận chiều trang · số thứ tự ảnh liên tục qua các trang · chú thích mặc định theo 3 nguồn · ba dòng header (nhóm co chữ, `Địa điểm tại Gara`, chế độ xem trước) · bảng hạng mục biên bản (gộp dòng, giữ cột *Thu hồi*) | — |
| `check.py` | `node --check` từng khối `<script>`, báo tên khai báo trùng giữa các khối, và soát **14 hằng + 6 bảng + màu in** phải khớp giữa `index.html` và `ghep_anh.py` | — |
| `check_ids.py` | mọi `$('id')` của màn hình 3, **4 và 5** có id thật; mọi `onclick=` có hàm thật | — |

## Mấy điều phải biết trước khi sửa

1. **Phải dùng `vm.runInThisContext`, không dùng `vm.createContext`** ở `test2`/`test3`/`test4`.
   pdf-lib kiểm `instanceof Array`, mà mảng tạo trong realm khác không qua được phép kiểm đó.
   Riêng `test1` dùng pdf-lib giả lập nên `createContext` vẫn được.
2. **Thiếu file mẫu thì BỎ QUA, không phải lỗi.** Các file đầu vào nằm trong
   [`docs/`](../docs/) (`*.docx`, `*.xlsx`, `*.pdf`) đều bị `.gitignore` vì là tài liệu nội bộ
   và `bien_ban_giam_dinh.pdf` có dữ liệu khách hàng thật. Bản clone từ GitHub sẽ không có
   chúng; test in dấu `–` và nói rõ thiếu file nào. Phần không phụ thuộc file mẫu vẫn chạy đủ.
3. **Kết quả ghi vào `tests/.out/`** (đã gitignore) chứ không ra thư mục làm việc — các PDF đó
   dẫn xuất từ tài liệu có dữ liệu thật nên **không được đẩy lên repo public**.

4. **`localStorage` và `navigator` của Node 24 là thuộc tính chỉ đọc của `globalThis`** —
   `Object.assign(globalThis, {...})` ném lỗi, phải đặt bằng `Object.defineProperty`
   (xem đầu `test4.mjs`).
5. **`scIntake()` tự gọi `scRunQueue()`**, nên gọi `scRunQueue()` lần nữa sẽ trả về ngay
   (có cờ `_scRunning`). Phép thử phải đợi `scn.busy` hạ xuống bằng `waitIdle()`.
6. **Màn hình 5 chỉ kiểm được phần toán và phần luật.** `MediaRecorder`,
   `canvas.captureStream()` và `AudioContext` là của trình duyệt, Node không có — nên việc
   nén thật, tiếng và tiến trình **phải thử bằng mắt trong Chrome**. `test5.mjs` giả lập
   `MediaRecorder.isTypeSupported` để kiểm phần dò định dạng/codec, và vẽ khung hình bằng
   node-canvas để kiểm cắt khung · xoay · lật · chữ đóng dấu.

`test6.mjs` không cắt theo khối `<script>` mà cắt **hai đoạn giữa** khối của màn hình 1–2:
`DÁN THÔNG TIN TỪ MÀN HÌNH HỒ SƠ BỒI THƯỜNG` → `Hộp thoại dán`, và
`Dán ẢNH CHỤP MÀN HÌNH hồ sơ` → `Kéo một ảnh thả thẳng vào khung dán` — phần còn lại của khối
đó đụng DOM ngay lúc nạp. Nó không cần thư viện nào, nên chạy được ở mọi máy.

`npm run t3`, `npm run t4` và `npm run t5` cần biên dịch **node-canvas**; máy không có bộ build C++ thì cài sẽ lỗi.
Khi đó bỏ `t3`/`t4`/`t5` và kiểm các phần cần canvas bằng mắt trong trình duyệt.

Xem thêm mục *Màn hình 3 — Công cụ file* → *Kiểm thử ngoài trình duyệt* trong
[`CLAUDE.md`](../CLAUDE.md).
