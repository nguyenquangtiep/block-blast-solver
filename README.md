# Block Puzzle Solver — Web tĩnh V9

**Chạy 100% trong trình duyệt, không cần Python/Ollama/API/backend.** Tối ưu layout di động (bao gồm iPhone 17 Pro Max), hoạt động trên GitHub Pages và có hỗ trợ lưu vào màn hình chính iPhone. Ảnh chụp trò chơi được xử lý trên chính thiết bị, không gửi lên máy chủ.

## Cách đưa lên GitHub Pages (không cần chạy code)

1. Vào GitHub → **New repository** (ví dụ tên `block-puzzle-solver`) → tạo repository dạng **Public** (GitHub Pages hỗ trợ repo công khai trên tài khoản Free).
2. Mở repository → **Add file → Upload files** → tải lên **toàn bộ file trong thư mục này** vào *thư mục gốc* (đừng chỉ tải `index.html`). Chọn **Commit changes**.
3. Mở **Settings → Pages** → `Build and deployment` → `Source: Deploy from a branch` → `Branch: main`, thư mục `/(root)` → **Save**.
4. GitHub hiển thị đường dẫn trang sau khi xuất bản, thường là `https://TEN-TAI-KHOAN.github.io/block-puzzle-solver/`. Thay `TEN-TAI-KHOAN` bằng tên GitHub của bạn. Thông thường việc xuất bản có thể không tức thời.
5. Mở đường dẫn bằng **Safari trên iPhone** → nút chia sẻ → **Add to Home Screen / Thêm vào MH chính** để dùng như ứng dụng.

> Nếu người dùng muốn sử dụng offline: truy cập và mở đủ trang **một lần khi đang có mạng**. Các file ứng dụng sẽ được cache nhờ service worker trên HTTPS (tính năng cache tùy trình duyệt và dung lượng thiết bị; không đảm bảo lưu vĩnh viễn).

## Cách dùng

1. **Chọn ảnh** từ Ảnh/Thư viện trên iPhone (hoặc Ctrl+V ảnh khi dùng máy tính) → **Đọc ảnh**.
2. Kiểm tra bàn cờ 8×8 và **tất cả ba khối**. Nếu nhận sai, sửa ô 5×5 hoặc chọn màu/chấm tâm ô ngay trên ảnh.
3. **Xác nhận khối 1 → 2 → 3**, rồi chọn ưu tiên / trợ / mức tìm kiếm.
4. Bấm **TÌM NƯỚC ĐI**. Web Worker thực hiện thuật toán, giao diện vẫn tương tác được; có nút **Hủy tìm kiếm**.
5. Xem thứ tự đặt khối, tọa độ H/C, điểm, bàn trước/sau xóa và vị trí vùng trống 3×3, ngang 5, dọc 5.

## Luật được mô phỏng

- Bàn **8×8**, đúng vị trí và hướng hình khối, **không tự xoay/lật**.
- Xóa đủ hàng và cột sau mỗi bước đặt; điểm 1 đường = 300, 2 = 400, 3 = 600, 4 = 800. Điểm 5+ đường chưa xác minh, hiển thị cảnh báo.
- **Không dùng trợ:** ưu tiên đặt đủ 3 khối, ăn đường + giữ đủ 3 vùng trống (3×3, ngang 5, dọc 5); nếu không có, vẫn chọn lời giải ăn đường ít thoáng hơn; nếu bất khả thi, vẫn vẽ lời giải **0 điểm** đặt được đủ 3 khối. Không đề xuất chuỗi dở dang có thể chết trước khi hết khối.
- **Nhét:** đặt đúng 1 ô trống ở bước bất kỳ, có thể xóa đường; **Bom:** xóa chữ thập tối đa 5 ô, tâm có thể ở ô trống nếu đụng ít nhất một ô đã có gạch. Cả hai dùng tối đa 1 trợ mỗi lượt và không được dùng sau khi rơi vào trạng thái chết ngay.
- **Xóa gạch:** chưa mô phỏng vì ảnh 8×8 không đủ thông tin phân biệt từng viên khối đã đặt.
- Tùy chọn tìm kiếm: Nhanh / Chính xác / Rất sâu. Khi cắt nhánh (`exact=false`), lời giải **không được coi là tối ưu tuyệt đối**. Nếu hình nhận diện sai, kết quả không đáng tin cậy.

## Các file cần có

```
index.html            Giao diện responsive và nhận diện ảnh (Canvas)
solver-engine.js      Thuật toán JS thuần, bitboard BigInt
solver-worker.js      Chạy tìm kiếm nền không khóa giao diện
sw.js                 Cache offline sau khi đã tải trang
site.webmanifest      Thêm vào màn hình chính iPhone
icon-192.png          Biểu tượng thiết bị
icon-512.png          Biểu tượng thiết bị
.nojekyll             Giữ nguyên cấu trúc file trên GitHub Pages
```

## Kiểm tra tại máy tính trước khi đưa lên GitHub

- Nếu có Python: trong thư mục này mở PowerShell rồi chạy `python -m http.server 8000`, sau đó mở `http://127.0.0.1:8000`.
- Nếu không cần thử local, chỉ cần upload GitHub Pages như hướng dẫn trên.
- Có thể mở `index.html` trực tiếp để xem/giải bằng JS (chế độ dự phòng chạy trên luồng giao diện; có thể bị khựng khi duyệt nhiều nhánh). Website xuất bản HTTPS dùng Web Worker mượt hơn.
- Bài kiểm thử logic cho lập trình viên: chạy `node tests/test-solver.js`. Node không cần cho việc sử dụng website.

## Giới hạn thực tế

- Không có tích hợp trực tiếp với trò chơi bên ngoài, chỉ hiển thị lời giải để bạn đặt thủ công.
- Trên máy yếu, tìm kiếm trợ sâu có thể tốn CPU/RAM; thử mức **Nhanh**, sau đó **Chính xác** nếu cần.
- iPhone: giao diện đã thử bằng trình duyệt Chromium mô phỏng kích thước điện thoại, **chưa thử trên iPhone 17 Pro Max vật lý / Safari iOS**.
- Bàn cờ phải đọc đúng, 3 khối phải được xác nhận. Đặc biệt cần kiểm tra khối bị cùng màu dính ô hoặc khối chéo.

## Kiểm thử và phát hành phiên bản này

- Đã thử xử lý ảnh chụp trò chơi thực tế 05/11/2026 trong Chromium giả lập màn hình mobile: đọc đúng bàn, 3 khối, tìm và vẽ đúng chuỗi Nhét 700 điểm / 3 đường.
- Đã kiểm tra giải JS không trợ / Bom / Nhét, trường hợp 0 điểm dự phòng, không có cách đặt đủ 3 khối, và Web Worker chạy tách biệt.
- Giao diện đã thử ở 390–434 CSS px và 1366 px, không tràn ngang trong bộ thử. Chưa thử thiết bị iPhone 17 Pro Max vật lý hoặc Safari iOS.
