/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 00_Config.gs – Cấu hình dùng chung cho mọi lớp.
 *
 * Tên sheet và tiêu đề cột lấy đúng từ database/seed/*.csv,
 * ánh xạ bảng ERD ↔ sheet xem database/sheets-mapping.md.
 */

const APP_CONFIG = {
  APP_NAME: 'FIVITEL Service Desk',
  VERSION: 'skeleton-sprint-3',
  TIMEZONE: 'Asia/Ho_Chi_Minh',

  // Lớp DATABASE: 7 sheet thay cho 17 bảng ERD (báo cáo 3.4.2)
  TABLES: {
    // D1 – CASE_RECORD, GUEST, CUSTOMER_FEEDBACK
    CASES: {
      name: 'Cases',
      key: 'Mã Case',
      headers: ['Mã Case', 'Phòng', 'Khách', 'Số điện thoại', 'Người tạo', 'Email', 'Loại Case', 'Nhóm vấn đề', 'Trạng thái', 'Bộ phận phụ trách', 'Người phụ trách', 'Tạo lúc', 'Hạn SLA', 'Hoàn tất lúc', 'Đánh giá', 'Góp ý', 'Mô tả', 'Kết quả xử lý', 'Bắt đầu SLA', 'Mức độ ưu tiên', 'Phân công lúc', 'Điểm phân công', 'Lý do chọn khác', 'Đóng lúc', 'Kết quả xác nhận', 'Ghi chú đóng', 'Không hài lòng', 'Số lần xử lý lại', 'Số lần mở lại', 'Case liên quan', 'Nhân viên bị phàn nàn', 'Kênh tiếp nhận', 'Kết quả SLA lần đầu']
    },
    // USER_ACCOUNT, ROLE
    ACCOUNTS: {
      name: 'Accounts',
      key: 'Tên đăng nhập',
      headers: ['Tên đăng nhập', 'Mật khẩu (đã mã hóa)', 'Vai trò', 'Mã nhân viên', 'Họ tên', 'Gmail', 'Trạng thái tài khoản', 'Số lần đăng nhập sai', 'Khóa đến']
    },
    // D2 – EMPLOYEE, DEPARTMENT, SKILL, EMPLOYEE_SKILL
    NHAN_VIEN: {
      name: 'NhanVien',
      key: 'Mã nhân viên',
      headers: ['Mã nhân viên', 'Họ tên', 'Gmail', 'Bộ phận', 'Ca làm', 'Sẵn sàng', 'Kinh nghiệm (năm)', 'Kỹ năng', 'Ghi chú', 'Cấp độ', 'Trạng thái', 'Tải tối đa (Case)', 'Khu vực']
    },
    // D2 – EMPLOYEE_SHIFT
    LICH_CA: {
      name: 'LichCa',
      key: null,
      headers: ['Ngày', 'Mã nhân viên', 'Họ tên', 'Bộ phận', 'Ca', 'Ghi chú']
    },
    // D3 – CASE_TYPE, CASE_CATEGORY, SLA_POLICY, CATEGORY_SKILL
    SLA: {
      name: 'Config_SLA',
      key: null,
      headers: ['Loại Case', 'Nhóm vấn đề', 'Mức độ ưu tiên', 'SLA (giờ)', 'Bộ phận phụ trách', 'Trạng thái áp dụng', 'Ghi chú', 'Kỹ năng yêu cầu']
    },
    // D3 – ASSIGNMENT_WEIGHT
    ASSIGN_CONFIG: {
      name: 'Config_PhanCong',
      key: 'Mã tiêu chí',
      headers: ['Mã tiêu chí', 'Tiêu chí', 'Trọng số', 'Cách tính', 'Cập nhật bởi', 'Cập nhật lúc']
    },
    // D4 – CASE_HISTORY
    HISTORY: {
      name: 'Case_History',
      key: 'History_ID',
      headers: ['History_ID', 'Case_ID', 'Status_Code', 'Action_Type', 'Actor', 'Action_At', 'Action_Detail']
    }
  },

  // CASE_STATUS – 7 trạng thái (Repository Data mục 2.1)
  CASE_STATUS: {
    NEW: 'Mới tiếp nhận',
    PENDING_ASSIGNMENT: 'Chờ phân công',
    ASSIGNED: 'Đã phân công',
    PROCESSING: 'Đang xử lý',
    WAITING_CONFIRMATION: 'Chờ xác nhận hoàn tất',
    COMPLETED: 'Hoàn tất',
    CANCELLED: 'Đã hủy'
  },

  // ROLE – MVP không có Admin, Quản lý kiêm quản lý tài khoản
  ROLES: {
    MANAGER: 'MANAGER',
    RECEPTIONIST: 'RECEPTIONIST',
    STAFF: 'STAFF',
    CUSTOMER: 'CUSTOMER'
  },

  // Trang được phép mở qua ?page=... và vai trò được vào trang đó
  PAGES: {
    home:      { title: 'Gửi yêu cầu',     roles: ['CUSTOMER'] },
    track:     { title: 'Tra cứu Case',    roles: ['CUSTOMER'] },
    login:     { title: 'Đăng nhập',       roles: ['RECEPTIONIST', 'STAFF', 'MANAGER'] },
    reception: { title: 'Lễ tân',          roles: ['RECEPTIONIST'] },
    staff:     { title: 'Nhân viên',       roles: ['STAFF'] },
    manager:   { title: 'Quản lý',         roles: ['MANAGER'] }
  },
  DEFAULT_PAGE: 'home',

  // ASSIGNMENT_WEIGHT mặc định, tổng 100 (FR-19)
  DEFAULT_WEIGHTS: [
    ['T', 'Tải công việc hiện tại', 30],
    ['R', 'Thời gian rảnh', 25],
    ['K', 'Kỹ năng phù hợp', 20],
    ['H', 'Hiệu suất 30 ngày', 15],
    ['V', 'Vị trí / khu vực', 10]
  ],

  // BRULE dùng chung
  RULES: {
    REMIND_MINUTES: 15,
    WARNING_RATIO: 0.8,
    REOPEN_HOURS: 24,
    MAX_REOPEN: 2,
    LOCK_AFTER_FAILS: 5,
    LOCK_MINUTES: 15
  },

  // Script Properties bắt buộc (không lưu trong mã)
  REQUIRED_PROPERTIES: ['FIVITEL_PASSWORD_SALT']
};
