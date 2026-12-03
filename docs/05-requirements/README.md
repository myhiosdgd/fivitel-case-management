# 5. Project Requirements & Final Deliverables

> Nguồn: Báo cáo tổng CAP 2_NHÓM20 (bản 03/12/2026). Khung theo Data Repository – Kendall & Kendall, *Systems Analysis and Design* 10e, Ch.8.


Dự án có 6 BR, 19 FR, 4 NFR và 11 BRULE (báo cáo 2.2). 17 backlog item (B01–B17) ước tính 147 giờ, chưa kể B07 nằm ngoài MVP (báo cáo 2.5).

**5.1 Yêu cầu chức năng và truy vết**

| FR | Yêu cầu | Ưu tiên | UC | Backlog | Màn hình | Bảng chính |
|---|---|---|---|---|---|---|
| FR-01 | Khách tạo Case qua QR/Web | Must | UC-02 | B01 | SCR-01 | CASE_RECORD, GUEST |
| FR-02 | Lễ tân tạo Case thay khách | Must | UC-02 | B01 | SCR-12 | CASE_RECORD, GUEST |
| FR-03 | Tự phân loại; Lễ tân phân loại Case "Khác" | Must | UC-05 | B02 | SCR-08 | CASE_CATEGORY |
| FR-04 | Ghi bộ phận, nhân viên phụ trách | Must | UC-06 | B03 | SCR-16 | CASE_RECORD |
| FR-05 | Đề xuất nhân viên tối ưu, Quản lý xác nhận | Must | UC-06 | B03 | SCR-16 | EMPLOYEE, ASSIGNMENT_WEIGHT |
| FR-06 | Cập nhật trạng thái theo vai trò | Must | UC-04 | B04 | SCR-19 | CASE_RECORD |
| FR-07 | Ghi lịch sử xử lý | Must | UC-04, UC-09 | B04, B05 | SCR-07 | CASE_HISTORY |
| FR-08 | Thiết lập, hiển thị hạn SLA | Must | UC-10 | B06 | SCR-14 | SLA_POLICY, CASE_RECORD |
| FR-09 | Cảnh báo, nhắc việc qua email | Must | UC-10 | B06 | NTF-07 | CASE_RECORD |
| FR-10 | Chuyển cấp tự động | Could (ngoài MVP) | UC-10 | B07 | – | – |
| FR-11 | Khách tra cứu, hủy, đánh giá | Must | UC-07, UC-08 | B09 | SCR-02 đến SCR-05 | CASE_RECORD, CUSTOMER_FEEDBACK |
| FR-12 | Dashboard Quản lý | Must | UC-11 | B12 | SCR-13, SCR-15 | Tất cả (đọc) |
| FR-13 | Email theo sự kiện | Must | – | B08 | NTF-01 đến NTF-06 | CASE_RECORD |
| FR-14 | Điều kiện đóng Case | Must | UC-12 | B10 | SCR-10 | CASE_RECORD |
| FR-15 | Cấu hình SLA | Should | – | B14 | SCR-17 | SLA_POLICY |
| FR-16 | Mở lại Case trong 24 giờ | Should | UC-13 | B11 | SCR-11 | CASE_RECORD |
| FR-17 | Hủy Case chưa xử lý | Should | UC-03 | B17 | SCR-04, SCR-09 | CASE_RECORD |
| FR-18 | Tạo Case liên kết sau 24 giờ | Should | UC-13 | B11 | SCR-11 | CASE_RECORD |
| FR-19 | Chỉnh 5 trọng số phân công | Should | – | B14 | SCR-17 | ASSIGNMENT_WEIGHT |

**5.2 Yêu cầu nghiệp vụ và phi chức năng**

| Mã | Nội dung | Ưu tiên / Thước đo |
|---|---|---|
| BR-01 | Chuẩn hóa tiếp nhận và quản lý yêu cầu, khiếu nại | Must |
| BR-02 | Theo dõi trạng thái, người phụ trách, thời hạn, kết quả | Must |
| BR-03 | Phân công đúng bộ phận và nhân viên | Must |
| BR-04 | Kiểm soát thời gian, nhận diện Case quá hạn | Must |
| BR-05 | Tổng hợp dữ liệu, nhận diện vấn đề lặp lại | Should |
| BR-06 | Thông tin cho khách và thu đánh giá | Must |
| NFR-01 | Web tương thích di động | Chrome, Safari trên Android và iOS; không cài ứng dụng |
| NFR-02 | Hiệu năng | ≤ 3 giây cho 95% thao tác chính |
| NFR-03 | Phân quyền theo vai trò | 100% chức năng kiểm thử theo ma trận phân quyền |
| NFR-04 | Toàn vẹn lịch sử | Không có chức năng sửa/xóa lịch sử; truy xuất 12 tháng |

Nội dung 11 BRULE xem mục 2.3–2.5 và báo cáo 2.2.5.

**5.3 Sản phẩm bàn giao (báo cáo 1.3.4)**

| # | Sản phẩm | Bằng chứng trong báo cáo |
|---|---|---|
| 1 | Bộ tài liệu phân tích hiện trạng và yêu cầu nghiệp vụ | Phần 1, Phần 2 |
| 2 | Quy trình chuẩn hóa xử lý yêu cầu và khiếu nại | 2.4.2; 3.3.2 TO-BE |
| 3 | Bộ thiết kế hệ thống và mẫu thử giao diện | Phần 3; Phần 5 |
| 4 | Sản phẩm khả dụng tối thiểu (MVP) | Phần 5; Web App Apps Script |
| 5 | Tài liệu kiểm thử và kết quả UAT | 5.5 |
| 6 | Tài liệu hướng dẫn và đào tạo | 4.7 |
| 7 | Báo cáo thí điểm và đánh giá dự án | 4.8; 4.10 |
