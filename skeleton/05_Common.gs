/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 05_Common.gs – Hàm tiện ích dùng chung.
 */

/**
 * Đánh dấu chức năng chưa xây. Sprint 4 thay bằng mã thật.
 * @param {string} ref Mã backlog / yêu cầu, ví dụ 'B01 · FR-01'
 */
function notImplemented_(ref) {
  throw new Error('Chức năng ' + ref + ' chưa xây (skeleton Sprint 3).');
}

/** Thời điểm hiện tại theo múi giờ hệ thống, dạng dd/MM/yyyy HH:mm:ss. */
function nowText_() {
  return Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'dd/MM/yyyy HH:mm:ss');
}

/** Mã Case dạng FV-XXXXXXXX (giống prototype). */
function newCaseId_() {
  return 'FV-' + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
}

/** Bọc kết quả trả về giao diện: { success, data | message }. */
function respond_(fn) {
  try {
    return { success: true, data: fn() };
  } catch (e) {
    console.error(e);
    return { success: false, message: e.message };
  }
}
