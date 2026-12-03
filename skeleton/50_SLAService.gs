/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 50_SLAService.gs – Thời hạn SLA và nhắc việc (Repository Data mục 2.4).
 * Bảng: SLA_POLICY (sheet Config_SLA), CASE_RECORD
 */

/** Đọc quy tắc SLA đang áp dụng. Đã cài đặt. */
function getActiveSlaRules_() {
  return readTable_('SLA').filter(function (r) {
    return String(r['Trạng thái áp dụng']).trim() === 'Đang áp dụng';
  });
}

/**
 * SLA_Due_At = SLA_Start_At + số giờ SLA (FR-08). Đã cài đặt.
 * Số giờ trong sheet có thể viết dấu phẩy, ví dụ "0,25".
 */
function calcSlaDue_(startAt, slaHours) {
  const hours = Number(String(slaHours).replace(',', '.'));
  if (!(hours > 0)) throw new Error('Số giờ SLA không hợp lệ: ' + slaHours);
  return new Date(startAt.getTime() + hours * 3600 * 1000);
}

/** B06 · FR-09 · BRULE-03 – Job định kỳ: Sắp hết hạn (80%), Đang trễ hạn, nhắc 15 phút. */
function checkSlaJob() {
  notImplemented_('B06 · FR-09 – quét SLA định kỳ');
}

/**
 * B06 · FR-09 – Cài trigger 5 phút cho checkSlaJob.
 * KHÔNG chạy trên dữ liệu thật trước khi đổi email trong sheet sang địa chỉ của nhóm.
 */
function installSlaTrigger() {
  notImplemented_('B06 · FR-09 – cài trigger nhắc SLA');
}

/** B14 · FR-15 · SCR-17 – Quản lý sửa số giờ / bật tắt quy tắc SLA. */
function updateSlaRule(token, rowNumber, hours, active) {
  return respond_(function () { notImplemented_('B14 · FR-15 – cấu hình SLA'); });
}
