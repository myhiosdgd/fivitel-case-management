# Bằng chứng môi trường – Sprint 3 (Environment Readiness Review)

Môi trường thử: Google Sheet riêng "[DEV] Fivitel_Skeleton" và dự án Apps Script gắn với Sheet đó. Không dùng dữ liệu thật.
Mã chạy thử: thư mục `skeleton/` trên nhánh `main`.

## Lần chạy 1 – 03/12/2026

| Bước | Kết quả | Ảnh |
|---|---|---|
| Dán mã skeleton vào dự án (1 file .gs gộp + 9 file HTML), cấp quyền Google | Đạt | – |
| `setupDatabase()` | Đạt: tạo 7 sheet đúng tên và cột, nạp 5 trọng số T30 / R25 / K20 / H15 / V10 (tổng 100) | `sprint3-setupdatabase-log.jpg`, `sprint3-setupdatabase-sheets.jpg` |
| `healthCheck()` | 9/11: 7 sheet đủ cột, tổng trọng số 100, Gmail còn hạn mức. Chưa đạt 2 mục, xem dưới | `sprint3-healthcheck-run1.jpg` |
| Mở Web App `/dev`, bấm **Kiểm tra** | Chưa làm: dự án cần triển khai web app một lần thì URL `/dev` mới mở được | – |

**Hai mục chưa đạt ở lần 1:**

1. `FIVITEL_PASSWORD_SALT` chưa đặt. Đúng như dự kiến: salt là bí mật nên nhóm tự đặt trong Cài đặt dự án › Thuộc tính tập lệnh.
2. `Web App URL` rỗng. `ScriptApp.getService().getUrl()` trả rỗng khi dự án chưa có bản triển khai, và điều này không chặn môi trường Development. Sau lần chạy này, `healthCheck` đã được sửa để coi mục này là [INFO] thay vì FAIL; số mục bắt buộc còn 10.

**Việc còn lại để hoàn tất bằng chứng:** đặt salt, chạy lại `healthCheck` (kỳ vọng 10/10 mục bắt buộc đạt), triển khai web app một lần cho dự án thử, mở `/dev`, bấm **Kiểm tra**, chụp màn hình lưu vào thư mục này.
