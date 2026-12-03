# 4. Data Relationships

> Nguồn: Báo cáo tổng CAP 2_NHÓM20 (bản 03/12/2026). Khung theo Data Repository – Kendall & Kendall, *Systems Analysis and Design* 10e, Ch.8.


Mô hình dữ liệu gồm 17 bảng (báo cáo 3.4.2). Hai quan hệ nhiều–nhiều đã tách qua bảng liên kết EMPLOYEE_SKILL và CATEGORY_SKILL. Hình ERD xem trong báo cáo 3.4.1.

**4.1 Bảng và khóa**

| Bảng | Khóa chính | Khóa ngoại | Data Store |
|---|---|---|---|
| DEPARTMENT | Department_ID | – | D2 |
| EMPLOYEE | Employee_ID | DEPARTMENT | D2 |
| EMPLOYEE_SHIFT | Shift_ID | EMPLOYEE | D2 |
| SKILL | Skill_Code | – | D2 |
| EMPLOYEE_SKILL | Employee_ID + Skill_Code | EMPLOYEE, SKILL | D2 |
| ROLE | Role_ID | – | Tài khoản |
| USER_ACCOUNT | Account_ID | EMPLOYEE, ROLE | Tài khoản |
| CASE_TYPE | Type_ID | – | D3 |
| CASE_CATEGORY | Category_ID | CASE_TYPE, DEPARTMENT | D3 |
| SLA_POLICY | Policy_ID | CASE_CATEGORY | D3 |
| CASE_STATUS | Status_Code | – | D3 |
| CATEGORY_SKILL | Category_ID + Skill_Code | CASE_CATEGORY, SKILL | D3 |
| ASSIGNMENT_WEIGHT | Criterion_Code | USER_ACCOUNT | D3 |
| GUEST | Guest_ID | – | D1 |
| CASE_RECORD | Case_ID | GUEST, CASE_CATEGORY, SLA_POLICY, CASE_STATUS, DEPARTMENT, EMPLOYEE, USER_ACCOUNT, CASE_RECORD (Related_Case_ID) | D1 |
| CASE_HISTORY | History_ID | CASE_RECORD, CASE_STATUS, EMPLOYEE, USER_ACCOUNT | D4 |
| CUSTOMER_FEEDBACK | Feedback_ID | CASE_RECORD | D5 |

**4.2 Quan hệ và cardinality**

| Quan hệ | Cardinality | Ý nghĩa nghiệp vụ |
|---|---|---|
| DEPARTMENT – EMPLOYEE | 1 : 0..N | Mỗi nhân viên thuộc một bộ phận |
| EMPLOYEE – EMPLOYEE_SHIFT | 1 : 0..N | Mỗi ca làm việc của một nhân viên |
| EMPLOYEE – SKILL (qua EMPLOYEE_SKILL) | M : N | Nhân viên có nhiều kỹ năng; kỹ năng thuộc nhiều nhân viên |
| CASE_CATEGORY – SKILL (qua CATEGORY_SKILL) | M : N | Nhóm vấn đề cần kỹ năng bắt buộc |
| ROLE – USER_ACCOUNT | 1 : 0..N | Mỗi tài khoản có một vai trò |
| EMPLOYEE – USER_ACCOUNT | 1 : 0..1 | Nhân viên đăng nhập bằng một tài khoản |
| CASE_TYPE – CASE_CATEGORY | 1 : 1..N | Loại Case gồm nhiều nhóm vấn đề |
| CASE_CATEGORY – SLA_POLICY | 1 : 0..N | Nhóm vấn đề có thời hạn xử lý |
| GUEST – CASE_RECORD | 1 : 0..N | Khách có thể tạo nhiều Case |
| CASE_STATUS – CASE_RECORD | 1 : 0..N | Mỗi Case có một trạng thái hiện tại |
| EMPLOYEE – CASE_RECORD | 1 : 0..N | Case từ "Đã phân công" trở đi có một nhân viên phụ trách (BRULE-01) |
| CASE_RECORD – CASE_RECORD | 0..1 : 0..N | Case liên kết trỏ về Case gốc (Related_Case_ID) |
| CASE_RECORD – CASE_HISTORY | 1 : 1..N | Mọi Case có ít nhất sự kiện tạo |
| CASE_RECORD – CUSTOMER_FEEDBACK | 1 : 0..1 | Mỗi Case tối đa một đánh giá |

**4.3 DFD–ERD Consistency Matrix (Template 3)**

| DFD Data Store | ERD Table | DFD Process | CRUD | Requirement | Status |
|---|---|---|---|---|---|
| D1 Dữ liệu Case | CASE_RECORD, GUEST | P1 Tiếp nhận và quản lý Case | C/U | FR-01, FR-02, FR-03, FR-17 | OK |
| D1 Dữ liệu Case | CASE_RECORD | P2 Đề xuất phân công | R | FR-05 | OK |
| D1 Dữ liệu Case | CASE_RECORD | P3 Xác nhận phân công | U | FR-04 | OK |
| D1 Dữ liệu Case | CASE_RECORD | P4 Theo dõi xử lý và SLA | R/U | FR-06, FR-08, FR-09 | OK |
| D1 Dữ liệu Case | CASE_RECORD | P5 Hoàn tất và phản hồi | R/U | FR-14, FR-16, FR-18 | OK |
| D1 Dữ liệu Case | CASE_RECORD | P6 Báo cáo và quản trị | R | FR-12 | OK |
| D2 Hồ sơ nhân viên | EMPLOYEE, EMPLOYEE_SHIFT, EMPLOYEE_SKILL, SKILL, DEPARTMENT | P2 Đề xuất phân công | R | FR-05, BRULE-11 | OK |
| D3 Cấu hình nghiệp vụ | CASE_CATEGORY, CATEGORY_SKILL, ASSIGNMENT_WEIGHT | P2 Đề xuất phân công | R | FR-05, FR-19 | OK |
| D3 Cấu hình nghiệp vụ | SLA_POLICY, CASE_STATUS | P4 Theo dõi xử lý và SLA | R | FR-08, FR-15 | OK |
| D4 Lịch sử xử lý | CASE_HISTORY | P1, P3, P4, P5 | C | FR-07, NFR-04 | OK |
| D4 Lịch sử xử lý | CASE_HISTORY | P6 Báo cáo và quản trị | R | FR-12 | OK |
| D5 Đánh giá của khách hàng | CUSTOMER_FEEDBACK | P5 (5.3, 5.4) | C | FR-11 | OK |
| D5 Đánh giá của khách hàng | CUSTOMER_FEEDBACK | P6 Báo cáo và quản trị | R | FR-12 | OK |
| (không có) | ROLE, USER_ACCOUNT | (ngoài DFD) | C/R/U | UC-01, NFR-03 | Missing in DFD |

Không process nào xóa (D) dữ liệu: Case hủy vẫn lưu, lịch sử không được xóa (BRULE-07, NFR-04). ROLE và USER_ACCOUNT chưa có Data Store trong DFD; nhóm cần chọn bổ sung D6 Tài khoản vào DFD hoặc ghi rõ là nằm ngoài phạm vi DFD.
