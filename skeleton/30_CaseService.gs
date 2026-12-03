/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 30_CaseService.gs – Vòng đời Case: tạo, phân loại, xử lý, đóng, hủy, mở lại, đánh giá.
 * Bảng: CASE_RECORD, GUEST, CUSTOMER_FEEDBACK (sheet Cases), CASE_HISTORY
 */

/**
 * Chuyển trạng thái hợp lệ (Repository Data mục 2.2). Đã cài đặt ở skeleton
 * để mọi chức năng Sprint 4 dùng chung một bảng chuyển trạng thái.
 */
function getTransitions_() {
  const S = APP_CONFIG.CASE_STATUS;
  const t = {};
  t[S.NEW]                  = [S.PENDING_ASSIGNMENT, S.CANCELLED];
  t[S.PENDING_ASSIGNMENT]   = [S.ASSIGNED, S.CANCELLED];
  t[S.ASSIGNED]             = [S.PROCESSING, S.PENDING_ASSIGNMENT];
  t[S.PROCESSING]           = [S.WAITING_CONFIRMATION];
  t[S.WAITING_CONFIRMATION] = [S.COMPLETED, S.PROCESSING];
  t[S.COMPLETED]            = [S.PENDING_ASSIGNMENT];   // mở lại trong 24 giờ (BRULE-09)
  t[S.CANCELLED]            = [];
  return t;
}

function assertTransition_(from, to) {
  const allowed = getTransitions_()[from] || [];
  if (allowed.indexOf(to) === -1) {
    throw new Error('Không thể chuyển Case từ "' + from + '" sang "' + to + '"');
  }
}

/** B01 · FR-01 · UC-02 · SCR-01 – Khách gửi yêu cầu qua QR/Web. */
function submitGuestCase(data) {
  return respond_(function () { notImplemented_('B01 · FR-01 – khách tạo Case'); });
}

/** B01 · FR-02 · UC-02 · SCR-12 – Lễ tân tạo Case thay khách. */
function receptionCreateCase(token, data) {
  return respond_(function () { notImplemented_('B01 · FR-02 – Lễ tân tạo Case'); });
}

/** B02 · FR-03 · UC-05 · SCR-08 – Lễ tân phân loại Case "Khác" (BRULE-08). */
function classifyCase(token, caseId, department) {
  return respond_(function () { notImplemented_('B02 · FR-03 – phân loại Case Khác'); });
}

/** B04 · FR-06 · UC-04 · SCR-19 – Nhân viên tiếp nhận / gửi kết quả. */
function staffUpdateCase(token, caseId, action, resolution) {
  return respond_(function () { notImplemented_('B04 · FR-06 – nhân viên cập nhật Case'); });
}

/** B05 · FR-07 · UC-09 · SCR-07 – Xem lịch sử xử lý (chỉ đọc). */
function getCaseHistory(token, caseId) {
  return respond_(function () { notImplemented_('B05 · FR-07 – lịch sử Case'); });
}

/** B09 · FR-11 · UC-08 · SCR-02, SCR-03 – Khách tra cứu bằng mã Case + Gmail. */
function trackCase(caseId, email) {
  return respond_(function () { notImplemented_('B09 · FR-11 – tra cứu Case'); });
}

/** B09 · FR-11 · UC-07 · SCR-05 – Khách đánh giá Case đã Hoàn tất (1 lần). */
function submitFeedback(caseId, email, rating, comment) {
  return respond_(function () { notImplemented_('B09 · FR-11 – đánh giá'); });
}

/** B10 · FR-14 · UC-12 · SCR-10 – Lễ tân xác nhận kết quả và đóng Case (BRULE-06, BRULE-10). */
function closeCase(token, caseId, outcome, note) {
  return respond_(function () { notImplemented_('B10 · FR-14 – đóng Case'); });
}

/** B11 · FR-16, FR-18 · UC-13 · SCR-11 – Mở lại trong 24 giờ hoặc tạo Case liên kết (BRULE-09). */
function reopenCase(token, caseId, note) {
  return respond_(function () { notImplemented_('B11 · FR-16/FR-18 – mở lại Case'); });
}

/** B17 · FR-17 · UC-03 · SCR-04, SCR-09 – Hủy Case chưa phân công (BRULE-07). */
function cancelCase(caseId, emailOrToken, reason) {
  return respond_(function () { notImplemented_('B17 · FR-17 – hủy Case'); });
}
