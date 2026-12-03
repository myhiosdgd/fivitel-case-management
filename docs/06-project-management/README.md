# 6. Project Management Information

> Nguồn: Báo cáo tổng CAP 2_NHÓM20 (bản 03/12/2026). Khung theo Data Repository – Kendall & Kendall, *Systems Analysis and Design* 10e, Ch.8.


Dự án chạy 12 tuần (07/09–29/11/2026), chia 7 giai đoạn, nhóm 3 thành viên cùng đại diện khách sạn, tổng 376 giờ (báo cáo 4.3, 4.6.1).

**6.1 Nhóm dự án**

| Thành viên | Vai trò | Effort |
|---|---|---|
| Ngô Thị Dung | Project Manager; Business Analyst | 40 giờ; 56 giờ |
| Phan Trần Tú Sương | System/Data Analyst; Backend Developer | 40 giờ; 96 giờ |
| Lê Thị Trà My | Frontend Developer; QA/Tester | 72 giờ; 48 giờ |
| Đại diện khách sạn FIVITEL (2–3 người) | Xác nhận yêu cầu, kiểm thử người dùng | 24 giờ |

**6.2 Giai đoạn (báo cáo 4.3.2)**

| Giai đoạn | Thời gian |
|---|---|
| 1. Tìm hiểu và xác định vấn đề | 07/09–13/09/2026 |
| 2. Phân tích yêu cầu và thiết kế hệ thống | 14/09–27/09/2026 |
| 3. Xây dựng chức năng cốt lõi | 28/09–18/10/2026 |
| 4. Xây dựng chức năng nâng cao | 19/10–01/11/2026 |
| 5. Kiểm tra bảo mật và hiệu suất | 02/11–08/11/2026 |
| 6. Kiểm thử và sửa lỗi | 09/11–22/11/2026 |
| 7. Triển khai và kết thúc dự án | 23/11–29/11/2026 |

**6.3 Sprint 3 – mục tiêu và công việc**

Sprint Goal: chốt thiết kế hệ thống và dữ liệu (WBS 1.4), dựng repository, database và môi trường phát triển để Sprint 4 xây MVP.

| WBS | Công việc | Người phụ trách | Đầu ra trong repository |
|---|---|---|---|
| 1.4.1 | Thiết kế kiến trúc hệ thống | Tú Sương | Mục 7.3 |
| 1.4.2 | Mô hình dữ liệu và ERD | Tú Sương | Mục 4 |
| 1.4.3 | Data Dictionary | Tú Sương | Mục 1 |
| 1.4.4 | Phân quyền người dùng | Tú Sương | Mục 3.1, bảng ROLE và USER_ACCOUNT |
| 1.4.5 | Liên kết phòng – khách – Case – xử lý – đánh giá | Tú Sương, Ngô Dung | Mục 4.2 |
| 1.4.6 | Công nghệ và môi trường hệ thống | Tú Sương | Mục 7 |
| 1.1.5 | Quản lý phiên bản và hồ sơ | Ngô Dung | Mục 7.1, 7.4 |
| – | Rà soát repository theo ERD Checklist và DFD–ERD Matrix | Trà My | Mục 4.3, 8 |

Definition of Done: ERD, Relational Schema, Data Dictionary cùng tên và kiểu trường; DFD–ERD Matrix không còn dòng chưa xử lý; repository có README, database, skeleton mã nguồn; Web App test chạy được với dữ liệu mẫu.

**6.4 Rủi ro chính (báo cáo 1.7)**

| Mã | Rủi ro | Xác suất / Tác động | Ứng phó | Phụ trách |
|---|---|---|---|---|
| RSK-01 | Nhân viên không dùng hoặc cập nhật không đầy đủ | M / H | Đào tạo, thí điểm 1 bộ phận | Trưởng nhóm nghiệp vụ |
| RSK-02 | Thông tin yêu cầu không đầy đủ, không thống nhất | M / H | Trường bắt buộc, hướng dẫn phân loại | Trưởng nhóm nghiệp vụ |
| RSK-03 | Tích hợp PMS bị hạn chế | M / H | MVP hoạt động độc lập | Trưởng nhóm kỹ thuật |
| RSK-04 | Phát sinh yêu cầu ngoài MVP | H / M | Phạm vi cơ sở, kiểm soát thay đổi | Quản lý dự án |
| RSK-05 | Review, phê duyệt chậm | M / M | Mốc review cố định | Quản lý dự án |
| RSK-06 | Chi phí vượt ước tính | M / M | Ưu tiên chức năng cốt lõi | Quản lý dự án |
| RSK-07 | Sự cố hệ thống, mất kết nối | L / H | Ghi tạm, cập nhật lại | Trưởng nhóm kỹ thuật |
| RSK-08 | Dữ liệu khách bị truy cập sai mục đích | L / H | Phân quyền, kiểm soát tài khoản | Trưởng nhóm kỹ thuật |
| RSK-09 | Case chậm phân công/tiếp nhận khi không có người trực | M / H | Email nhắc sau 15 phút | Quản lý dự án |
