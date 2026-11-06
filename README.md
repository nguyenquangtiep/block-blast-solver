# Block Puzzle Solver V10.5.1 — Website tĩnh

Ứng dụng web HTML/CSS/JavaScript chạy trên GitHub Pages, không cần server Python. Ảnh và phép giải được xử lý trên thiết bị.

## Cập nhật V10.5.1

- **Ba mục đầu nằm trên một hàng** tại desktop: ảnh bàn cờ, bàn 8×8 và ba khối, chỉnh khối cùng tùy chọn giải.
- **Phóng lớn ảnh tải lên**, bàn 8×8, mẫu ảnh gốc và lưới chỉnh 5×5, tăng kích thước ô có thể chạm/bấm.
- **Lời giải chiếm riêng một hàng dưới** và hiển thị **đầy đủ mọi bước cùng lúc**. Mỗi bước đặt có hai hình bàn cờ trước và sau khi xóa hàng/cột. Không còn nút mũi tên chuyển bước.
- Bước dùng trợ **Xóa** vẫn minh họa ba khối, có dấu X đỏ ở khối bị bỏ.
- Trên desktop, trang **cho phép cuộn dọc** để các bảng không bị thu nhỏ hoặc cắt mất nội dung, nhưng không cần cuộn ngang. Trên điện thoại các khu vực xếp dọc.
- Giữ nguyên thuật toán V10.3, tính điểm, chế độ không trợ/Bom/Nhét/Xóa, các chỉ số độ thoáng và cách đọc/sửa ảnh.

### Cải tiến màu và vùng thao tác V10.5.1

- **Mục 1 / ảnh: xanh lam** — nút **Chọn ảnh** là thao tác bắt đầu, **Đọc ảnh** là nút phụ; vùng quét được chọn nổi bật bằng nền xanh đậm và dấu ✓.
- **Mục 2 / bàn cờ: tím** — ô đã có gạch và khối đang chọn nổi bật; nút xóa dùng sắc đỏ nhạt để phân biệt thao tác có thể mất dữ liệu.
- **Mục 3 / chỉnh khối: cam** — lưới 5×5 và ô chỉnh sửa có khung ấm dễ nhận ra; **Tìm nước đi** dùng xanh lá đậm, là nút hành động quan trọng nhất.
- **Mục 4 / lời giải: xanh ngọc** — tổng điểm, trạng thái đủ thoáng và nhóm ảnh từng bước được tách nền/border rõ ràng.
- Tăng tương phản cho trạng thái đã chọn, hover, focus bàn phím; tôn trọng tùy chọn giảm hiệu ứng chuyển động.
- Chỉ thay đổi **giao diện/CSS**, không sửa thuật toán giải, cách tính điểm, quy tắc trợ giúp hoặc nhận diện ảnh của V10.4.

## Cách dùng

1. Bấm **Chọn ảnh** hoặc dán ảnh bằng Ctrl+V trên máy tính, rồi chọn **Đọc ảnh**. Nếu nhận sai, chọn vùng quét và chạm hai góc để chỉnh lại.
2. Đối chiếu bàn 8×8 và 3 khối; bấm ô để sửa. Lưới khối 5×5 ở mục **Chỉnh khối & giải**. Không cần xác nhận riêng mỗi khối.
3. Chọn ưu tiên giải, trợ (Không trợ/Bom/Nhét/Xóa) và mức tìm kiếm rồi bấm **Tìm nước đi**.
4. Cuộn xuống khu **Lời giải** để xem thống kê và tất cả ảnh từng bước.

## Luật & lưu ý

- Điểm ăn 1, 2, 3, 4 đường cùng lúc: 300, 400, 600, 800. Hai lần ăn một đường riêng biệt được 600, không nhầm với 400 điểm ăn đôi.
- Ưu tiên điểm và ba vùng thoáng (3×3, ngang 5, dọc 5). Khi không ăn được đường, không trợ vẫn có phương án dự phòng 0 điểm nếu đặt đủ 3 khối.
- Trợ Xóa loại một **khối đang chờ đặt**, không xóa gạch đã có trên bàn; khi dùng chỉ đặt hai khối còn lại.
- Lời giải không được bỏ dở một khối khiến bàn thua. Phương án có cắt nhánh có thể không tối ưu tuyệt đối.
- Mọi ảnh đã quét nên được kiểm tra trước khi thực hiện trên trò chơi.

## Deploy GitHub Pages

Giải nén ZIP, tải toàn bộ file vào **thư mục gốc** repository (bao gồm `index.html`, `solver-engine.js`, `solver-worker.js`, `sw.js`, `site.webmanifest`, hai icon PNG và `.nojekyll`). Ở GitHub: **Settings → Pages → Deploy from a branch → main → /(root)**. Nếu trang vẫn hiển thị bản cũ, hãy tải lại sau khi cache/service worker được cập nhật.

## Kiểm thử

Đã thử bằng Chromium trên các kích thước 1280×720, 1366×768, 1920×1080 và 430×932. Bài kiểm tra bằng ảnh thực tế trả kết quả Nhét 700 điểm, **4 bước hiện đồng thời**. Đã thử trợ Xóa cho một bước xóa và hai bước đặt. Chưa kiểm thử trực tiếp Safari iPhone vật lý.

## Sửa lỗi chế độ trợ Xóa trong V10.5.1

Tránh ghép giao diện mới với tệp `solver-engine.js` cũ (đặc biệt V9) do service worker cache. Các script JavaScript được tải với query phiên bản, worker import đúng cùng bản và service worker ưu tiên bản mới khi có mạng. Hãy tải toàn bộ tệp trong ZIP lên GitHub Pages, không chỉ `index.html`. Sau deploy, tải lại trang.
