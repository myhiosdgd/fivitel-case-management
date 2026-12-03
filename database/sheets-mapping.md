# Ánh xạ bảng ERD ↔ sheet Google Sheets

> Báo cáo 4.6.3 ghi "mỗi bảng trong ERD là một sheet", nhưng file dữ liệu demo hiện có 7 sheet, một sheet gộp nhiều bảng.
> `schema.sql` là thiết kế chuẩn hóa 17 bảng (báo cáo 3.4.2); prototype Apps Script đọc/ghi 7 sheet dưới đây (tên sheet khai báo trong `src/Config.gs`, `APP_CONFIG.SHEETS`).

| Sheet | Bảng ERD tương ứng | Ghi chú | File mẫu |
|---|---|---|---|
| Cases | CASE_RECORD, GUEST, CUSTOMER_FEEDBACK | Mỗi dòng là một Case; thông tin khách (GUEST) và đánh giá (CUSTOMER_FEEDBACK) nằm cùng dòng | `seed/Cases.csv` |
| Accounts | USER_ACCOUNT, ROLE | Vai trò lưu dạng chữ (Manager/Receptionist/Staff); mật khẩu lưu dạng băm SHA-256 + salt | `seed/Accounts.csv` |
| NhanVien | EMPLOYEE, DEPARTMENT, SKILL, EMPLOYEE_SKILL | Bộ phận và kỹ năng lưu dạng chữ trong cột | `seed/NhanVien.csv` |
| LichCa | EMPLOYEE_SHIFT | Mỗi dòng là ca của một nhân viên trong một ngày | `seed/LichCa.csv` |
| Config_SLA | CASE_TYPE, CASE_CATEGORY, SLA_POLICY, CATEGORY_SKILL | Mỗi dòng là một cặp Loại Case + Nhóm vấn đề kèm số giờ SLA và kỹ năng yêu cầu | `seed/Config_SLA.csv` |
| Config_PhanCong | ASSIGNMENT_WEIGHT | 5 tiêu chí T/R/K/H/V, tổng trọng số 100 | `seed/Config_PhanCong.csv` |
| Case_History | CASE_HISTORY | Chỉ thêm dòng, không sửa/xóa (NFR-04) | `seed/Case_History.csv` |

**CASE_STATUS** không có sheet riêng: 7 trạng thái khai báo trong `src/Config.gs` (`APP_CONFIG.CASE_STATUS`) và nạp sẵn trong `schema.sql`.

## Cột của từng sheet

### Cases (33 cột, 51 dòng mẫu)

`Mã Case`, `Phòng`, `Khách`, `Số điện thoại`, `Người tạo`, `Email`, `Loại Case`, `Nhóm vấn đề`, `Trạng thái`, `Bộ phận phụ trách`, `Người phụ trách`, `Tạo lúc`, `Hạn SLA`, `Hoàn tất lúc`, `Đánh giá`, `Góp ý`, `Mô tả`, `Kết quả xử lý`, `Bắt đầu SLA`, `Mức độ ưu tiên`, `Phân công lúc`, `Điểm phân công`, `Lý do chọn khác`, `Đóng lúc`, `Kết quả xác nhận`, `Ghi chú đóng`, `Không hài lòng`, `Số lần xử lý lại`, `Số lần mở lại`, `Case liên quan`, `Nhân viên bị phàn nàn`, `Kênh tiếp nhận`, `Kết quả SLA lần đầu`

### Accounts (9 cột, 36 dòng mẫu)

`Tên đăng nhập`, `Mật khẩu (đã mã hóa)`, `Vai trò`, `Mã nhân viên`, `Họ tên`, `Gmail`, `Trạng thái tài khoản`, `Số lần đăng nhập sai`, `Khóa đến`

### NhanVien (13 cột, 32 dòng mẫu)

`Mã nhân viên`, `Họ tên`, `Gmail`, `Bộ phận`, `Ca làm`, `Sẵn sàng`, `Kinh nghiệm (năm)`, `Kỹ năng`, `Ghi chú`, `Cấp độ`, `Trạng thái`, `Tải tối đa (Case)`, `Khu vực`

### LichCa (6 cột, 434 dòng mẫu)

`Ngày`, `Mã nhân viên`, `Họ tên`, `Bộ phận`, `Ca`, `Ghi chú`

### Config_SLA (8 cột, 17 dòng mẫu)

`Loại Case`, `Nhóm vấn đề`, `Mức độ ưu tiên`, `SLA (giờ)`, `Bộ phận phụ trách`, `Trạng thái áp dụng`, `Ghi chú`, `Kỹ năng yêu cầu`

### Config_PhanCong (6 cột, 5 dòng mẫu)

`Mã tiêu chí`, `Tiêu chí`, `Trọng số`, `Cách tính`, `Cập nhật bởi`, `Cập nhật lúc`

### Case_History (7 cột, 163 dòng mẫu)

`History_ID`, `Case_ID`, `Status_Code`, `Action_Type`, `Actor`, `Action_At`, `Action_Detail`

## Dữ liệu mẫu đã được làm sạch

- Email thật thay bằng `userNN@example.com`; số điện thoại thay bằng `09000000NN`.
- Cột mật khẩu trong `Accounts.csv` không chứa hash thật. Sau khi nhập dữ liệu, đặt mật khẩu thử bằng hàm `setupTestAccountPassword` trong `src/AuthService.gs`.
- Salt băm mật khẩu nằm ở Script Properties (`FIVITEL_PASSWORD_SALT`), không có trong repository.
