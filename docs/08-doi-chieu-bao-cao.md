# 8. Thay đổi so với bản cũ và chỗ báo cáo tự lệch


Bản cũ có 9 chỗ khác báo cáo tổng, đã sửa hết theo báo cáo. Ngoài ra còn 8 chỗ báo cáo tổng tự mâu thuẫn, cần nhóm sửa trong báo cáo.

**8.1 Đã sửa so với bản Repository cũ**

| # | Bản cũ | Bản mới (theo báo cáo) |
|---|---|---|
| 1 | ERD 9 bảng; D3 dùng BUSINESS_CONFIG | 17 bảng; D3 = CASE_TYPE, CASE_CATEGORY, SLA_POLICY, CASE_STATUS, CATEGORY_SKILL, ASSIGNMENT_WEIGHT |
| 2 | Bộ 10 trạng thái (PENDING_CONFIRMATION, ESCALATED, WAITING_INFO, RESOLVED, CLOSED…) | 7 trạng thái (mục 2.1) |
| 3 | 6 Use Case | 13 Use Case (UC-01 đến UC-13) |
| 4 | SLA tính từ lúc tạo Case (SLA_Due_At = Created_At + …) | SLA tính từ lúc nhân viên tiếp nhận (SLA_Start_At + Resolution_Target_Min) |
| 5 | Trọng số phân công chưa chốt; Availability_Status | 30/25/20/15/10, lưu ở ASSIGNMENT_WEIGHT; ràng buộc cứng theo ca làm |
| 6 | CASE_HISTORY: Actor_Type + Actor_Employee_ID | Actor_Type + Actor_Account_ID |
| 7 | USER_ACCOUNT(Username PK, Role) | USER_ACCOUNT(Account_ID) + bảng ROLE |
| 8 | Đóng Case: RESOLVED rồi CLOSED khi khách đánh giá | Chỉ Lễ tân đóng, đánh giá không bắt buộc (BRULE-06) |
| 9 | Sprint 3 ngày 19/10–30/10, 8 deliverable D1–D8, nhật ký 19 điểm ISS | 7 giai đoạn và 7 sản phẩm bàn giao theo báo cáo; các ISS cũ đã được báo cáo chốt nên bỏ |

**8.2 Chỗ báo cáo tổng tự lệch**

| # | Vị trí trong báo cáo | Vấn đề | Đề xuất |
|---|---|---|---|
| 1 | 3.4.2.9 CASE_STATUS | Mô tả Status_Code ghi IN_PROCESS; Is_SLA_Running và 3.5.2 ghi PROCESSING | Thống nhất PROCESSING; bỏ ngoặc kép quanh WAITING_CONFIRMATION |
| 2 | 3.5.1, dòng D2 | Còn Skill_Code, Shift_Start, Shift_End, Availability_Status (tên cũ) | Thay bằng trường của EMPLOYEE, EMPLOYEE_SHIFT, EMPLOYEE_SKILL |
| 3 | 3.5.1, dòng D3 | Còn Config_ID, Config_Type, Assignment_Criteria, Escalation_Threshold_Min (BUSINESS_CONFIG cũ) | Thay bằng trường của CASE_CATEGORY, SLA_POLICY, ASSIGNMENT_WEIGHT |
| 4 | Mục lục 3.4.2 | Còn NOTIFICATION, AUDIT_LOG; thiếu GUEST, ASSIGNMENT_WEIGHT | Cập nhật mục lục |
| 5 | 2.4.4 Included Features | 4 dòng đầu bị lặp lại ở cuối bảng | Xóa 4 dòng lặp |
| 6 | 4.6.3 | Ghi "mỗi bảng trong ERD là một sheet", thực tế 17 bảng gộp vào 7 sheet | Sửa theo bảng ánh xạ mục 7.4 |
| 7 | 3.2 DFD | ROLE, USER_ACCOUNT không thuộc Data Store nào; đánh số "3.2..4" và "3.5.2.2.." | Thêm D6 Tài khoản hoặc ghi chú ngoài phạm vi; sửa đánh số |

Chỗ thứ 8: mục 5.4.4 ghi Case Khiếu nại không liên hệ được khách "chỉ được đóng khi đã đủ 2 giờ", trong khi BRULE-06 (2.2.5) ghi 24 giờ. Nhóm đã chốt 24 giờ, nên sửa 5.4.4 theo BRULE-06.
