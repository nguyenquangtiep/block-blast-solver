# V12.50.74 update
Both Toàn khay and Khay thoáng use the anti-trap rules below. The former averages all simulated attempts (including blocked starts); the latter averages only successful open starts. Historical description follows.

# V12.50.67
Chọn Mặc định hoặc Chống bẫy ở khung 3. Chuyển chế độ không đổi bàn cờ, chỉ vô hiệu hóa lời giải cũ.
- Mặc định giữ engine chọn bàn V66 (điểm hiện tại + điểm dự kiến các lượt tiếp theo, làm tròn hàng trăm).
- Chống bẫy ưu tiên giữ combo; kiểm tra trực tiếp tập khay Impossible của từng bàn. Tầng 1: toàn bộ khay thoáng; tầng 2: không có khay cắt/không đặt được; tầng 3: các mức rủi ro còn lại. Phân nhóm rủi ro theo 5 điểm phần trăm rồi so tổng điểm như Mặc định trong cùng nhóm. Ưu tiên phương án ít trợ theo quy tắc cũ. Nếu có thể đạt mục tiêu ngay bằng một trợ, ưu tiên ăn nhiều điểm nhất trong loại trợ đó. 30k là mốc tối thiểu.
- Nếu quá 3.000 ứng viên trên một phần công việc, chấm nhanh tất cả và xét tập ứng viên gọn (giữ đại diện từng mốc điểm); hiện số bàn đã xét, không tuyên bố tối ưu tuyệt đối. Trên máy tính có thể chia Nhét/Bom làm ba phần. Không có cam kết 1–2 giây trên mọi bàn.
- Không dùng tự duy trì vô hạn hay minimax. Không dự báo seed thật; dự báo có điều kiện theo Impossible; khi phải lấy mẫu có ký hiệu ≈.
- Ví dụ fixture D10: giữ 317 điểm, tăng tỷ lệ thoáng từ 66,7% lên 100%, đổi lại tổng ước lượng thấp hơn. D06/D05 không ép chọn bàn 1.120 điểm nếu cả hai bàn đều an toàn và bàn 620 điểm có tổng dự kiến cao hơn.
