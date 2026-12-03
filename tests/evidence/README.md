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

## Lần chạy 2 – 03/12/2026

| Bước | Kết quả | Ảnh |
|---|---|---|
| Nhóm tự đặt `FIVITEL_PASSWORD_SALT` trong Thuộc tính tập lệnh | Đạt (giá trị không ghi ở đây) | – |
| Triển khai web app một lần cho dự án thử (Phiên bản 1, chỉ tài khoản nhóm truy cập) | Đạt | – |
| Mở `/dev`, bấm qua 6 trang: Khách gửi yêu cầu, Khách tra cứu, Đăng nhập, Lễ tân, Nhân viên, Quản lý | Đạt: cả 6 trang mở được, mỗi thẻ SCR ghi đúng FR và hàm backend | `sprint3-webapp-manager.jpg` |
| Bấm **Kiểm tra** trên trang Khách gửi yêu cầu | Đạt: `ping` trả `success: true`, đủ 7 sheet, giờ máy chủ 03/12/2026 21:12:32; `getStatusSummary` trả số Case theo 7 trạng thái (đều 0 vì chưa nhập dữ liệu mẫu) | `sprint3-webapp-kiemtra.jpg` |
| `healthCheck()` | **10/10 mục bắt buộc đạt**; dòng Web App URL cũng [OK] vì đã có bản triển khai | `sprint3-healthcheck-run2.jpg` |

Kết luận: luồng Client/UI → Backend (Apps Script) → Database (Google Sheets) chạy được; Gmail đã cấp quyền và còn hạn mức. Môi trường Development sẵn sàng cho Sprint 4.
