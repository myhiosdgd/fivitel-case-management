# FIVITEL Case Management – Nhóm 20

Hệ thống quản lý yêu cầu và khiếu nại của khách cho FIVITEL Boutique Đà Nẵng.
Luồng: Tạo Case → Phân loại → Phân công → Tiếp nhận và xử lý → Kiểm soát SLA
→ Xác nhận kết quả với khách → Hoàn tất → Ghi nhận đánh giá.

Học phần ELC3012 – Quản trị dự án Thương mại điện tử (CAP 2) · GVHD: ThS. Nguyễn Văn Chức, Thầy Trương Hồng Tuấn

## Nhóm

| Thành viên | Vai trò |
|---|---|
| Ngô Thị Dung | Project Manager, Business Analyst |
| Phan Trần Tú Sương | System/Data Analyst, Backend Developer |
| Lê Thị Trà My | Frontend Developer, QA/Tester |

## Công nghệ

| Tầng | Công nghệ | Vai trò |
|---|---|---|
| Client/UI | HTML, CSS, JavaScript, Bootstrap (Apps Script HTML Service) | Giao diện khách, Lễ tân, Nhân viên, Quản lý |
| Backend | Google Apps Script | Nghiệp vụ Case, phân công, SLA, phân quyền, trigger 5 phút |
| Database | Google Sheets | Lưu dữ liệu theo ERD (7 sheet, xem `database/sheets-mapping.md`) |
| Dịch vụ ngoài | Gmail, Google Drive | Email thông báo, sao lưu |

## Cấu trúc

```
fivitel-case-management/
├── README.md
├── docs/                         Data Repository theo template Kendall & Kendall Ch.8
│   ├── README.md                 Căn cứ, tổng quan, kho mã nguồn & môi trường
│   ├── 01-data-dictionary/       Data Store, Data Flow, Data Element
│   ├── 02-logic-usecases/        Trạng thái Case, quy tắc phân công, SLA, Use Case
│   ├── 03-screens-reports/       Màn hình SCR, email NTF, báo cáo RPT
│   ├── 04-data-model/            Bảng, cardinality, DFD–ERD Consistency Matrix
│   ├── 05-requirements/          FR/BR/NFR, truy vết, sản phẩm bàn giao
│   ├── 06-project-management/    Nhóm, giai đoạn, Sprint 3, rủi ro
│   └── 08-doi-chieu-bao-cao.md   Thay đổi so với bản cũ, chỗ báo cáo tự lệch
├── database/
│   ├── schema.sql                17 bảng theo báo cáo 3.4.2 (MySQL 8)
│   ├── sheets-mapping.md         Bảng ERD ↔ sheet
│   └── seed/                     Dữ liệu mẫu, mỗi sheet một file CSV (đã làm sạch)
├── skeleton/                     Source skeleton Sprint 3: kiến trúc 4 lớp, migration, healthCheck
├── src/                          Mã Apps Script bản MVP (.gs, .html) + appsscript.json
└── tests/
    ├── test-cases.md             TC-01 … TC-41 theo RTM (báo cáo 2.7, 5.5)
    └── evidence/                 Ảnh chụp, log chạy thử
```

## Cài đặt và chạy thử

> Kiểm tra môi trường nhanh bằng skeleton: xem `skeleton/README.md` (setupDatabase → healthCheck → mở /dev).

1. Tạo Google Sheet mới, tạo 7 sheet đúng tên trong `database/sheets-mapping.md`, rồi nhập từng file `database/seed/*.csv` (Tệp › Nhập › Thay thế trang tính hiện tại).
2. Trong Sheet: Tiện ích mở rộng › Apps Script. Tạo các file cùng tên với `src/` và dán mã vào (hoặc dùng clasp, xem dưới).
3. Cài đặt dự án › Thuộc tính tập lệnh: thêm `FIVITEL_PASSWORD_SALT` = chuỗi ngẫu nhiên ≥ 32 ký tự (mỗi nhóm tự đặt, không đưa lên GitHub).
4. Mở `src/AuthService.gs`, sửa `username` và `newPassword` trong `setupTestAccountPassword` rồi chạy hàm này cho từng tài khoản cần thử. Sau đó trả lại giá trị giữ chỗ, không commit mật khẩu.
5. Triển khai › Kiểm tra các tùy chọn triển khai › Ứng dụng web, mở URL `/dev`:
   - `?page=home` – khách gửi yêu cầu (mở qua QR, có thể thêm `&room=501`)
   - `?page=track` – khách tra cứu, đánh giá
   - `?page=login` – Lễ tân / Nhân viên / Quản lý đăng nhập
6. Trigger nhắc SLA (`caiDatNhacSLA`, 5 phút/lần) **gửi email thật**: chỉ cài khi đã đổi email trong sheet NhanVien/Accounts sang địa chỉ của nhóm.

### Dùng clasp (tùy chọn)

```bash
npm install -g @google/clasp
clasp login
cp .clasp.json.example .clasp.json   # điền scriptId của dự án Apps Script
clasp push
```

## Môi trường

| Môi trường | Thành phần | Mục đích |
|---|---|---|
| Development | Trình soạn Apps Script, Git/GitHub, clasp | Viết và quản lý phiên bản mã |
| Testing | Bản sao Sheet "[DATA] Fivitel_Case_Management_Demo" + URL `/dev` + dữ liệu `database/seed/` | Kiểm thử không đụng dữ liệu thật |
| Production | Sheet gốc + Web App đã triển khai (HTTPS, gắn mã QR) + thư mục sao lưu Drive | Vận hành thí điểm |

## Bảo mật dữ liệu trong repository

- Không có mật khẩu, hash mật khẩu, salt hay email thật của khách/nhân viên.
- Email trong `database/seed/` đổi thành `userNN@example.com`, số điện thoại đổi thành `09000000NN`.
- `src/SheetService.gs`: `TEST_EMAIL_` để `khachthu@example.com`, đổi thành email nhận thử khi chạy.

## Quy tắc làm việc

- Báo cáo tổng là bản chuẩn; repository cập nhật theo báo cáo.
- Mỗi thay đổi vào `main` qua commit có nội dung rõ (ví dụ `FR-05: sửa ràng buộc ca làm`).
- Mỗi sprint gắn tag (`sprint-3`, `sprint-4`, …) để đối chiếu với báo cáo.

## Việc còn mở

- `doGet` trong `src/Main.gs` cho phép `page=staffcase` nhưng dự án chưa có file `staffcase.html`; mở trang này sẽ lỗi.
- `src/appsscript.json` dựng lại theo cấu hình chuẩn (múi giờ Asia/Ho_Chi_Minh, V8, Web App); nhóm đối chiếu với manifest thật trong Cài đặt dự án › "Hiển thị tệp kê khai appsscript.json".
- Hình ERD (.drawio) và BPMN chưa đưa vào `docs/04-data-model/` và `docs/02-logic-usecases/`.

## Tài liệu liên quan

Báo cáo tổng CAP 2_NHÓM20 · Sprint 0–5 · Data Repository (thư mục `docs/`)
