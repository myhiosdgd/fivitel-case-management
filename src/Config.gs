/**
 * FIVITEL SERVICE DESK
 * Cấu hình chung của hệ thống (bản đồng bộ với báo cáo CAP 2)
 */

const APP_CONFIG = {
  APP_NAME: 'FIVITEL Service Desk',

  TIMEZONE: 'Asia/Ho_Chi_Minh',

  SHEETS: {
    CASES: 'Cases',
    ACCOUNTS: 'Accounts',
    SLA: 'Config_SLA',
    NHAN_VIEN: 'NhanVien',
    LICH_CA: 'LichCa',
    HISTORY: 'Case_History',
    ASSIGN_CONFIG: 'Config_PhanCong'
  },

  // MVP không có vai trò Admin: Quản lý kiêm quản lý tài khoản (tab "Tài khoản").
  ROLES: {
    MANAGER: 'MANAGER',
    RECEPTIONIST: 'RECEPTIONIST',
    STAFF: 'STAFF',
    CUSTOMER: 'CUSTOMER'
  },

  ROLE_PAGES: {
    MANAGER: 'manager',
    RECEPTIONIST: 'reception',
    STAFF: 'staff'
  },

  CASE_STATUS: {
    NEW: 'Mới tiếp nhận',                       // chỉ Case loại "Khác", chờ Lễ tân chọn bộ phận
    PENDING_ASSIGNMENT: 'Chờ phân công',
    ASSIGNED: 'Đã phân công',
    PROCESSING: 'Đang xử lý',                   // SLA đang chạy
    WAITING_CONFIRMATION: 'Chờ xác nhận hoàn tất',
    COMPLETED: 'Hoàn tất',
    CANCELLED: 'Đã hủy'
  },

  // Quy tắc nghiệp vụ dùng chung (BRULE-03, 06, 09, UC-01)
  RULES: {
    REMIND_MINUTES: 15,        // nhắc khi Chờ phân công / chưa Tiếp nhận quá 15 phút
    WARNING_RATIO: 0.8,        // từ 80% thời hạn là "Sắp hết hạn"
    NO_CONTACT_HOURS: 24,      // Khiếu nại/Sự cố: không liên hệ được khách sau 24 giờ thì được đóng kèm ghi chú
    REOPEN_HOURS: 24,          // mở lại Case trong 24 giờ kể từ khi đóng
    MAX_REOPEN: 2,             // tối đa 2 lần mở lại
    LOCK_AFTER_FAILS: 5,       // đăng nhập sai 5 lần liên tiếp
    LOCK_MINUTES: 15           // thì tạm khóa 15 phút
  },

  // Cột bổ sung trong sheet Cases (tự thêm bằng hàm setupPhanHeV2)
  CASE_EXTRA_COLUMNS: [
    'Mức độ ưu tiên', 'Bắt đầu SLA', 'Phân công lúc', 'Điểm phân công', 'Lý do chọn khác',
    'Đóng lúc', 'Kết quả xác nhận', 'Ghi chú đóng', 'Không hài lòng',
    'Số lần xử lý lại', 'Số lần mở lại', 'Case liên quan', 'Nhân viên bị phàn nàn',
    'Kết quả SLA lần đầu', 'Kênh tiếp nhận'
  ]
};

/**
 * Dựa trên ROLE (đã chuẩn hóa chữ HOA) trả về tên trang (page) tương ứng.
 */
function getRolePage_(role) {
  if (!role) return null;
  const upperRole = String(role).trim().toUpperCase();
  return APP_CONFIG.ROLE_PAGES[upperRole] || null;
}
