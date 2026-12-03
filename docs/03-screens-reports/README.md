# 3. Screen & Report Design

> Nguồn: Báo cáo tổng CAP 2_NHÓM20 (bản 03/12/2026). Khung theo Data Repository – Kendall & Kendall, *Systems Analysis and Design* 10e, Ch.8.


Prototype có 19 màn hình cho 4 vai trò, 7 loại email và 1 dashboard (báo cáo 5.2, 5.3). Mã SCR, NTF, RPT là mã mới đặt trong repository để truy vết; tên màn hình giữ như báo cáo.

**3.1 Màn hình**

| Mã | Màn hình | Vai trò | Yêu cầu | Mục báo cáo |
|---|---|---|---|---|
| SCR-01 | Gửi yêu cầu và khiếu nại (QR/Web) | Khách hàng | FR-01, NFR-01 | 5.2.1 |
| SCR-02 | Tra cứu Case | Khách hàng | FR-11 | 5.2.2 |
| SCR-03 | Theo dõi Case | Khách hàng | FR-11 | 5.2.3 |
| SCR-04 | Hủy Case | Khách hàng | FR-17 | 5.2.4 |
| SCR-05 | Đánh giá sau xử lý | Khách hàng | FR-11 | 5.2.5 |
| SCR-06 | Đăng nhập | Lễ tân, Nhân viên, Quản lý | NFR-03 | 5.3.1 |
| SCR-07 | Tổng quan Lễ tân (chỉ xem) | Lễ tân | FR-07 | 5.3.2.1 |
| SCR-08 | Phân loại Case Khác | Lễ tân | FR-03 | 5.3.2.2 |
| SCR-09 | Hủy Case | Lễ tân | FR-17 | 5.3.2.3 |
| SCR-10 | Xác nhận hoàn tất | Lễ tân | FR-14 | 5.3.2.4 |
| SCR-11 | Mở lại / Tạo Case liên kết | Lễ tân | FR-16, FR-18 | 5.3.2.5 |
| SCR-12 | Tạo yêu cầu thay khách | Lễ tân | FR-02 | 5.3.2.6 |
| SCR-13 | Tổng quan Quản lý (dashboard) | Quản lý | FR-12 | 5.3.3.1 |
| SCR-14 | Giám sát SLA | Quản lý | FR-08, FR-09 | 5.3.3.2 |
| SCR-15 | Giám sát nhân viên | Quản lý | FR-12 | 5.3.3.3 |
| SCR-16 | Phân công | Quản lý | FR-04, FR-05 | 5.3.3.4 |
| SCR-17 | Cấu hình SLA & Phân công | Quản lý | FR-15, FR-19 | 5.3.3.5 |
| SCR-18 | Quản lý tài khoản | Quản lý | UC-01, NFR-03 | 5.3.3.6 |
| SCR-19 | Case của tôi (tiếp nhận, cập nhật, gửi kết quả) | Nhân viên | FR-06, FR-07 | 5.3.4 |

**3.2 Thông báo email (FR-13, FR-09)**

| Mã | Sự kiện | Người nhận |
|---|---|---|
| NTF-01 | Tạo Case (kèm mã Case) | Khách hàng |
| NTF-02 | Có Case loại "Khác" cần phân loại | Lễ tân |
| NTF-03 | Được phân công Case | Nhân viên |
| NTF-04 | Nhân viên tiếp nhận | Khách hàng |
| NTF-05 | Nhân viên gửi kết quả (kèm link đánh giá) | Khách hàng |
| NTF-06 | Hoàn tất Case | Khách hàng |
| NTF-07 | Nhắc việc và cảnh báo SLA (mục 2.4) | Quản lý, Nhân viên |

Email gửi trong vòng 1 phút sau sự kiện; email nhắc việc có mã Case, phòng, loại, tình trạng.

**3.3 Báo cáo (FR-12)**

| Mã | Báo cáo | Chỉ số |
|---|---|---|
| RPT-01 | Dashboard Quản lý | Số Case theo trạng thái, loại, bộ phận; số Case sắp hạn và quá hạn; tỷ lệ hoàn tất đúng hạn (không tính Case Đã hủy); CSAT; hiệu suất từng nhân viên |
| RPT-02 | Báo cáo tổng hợp (DF23) | Report_Period, Total_Cases, Cases_By_Category, Cases_By_Status, SLA_Compliance_Rate, Overdue_Case_Count |
