# Source skeleton – FIVITEL Service Desk (Sprint 3)

Khung mã nguồn tối thiểu **chạy được** theo yêu cầu Module 6 ("repository có cấu trúc thư mục, README, database/schema và source/demo skeleton") và đầu ra Sprint 3 ("thiết lập repository, database và môi trường; skeleton").

Skeleton dựng đủ các lớp của kiến trúc, nối được từ giao diện tới database, và có sẵn chỗ cho từng backlog item. Chức năng nghiệp vụ chỉ là khung: gọi tới sẽ trả lỗi `Chức năng Bxx · FR-xx … chưa xây`. Sprint 4 thay các khung này bằng mã thật. Bản MVP đầy đủ nằm ở thư mục `src/`.

## 1. Kiến trúc (Template 4 – System Architecture)

```
┌──────────────────────────────────────────────┐
│ CLIENT / UI  (trình duyệt điện thoại, máy tính)│
│ page_home · page_track      → Khách hàng     │
│ page_login                  → Nhân sự        │
│ page_reception · page_staff · page_manager    │
└──────────────────────┬───────────────────────┘
                       │ google.script.run / doGet(?page=)
                       ▼
┌──────────────────────────────────────────────┐
│ APPLICATION / BACKEND  (Google Apps Script)   │
│ 90_Main          điều hướng trang, ping       │
│ 20_AuthService   đăng nhập, phân quyền        │
│ 30_CaseService   vòng đời Case, trạng thái    │
│ 40_Assignment    phân công 3 lớp              │
│ 50_SLAService    hạn SLA, nhắc việc           │
│ 70_ReportService dashboard, báo cáo           │
│ 10_Repository    truy cập dữ liệu (duy nhất)  │
└───────────┬───────────────────────┬──────────┘
            │ đọc/ghi               │ gửi email
            ▼                       ▼
┌────────────────────────┐ ┌──────────────────────────┐
│ DATABASE               │ │ EXTERNAL SERVICES        │
│ Google Sheets, 7 sheet │ │ Gmail (60_Notification)  │
│ ↔ 17 bảng ERD          │ │ Google Drive (sao lưu)   │
└────────────────────────┘ └──────────────────────────┘
```

### Bảng thành phần (Architecture Component Table)

| ID | Lớp | Thành phần | Trách nhiệm | Vào | Ra | Yêu cầu |
|---|---|---|---|---|---|---|
| A01 | Client/UI | Giao diện khách (`page_home`, `page_track`) | Gửi yêu cầu, tra cứu, hủy, đánh giá; không cần đăng nhập | Thao tác của khách, `room` từ QR | Request tới backend | FR-01, FR-11, FR-17, NFR-01 |
| A02 | Client/UI | Giao diện nhân sự (`page_login`, `page_reception`, `page_staff`, `page_manager`) | Màn hình theo vai trò SCR-06 đến SCR-19 | Thao tác, token phiên | Request tới backend | FR-02 đến FR-19 |
| A03 | Backend | Router (`90_Main.gs`) | Chọn trang theo `?page=`, truyền tham số, `ping()` | HTTP GET | HTML | NFR-01 |
| A04 | Backend | Auth Service (`20_AuthService.gs`) | Đăng nhập, băm mật khẩu SHA-256 + salt, kiểm tra vai trò, khóa tài khoản | Tài khoản, mật khẩu | Token, trang theo vai trò | NFR-03, UC-01, BRULE-04 |
| A05 | Backend | Case Service (`30_CaseService.gs`) | Tạo, phân loại, xử lý, đóng, hủy, mở lại, đánh giá; kiểm tra chuyển trạng thái | Dữ liệu Case | Case cập nhật, lịch sử | FR-01–03, 06, 07, 11, 14, 16–18 |
| A06 | Backend | Assignment Service (`40_AssignmentService.gs`) | Lọc ràng buộc, chấm điểm 5 tiêu chí, hàng đợi ưu tiên, Quản lý xác nhận | Case, nhân viên, ca, trọng số | Đề xuất, phân công | FR-04, FR-05, FR-19 |
| A07 | Backend | SLA Service (`50_SLAService.gs`) | Tính hạn SLA, quét 80%/trễ hạn/nhắc 15 phút, cấu hình SLA | Config_SLA, Case | Hạn SLA, cảnh báo | FR-08, FR-09, FR-15 |
| A08 | Backend | Report Service (`70_ReportService.gs`) | Số liệu dashboard Quản lý | Case, lịch sử, đánh giá | Số liệu RPT-01 | FR-12 |
| A09 | Backend | Repository (`10_Repository.gs`) | Lớp duy nhất đọc/ghi Sheets; lịch sử chỉ thêm | CRUD request | Dòng dữ liệu | NFR-04 |
| A10 | Database | Google Sheets (7 sheet) | Lưu dữ liệu theo ERD, xem `database/sheets-mapping.md` | CRUD | Dữ liệu | Toàn bộ FR |
| A11 | External | Gmail (`60_NotificationService.gs`) | Email NTF-01 đến NTF-07 | Sự kiện Case | Email | FR-09, FR-13 |
| A12 | External | Google Drive | Sao lưu file dữ liệu | File Sheet | Bản sao lưu | Môi trường Production |

Kiểm theo Architecture Checklist:
- [x] Có đủ Client/UI, Application/Backend, Database và External Services. Gmail và Drive khớp với các thực thể ngoài trong DFD.
- [x] Database khớp với ERD qua `database/sheets-mapping.md`.
- [x] Mỗi thành phần ghi rõ yêu cầu mà nó phục vụ.

## 2. Cấu trúc file

Apps Script không có thư mục con, nên tiền tố số trong tên file dùng để giữ thứ tự các lớp.

| File | Lớp | Trạng thái trong skeleton |
|---|---|---|
| `appsscript.json` | Cấu hình | Múi giờ Asia/Ho_Chi_Minh, V8, Web App |
| `00_Config.gs` | Cấu hình | **Đủ**: 7 sheet và tiêu đề cột (trùng `database/seed/`), 7 trạng thái, vai trò, trang, trọng số mặc định, BRULE |
| `01_Setup.gs` | Database / Môi trường | **Đủ**: `setupDatabase()` (migration), `healthCheck()` |
| `05_Common.gs` | Dùng chung | **Đủ**: `notImplemented_`, `respond_`, `newCaseId_`, `nowText_` |
| `10_Repository.gs` | Truy cập dữ liệu | **Đủ**: `readTable_`, `findByKey_`, `appendRow_`, `updateByKey_`, `appendHistory_` |
| `20_AuthService.gs` | Backend | `hashPassword_` có sẵn; `login`, `logout`, `requireRole_`, `setAccountStatus` là khung (B13) |
| `30_CaseService.gs` | Backend | Bảng chuyển trạng thái và `assertTransition_` có sẵn; 10 hàm nghiệp vụ là khung (B01, B02, B04, B05, B09, B10, B11, B17) |
| `40_AssignmentService.gs` | Backend | `getAssignWeights_`, `scoreCandidate_` có sẵn; đề xuất, xác nhận, chỉnh trọng số là khung (B03, B14) |
| `50_SLAService.gs` | Backend | `getActiveSlaRules_`, `calcSlaDue_` có sẵn; quét SLA, trigger, cấu hình là khung (B06, B14) |
| `60_NotificationService.gs` | External | `sendEmail_` ở chế độ DRY RUN (chỉ ghi log, không gửi); danh mục NTF-01 đến NTF-07 |
| `70_ReportService.gs` | Backend | `getStatusSummary()` có sẵn; dashboard đầy đủ là khung (B12) |
| `90_Main.gs` | Router | **Đủ**: `doGet`, `include_`, `ping` |
| `_style.html`, `_nav.html`, `_footer.html` | Client/UI | CSS, thanh điều hướng 6 trang, nút kiểm tra kết nối |
| `page_*.html` | Client/UI | 6 trang, mỗi màn hình SCR là một thẻ ghi mã SCR, FR và hàm backend tương ứng |

## 3. Chạy skeleton (bằng chứng môi trường)

1. Tạo một Google Sheet trống, ví dụ "[DEV] Fivitel_Skeleton". Không dùng file dữ liệu thật.
2. Vào Tiện ích mở rộng › Apps Script. Tạo các file cùng tên với thư mục này rồi dán mã vào. Bật "Hiển thị tệp kê khai appsscript.json" trong Cài đặt dự án để dán manifest.
3. Trong Cài đặt dự án › Thuộc tính tập lệnh, thêm `FIVITEL_PASSWORD_SALT` là một chuỗi ngẫu nhiên dài từ 32 ký tự trở lên.
4. Chạy `setupDatabase` để tạo 7 sheet và nạp 5 trọng số. Nếu muốn có dữ liệu mẫu, nhập thêm các file `database/seed/*.csv`.
5. Vào Triển khai › Kiểm tra các tùy chọn triển khai › Ứng dụng web và mở URL `/dev`. Bấm qua 6 trang trên thanh điều hướng, rồi bấm **Kiểm tra**: kết quả phải hiện `ping` và số Case theo trạng thái.
6. Chạy `healthCheck`. Nhật ký thực thi phải hiện `Kết quả: 10/10 mục bắt buộc đạt`; dòng `Web App URL` là [INFO], chỉ có URL khi dự án đã có bản triển khai web app.
7. Chụp màn hình Nhật ký thực thi của `healthCheck` và trang có kết quả **Kiểm tra**, lưu vào `tests/evidence/`. Đây là bằng chứng cho Environment Readiness Review.

Dùng clasp:

```bash
cd skeleton
clasp create --type sheets --title "Fivitel_Skeleton" --rootDir .
clasp push
```

## 4. Bàn giao sang Sprint 4

| Backlog | Hàm khung | Mã MVP tương ứng trong `src/` |
|---|---|---|
| B01 | `submitGuestCase`, `receptionCreateCase` | `GuestService.gs › submitGuestCase`, `ReceptionService.gs › receptionSubmitCase` |
| B02 | `classifyCase` | `ReceptionService.gs › receptionClassOptions_`, `receptionUpdateOwnCase` |
| B03 | `suggestAssignment`, `confirmAssignment` | `managerservice.gs › buildAssignmentQueue_`, `confirmAssignment` |
| B04, B05 | `staffUpdateCase`, `getCaseHistory` | `StaffPagesService.gs › staffUpdateCaseProgress`, `managerservice.gs › managerGetCaseHistory` |
| B06 | `checkSlaJob`, `installSlaTrigger` | `managerservice.gs › kiemTraQuaHanSLA`, `caiDatNhacSLA` |
| B08 | `sendEmail_` | `GuestService.gs › send*Email_` |
| B09 | `trackCase`, `submitFeedback` | `GuestService.gs › getGuestCasesByContact`, `submitGuestFeedback` |
| B10 | `closeCase` | `ReceptionService.gs › receptionCloseCase` |
| B11 | `reopenCase` | `ReceptionService.gs › receptionReopenCase` |
| B12 | `getManagerDashboard` | `managerservice.gs › getManagerData` |
| B13 | `login`, `requireRole_`, `setAccountStatus` | `AuthService.gs › login`, `managerservice.gs › managerSetAccountStatus` |
| B14 | `updateSlaRule`, `updateAssignWeights` | `managerservice.gs › updateSLARule`, `updateAssignWeights` |
| B17 | `cancelCase` | `GuestService.gs › guestCancelCase`, `ReceptionService.gs › receptionCancelCase` |

Quy ước khi xây ở Sprint 4:
- Service chỉ đọc/ghi qua `10_Repository.gs`.
- Mọi thay đổi trạng thái đều gọi `assertTransition_` rồi `appendHistory_`.
- Email đi qua `sendEmail_`. Chỉ tắt `EMAIL_DRY_RUN` sau khi email trong sheet đã đổi thành địa chỉ thử của nhóm.
