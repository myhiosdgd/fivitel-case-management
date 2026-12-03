/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 20_AuthService.gs – Xác thực và phân quyền.
 * Backlog B13 · NFR-03 · UC-01 · BRULE-04 · Màn hình SCR-06, SCR-18
 * Bảng: USER_ACCOUNT, ROLE (sheet Accounts)
 */

/** Băm mật khẩu SHA-256 + salt; salt đọc từ Script Properties, không lưu trong mã. */
function hashPassword_(password) {
  const salt = PropertiesService.getScriptProperties().getProperty('FIVITEL_PASSWORD_SALT');
  if (!salt) throw new Error('Chưa đặt Script Property FIVITEL_PASSWORD_SALT');
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + password, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

/**
 * Đăng nhập Lễ tân / Nhân viên / Quản lý.
 * Sprint 4: so khớp hash, khóa 15 phút sau 5 lần sai (RULES.LOCK_*), tạo token phiên.
 * @return {{success:boolean, token?:string, page?:string, message?:string}}
 */
function login(username, password) {
  return respond_(function () { notImplemented_('B13 · NFR-03 – đăng nhập'); });
}

/** Đăng xuất, hủy token phiên. */
function logout(token) {
  return respond_(function () { notImplemented_('B13 · NFR-03 – đăng xuất'); });
}

/**
 * Kiểm tra token và vai trò trước mọi thao tác phía máy chủ.
 * @param {string} token
 * @param {string[]} roles Vai trò được phép, ví dụ [APP_CONFIG.ROLES.MANAGER]
 */
function requireRole_(token, roles) {
  notImplemented_('B13 · NFR-03 – kiểm tra quyền');
}

/** Quản lý khóa / mở tài khoản (UC-01, SCR-18). Quản lý không tự khóa mình. */
function setAccountStatus(token, username, lock) {
  return respond_(function () { notImplemented_('B13 · UC-01 – khóa/mở tài khoản'); });
}
