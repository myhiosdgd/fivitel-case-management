# 2. Procedural Logic & Use Cases

> Nguồn: Báo cáo tổng CAP 2_NHÓM20 (bản 03/12/2026). Khung theo Data Repository – Kendall & Kendall, *Systems Analysis and Design* 10e, Ch.8.


Mọi Case đi theo một luồng chuẩn: Tạo Case → Phân loại → Phân công → Tiếp nhận và xử lý → Kiểm soát SLA → Xác nhận kết quả với khách → Hoàn tất → Ghi nhận đánh giá (báo cáo 2.4.2, 3.3.2).

**2.1 Trạng thái Case (CASE_STATUS)**

| Mã | Tên hiển thị | Khách hủy được | SLA đang tính | Kết thúc |
|---|---|---|---|---|
| NEW | Mới tiếp nhận | Có | Không | Không |
| PENDING_ASSIGNMENT | Chờ phân công | Có | Không | Không |
| ASSIGNED | Đã phân công | Không | Không | Không |
| PROCESSING | Đang xử lý | Không | Có | Không |
| WAITING_CONFIRMATION | Chờ xác nhận hoàn tất | Không | Không | Không |
| COMPLETED | Hoàn tất | Không | Không | Có |
| CANCELLED | Đã hủy | Không | Không | Có |

"Quá hạn" không phải trạng thái Case mà là tình trạng SLA (Sắp hết hạn, Đang trễ hạn). Sơ đồ chuyển trạng thái ở mục 2.2.

**2.2 Chuyển trạng thái Case**

*(Sơ đồ chuyển trạng thái – xem hình trong báo cáo tổng)*

"Xử lý tiếp" đưa Case về Đang xử lý, giữ nhân viên và hạn SLA. Mở lại đưa Case về Chờ phân công; sau 24 giờ hoặc đã mở lại 2 lần thì tạo Case liên kết.

**2.3 Quy tắc phân công (FR-05, BRULE-02, BRULE-11)**

1. Lớp 1 – loại nhân viên vi phạm ràng buộc cứng: khác bộ phận; ngoài ca hoặc không sẵn sàng; ca còn ít hơn thời hạn SLA (tối đa 2 giờ); đủ tải; thiếu kỹ năng bắt buộc; thử việc với Case Khiếu nại hoặc Khẩn cấp; Case mở lại vì khách phàn nàn chính nhân viên đó.
2. Lớp 2 – tính điểm 0–100 = 30×Tải + 25×Rảnh + 20×Kỹ năng + 15×Hiệu quả + 10×Khu vực. Trọng số lưu ở ASSIGNMENT_WEIGHT, Quản lý chỉnh được, tổng bằng 100 (FR-19).
3. Lớp 3 – hàng đợi: xếp Case theo mức ưu tiên rồi thời gian chờ; đề xuất lần lượt, cộng tải tạm tính sau mỗi đề xuất.
4. Quản lý xác nhận. Chọn người khác đề xuất phải ghi lý do; không ai đủ điều kiện thì Quản lý chọn thủ công.

**2.4 Quy tắc SLA và nhắc việc (FR-08, FR-09, BRULE-03)**

| Sự kiện | Quy tắc |
|---|---|
| Nhân viên bấm Tiếp nhận | Ghi SLA_Start_At; SLA_Due_At = SLA_Start_At + số giờ SLA của Loại + Nhóm vấn đề. Trước đó Case hiển thị "Chưa tính SLA" |
| Đã dùng từ 80% thời hạn | "Sắp hết hạn", email nhân viên |
| Vượt hạn | "Đang trễ hạn", email Quản lý; Quản lý xử lý thủ công (chuyển cấp tự động FR-10 ngoài MVP) |
| Chờ phân công quá 15 phút | Email Quản lý |
| Đã phân công quá 15 phút chưa tiếp nhận | Email nhân viên và Quản lý |
| Nhân viên gửi kết quả | Chốt "Hoàn tất đúng hạn" hoặc "Hoàn tất muộn" |

Trigger chạy mỗi 5 phút; mỗi loại nhắc gửi một lần cho mỗi Case.

**2.5 Đóng, hủy và mở lại Case**

- Chỉ Lễ tân đóng Case, và chỉ khi nhân viên đã gửi kết quả. Bốn kết quả: hài lòng; chưa hài lòng cần hỗ trợ thêm (xử lý tiếp); chưa hài lòng không cần thêm (đóng, gắn cờ); không liên hệ được sau 24 giờ (đóng, ghi chú). Đánh giá của khách không bắt buộc (BRULE-06, BRULE-10).
- Khách tạo Case hoặc Lễ tân hủy được Case ở NEW hoặc PENDING_ASSIGNMENT; Lễ tân phải ghi lý do. Case đã hủy vẫn lưu, không tính SLA (BRULE-07).
- Khách phản hồi cùng vấn đề trong 24 giờ kể từ Closed_At: mở lại Case cũ, tối đa 2 lần. Sau 24 giờ hoặc đã mở lại 2 lần: tạo Case mới có Related_Case_ID (BRULE-09).
- Chỉ Case loại "Khác" cần Lễ tân phân loại; các Case còn lại được gán bộ phận theo Config_SLA (BRULE-08).

**2.6 Use Case**

| UC | Tên | Tác nhân chính | Yêu cầu |
|---|---|---|---|
| UC-01 | Quản lý tài khoản | Quản lý | NFR-03, BRULE-04 |
| UC-02 | Tạo Case yêu cầu/khiếu nại | Khách hàng, Lễ tân | FR-01, FR-02 |
| UC-03 | Hủy yêu cầu/khiếu nại | Khách hàng, Lễ tân | FR-17, BRULE-07 |
| UC-04 | Xử lý/Cập nhật yêu cầu, khiếu nại | Nhân viên bộ phận | FR-06, FR-07 |
| UC-05 | Phân loại Case Khác | Lễ tân | FR-03, BRULE-08 |
| UC-06 | Phân công Case | Quản lý | FR-04, FR-05 |
| UC-07 | Khách đánh giá kết quả | Khách hàng | FR-11 |
| UC-08 | Theo dõi Case: Khách | Khách hàng | FR-11 |
| UC-09 | Theo dõi Case: Lễ tân, Quản lý | Lễ tân, Quản lý | FR-07 |
| UC-10 | Theo dõi SLA, xử lý Case quá hạn | Quản lý | FR-08, FR-09 |
| UC-11 | Theo dõi Dashboard/Báo cáo | Quản lý | FR-12 |
| UC-12 | Xác nhận kết quả với khách và đóng Case | Lễ tân | FR-14, BRULE-06 |
| UC-13 | Mở lại Case hoặc tạo Case liên kết | Lễ tân | FR-16, FR-18, BRULE-09 |
