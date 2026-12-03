
/**
 * FIVITEL SERVICE DESK
 * Xác định bộ phận phụ trách theo cấu hình SLA
 */

function assignCase_(caseType, issueGroup, priority) {
  const rule = getSLARule_(caseType, issueGroup, priority);

  const department = String(
    rule['Bộ phận phụ trách'] || ''
  ).trim();

  if (!department) {
    throw new Error(
      'Quy tắc SLA chưa khai báo bộ phận phụ trách.'
    );
  }

  const slaHours = Number(rule['SLA (giờ)']);

  if (!Number.isFinite(slaHours) || slaHours < 0) {
    throw new Error(
      'Thời hạn SLA không hợp lệ trong Config_SLA.'
    );
  }

  return {
    department: department,
    staffId: '',
    staffName: '',
    email: '',
    assigned: false,
    slaHours: slaHours
  };
}

function testAssignmentConfiguration() {
  const rules = getActiveSLARules_();

  if (rules.length === 0) {
    throw new Error(
      'Không có quy tắc SLA đang áp dụng.'
    );
  }

  const rule = rules[0];

  const result = assignCase_(
    rule['Loại Case'],
    rule['Nhóm vấn đề'],
    rule['Mức độ ưu tiên']
  );

  console.log(JSON.stringify({
    testCase: {
      caseType: rule['Loại Case'],
      issueGroup: rule['Nhóm vấn đề'],
      priority: rule['Mức độ ưu tiên']
    },
    assignment: result
  }, null, 2));

  return result;
}
