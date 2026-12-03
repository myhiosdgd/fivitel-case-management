# Bộ Test Case – FIVITEL Service Desk

> Nguồn: Báo cáo tổng CAP 2_NHÓM20, mục 2.7 (RTM) và 5.5 (Kiểm thử Prototype).
> Dữ liệu chạy thử: sheet trong `database/seed/` (email và số điện thoại đã thay bằng dữ liệu giả).
> Cột **Kết quả** để trống, điền khi chạy kiểm thử ở Sprint 5. Ảnh chụp và log chạy thử lưu ở `tests/evidence/`.

| Mã | Yêu cầu | UC / Backlog | Kịch bản và kết quả mong đợi | Kết quả |
|---|---|---|---|---|
| TC-01 | FR-01 | UC-02; B01 | Khách gửi đủ thông tin thì Case được tạo, có mã duy nhất và khách nhận email xác nhận | |
| TC-02 | FR-01 | UC-02; B01 | Bỏ trống trường bắt buộc hoặc Gmail sai định dạng thì không tạo được Case | |
| TC-03 | FR-02 | UC-02; B01 | Lễ tân tạo Case thay khách thành công, Case ghi người tạo và kênh tiếp nhận, khách tra cứu được Case này | |
| TC-04 | FR-03, FR-13; BRULE-08 | UC-05; B02, B08 | Khách chọn "Phòng chưa sạch / cần dọn bổ sung" thì hệ thống gán bộ phận Buồng phòng, Case ở Chờ phân công | |
| TC-05 | FR-03, FR-13 | UC-05; B02, B08 | Case loại Khác (khách hoặc Lễ tân tạo) ở Mới tiếp nhận; Lễ tân nhận email và thấy thông báo trên web | |
| TC-06 | FR-03 | UC-05; B02 | Lễ tân phân loại Case Khác thì Case chuyển Chờ phân công, lịch sử ghi bộ phận cũ → mới | |
| TC-07 | FR-03 | UC-05; B02 | Lễ tân phân loại Case không phải loại Khác thì bị từ chối | |
| TC-08 | FR-04, FR-05 | UC-06; B03 | Quản lý xác nhận đề xuất thì Case chuyển Đã phân công và nhân viên nhận email | |
| TC-09 | FR-05; BRULE-02 | UC-06; B03 | Chọn người khác đề xuất mà không nhập lý do thì bị từ chối; có lý do thì thành công và lịch sử ghi "khác đề xuất" | |
| TC-10 | FR-05 | UC-06; B03 | Hai nhân viên đủ điều kiện thì người điểm cao hơn được đề xuất; điểm khớp công thức với dữ liệu mẫu | |
| TC-11 | FR-05 | UC-06; B03 | Không có ai đủ điều kiện thì không có đề xuất, Quản lý chọn thủ công được | |
| TC-12 | FR-05 | UC-06; B03 | Quản lý chọn nhân viên bộ phận khác kèm lý do thì bộ phận của Case được cập nhật | |
| TC-13 | FR-08 | UC-04, UC-10; B04, B06 | Nhân viên bấm Tiếp nhận thì Case chuyển Đang xử lý, có Bắt đầu SLA và Hạn SLA đúng số giờ trong Config_SLA | |
| TC-14 | FR-08 | UC-10; B06 | Case chưa được tiếp nhận hiển thị "Chưa tính SLA" | |
| TC-15 | FR-06, FR-14 | UC-04; B04 | Nhân viên gửi kết quả khi chưa nhập nội dung kết quả thì bị từ chối | |
| TC-16 | FR-08 | UC-04; B04 | Nhân viên gửi kết quả thì Case chuyển Chờ xác nhận hoàn tất, SLA được chốt đúng hạn hoặc muộn | |
| TC-17 | FR-07; NFR-04 | UC-04; B05 | Mọi thao tác đều ghi người thực hiện và thời điểm vào lịch sử | |
| TC-18 | FR-07; NFR-04 | UC-04; B05 | Lịch sử chỉ xem, không sửa hoặc xóa được qua giao diện | |
| TC-19 | FR-09; BRULE-03 | UC-10; B06 | Case đã dùng 80% thời hạn thì hiển thị Sắp hết hạn, nhân viên nhận email một lần | |
| TC-20 | FR-09; BRULE-03 | UC-10; B06 | Case quá hạn thì hiển thị Đang trễ hạn, Quản lý nhận email một lần | |
| TC-21 | FR-09 | UC-10; B06 | Case Chờ phân công quá 15 phút thì Quản lý nhận email nhắc | |
| TC-22 | FR-09 | UC-10; B06 | Case Đã phân công quá 15 phút chưa tiếp nhận thì nhân viên và Quản lý nhận email nhắc | |
| TC-23 | FR-14; BRULE-06 | UC-12; B10 | Lễ tân chọn Khách hài lòng thì Case Hoàn tất, có Closed_At và khách nhận email mời đánh giá | |
| TC-24 | FR-14; BRULE-06 | UC-12; B10 | Chọn Chưa hài lòng, cần hỗ trợ thì Case quay lại xử lý, Số lần xử lý lại tăng, kết quả SLA lần đầu giữ nguyên | |
| TC-25 | FR-14; BRULE-10 | UC-12; B10 | Chọn Chưa hài lòng, không cần thêm thì Case Hoàn tất có cờ Không hài lòng | |
| TC-26 | FR-14 | UC-12; B10 | Chọn Không liên hệ được khách thì Case Hoàn tất kèm ghi chú | |
| TC-27 | FR-17; BRULE-07 | UC-03; B17 | Khách hủy Case ở Mới tiếp nhận thì Case chuyển Đã hủy; hủy Case đã phân công thì bị từ chối | |
| TC-28 | FR-17; BRULE-07 | UC-03; B17 | Lễ tân hủy Case mà không nhập lý do thì bị từ chối | |
| TC-29 | FR-16, FR-18; BRULE-09 | UC-13; B11 | Mở lại Case trong 24 giờ thì giữ mã và lịch sử, Case chuyển Chờ phân công, Số lần mở lại tăng; Case đã mở lại 2 lần thì chỉ tạo được Case liên kết | |
| TC-31 | FR-11 | UC-07, UC-08; B09 | Khách tra cứu bằng Gmail và mã Case thì thấy trạng thái và kết quả xử lý | |
| TC-32 | FR-11 | UC-08; B09 | Khách nhập sai Gmail thì không xem được Case của người khác | |
| TC-33 | FR-11 | UC-07; B09 | Khách đánh giá Case Hoàn tất thành công, trạng thái không đổi; đánh giá lần hai bị từ chối; đánh giá từ 3 sao trở xuống thì Quản lý thấy cảnh báo | |
| TC-34 | FR-12 | UC-11; B12 | Số liệu Dashboard khớp danh sách Case cùng kỳ; tỷ lệ đúng hạn không tính Case Đã hủy; kỳ không có dữ liệu thì hiển thị "Không có dữ liệu" | |
| TC-35 | NFR-03; BRULE-04 | UC-01; B13 | Đăng nhập đúng thì vào đúng giao diện theo vai trò; nhân viên chỉ thấy Case được giao; khách không cần đăng nhập; tài khoản bị khóa không đăng nhập được; sai mật khẩu 5 lần bị khóa 15 phút; Quản lý không tự khóa tài khoản của mình | |
| TC-36 | NFR-01 | UC-02, UC-08; B15 | Mở trang khách trên điện thoại (Chrome, Safari) thì dùng được đầy đủ | |
| TC-37 | FR-05; BRULE-11 | UC-06; B03 | Một Case Khẩn cấp và hai Case Bình thường cùng chờ thì Case Khẩn cấp đứng đầu và được người điểm cao nhất | |
| TC-38 | FR-05; BRULE-11 | UC-06; B03 | Ba Case chờ cùng bộ phận không dồn vào một người khi còn người khác đủ điều kiện | |
| TC-39 | FR-05; BRULE-02 | UC-06; B03 | Nhân viên Thử việc không được đề xuất cho Case Khiếu nại hoặc Khẩn cấp | |
| TC-40 | FR-05 | UC-06; B03 | Nhân viên cùng tầng với phòng được cộng điểm khu vực | |
| TC-41 | FR-19 | UC-11; B14 | Quản lý đổi trọng số (tổng 100) thì đề xuất sau đó dùng trọng số mới; tổng khác 100 thì bị từ chối | |

**Không có Test Case riêng:**

- FR-10 (chuyển cấp tự động, mức Could): ngoài MVP, Quản lý xử lý Case quá hạn thủ công.
- NFR-02 (hiệu năng): đo trong kiểm thử chấp nhận, 95% thao tác chính phản hồi dưới 3 giây.
- Báo cáo không có TC-30; giữ nguyên số hiệu để khớp RTM.
