# Data Repository – FIVITEL Service Desk (Nhóm 20)


Bản này viết lại toàn bộ phần "Repository Data - sprint 3 của thầy Hồng Tuấn" theo báo cáo tổng tải ngày 03/12/2026. Khung giữ nguyên 6 nhóm của thầy; nội dung lấy từ báo cáo tổng, nguồn ghi theo số mục của báo cáo.

| Căn cứ | Nằm ở đâu | Yêu cầu |
|---|---|---|
| Template Data Repository | "Tài nguyên module 6" trên e-study: slide Kendall & Kendall, *Systems Analysis and Design* 10e, Chapter 8 | Repository là kho thông tin dự án gồm 6 nhóm: dữ liệu hệ thống duy trì; logic xử lý và use case; thiết kế màn hình và báo cáo; quan hệ dữ liệu; yêu cầu và sản phẩm bàn giao; thông tin quản lý dự án |
| Repository & README | Module 6, mục "Hướng dẫn tự học và tài nguyên" | Mỗi nhóm tạo một repository có cấu trúc thư mục, README, database/schema và source/demo skeleton |
| Gói nộp Module 6 | Module 6, mục Submission | ERD, Relational Schema, DFD–ERD Consistency Matrix, Architecture, Technology Stack, Wireframe, Sample Data, Repository/README, bằng chứng database/môi trường chạy được |
| Kế hoạch Sprint của học phần | Study guide của học phần | Sprint 3: chốt thiết kế dữ liệu và chuẩn bị môi trường; đầu ra gồm repository, database/migration, môi trường sẵn sàng (Environment Readiness Review) |

**Cách dùng:** chép mục 1–8 bên dưới thay cho phần Repository Data cũ trong Sprint 3. Mục 1–6 là 6 nhóm theo template Chapter 8. Mục 7 đáp ứng yêu cầu Repository & README của Module 6. Mục 8 ghi những gì đã đổi so với bản cũ.

## Tổng quan repository

Repository gom 6 nhóm thông tin của dự án FIVITEL vào một chỗ, mỗi nhóm trỏ về mục gốc trong báo cáo tổng.

| Nhóm (Kendall Ch.8) | Nội dung trong repository | Nguồn trong báo cáo tổng |
|---|---|---|
| 1. Data Maintenance Info | 5 Data Store, 23 Data Flow, Data Element chính | 3.2 DFD; 3.5 Data Dictionary |
| 2. Procedural Logic & Use Cases | 7 trạng thái Case, 11 BRULE, phân công 3 lớp, SLA, luồng 11 bước, 13 Use Case | 2.2.5; 2.3; 2.4.2; 3.3.2 |
| 3. Screen & Report Design | Màn hình theo 4 vai trò, email thông báo, dashboard | 5.2; 5.3; FR-12; FR-13 |
| 4. Data Relationships | ERD 17 bảng, quan hệ và cardinality, ánh xạ DFD–ERD (CRUD) | 3.4 ERD và Relational Schema |
| 5. Requirements & Deliverables | 6 BR, 19 FR, 4 NFR, 11 BRULE, 17 backlog item, 7 sản phẩm bàn giao | 1.3.4; 2.2; 2.4; 2.5 |
| 6. Project Management Info | Nhóm và vai trò, 7 giai đoạn, cột mốc, rủi ro, Sprint 3 | 1.4; 1.7; 4.3; 4.6 |
| 7. Kho mã nguồn & README (Module 6) | Cấu trúc thư mục, README, database, môi trường | 4.6.2; 4.6.3; 5.1.3 |

**Quy ước mã**

| Tiền tố | Ý nghĩa | Ví dụ |
|---|---|---|
| BR / FR / NFR / BRULE | Yêu cầu nghiệp vụ / chức năng / phi chức năng / quy tắc nghiệp vụ | FR-05 |
| US / UC / B | User Story / Use Case / Backlog item | UC-06, B03 |
| DF / D / DE | Data Flow / Data Store / Data Element | DF09, D2, DE26 |
| P | Tiến trình DFD (Level 0: P1–P6; Level 1: 1.1…5.4) | P2, 4.3 |
| SCR / NTF / RPT | Màn hình / Thông báo / Báo cáo (mã mới, chỉ dùng trong repository) | SCR-07 |
| RSK / ISS | Rủi ro / Điểm lệch giữa tài liệu | RSK-01 |

## 7. Kho mã nguồn & README (yêu cầu Module 6)

Module 6 yêu cầu mỗi nhóm có một repository gồm cấu trúc thư mục, README, database/schema và source/demo skeleton, kèm bằng chứng môi trường chạy được. Báo cáo 4.6.3 đã chọn Git để quản lý mã nguồn; mã Apps Script đưa lên GitHub bằng công cụ clasp.

**7.1 Cấu trúc thư mục đề xuất**

Thư mục `docs/` chia đúng 6 nhóm của mục 1–6, nên repository mã nguồn và Data Repository dùng chung một khung.

```
fivitel-case-management/
├── README.md
├── docs/
│   ├── 01-data-dictionary/      Data Store, Data Flow, Data Element (mục 1)
│   ├── 02-logic-usecases/       BRULE, trạng thái, Use Case, BPMN (mục 2)
│   ├── 03-screens-reports/      Wireframe, ảnh prototype, mẫu email (mục 3)
│   ├── 04-data-model/           ERD .drawio, Relational Schema, DFD–ERD Matrix (mục 4)
│   ├── 05-requirements/         BRD, RTM, Backlog (mục 5)
│   └── 06-project-management/   Charter, WBS, Gantt, Risk/Issue Log, AI Usage Log (mục 6)
├── database/
│   ├── schema.sql               17 bảng theo báo cáo 3.4.2
│   ├── sheets-mapping.md        Bảng ERD ↔ sheet (mục 7.4)
│   └── seed/                    Dữ liệu mẫu, mỗi sheet một file CSV
├── src/                         Mã Apps Script, đồng bộ bằng clasp
│   ├── appsscript.json
│   ├── *.gs                     Xử lý nghiệp vụ (ví dụ SheetService.gs, ManagerService.gs)
│   └── *.html                   Giao diện khách, Lễ tân, Nhân viên, Quản lý
└── tests/
    ├── test-cases.md            Test Case theo báo cáo 5.5
    └── evidence/                Ảnh chụp, log chạy thử
```

**7.2 Mẫu README.md**

```markdown
# FIVITEL Case Management – Nhóm 20

Hệ thống quản lý yêu cầu và khiếu nại của khách cho FIVITEL Boutique Đà Nẵng.
Luồng: Tạo Case → Phân loại → Phân công → Tiếp nhận và xử lý → Kiểm soát SLA
→ Xác nhận kết quả với khách → Hoàn tất → Ghi nhận đánh giá.

## Nhóm
Ngô Thị Dung (PM, BA) · Phan Trần Tú Sương (Data, Backend) · Lê Thị Trà My (Frontend, QA)

## Công nghệ
HTML, CSS, JavaScript, Bootstrap · Google Apps Script · Google Sheets · Gmail · Google Drive

## Cài đặt và chạy thử
1. Tạo bản sao file Sheet dữ liệu (7 sheet, xem database/sheets-mapping.md).
2. Mở Tiện ích > Apps Script, dán mã trong src/ (hoặc `clasp push`).
3. Chạy hàm khởi tạo dữ liệu, nạp dữ liệu mẫu trong database/seed/.
4. Triển khai > Kiểm tra các tùy chọn triển khai > mở URL Web App (/dev).
5. Đăng nhập bằng tài khoản thử (gửi riêng, không ghi trong repository).

## Cấu trúc
docs/ tài liệu · database/ schema và dữ liệu mẫu · src/ mã nguồn · tests/ kiểm thử

## Tài liệu liên quan
Báo cáo tổng CAP 2_NHÓM20 · Sprint 0–5
```

**7.3 Kiến trúc và môi trường (báo cáo 4.6.2, 4.6.3, 5.1.3)**

| Tầng | Công nghệ | Vai trò |
|---|---|---|
| Client/UI | HTML, CSS, JavaScript, Bootstrap (Apps Script HTML Service) | Giao diện 4 vai trò, chạy trên Chrome/Safari |
| Application/Backend | Google Apps Script | Nghiệp vụ Case, phân công, SLA, phân quyền, trigger 5 phút |
| Database | Google Sheets | Lưu dữ liệu theo ERD |
| External Services | Gmail, Google Drive | Email thông báo; sao lưu |

| Môi trường | Thành phần | Mục đích |
|---|---|---|
| Development | Trình soạn Apps Script, Git/GitHub, clasp | Viết và quản lý phiên bản mã |
| Testing | Bản sao Sheet "[DATA] Fivitel_Case_Management_Demo" + URL triển khai thử (/dev) + 22 Case thử | Kiểm thử không đụng dữ liệu thật |
| Production | Sheet gốc + Web App triển khai (HTTPS, gắn mã QR) + thư mục sao lưu Drive | Vận hành thí điểm |

**7.4 Ánh xạ bảng ERD ↔ sheet trong prototype**

Báo cáo 4.6.3 ghi "mỗi bảng trong ERD là một sheet", nhưng file dữ liệu demo hiện có 7 sheet, một sheet gộp nhiều bảng.

| Sheet (kiểm tra ngày 03/12/2026) | Bảng ERD tương ứng |
|---|---|
| Cases | CASE_RECORD, GUEST, CUSTOMER_FEEDBACK |
| Accounts | USER_ACCOUNT, ROLE |
| NhanVien | EMPLOYEE, DEPARTMENT, SKILL, EMPLOYEE_SKILL |
| LichCa | EMPLOYEE_SHIFT |
| Config_SLA | CASE_TYPE, CASE_CATEGORY, SLA_POLICY, CATEGORY_SKILL |
| Config_PhanCong | ASSIGNMENT_WEIGHT |
| Case_History | CASE_HISTORY |

CASE_STATUS chưa có sheet riêng; 7 trạng thái đang nằm trong mã nguồn. Nhóm nên sửa câu trong 4.6.3 thành "các bảng ERD được gộp vào 7 sheet theo bảng ánh xạ" hoặc tách thêm sheet.

**7.5 Quy tắc quản trị repository**

- Báo cáo tổng là bản chuẩn; repository cập nhật theo báo cáo, không ngược lại.
- Mỗi thay đổi vào `main` qua commit có nội dung rõ (ví dụ "FR-05: sửa ràng buộc ca làm").
- Không đưa mật khẩu, salt, email thật của khách vào repository; dữ liệu mẫu dùng thông tin giả.
- Mỗi sprint gắn một tag phiên bản (sprint-3, sprint-4…) để đối chiếu với báo cáo.
