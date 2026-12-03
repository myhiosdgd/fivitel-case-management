# 1. Data Maintenance Information

> Nguồn: Báo cáo tổng CAP 2_NHÓM20 (bản 03/12/2026). Khung theo Data Repository – Kendall & Kendall, *Systems Analysis and Design* 10e, Ch.8.


Hệ thống duy trì 5 kho dữ liệu, 23 luồng dữ liệu và 101 phần tử dữ liệu (DE01–DE101). Định nghĩa đầy đủ nằm ở báo cáo tổng mục 3.5; repository chỉ giữ bảng tra cứu.

**1.1 Data Store**

| Mã | Data Store | Bảng vật lý (3.4.2) | Ghi bởi | Đọc bởi | Data Element |
|---|---|---|---|---|---|
| D1 | Dữ liệu Case | CASE_RECORD, GUEST | P1, P3, P4, P5 | P2, P4, P5, P6 | DE01–DE26 |
| D2 | Hồ sơ nhân viên | DEPARTMENT, EMPLOYEE, EMPLOYEE_SHIFT, SKILL, EMPLOYEE_SKILL | Quản trị hồ sơ (ngoài DFD) | P2 | DE27–DE59 |
| D3 | Cấu hình nghiệp vụ | CASE_TYPE, CASE_CATEGORY, SLA_POLICY, CASE_STATUS, CATEGORY_SKILL, ASSIGNMENT_WEIGHT | Quản lý (FR-15, FR-19) | P2, P4 | DE60–DE85 |
| D4 | Lịch sử xử lý | CASE_HISTORY | P1, P3, P4, P5 | P6 | DE86–DE96 |
| D5 | Đánh giá của khách hàng | CUSTOMER_FEEDBACK | P5 (5.4) | P6 | DE97–DE101 |

ROLE và USER_ACCOUNT phục vụ đăng nhập và phân quyền (UC-01, NFR-03), không thuộc kho nào trong DFD.

**1.2 Data Flow**

| Mã | Data Flow | Nguồn → Đích |
|---|---|---|
| DF01 | Yêu cầu/khiếu nại mới | Khách hàng → 1.1 |
| DF02 | Thông tin yêu cầu/khiếu nại | 1.1 → 1.2 |
| DF03 | Thông tin yêu cầu đã chuẩn hóa | 1.2 → 1.3 |
| DF04 | Thông tin Case đã ghi nhận | 1.3 → 1.4 |
| DF05 | Thông tin Case và phân loại đề xuất | 1.4 → Lễ tân |
| DF06 | Kết quả đề xuất phân loại | Lễ tân → 2.1 |
| DF07 | Kết quả xác nhận phân loại | 2.1 → 2.2 |
| DF08 | Kết quả đánh giá | 2.2 → 2.3 |
| DF09 | Thông tin Case và phân công đề xuất | 2.3 → Quản lý |
| DF10 | Kết quả đánh giá phân công | Quản lý → P3 |
| DF11 | Kết quả xác nhận phân công | P3 → Bộ phận liên quan |
| DF12 | Thông tin tiến độ và trạng thái xử lý Case | Bộ phận liên quan → 4.1 |
| DF13 | Thông tin xử lý đã tiếp nhận | 4.1 → 4.2 |
| DF14 | Thông tin Case và tiến độ cập nhật | 4.2 → 4.3 |
| DF15 | Kết quả đối chiếu SLA | 4.3 → 4.4 |
| DF16 | Thông tin về tình trạng xử lý Case | 4.4 → 4.5 |
| DF17 | Thông tin Case đủ điều kiện hoàn tất | 4.5 → 5.1 |
| DF18 | Thông tin Case đã hoàn tất | 5.1 → 5.2 |
| DF19 | Kết quả xử lý Case | 5.2 → Khách hàng |
| DF20 | Thông tin phản hồi của khách hàng | Khách hàng → 5.3 |
| DF21 | Dữ liệu đánh giá đã tiếp nhận | 5.3 → 5.4 |
| DF22 | Dữ liệu Case hoàn tất và phản hồi khách hàng | 5.4 → P6 |
| DF23 | Báo cáo tổng hợp | P6 → Quản lý |

**1.3 Data Element chính**

| Phần tử | Bảng | Quy tắc |
|---|---|---|
| Case_ID | CASE_RECORD | Duy nhất; cấp tự động khi tạo Case |
| Status_Code | CASE_RECORD → CASE_STATUS | Chỉ 7 mã hợp lệ (mục 2.1); Case loại "Khác" bắt đầu ở NEW, còn lại PENDING_ASSIGNMENT |
| SLA_Start_At, SLA_Due_At | CASE_RECORD | Ghi khi nhân viên tiếp nhận; SLA_Due_At = SLA_Start_At + Resolution_Target_Min |
| First_SLA_Result | CASE_RECORD | Chốt đúng hạn/trễ hạn khi nhân viên gửi kết quả lần đầu |
| Completed_At, Closed_At | CASE_RECORD | Closed_At là mốc tính 24 giờ mở lại (BRULE-09) |
| Reopen_Count, Related_Case_ID | CASE_RECORD | Mở lại tối đa 2 lần; sau đó tạo Case liên kết |
| Actor_Type, Actor_Account_ID | CASE_HISTORY | Mọi sự kiện ghi người thực hiện và thời điểm; không sửa, xóa (NFR-04) |
| Rating, Submitted_At | CUSTOMER_FEEDBACK | 1–5 sao; mỗi Case tối đa một đánh giá |
| Weight | ASSIGNMENT_WEIGHT | T=30, R=25, K=20, H=15, V=10; tổng bằng 100 |
