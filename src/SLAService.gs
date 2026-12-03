
/**
 * FIVITEL SERVICE DESK
 * Tra cứu cấu hình SLA
 */

function getActiveSLARules_() {
  return getRowsAsObjects_(APP_CONFIG.SHEETS.SLA)
    .filter(function (rule) {
      return String(rule['Trạng thái áp dụng'] || '').trim()
        === 'Đang áp dụng';
    });
}

function getSLARule_(caseType, issueGroup, priority) {
  const rules = getActiveSLARules_();

  const matches = rules.filter(function (rule) {
    return String(rule['Loại Case'] || '').trim()
        === String(caseType || '').trim() &&
      String(rule['Nhóm vấn đề'] || '').trim()
        === String(issueGroup || '').trim() &&
      (
        !priority ||
        String(rule['Mức độ ưu tiên'] || '').trim()
          === String(priority).trim()
      );
  });

  if (matches.length === 0) {
    throw new Error(
      'Không tìm thấy cấu hình SLA đang áp dụng cho: ' +
      caseType + ' / ' + issueGroup +
      (priority ? ' / ' + priority : '') +
      '. Hãy kiểm tra sheet Config_SLA.'
    );
  }

  if (matches.length > 1) {
    throw new Error(
      'Có nhiều cấu hình SLA trùng nhau cho: ' +
      caseType + ' / ' + issueGroup +
      '. Vui lòng kiểm tra sheet Config_SLA.'
    );
  }

  return matches[0];
}

function calculateSLADeadline_(createdAt, slaHours) {
  const hours = Number(slaHours);

  if (!Number.isFinite(hours) || hours < 0) {
    throw new Error('SLA (giờ) không hợp lệ.');
  }

  return new Date(
    new Date(createdAt).getTime() +
    hours * 60 * 60 * 1000
  );
}

function getPublicFormConfig() {
  const rules = getActiveSLARules_();

  const uniqueValues = function (field) {
    return Array.from(new Set(
      rules.map(function (rule) {
        return String(rule[field] || '').trim();
      }).filter(Boolean)
    ));
  };

  // Danh sách Loại Case từ SLA đang áp dụng
  const caseTypes = uniqueValues('Loại Case');

  // Danh sách Nhóm vấn đề từ SLA đang áp dụng
  const issueGroups = uniqueValues('Nhóm vấn đề');

  // Mapping Nhóm vấn đề theo từng Loại Case
  const issueGroupsByType = {};

  caseTypes.forEach(function (caseType) {
    const groups = rules
      .filter(function (rule) {
        return String(rule['Loại Case'] || '').trim() === caseType;
      })
      .map(function (rule) {
        return String(rule['Nhóm vấn đề'] || '').trim();
      })
      .filter(Boolean);

    issueGroupsByType[caseType] = Array.from(new Set(groups));
  });

  return {
    caseTypes: caseTypes,
    issueGroups: issueGroups,
    issueGroupsByType: issueGroupsByType,
    priorities: uniqueValues('Mức độ ưu tiên')
  };
}

function testSLAConfiguration() {
  const rules = getActiveSLARules_();

  if (rules.length === 0) {
    throw new Error('Không có quy tắc SLA nào đang áp dụng.');
  }

  const sample = rules[0];
  const now = new Date();

  const deadline = calculateSLADeadline_(
    now,
    sample['SLA (giờ)']
  );

  const result = {
    activeRuleCount: rules.length,
    sampleRule: {
      caseType: sample['Loại Case'],
      issueGroup: sample['Nhóm vấn đề'],
      priority: sample['Mức độ ưu tiên'],
      slaHours: sample['SLA (giờ)'],
      department: sample['Bộ phận phụ trách']
    },
    sampleDeadline: Utilities.formatDate(
      deadline,
      APP_CONFIG.TIMEZONE,
      'yyyy-MM-dd HH:mm:ss'
    )
  };

  console.log(JSON.stringify(result, null, 2));
  return result;
}

/* =====================================================
   TÍNH TÌNH TRẠNG SLA – DÙNG CHUNG CHO MỌI TRANG
===================================================== */

const SLA_WARN_RATIO_ = 0.8;   // từ 80% thời hạn trở đi là "Sắp hết hạn"

const SLA_LABELS_ = {
  NOT_STARTED: 'Chưa tính SLA',
  ON_TIME: 'Còn hạn',
  WARNING: 'Sắp hết hạn',
  OVERDUE: 'Đang trễ hạn',
  DONE_ON_TIME: 'Hoàn tất đúng hạn',
  DONE_LATE: 'Hoàn tất muộn',
  CANCELLED: 'Đã hủy'
};

/**
 * c: { status, deadline, doneAt, createdAt, start | slaStart }  (các mốc thời gian là mili-giây hoặc null)
 * Trả về { key, label }.
 */
function computeSla_(c, now) {
  const S = APP_CONFIG.CASE_STATUS;
  const status = String(c.status || '').trim();
  const make = function (key) { return { key: key, label: SLA_LABELS_[key] }; };

  if (status === S.CANCELLED) return make('CANCELLED');

  const deadline = c.deadline || null;
  if (!deadline) return make('NOT_STARTED');

  // Nhân viên đã làm xong (Chờ xác nhận hoàn tất / Hoàn tất): so giờ làm xong với hạn
  const finished = status === S.COMPLETED || status === S.WAITING_CONFIRMATION;
  if (finished && c.doneAt) {
    return c.doneAt <= deadline ? make('DONE_ON_TIME') : make('DONE_LATE');
  }

  if (now > deadline) return make('OVERDUE');

  const start = c.start || c.slaStart || c.createdAt;
  if (start && deadline > start && (now - start) / (deadline - start) >= SLA_WARN_RATIO_) {
    return make('WARNING');
  }

  return make('ON_TIME');
}

/**
 * Tự thêm cột (nếu sheet Cases chưa có) và trả về số thứ tự cột (bắt đầu từ 1).
 * Dùng cho cột "Bắt đầu SLA" để bạn không phải tự thêm bằng tay.
 */
function ensureCaseColumn_(sheet, name) {
  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
    .map(function (h) { return String(h).trim(); });
  const idx = headers.indexOf(name);
  if (idx !== -1) return idx + 1;
  sheet.getRange(1, lastCol + 1).setValue(name);
  return lastCol + 1;
}
