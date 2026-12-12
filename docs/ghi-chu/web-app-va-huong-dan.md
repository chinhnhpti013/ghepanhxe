# Web app `index.html` · thư viện · bản đồ `huong-dan.html`

> Ghi chú chi tiết tách khỏi `CLAUDE.md` để bớt ngữ cảnh nạp mỗi phiên.
> Sửa phần này của dự án thì đọc và cập nhật file này.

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
