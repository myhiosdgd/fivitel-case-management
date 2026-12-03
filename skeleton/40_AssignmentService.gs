/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 40_AssignmentService.gs – Phân công 3 lớp (Repository Data mục 2.3).
 * Bảng: EMPLOYEE, EMPLOYEE_SHIFT, EMPLOYEE_SKILL, CATEGORY_SKILL, ASSIGNMENT_WEIGHT
 */

/** Đọc trọng số T/R/K/H/V từ sheet Config_PhanCong. Đã cài đặt. */
function getAssignWeights_() {
  const w = {};
  readTable_('ASSIGN_CONFIG').forEach(function (r) {
    w[String(r['Mã tiêu chí']).trim()] = Number(r['Trọng số']) || 0;
  });
  return w;
}

/**
 * Lớp 2 – điểm 0–100 = Σ trọng số × điểm thành phần (mỗi thành phần 0–1). Đã cài đặt.
 * @param {{T:number,R:number,K:number,H:number,V:number}} parts
 */
function scoreCandidate_(parts, weights) {
  return ['T', 'R', 'K', 'H', 'V'].reduce(function (s, k) {
    return s + (weights[k] || 0) * (parts[k] || 0);
  }, 0);
}

/** B03 · FR-05 · BRULE-02, BRULE-11 – Lớp 1 lọc ràng buộc cứng, lớp 3 hàng đợi theo ưu tiên. */
function suggestAssignment(token, caseId) {
  return respond_(function () { notImplemented_('B03 · FR-05 – đề xuất nhân viên'); });
}

/** B03 · FR-04 · UC-06 · SCR-16 – Quản lý xác nhận; chọn khác đề xuất phải có lý do. */
function confirmAssignment(token, caseId, employeeId, reason) {
  return respond_(function () { notImplemented_('B03 · FR-04 – xác nhận phân công'); });
}

/** B14 · FR-19 · SCR-17 – Quản lý chỉnh 5 trọng số, tổng phải bằng 100. */
function updateAssignWeights(token, weights) {
  return respond_(function () { notImplemented_('B14 · FR-19 – chỉnh trọng số'); });
}
