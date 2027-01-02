# Bộ giải Xếp Gạch V12.50.74

**V12.50.74:** Both modes share the V73 anti-trap board ranking and aid recommendation. Toàn khay (route) includes all 200 attempts in the mean future points; Khay thoáng (anti-trap) includes only attempts that finish at least one open tray. Both use the same risk tiers, tie-breaks, and unconditional turn counts. The scoring formula is the only intentional ranking difference. V73 card/detail synchronization is retained.

Ứng dụng web tĩnh giải bàn 8×8 trên thiết bị. Bạn có thể dán ảnh, đọc ảnh hoặc nhập bàn và khối bằng tay.

**V12.50.73:** Hai chế độ Mặc định / Chống bẫy, dự báo khay Impossible bằng liệt kê; xem [thông tin và giới hạn](README-ANTITRAP.md).

**V12.50.64 (New Year’s Eve 2027):** chủ đề giao thừa phương Tây, nền trời đêm và pháo hoa, đồng hồ, bóng bay, confetti vàng bạc; bỏ hoa đào/mai, đèn lồng và lì xì. Engine giữ nguyên V12.50.62.

**V12.50.63 (Tết dương lịch 2027):** nền pháo hoa và cành đào, mai; 120 hoa/cánh hoa (55 trên di động), 8 hình dạng, bay nhiều hướng/tốc độ, dừng khi đang giải; trang trí riêng 4 khung. Giữ nguyên engine V12.50.62.

**V12.50.62:** chỉ còn một nút **Phân tích trợ**, nhanh hơn nhiều so với chế độ Kỹ cũ. Mọi bàn cuối giữ combo đều được xét; bàn nào có trần điểm thấp hơn bàn dẫn đầu thì dừng chơi thử sớm, bàn dẫn đầu vẫn chơi đủ 200 lần. Bộ chia khay nhanh hơn khoảng 4 lần và ra đúng các khay như cũ. Trên máy tính, Nhét và Bom được chia cho nhiều nhân cùng tính. Tiêu chí “Nên chọn” không đổi.

**V12.50.61:** thêm nút Phân tích nhanh (mục tiêu 1–2 giây, không phải giới hạn cứng); nút Phân tích trợ (Kỹ) vẫn mô phỏng đủ 200 lần cho từng bàn hợp lệ. Nhanh chấm sơ bộ mọi bàn theo điểm, độ thoáng và tỷ lệ khay; mô phỏng 200 lần tối đa 10 lượt cho các ứng viên đã chọn, ngân sách mềm 750ms mỗi trợ. Trên 20.000 bàn dùng bitmask chấm sơ bộ. Tạm dừng tuyết trong lúc giải và tái sử dụng dự báo khay đã tính. Đo Chrome trên 8 ván: trung vị 1,54 giây, 6/8 ván ≤2 giây, chậm nhất 2,60 giây; 25/27 thẻ khớp tổng đầy đủ. Ván 19.131: 1,53 giây, đúng Nhét 1.500/Bom 1.900. Hai thẻ chênh 100–200 điểm tổng; không bảo đảm tối ưu tuyệt đối hay 1–2 giây mọi ván. Bàn lớn 173.437 ứng viên Nhét riêng khoảng 2,16 giây, chỉ một bàn được mô phỏng sâu. Kiểm thử hồi quy chế độ đầy đủ và scan đạt.

**V12.50.60:** tuyết dày hơn (120 hạt, 96 hạt ở lớp nổi; 55 trên điện thoại), 4 khung có họa tiết Noel riêng: quà, cây thông, người tuyết, vòng lá và mũ Noel; giữ nguyên solver.

**V12.50.59:** hiệu ứng tuyết rơi nhiều kích thước, hình dạng, tốc độ và hướng gió; nhẹ trên điện thoại, không chắn thao tác, tôn trọng cài đặt giảm chuyển động. Thêm họa tiết Noel nhỏ ở thẻ lời giải và từng bước. Logic giải và chọn trợ giữ nguyên.

**V12.50.58:** Nên chọn ưu tiên Không trợ nếu giữ combo, đủ 3 vùng và tỷ lệ thả thoáng ≥70%, hoặc ≥80% trường hợp khay bị chặn có trợ còn lại cứu được combo, đủ 3 vùng và ≥300 điểm. Nếu Xóa vẫn thoáng, chỉ ưu tiên Nhét/Bom có khả năng đi tiếp tốt khi hơn Xóa ít nhất 500 điểm tổng đã làm tròn. Nếu không có bàn an toàn, giữ combo trước rồi xét tổng điểm, tỷ lệ thả và lượt thả. Nếu có thể về đích ngay, dùng ít trợ nhất. Các ngưỡng là chính sách thử nghiệm, không phải xác suất thắng thực tế. Mỗi thẻ vẫn xét toàn bộ bàn đủ điều kiện, 200 mô phỏng tối đa 10 lượt, không đổi cách xếp hạng trong từng thẻ. Tăng tốc thêm với cache hình học xác định, duyệt vị trí miếng cuối một lần và giữ top 4 ổn định thay vì sắp xếp toàn danh sách. Benchmark cùng máy: Nhét 15,85 → 13,21 giây; Bom 21,64 → 18,37 giây; audit toàn bộ 2.936 kết quả không đổi.

**V12.50.57:** tăng tốc tính hình học và duyệt vị trí hợp lệ bằng bitmask chính xác, bảng tra khe trống và cache kết quả khay đã được tính. Không đổi thứ tự vị trí hợp lệ, seed, mô hình thả, tiêu chí chọn, số bàn hay ngân sách 200 mô phỏng/bàn. Đối chiếu 58.800 cặp hình/bàn và 1.200 bố cục khe trống; trên ván 19.131, toàn bộ điểm/lượt/tỷ lệ ≥2 lượt của 1.418 bàn Nhét và 1.518 bàn Bom trùng khớp trước/sau. Benchmark Node cùng máy: Nhét 20,8 → 11,2 giây; Bom 32,4 → 13,1 giây (thời gian thực tế tùy máy).

**V12.50.56:** mặc định “Phân tích trợ” luôn mô phỏng 200 lần mỗi bàn cuối đủ điều kiện, không sàng lọc theo dự báo nhanh, kể cả bàn lớn. Chỉ khi bấm “Dùng ước lượng nhanh” mới dùng phương pháp sàng lọc V55. So tổng làm tròn hàng trăm; tỷ lệ thả chỉ tính để phân định hòa tổng, sau đó số lượt thả. Có thể hủy. Ván regression 1.418 bàn Nhét: mốc 300 thắng mốc 600 theo tổng 1.500 so với 1.400.

**V12.50.55:** cho từng trợ, liệt kê mọi bàn cuối khác nhau; xét toàn bộ bàn giữ combo (nếu không còn thì xét cả bàn mất combo), không bỏ mốc điểm thấp hay bàn thiếu vùng. Với ≤100 bàn đủ điều kiện mô phỏng 200 lần từng bàn; với nhiều hơn, dự báo điểm thả cho tất cả, thử ngắn và mô phỏng kỹ nhóm dẫn đầu của từng mốc điểm và toàn bộ danh sách, giữ ứng viên cũ làm đối chứng. Dự báo nhanh hiệu chỉnh từ 130 mẫu offline (97 development, 33 holdout; MAE holdout khoảng 167 điểm), không bảo đảm tìm tối ưu tuyệt đối; số bàn được chấm/mô phỏng được ghi rõ. Có nút mô phỏng 200 lần tất cả bàn, có thể rất lâu và hủy được. So tổng làm tròn hàng trăm, sau đó tỷ lệ thả, số lượt thả.

**V12.50.54:** điểm tổng dự kiến của mỗi lựa chọn = điểm ăn được ở lượt hiện tại + điểm trung bình dự kiến của các lượt thả tiếp theo (200 lần mô phỏng, tối đa 10 lượt, làm tròn đến điểm nguyên). Làm tròn tổng đến hàng trăm gần nhất (ví dụ 2.569 → 2.600), “Nên chọn” chỉ so mốc này trước; nếu cùng mốc mới so tỷ lệ khay tiếp theo thoáng và số lượt thoáng dự kiến. Các thẻ hiện rõ tổng để đối chiếu. Thuật toán tìm bàn mỗi trợ không đổi.

**V12.50.53:** thẻ “Nên chọn” ưu tiên điểm đạt được trong lượt hiện tại; nếu bằng điểm mới so tỷ lệ khay tiếp theo thoáng, sau đó số lượt thoáng dự kiến. Nếu cả ba bằng nhau, ưu tiên trợ ít tốn hơn. Cách tìm bàn của mỗi trợ không đổi.

**V12.50.52 (Noel):** dòng "Dự kiến thả" hiện thêm tổng điểm dự kiến cho tới khi bị chặn. "Nên chọn" không đổi. Giao diện kính mờ với ảnh nền Noel; thẻ theo thứ tự cố định Không trợ, Nhét, Bom, Xóa; nổi bật phương án nên chọn và bấm thẻ để xem từng bước.

**V12.50.51:** sửa lỗi có lượt dùng Bom hoặc Nhét sau khi đã đặt khối cuối. Game chia khay mới ngay lúc đó, nên trợ giờ luôn được dùng trước khối cuối.

**V12.50.50:** nút **Dùng bàn cuối cho lượt tiếp theo** điền một khay bốc theo đúng cách game chia khối, tự cộng điểm của nước vừa đi và trừ trợ đã dùng. Quay lại lượt trước thì điểm và số trợ cũng trở về như cũ.

**V12.50.49:** "Nên chọn" xét thêm lượt sau: nếu khay xấu ra thì Nhét, Bom hoặc Xóa còn lại cứu được đẹp tới đâu. Nhờ vậy tool có thể gợi ý Xóa trước để lượt sau dùng Nhét hoặc Bom.

**V12.50.48:** trong trang từng bước, bấm vào khay kẹt, cắt hoặc không đặt nổi của lượt sau để xem trợ nào cứu tốt nhất, bàn sau đó và khả năng thoáng.

**V12.50.47:** mỗi lựa chọn trợ ghi “Dự kiến thả”: số lượt liên tiếp có thể còn thoáng nếu không dùng thêm trợ, ước lượng từ 200 lần chơi thử. Chỉ để tham khảo, cách chọn không đổi.

**V12.50.46:** “Nên chọn” tính kỹ 150 bàn thay vì 12, và xét trước 2 khay cho 12 bàn đầu, nên ít bỏ sót bàn dễ thoáng nhất hơn. Mô phỏng chưa cho thấy tỉ lệ thắng tăng.

**V12.50.45:** trang từng bước ghi tỉ lệ ra của từng khay lượt sau. Bàn thiếu vùng thì là tỉ lệ ước lượng.

**V12.50.44:** thêm chế độ “Về 30k” (mặc định). Khay lượt sau được tính theo luật chia khối của game ở mức khó nhất: thường chỉ khoảng 9 khay có thể ra. “Nên chọn” bắt buộc giữ chuỗi, ưu tiên đủ 3 vùng, để dành trợ, và xét trước 2 khay. Trang chi tiết vẽ các khay dễ ra và ghi thoáng / kẹt / cắt / không đặt nổi. Tool không biết trước khay thật.

**V12.50.43:** loại được nhiều khối hơn (khoảng 12 khối mỗi bàn). Khi 3×3 gần như chắc ra, tool xét thêm từng khối đi cùng 3×3 và loại khối làm bàn thoáng. Khay thật nằm trong số khay còn lại ở 363/393 lượt đã ghi. Trang chi tiết ghi rõ khi chỉ tính các khay có 3×3.

**V12.50.42:** loại khối chính xác hơn, học lại từ 393 lượt bàn đủ vùng của 34 ván. Chỉ loại khối tự ăn được mà bàn còn từ 4 chỗ 3×3 trở lên; nếu chính 3×3 ăn được mà vẫn đủ vùng thì loại mọi khối làm được như vậy. Khay thật nằm trong số khay còn lại ở 381/393 lượt (luật cũ 344/393).

**V12.50.41:** bỏ phần trăm khay xấu, chỉ còn số khay cắt, số khay kẹt và tổng số khay. Thứ tự bàn không đổi.

**V12.50.40:** lưới bàn cuối có nút chọn mốc điểm (300, 600, 1k2…). Chỉ đếm và hiện các bàn của mốc đang chọn, mở đầu ở mốc cao nhất.

**V12.50.39:** lưới bàn cuối chia theo mốc điểm, cao xuống thấp. Trong mỗi mốc, bàn có tỉ lệ khay xấu (cắt + kẹt) thấp nhất đứng trước. Dưới mỗi bàn chỉ còn số khay cắt và số khay kẹt; bỏ chỗ trống và dự báo 3×3. Mốc có quá nhiều bàn thì đếm trước 150 bàn thoáng nhất.

**V12.50.38:** với mỗi bàn sau khi đặt, loại các khối game thường không ra trên bàn đó rồi đếm trong số khay còn lại: bao nhiêu khay cắt chuỗi, bao nhiêu khay kẹt (ăn được nhưng mất vùng). Trang từng bước vẽ các khối bị loại. Khay thật nằm trong số khay còn lại ở 336/385 lượt đã ghi. Thứ tự gợi ý nước không đổi.

**V12.50.37:** mỗi bàn sau khi đặt ghi khả năng khay kế có khối 3×3: gần như chắc ra (99%), có thể ra (67%), gần như không ra (2%), hoặc chưa rõ khi bàn thiếu vùng. Số liệu từ 557 lượt thật. Thứ tự gợi ý nước không đổi.

**V12.50.36:** bỏ phần đếm khay (cắt / kẹt) trong lưới bàn cuối; lưới xếp theo điểm, rồi đủ 3 vùng, rồi nhiều chỗ 3×3.

**V12.50.35:** cách xếp **Ít khay xấu nhất** dùng số khay thay cho tỉ lệ: trên tất cả 20.825 khay có thể ra, "cắt N" là số khay không đặt hết được hoặc không ăn được đường (chấm 60 bàn đủ 3 vùng nhiều điểm nhất), "kẹt M" là số khay ăn được đường nhưng cách nào cũng mất vùng (chấm 12 bàn ít cắt nhất). Xếp theo cắt ít nhất, rồi kẹt ít nhất, rồi điểm.

**V12.50.34:** cách xếp **Ít cắt chuỗi nhất** thử tất cả 20.825 khay có thể ra ở lượt sau (theo tần suất các khối), không chỉ khay có 3×3: tỉ lệ cắt chuỗi thấp hơn đứng trước (chấm 60 bàn đủ 3 vùng nhiều điểm nhất), rồi tỉ lệ thoáng cao hơn (chấm 10 bàn ít cắt nhất), rồi điểm.

**V12.50.33:** lưới bàn cuối xếp mặc định theo **Ít cắt chuỗi nhất khi ra 3×3**, bỏ tỉ lệ ra 3×3 của V12.50.31–32. Với mỗi bàn, thử mọi khay có khối 3×3 (3×3 + 2 khối bất kỳ, 1.225 khay, theo tần suất các khối): tỉ lệ bị cắt chuỗi thấp hơn đứng trước, rồi tỉ lệ thoáng (ăn đường và đủ 3 vùng) cao hơn, rồi điểm. Chỉ chấm 100 bàn đủ 3 vùng nhiều điểm nhất.

**V12.50.32:** cách xếp "Chắc ra 3×3 nhất" thêm luật phụ: khi tỉ lệ ra 3×3 bằng nhau, thử mọi khay "3×3 + 2 khối bất kỳ" (theo tần suất các khối; chỉ chấm 60 bàn đủ 3 vùng đứng đầu). Bàn có tỉ lệ bị cắt chuỗi thấp hơn đứng trước, rồi tỉ lệ thoáng (ăn đường và đủ 3 vùng) cao hơn, rồi điểm.

**V12.50.31:** lưới bàn cuối xếp mặc định theo **Chắc ra 3×3 nhất**, thay cho cách xếp chữ L. "3×3 X%" là tỉ lệ khay lượt sau có khối 3×3 trên những bàn cùng kiểu, đếm từ 454 lượt chia thật của 26 ván: bàn đủ 3 vùng, chỉ 1 vùng 3×3 rời, từ 4 chỗ 3×3: 33/34; 2–3 chỗ: 84/95; 1 chỗ: 68/92; từ 2 vùng 3×3 rời: 61/94; thiếu vùng: 1/8; không còn chỗ 3×3: 67/131. Bằng nhau thì xét điểm.

**V12.50.30:** cách xếp "Đặt được nhiều chữ L nhất" chỉ tính L 4 ô và L to 5 ô (12 khối, 364 bộ 3), bỏ L nhỏ 3 ô.

**V12.50.29:** lưới bàn cuối xếp mặc định theo **Đặt được nhiều chữ L nhất**. "3L X/816": trong 816 bộ 3 chữ L bất kỳ (16 khối L: L nhỏ 3 ô, L 4 ô, L to 5 ô, đủ các hướng; được lặp), số bộ đặt hết được, ăn được đường và vẫn đủ 3 vùng; chỉ chấm 120 bàn đủ 3 vùng nhiều điểm nhất vì tốn thời gian. "L X/16": số khối L đặt riêng vào ăn được đường ngay mà vẫn đủ 3 vùng. Xếp theo 3L, rồi L, rồi điểm. Bỏ cách chấm theo khay lượt sau của V12.50.28. Nút **Nhiều điểm nhất** giữ cách xếp cũ.

**V12.50.26:** bỏ chế độ Theo mẫu V2 và V3. Ở chế độ Theo mẫu (V10.6.0), thẻ Phân tích trợ chỉ còn bàn sau, điểm, cách đi, số đường ăn, vùng và chỗ trống, kèm nút **Xem tất cả bàn cuối**: liệt kê mọi bàn sau lượt của trợ đó (lọc: ăn đường + đủ 3 vùng / ăn đường / tất cả), bấm một bàn để ra đường đi từng bước.

## Cách dùng

1. Chọn hoặc dán ảnh. Để chỉnh khung quét khối, bấm **Vùng 3 khối**, chạm góc trên trái và góc dưới phải của cả hàng khối, rồi bấm **Đọc ảnh**. Lỡ bấm nhầm nút vùng thì bấm lại chính nút đó để tắt chế độ chọn vùng. Bộ giải tự tách từ trái sang phải. Bao cả các vị trí đang trống nếu chỉ còn một hoặc hai khối. Bạn cũng có thể nhập bàn cờ và khối bằng tay.
2. Nhập từ **1 đến 3 khối**. Lời giải giữ đúng số hiệu khối đã nhập. Trợ **Xóa** cần đủ ba khối.
3. Chọn chế độ ưu tiên, chọn trợ nếu muốn, rồi bấm **Tìm nước đi**. Xem tọa độ và bàn trước/sau từng bước.
4. Khi dùng trợ, bạn có thể chọn trong tối đa 12 phương án với bàn cuối khác nhau, cùng hạng theo chế độ đang chọn.

## Chọn nước đi

- **Giữ chuỗi luôn đứng đầu:** khi khay đủ 3 khối và có cách ăn đường, mọi chế độ (trừ Ưu tiên điểm vốn đã lấy điểm cao nhất) chỉ chọn trong các cách có ăn đường, kể cả khi phải bỏ vùng thoáng. Với trợ Xóa, phương án có ăn đường luôn xếp trên phương án chỉ giữ vùng. Khay còn 1–2 khối giữ thứ tự cũ vì khối đặt trước trong lượt có thể đã ăn đường.
- **Mặc định** ưu tiên điểm nhưng bắt buộc giữ đủ vuông 3×3, ngang 5 và dọc 5 nếu có thể: trong các cách giữ đủ ba vùng, chọn cách nhiều điểm nhất. Nếu không giữ đủ được, chọn cách giữ nhiều vùng nhất rồi nhiều điểm nhất.
  - **V12.41 — bảng % từng loại khay:** phần chi tiết bàn sau hiện bảng 4 loại khay với % theo tần suất khối, số khay (trên 20.825) và số đã gặp (trên 147): **Tốt** (ăn đường, còn đủ 3 vùng), **Kẹt** (ăn đường nhưng mất vùng), **Cắt chuỗi** (đặt được nhưng không ăn đường), **Không đặt nổi**. Bốn loại cộng lại 100%. Thẻ Phân tích trợ hiện gọn: "tốt … · kẹt … · cắt chuỗi … · không đặt nổi …".
  - **V12.39 — tính khay kẹt khi chọn bàn:** trong log 212 lượt, sau một khay kẹt thì 94% lượt kế tiếp bị cắt chuỗi hoặc không đặt nổi (sau khay tốt chỉ 6%). Vì vậy rủi ro dùng để chọn bàn giờ là **rủi ro cắt chuỗi + 4 × tỉ lệ khay kẹt**. Hệ số 4 được chọn bằng cách chỉnh trên 4 file log rồi thử trên file còn lại; cách này đoán khay thật xấu tốt hơn ở cả 5 file. Khay kẹt chỉ được đếm cho tối đa 6 bàn ít rủi ro cắt chuỗi nhất (mỗi bàn ~0,3 giây).
  - **V12.38 — số khay kẹt:** phần thông số bàn sau và thẻ Phân tích trợ hiện thêm số khay **kẹt**: khay đặt được và ăn được đường, nhưng mọi cách đặt như vậy đều làm bàn không còn đủ 3 vùng (3×3, ngang 5, dọc 5). Khay không đặt được đủ 3 khối giờ gọi là **không đặt nổi** (nằm trong số khay cắt chuỗi). Từ V12.39 số khay kẹt được tính vào bước chọn bàn (xem dưới).
  - **V12.36 — Xóa theo rủi ro:** khi phải dùng Xóa (kể cả khi không cứu được chuỗi), bàn để lại cũng được chọn theo số khay có thể cắt chuỗi/không đặt nổi thay vì chỉ theo độ thoáng. Ví dụ bàn 20033 của tool khác: rủi ro bàn sau giảm từ ~11% xuống ~0,1%, giống cách tool khác đặt (chừa sẵn hàng gần đầy).
  - **V12.32 — trống giữa, gọn ra rìa:** khi nhiều cách đặt ngang nhau (cùng điểm, cùng vùng, rủi ro chênh không quá 10%), ở cả ba chế độ bộ giải ưu tiên: (1) để trống một ô 3×3 ở giữa bàn, (2) ít cụm khối rời nhau, (3) dồn khối sát rìa trên/dưới/trái/phải, rồi mới đến ít mép hở và ít hốc kín.
  - **V12.31 — chống cắt chuỗi:** trong các cách kém điểm cao nhất tối đa 100 điểm, bộ giải thử bàn để lại với **toàn bộ 20.825 khay có thể có** (mọi tổ hợp 3 khối) và 147 khay đã gặp thật, đếm khay nào sẽ **cắt chuỗi** (đặt được nhưng không ăn đường) hoặc **không đặt nổi** (không đặt đủ 3 khối). Bàn ít rủi ro nhất được chọn; chỉ chịu bớt điểm hoặc để hở khi rủi ro giảm rõ (hơn 10%). Lý do: trong 212 lượt đã ghi, game phát khay cắt chuỗi thường gấp 5–30 lần ngẫu nhiên, và bàn càng ít khay cắt được thì càng ít bị cắt (6% so với 60%).
- **V12.50.11 — Đọc điểm từ ảnh, làm lại phần trợ và điểm (theo yêu cầu):** khi bấm **Đọc ảnh**, bộ giải đọc cả số điểm trong ô phía trên bàn (so từng chữ số với mẫu lấy từ 20 ảnh đã biết điểm; thử trên 14 ảnh của máy khác: đúng 14/14) và điền vào **Điểm hiện tại**; không chắc thì để trống và báo nhập tay. Số Nhét/Bom/Xóa còn lại chỉnh bằng nút − / +; thẻ điểm có thanh tiến độ và số điểm còn thiếu tới mục tiêu.
- **V12.50.10 — Tỉ lệ về mục tiêu (theo yêu cầu):** nhập điểm hiện tại, mục tiêu (mặc định 30.000) và số Nhét/Bom/Xóa còn lại; **Phân tích trợ** hiện tỉ lệ về mục tiêu sau từng lựa chọn và lựa chọn có tỉ lệ cao nhất. Tỉ lệ là ước lượng từ một mô hình đơn giản đo trên các ván đã ghi: loại khay lượt sau theo số chỗ đặt 3×3 trên bàn, bàn thiếu vùng gần như luôn bị chặn, điểm trung bình mỗi lượt và khả năng mỗi trợ cứu được bàn. Mất chuỗi được tính là thua. Ở các chế độ cũ gợi ý "Nên chọn" vẫn theo luật cũ. **Chế độ "Về 30k" thay cho "Thoáng 3×3":** giữ chuỗi, rồi chọn cách đặt cho tỉ lệ về mục tiêu cao nhất, rồi nhiều điểm nhất, rồi ít khay xấu nhất; Phân tích trợ chọn trợ có tỉ lệ cao nhất (chỉ dùng trợ khi hơn lựa chọn rẻ hơn ít nhất 1%). Chưa nhập điểm thì chế độ này đi như Ưu tiên điểm.
- **V12.50.9 — Chế độ thử "Thoáng 3×3" (theo yêu cầu):** giữ chuỗi, đủ 3 vùng, lấy điểm cao nhất; trong các bàn cùng điểm thì chọn bàn còn nhiều chỗ đặt khối 3×3 nhất, rồi mới tới số khay xấu. Theo các ván đã ghi, bàn chỉ còn 1 chỗ đặt 3×3 thì lượt sau hay bị chia khay bẫy. Các chế độ cũ giữ nguyên, mặc định vẫn là An toàn nhất.
- **V12.50.8 — Xóa khi bàn kẹt lấy điểm cao nhất (theo yêu cầu):** khi không đặt được đủ 3 khối, Xóa chọn cách giữ chuỗi có nhiều điểm nhất; số vùng thoáng chỉ dùng khi bằng điểm. Bàn 27096: 408 điểm (ăn 2 đường) thay vì 308. Trên 5 lượt kẹt trong log không lượt nào đổi.
- **V12.50.7 — hết treo trang "Page Unresponsive – Wait/Exit" (lấy lại sửa lỗi của V12.54):** mở thẳng file index.html (file://) thì trang tự dựng worker từ solver-engine.js (Blob), nên bộ giải không còn chạy trên trang; Phân tích trợ chạy tối đa 2 bộ giải cùng lúc trên điện thoại, tối đa 4 trên máy tính.
- **V12.50.6 — nhanh gấp đôi:** đếm khay cắt chuỗi + kẹt theo thứ tự bàn hứa hẹn nhất trước và dừng đếm ngay khi một bàn chắc chắn không hơn được bàn đang dẫn đầu; thử trước các hàng/cột ít ô trống. 40 lượt log, cả 3 chế độ: thời gian CPU giảm khoảng 50%, cách đi giữ nguyên (riêng Cân bằng có 1 lượt chọn được bàn tốt hơn: 618 thay vì 318 điểm). Một số "Cách" phụ ở cuối danh sách có thể không hiện số khay.
- **V12.50.5 — Ưu tiên điểm lấy điểm cao nhất trước:** giữ chuỗi → đủ 3 vùng → điểm cao nhất → trong các bàn cùng điểm đó, ít khay cắt chuỗi + kẹt nhất (bỏ khoảng 100 điểm). An toàn nhất: ít khay cắt chuỗi + kẹt nhất rồi mới tới điểm. Cân bằng: điểm − 1.300 × khả năng lượt sau gặp khay xấu.
- **V12.50.4 — thiếu vùng thì lấp kín 3×3:** lượt không trợ mà không giữ được đủ 3 vùng: lấy nhiều điểm nhất (không đổi điểm lấy vùng); trong các cách cùng điểm đó, ưu tiên không còn ô 3×3 trống, rồi giữ nhiều thanh 5 ô (ngang, dọc) nhất, rồi mới xét số khay xấu theo chế độ. Ô 3×3 trống chỉ đáng giữ khi còn cả hai thanh 5 ô.
- **V12.50.3 — giữ 2 thanh 5 ô khi hòa điểm:** lượt không trợ mà không giữ được đủ 3 vùng: trong các cách đặt ngang nhau (cùng chuỗi, cùng số vùng, cùng điểm, cùng số khay xấu), ưu tiên cách còn trống cả thanh ngang 5 và thanh dọc 5. Không bao giờ đổi điểm lấy hai thanh này.
- **V12.50.2 — luật chọn trợ theo bản repo (V12.55):** ở cả 3 chế độ, Phân tích trợ chọn: (1) Không trợ nếu vẫn ăn đường giữ chuỗi; (2) nếu không trợ đặt được đủ 3 khối nhưng mất chuỗi mà Xóa cứu được chuỗi thì Xóa, để dành Nhét/Bom; (3) còn lại so Nhét, Bom, Xóa ngang nhau: giữ chuỗi → đủ 3 vùng → nhiều điểm → trợ rẻ hơn. Bàn của từng trợ vẫn được xếp theo chế độ đang chọn.
- **V12.50.1 — giải nhanh hơn:** chế độ An toàn nhất giải nhanh gần gấp đôi (40 bàn trong log: 124 giây → 65 giây); cách đi được chọn giống hệt V12.50. Một số "Cách" phụ ở cuối danh sách có thể không hiện số kẹt.
- **V12.50 — lưu kết quả:** kết quả Tìm nước đi và từng lựa chọn của Phân tích trợ được lưu theo bàn + khối + chế độ + trợ (trong bộ nhớ và localStorage, 30 kết quả gần nhất; tự xóa khi đổi phiên bản bộ giải). Phân tích lại cùng một lượt, kể cả sau khi tải lại trang, mất khoảng 0,1 giây thay vì 10–15 giây. Đổi chế độ thì vẫn phải tính lại vì kết quả khác. Bật/tắt ô "Trợ còn dùng được" dùng lại các trợ đã tính.
- **V12.50 — sửa lỗi:** khi dùng Xóa, Ưu tiên điểm bỏ qua giới hạn 100 điểm và chọn bàn an toàn hơn nhưng ít điểm hơn hẳn (bàn mẫu: 306 thay vì 607). Đã sửa. Thêm: chú thích bảng khay dưới lời giải còn nhắc chế độ Mặc định đã bỏ; số 100% hiện thành "100,0%". Bấm vào chỗ trống cạnh chữ "Ưu tiên giải", "Sử dụng trợ" hoặc "Khối cần xóa" làm hiện danh sách chọn gốc của trình duyệt (do nhãn vẫn trỏ vào ô chọn đã được thay bằng các nút); đã sửa. Nút Xóa không còn bị khóa khi chưa nhập đủ 3 khối: chọn được bất cứ lúc nào, và nếu bấm Tìm nước đi khi chưa đủ 3 khối thì trang báo "Trợ Xóa cần đủ 3 khối" (trước đây nút bị làm mờ, hoặc lặng lẽ giải như Không trợ).
- **Cân bằng (V12.49):** giữ chuỗi → bắt buộc đủ 3 vùng → chọn bàn có **điểm − 1.300 × P** cao nhất. P là khả năng khay thật ở lượt sau là khay xấu (cắt chuỗi, không đặt nổi hoặc kẹt), tính từ số khay xấu n của bàn (trên 20.825), khớp từ 212 lượt trong log: P = 1/(1+e^(5,968 − 2,198·log10(n+1))), tức n = 10 → 2,5%, 100 → 17%, 1.000 → 65%, 5.000 → 90%. 1.300 điểm ≈ giá 1 trợ (1 trợ dùng được ~2,15 lượt × ~600 điểm). Nhờ vậy bàn đã an toàn thì lấy điểm, còn bàn nguy hiểm thì chịu bớt điểm.
  - **Trên 40 lượt đã ghi** (P trung bình theo công thức trên): Ưu tiên điểm 599 điểm/lượt, P 53,3%; **Cân bằng 586 điểm/lượt, P 49,8%**; An toàn nhất 544 điểm/lượt, P 48,5%. Cân bằng bớt 13 điểm/lượt để được phần lớn độ an toàn mà An toàn nhất phải bớt 55 điểm mới có. Đã thử giá 800 (591 điểm, P 50,3%) và 2.000 (571 điểm, P 48,8%). Công thức P được khớp trên các bàn đầu lượt trong log, có ít bàn có dưới 100 khay xấu (8 bàn), nên phần đó là ngoại suy.
- **V12.48 — chỉ còn 2 chế độ (theo yêu cầu; V12.49 thêm Cân bằng):** đã bỏ Mặc định, Ưu tiên điểm (cũ), Ưu tiên thoáng và Gọn ra rìa khỏi trang. Bộ giải vẫn giữ code của các chế độ cũ để chạy các test của phần dùng chung (Xóa, đếm khay…), nhưng trang không gọi tới nữa.
- **Ưu tiên điểm (V12.48, mặc định khi mở trang):** giữ chuỗi → bắt buộc đủ 3 vùng khi có thể → lấy điểm cao; trong các bàn kém điểm cao nhất không quá **100 điểm**, chọn bàn có ít khay xấu nhất (cắt chuỗi + kẹt, đếm theo số khay / tổng khay), rồi đến điểm, rồi bàn gọn hơn. Gợi ý trợ dùng cùng luật. Trên 40 lượt đã ghi: điểm trung bình giữ nguyên như Mặc định cũ (599/lượt), khay xấu trung bình giảm từ 13,4% xuống 12,9%; 10/40 lượt chọn khác Mặc định cũ.
- **An toàn nhất (V12.47, thay chế độ Giống tool khác):** giữ chuỗi → bắt buộc đủ 3 vùng (3×3, ngang 5, dọc 5) khi có thể → chọn bàn có **ít khay xấu nhất**, đếm theo số khay / tổng khay (khay cắt chuỗi, không đặt nổi hoặc kẹt; mỗi bộ 3 khối tính 1, không theo tần suất ra khối). Không giới hạn số điểm được bớt: điểm chỉ dùng khi hai bàn có cùng số khay xấu, rồi đến bàn gọn hơn. Gợi ý trợ trong chế độ này cũng xếp theo số khay xấu, rồi đến điểm.
  - **Kiểm tra:** trên 12 lượt không trợ đã ghi, so với cách thử hết mọi bàn kết thúc có thể có, chế độ chọn đúng bàn ít khay xấu nhất ở **12/12** lượt. Chọn tên chế độ cũ (`tdung`) giờ sẽ chạy An toàn nhất.
- **Ưu tiên điểm** chọn cách đặt nhiều điểm nhất, không xét vùng thoáng.
- **Ưu tiên thoáng** chọn bàn dễ được thả tiếp: sau khi giữ chuỗi và đủ vùng, ưu tiên nhiều khối 3×3 trống không chồng nhau, ít hàng/cột chỉ thiếu 1–2 ô còn sót, rồi nhiều chỗ 3×3 và thanh 5, cuối cùng mới đến điểm. Theo log, bàn sau trợ có từ 2 khối 3×3 rời được thả từ 2 lượt trở lên 69% số lần, so với 34% khi không có.
- **Gọn ra rìa (thử)** (V12.36, chế độ thử nghiệm): vẫn bắt buộc ăn đường và giữ đủ 3 vùng nếu có thể, sau đó đổi điểm lấy độ sát rìa với giá 25 điểm cho mỗi bước khoảng cách tới rìa (dồn một khối 4 ô vào sát thêm 1 bước = 100 điểm), chấp nhận khối không liền nhau; rồi ưu tiên còn ô 3×3 trống ở giữa. Nhờ vậy không bao giờ bỏ cả một đường (300 điểm) chỉ để sát rìa thêm 1 ô (V12.36). Kết quả vẫn hiện số khay có thể cắt chuỗi/kẹt/không đặt nổi để so với Mặc định khi chơi thật.
- **Đặt gọn thành khối liền:** khi các phương án đồng hạng theo chế độ đang chọn, cả ba chế độ ưu tiên bàn có ít cụm gạch rời hơn (gạch chung cạnh thuộc cùng một cụm), rồi ít cạnh tiếp giáp giữa gạch và ô trống hơn, rồi ít ô trống bị kẹt trong hốc 1–3 ô hơn. Sau đó mới xét phép thử các bộ đã ghi (Qua X/147).
- **Bom** và **Nhét** duyệt các vị trí và thứ tự dùng trợ hợp lệ. Bộ giải tự xét **Xóa** khi phương án thường không ăn đường hoặc không đặt hết ba khối. Bạn cũng có thể chủ động chọn Trợ Xóa và chỉ định khối. Khi không ăn được đường hoặc thiếu vùng, bộ giải xét đặt hai khối rồi xóa cuối nếu khối cuối vẫn đặt vừa. Nếu không thể xóa cuối và vẫn đặt được hai khối sau khi xóa trước, bộ giải có thể đưa ra cách xóa trước để tránh kẹt. Khi thiếu vùng và không ăn đường, bộ giải ưu tiên giữ cả chỗ ngang lẫn chỗ dọc, rồi xét độ thoáng.
- Chỉ số **Qua X/147** đo khả năng đặt hết các bộ đã ghi trên bàn cuối. Mở **Chi tiết điểm và chỉ số bàn** bên dưới các bước giải để xem kết quả.

## Phân tích trợ

Tích các loại trợ bạn còn dùng được (Nhét, Bom, Xóa), rồi bấm **🧭 Phân tích trợ**. Bộ giải thử bàn hiện tại với không trợ và với từng loại trợ, hiện mỗi lựa chọn thành một thẻ gồm điểm, hình nhỏ của bàn sau khi đặt (ô xanh nhạt là một chỗ còn đặt được khối 3×3), số vùng giữ được và số chỗ 3×3, rồi đánh dấu **★ Đề xuất** kèm lý do. Bấm **Xem cách đi** ở một dòng để xem lời giải đầy đủ của lựa chọn đó.

**Xếp theo rủi ro (V12.46):** bàn sau được xếp chủ yếu theo % tính theo tần suất ra khối, cộng thêm % số khay / tổng khay với hệ số 0,1. Kiểm tra trên khay thật: % theo tần suất phân biệt bàn xấu/tốt tốt hơn % số khay (AUC 0,898 so với 0,851 trên 36 lượt của tool khác; 0,845 so với 0,843 trên 212 lượt log). Cộng phần số khay với hệ số tới 0,5 không làm kết quả kém đi, nhưng từ 0,25 trở lên thì lệch 1 lượt so với tool khác (24/40 thay vì 25/40), nên chọn 0,1. Với hệ số này, phần số khay chủ yếu giúp phân định khi hai bàn gần ngang nhau; trên 40 lượt đã ghi, không lượt nào đổi nước đi. Thẻ Phân tích trợ hiện % theo tần suất ngay dưới số điểm (4 số màu, theo thứ tự tốt · kẹt · cắt chuỗi · không đặt nổi); khung "Khay lượt sau" vẫn là số khay / tổng khay.

**Phân tích trợ (V12.45):** thẻ của mọi chế độ (Mặc định, Ưu tiên điểm, Ưu tiên thoáng, Gọn ra rìa, An toàn nhất) đều hiện thêm "3×3 rời nhau" (số ô 3×3 trống không chồng nhau · số hàng/cột sót) và "Sát rìa" (tổng khoảng cách tới rìa · giữa còn trống hay không · số cụm khối). Chỉ thêm thông số để xem, cách chọn trợ của từng chế độ không đổi.

**Cách tính % khay (V12.44):** các % tốt / kẹt / cắt chuỗi / không đặt nổi giờ là **số khay / tổng khay** (mỗi bộ 3 khối tính 1, trên 20.825 bộ), khớp với cột số khay. Trước đây % được tính theo tần suất ra khối (bộ có vuông 3×3 nặng gấp hàng nghìn bộ khối hiếm), nên có lúc bên ít khay hơn lại có % cao hơn. Việc chọn bàn và chọn trợ vẫn xếp theo rủi ro tính theo tần suất khối như cũ; chỉ phần hiển thị đổi.

**Chọn giữa Nhét và Bom (V12.42):** ở chế độ Mặc định, các lựa chọn Nhét/Bom kém lựa chọn nhiều điểm nhất không quá 100 điểm được xếp theo rủi ro bàn sau (cắt chuỗi + không đặt nổi + 4 × kẹt), giống cách bộ giải chọn bàn. Lý do hiện thêm % khay lượt sau của hai lựa chọn. Ví dụ bàn 25935: trước gợi ý Nhét 911 điểm (khay lượt sau tốt 26%, không đặt nổi 33%); giờ gợi ý Bom 910 điểm (tốt 61%, không đặt nổi 14%).

**Tốc độ (V12.40):** bốn lựa chọn (Không trợ, Nhét, Bom, Xóa) được giải cùng lúc trên các luồng riêng nên tổng thời gian chỉ bằng lựa chọn chậm nhất (thường là Bom). Số khay kẹt chỉ được đếm cho bàn đề xuất của mỗi lựa chọn, không đếm cho 12 phương án thay thế; kết quả rủi ro của cùng một bàn được dùng lại. Bàn 20033: khoảng 25 giây (V12.39, Node) xuống khoảng 7 giây trên trình duyệt.

**Ưu tiên Xóa (V12.37):** luật game: **đặt 2 khối rồi xóa khối cuối thì không bị tính là mất chuỗi**, kể cả khi không ăn đường. Vì vậy cách Xóa này được tính là giữ chuỗi như ăn đường. Các luật sau áp dụng cho Mặc định, Ưu tiên thoáng và Gọn ra rìa, xét trước luật của chế độ, và chỉ khi không trợ sẽ mất chuỗi:
1. Xóa giữ chuỗi (ăn đường hoặc xóa khối cuối) và giữ đủ 3 vùng trống → chọn Xóa, kể cả khi Nhét/Bom được nhiều điểm hơn; để dành Nhét/Bom cho bàn sau.
2. Nhét/Bom chỉ được ít điểm (< 600, dưới 3 đường) hoặc để bàn thiếu vùng, còn Xóa giữ chuỗi, giữ số vùng không kém và để lại nhiều hàng/cột gần đầy hơn (ít nhất 2) → chọn Xóa, tạo sẵn bàn để lượt sau Nhét/Bom ăn nhiều đường.
3. Không cách nào giữ được chuỗi mà Xóa giữ đủ 3 vùng → chọn Xóa (cả ở Ưu tiên điểm).

Khi bộ giải tự dùng Xóa, cách giữ chuỗi và đủ 3 vùng đứng trên cách ăn đường mà thiếu vùng; trong các cách đủ 3 vùng, chọn bàn ít khay có thể cắt chuỗi/không đặt nổi nhất. Ở Ưu tiên điểm, cách Xóa có ăn đường vẫn đứng đầu. Lưu ý: bàn sau Xóa thường có nhiều hàng gần đầy nên nếu không có trợ thì lượt sau dễ bị cắt chuỗi hơn (log: rủi ro trung bình ~46% so với ~13% sau Nhét/Bom).

**Theo chế độ ưu tiên giải (V12.36):** mỗi lựa chọn trợ được giải theo chế độ đang chọn, và phần "Nên chọn" cũng theo chế độ đó. Mọi chế độ đều ưu tiên lựa chọn giữ được chuỗi; khi hai lựa chọn ngang nhau, chọn trợ rẻ hơn (không trợ → Xóa → Bom → Nhét).
- **Ưu tiên điểm:** chọn lựa chọn nhiều điểm nhất, kể cả khi không trợ cũng giữ được chuỗi.
- **Ưu tiên thoáng:** nếu không trợ đã giữ chuỗi và đủ 3 vùng thì không dùng trợ; nếu không, chọn bàn sau thoáng nhất (đủ vùng, nhiều ô 3×3 rời nhau, ít hàng sót).
- **Gọn ra rìa:** như trên, nhưng chọn bàn dồn khối sát rìa nhất (25 điểm cho mỗi bước gần rìa hơn).
- **Mặc định:** theo thứ tự dưới đây.

Đề xuất ở chế độ Mặc định theo thứ tự:
1. Không trợ mà vẫn ăn được đường thì không dùng trợ. Nếu bàn sẽ thiếu vùng, để dành trợ cho lượt bị kẹt.
2. Bàn có từ 5 hàng/cột chỉ thiếu 1–2 ô thì dùng Nhét hoặc Bom, vì lúc này trợ ăn được nhiều đường nhất.
3. Xóa vẫn ăn được đường và giữ đủ 3 vùng thì dùng Xóa, để dành Nhét/Bom.
4. Còn lại chọn Nhét hoặc Bom ăn được đường, ưu tiên bàn sau đủ vùng và thoáng (theo log, bàn đủ 3 vùng thì lượt sau ăn được không cần trợ khoảng 3/4 số lần, bàn thiếu vùng chỉ khoảng 2%), rồi đến điểm.
5. Không cách nào giữ được chuỗi thì dùng Xóa để giữ bàn thoáng và để dành Nhét/Bom.

## Giải liên tiếp

Bấm **Dùng bàn cuối cho lượt tiếp theo** để dùng bàn của phương án đang xem và điền một khay có thể ra theo cách game chia khối. Điểm và số trợ còn lại được cập nhật theo nước vừa đi. Bạn có thể giải ngay hoặc sửa khối theo game. Mỗi lần dán hoặc chọn ảnh mới, hoặc dùng bàn cuối, ứng dụng lưu lượt hiện tại. Bấm **Quay lại lượt trước** để lùi một lượt và **Quay lại bàn hiện tại** để đi tới một lượt đã lưu. Nếu tạo lượt mới từ một bàn cũ, lịch sử tiếp tục từ bàn đó.

## Chạy và triển khai

Mở `index.html` trực tiếp hoặc chạy `python -m http.server 8000` ở thư mục dự án. Dùng địa chỉ HTTP cục bộ để chạy bộ giải qua Web Worker.

GitHub Pages phục vụ thư mục gốc của nhánh `main`. Giữ `index.html`, `solver-engine.js`, `solver-worker.js`, `sw.js`, `site.webmanifest`, hai icon PNG và `.nojekyll` cùng thư mục.

Chạy kiểm thử với `node tests/test-solver.js` và `node tests/test-scan.js`.
