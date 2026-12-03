/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 70_ReportService.gs – Dashboard và báo cáo (RPT-01, RPT-02).
 * Backlog B12 · FR-12 · UC-11 · SCR-13, SCR-15
 */

/**
 * Số Case theo trạng thái – đã cài đặt để kiểm tra luồng UI → Backend → Database.
 * Sprint 4 mở rộng: theo loại, bộ phận, tỷ lệ đúng hạn (không tính Đã hủy), CSAT, hiệu suất.
 */
function getStatusSummary() {
  return respond_(function () {
    const counts = {};
    Object.keys(APP_CONFIG.CASE_STATUS).forEach(function (k) {
      counts[APP_CONFIG.CASE_STATUS[k]] = 0;
    });
    readTable_('CASES').forEach(function (r) {
      const s = String(r['Trạng thái']).trim();
      if (counts[s] !== undefined) counts[s]++;
    });
    return counts;
  });
}

/** B12 · FR-12 – Dashboard Quản lý theo kỳ. */
function getManagerDashboard(token, fromDate, toDate) {
  return respond_(function () { notImplemented_('B12 · FR-12 – dashboard Quản lý'); });
}
