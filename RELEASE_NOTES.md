## FIVITEL Case Management – v1.0-rc1 (Release Candidate)

Bản ứng viên phát hành của MVP, dùng cho nghiệm thu học phần CAP2 – Nhóm 20.
Mã trong `src/` khớp với bản Apps Script đang chạy Web App thử nghiệm (đồng bộ bằng `clasp pull` ngày 04/12/2026; mật khẩu và email thử đã thay bằng giá trị giữ chỗ).

### Chức năng
- Khách tạo Case qua QR/Web; Lễ tân tạo Case thay khách
- Tự động phân loại theo Config_SLA; Lễ tân phân loại Case "Khác"
- Đề xuất phân công 3 lớp (ràng buộc cứng, điểm 0–100, hàng đợi ưu tiên); Quản lý xác nhận
- Nhân viên tiếp nhận, xử lý, gửi kết quả; SLA tính từ lúc tiếp nhận
- Cảnh báo SLA 80% / quá hạn, nhắc việc sau 15 phút qua Gmail
- Lễ tân xác nhận kết quả A/B/C/không liên hệ được; mở lại Case trong 24 giờ (tối đa 2 lần), Case liên kết
- Khách tra cứu, hủy, đánh giá 1–5 sao
- Dashboard, Giám sát SLA, cấu hình SLA và trọng số, quản lý tài khoản (khóa sau 5 lần sai)

### Thay đổi so với tag sprint-3
- BUG-05: Quản lý giao Case cho nhân viên khác bộ phận được khi có lý do; lịch sử ghi "Khác bộ phận"
- BUG-06: email nhắc tiếp nhận sau 15 phút đồng gửi Quản lý; nhân viên chưa có Gmail thì gửi thẳng Quản lý

### Kiểm thử
- 32/32 Test Case Pass, 10/10 tình huống dữ liệu Pass, 6/6 lỗi đã sửa (`tests/test-cases.md`)
- UAT nội bộ: 9 ACCEPT, 1 ACCEPT WITH ISSUE

### Hạn chế đã biết
- NFR-02: trang Quản lý tải 4–8 giây (mục tiêu ≤ 3 giây)
- Chưa UAT với nhân viên khách sạn
- FR-10 chuyển cấp tự động chưa có (ngoài MVP)

### Cài đặt
Xem `README.md` (Google Sheets + Apps Script, Script Property `FIVITEL_PASSWORD_SALT`, deploy Web App).
