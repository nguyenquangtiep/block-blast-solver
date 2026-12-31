# V12.50.66 Local — Impossible
Mở index.html sau khi giải nén. Nút Dự báo khay tính trên bàn đã kết thúc lượt hiện tại; chi tiết lời giải tính trên bàn cuối của phương án. Không cần mạng.

So với V65:
- Liệt kê toàn bộ nhánh ưu tiên và fallback của mô hình Impossible, gộp các trạng thái duyệt tương đương, tránh factorial.
- Liệt kê cả nhánh fallback chọn khối ngẫu nhiên sau khi không tìm được bộ lớn. Xác suất dựa trên giả định lựa chọn ngẫu nhiên đều, không biết seed thật.
- Giữ ngân sách bảo vệ trình duyệt (100.000 trạng thái nhánh, 250.000 lần duyệt fallback). Khi vượt ngân sách, chỉ hiển thị mẫu có cảnh báo, không gắn nhãn tập đầy đủ.
- Không mô hình hóa Very Easy, Easy, Normal, Hard. Không dùng mã nguồn Shopee trong bộ phát hành. Không tìm seed thật.
- Bộ chọn bàn nhanh vẫn sử dụng xấp xỉ nhanh; chưa thay đổi chiến lược chọn trợ hoặc tuyên bố cải thiện win-rate.

## Kiểm chứng
- 571/571 bàn ghi nhận cũ và 180/180 bàn sinh ngẫu nhiên: có phân bố từ giải tích hoặc liệt kê, không cần lấy mẫu.
- Chạy module gốc từ bundle đã lưu với mức Impossible, seed giả lập, cấu hình Classic: 4.568 lượt trên 571 bàn, 5.120 lượt trên 10 bàn trọng điểm và 2.880 lượt trên 180 bàn sinh ngẫu nhiên. Tổng 12.568/12.568 khay nằm trong tập mô hình. Không có sai lệch trong các lần thử này.
- 566/571 khay thật hồi cứu nằm trong mô hình; lịch sử không có nhãn difficulty chắc chắn cho từng lượt. 2/5 trường hợp còn thiếu được tái tạo ở Normal và Hard; 3 trường hợp chưa xác định.
- Trên 571 bàn, thời gian tính phân bố trung vị dưới 1 ms, lớn nhất ~40 ms trong lần đo; không tính phân loại nước đi hay UI.
- Bàn 28.803: 11 khay, 8 thoáng, 2 kẹt, 1 cắt chuỗi. Bàn 16.293: 2 khay. Bàn từng chỉ thấy 30 khay trong 40 mẫu: tập tính toán 77 khay.
- Không phải chứng minh cho tất cả trạng thái bàn 8×8, không phải 100% dự đoán đúng một khay, không có cam kết 30.000 điểm.
