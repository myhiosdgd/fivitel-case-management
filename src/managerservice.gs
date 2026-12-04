/**
 * FIVITEL SERVICE DESK
 * Quản lý: dashboard toàn quyền, giám sát SLA, giám sát nhân viên,
 * xác nhận phân công, cấu hình SLA, nhắc quá hạn SLA qua email.
 * Phụ trách: MY
 *
 * BẢN SỬA: đề xuất phân công theo thứ tự ưu tiên (không cộng điểm trọng số).
 * Dùng lại các hàm có sẵn của nhóm:
 *   APP_CONFIG, getSheet_, getRowsAsObjects_, login,
 *   staffEnsureHistorySheet_, staffAppendHistory_
 * Cần config.gs đã có CASE_STATUS: PENDING_ASSIGNMENT, ASSIGNED.
 */

const MANAGER_ROLES_ = ['manager'];   // MVP không có Admin; tài khoản "Admin" cũ được đổi thành Quản lý khi đăng nhập
const SESSION_HOURS_ = 6;

/** Hai người rảnh chênh nhau dưới số phút này được coi là NGANG NHAU, rồi xét tiêu chí kế tiếp */
const IDLE_TOLERANCE_MIN_ = 15;
/** Số Case tối đa mặc định nếu sheet NhanVien không ghi "Tải tối đa (Case)" */
const DEFAULT_MAX_LOAD_ = 3;

/* ================= PHIÊN ĐĂNG NHẬP CỦA QUẢN LÝ ================= */

function managerLogin(username, password) {
  const result = login(username, password);
  if (!result || !result.success) return result;
  const role = String(result.role || '').toLowerCase();
  if (MANAGER_ROLES_.indexOf(role) === -1) {
    return { success: false, message: 'Tài khoản này không có quyền vào trang Quản lý.' };
  }
  const token = Utilities.getUuid();
  const session = { username: String(username).trim(), name: result.name, role: role };
  CacheService.getScriptCache().put('mgr_' + token, JSON.stringify(session), SESSION_HOURS_ * 3600);
  return { success: true, token: token, name: result.name, role: role };
}

function createFivitelManagerSession_(account, role) {
  const r = String(role || '').trim().toLowerCase();
  if (MANAGER_ROLES_.indexOf(r) === -1) throw new Error('Chỉ tạo phiên này cho tài khoản Quản lý.');
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const session = {
    username: text_(account['Tên đăng nhập']),
    name: text_(account['Họ tên']) || text_(account['Tên đăng nhập']),
    role: r
  };
  CacheService.getScriptCache().put('mgr_' + token, JSON.stringify(session), SESSION_HOURS_ * 3600);
  return token;
}

function managerLogout(token) {
  CacheService.getScriptCache().remove('mgr_' + token);
  return true;
}

function requireManager_(token) {
  const raw = token ? CacheService.getScriptCache().get('mgr_' + token) : null;
  if (!raw) throw new Error('PHIEN_HET_HAN: Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  const session = JSON.parse(raw);
  if (MANAGER_ROLES_.indexOf(session.role) === -1) throw new Error('Bạn không có quyền thực hiện thao tác này.');
  CacheService.getScriptCache().put('mgr_' + token, raw, SESSION_HOURS_ * 3600);
  return session;
}

/* ================= ĐỌC DỮ LIỆU TỪ GOOGLE SHEETS ================= */

function toTime_(value) {
  if (value === '' || value === null || value === undefined) return null;
  if (value instanceof Date) return value.getTime();
  const t = new Date(value).getTime();
  return isNaN(t) ? null : t;
}
function text_(value) { return String(value === null || value === undefined ? '' : value).trim(); }

/** Đúng hạn theo kết quả SLA lần đầu (không đổi khi xử lý lại / mở lại); Case cũ chưa có cột này thì so giờ làm xong với hạn. */
function isOnTimeFirst_(c) {
  return c.firstSla ? c.firstSla === 'Đúng hạn' : c.doneAt <= c.deadline;
}

function isClosedStatus_(status) {
  const s = text_(status);
  return s === APP_CONFIG.CASE_STATUS.COMPLETED || s === APP_CONFIG.CASE_STATUS.CANCELLED;
}

function readCases_() {
  return getRowsAsObjects_(APP_CONFIG.SHEETS.CASES).map(function (r) {
    const rating = Number(r['Đánh giá']);
    return {
      code: text_(r['Mã Case']),
      room: text_(r['Phòng']),
      guest: text_(r['Khách']),
      email: text_(r['Email']),
      type: text_(r['Loại Case']),
      group: text_(r['Nhóm vấn đề']),
      status: text_(r['Trạng thái']),
      dept: text_(r['Bộ phận phụ trách']),
      assignee: text_(r['Người phụ trách']),
      createdAt: toTime_(r['Tạo lúc']),
      deadline: toTime_(r['Hạn SLA']),
      doneAt: toTime_(r['Hoàn tất lúc']),
      slaStart: toTime_(r['Bắt đầu SLA']),
      rating: rating >= 1 && rating <= 5 ? rating : null,
      comment: text_(r['Góp ý']),
      desc: text_(r['Mô tả']),
      result: text_(r['Kết quả xử lý']),
      priority: text_(r['Mức độ ưu tiên']),
      assignedAt: toTime_(r['Phân công lúc']),
      closedAt: toTime_(r['Đóng lúc']),
      confirmResult: text_(r['Kết quả xác nhận']),
      dissatisfied: text_(r['Không hài lòng']) === 'Có',
      reworkCount: Number(r['Số lần xử lý lại']) || 0,
      reopenCount: Number(r['Số lần mở lại']) || 0,
      related: text_(r['Case liên quan']),
      complained: text_(r['Nhân viên bị phàn nàn']),
      score: r['Điểm phân công'] === '' ? null : Number(r['Điểm phân công']),
      overrideReason: text_(r['Lý do chọn khác']),
      firstSla: text_(r['Kết quả SLA lần đầu'])
    };
  }).filter(function (c) { return c.code; });
}

/** Ca làm HÔM NAY của từng nhân viên, đọc từ sheet LichCa. Trả về {EMP004:'Sáng', ...} */
function readTodayShifts_() {
  const today = Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'yyyy-MM-dd');
  const map = {};
  let rows = [];
  try { rows = getRowsAsObjects_(APP_CONFIG.SHEETS.LICH_CA); } catch (e) { return map; }
  rows.forEach(function (r) {
    const d = r['Ngày'] instanceof Date
      ? Utilities.formatDate(r['Ngày'], APP_CONFIG.TIMEZONE, 'yyyy-MM-dd')
      : text_(r['Ngày']).substring(0, 10);
    if (d === today) map[text_(r['Mã nhân viên'])] = text_(r['Ca']);
  });
  return map;
}

/** Danh sách nhân viên: lấy từ sheet NhanVien (không dùng Accounts để chứa thông tin phân công) */
function readStaff_() {
  const shiftsToday = readTodayShifts_();
  const accounts = {};
  getRowsAsObjects_(APP_CONFIG.SHEETS.ACCOUNTS).forEach(function (a) {
    const code = text_(a['Mã nhân viên']);
    if (code) accounts[code] = a;
  });

  return getRowsAsObjects_(APP_CONFIG.SHEETS.NHAN_VIEN)
    .filter(function (r) { return text_(r['Mã nhân viên']); })
    .map(function (r) {
      const code = text_(r['Mã nhân viên']);
      const acc = accounts[code];
      const today = shiftsToday[code];
      const off = today === 'Nghỉ' || today === 'Phép';
      const ready = text_(r['Sẵn sàng']).toLowerCase();
      const state = text_(r['Trạng thái']).toLowerCase();
      return {
        code: code,
        name: text_(r['Họ tên']),
        username: acc ? text_(acc['Tên đăng nhập']) : '',
        gmail: (acc && text_(acc['Gmail'])) || text_(r['Gmail']),
        dept: text_(r['Bộ phận']),
        shift: today && !off ? today : text_(r['Ca làm']),
        available: !(ready === 'không' || ready === 'khong' || ready === 'no' || ready === 'false') &&
          state.indexOf('nghỉ') === -1 && !off,
        exp: Number(r['Kinh nghiệm (năm)']) || 0,
        skills: text_(r['Kỹ năng']),
        skillMap: parseSkills_(r['Kỹ năng']),
        level: text_(r['Cấp độ']) || 'Chính thức',
        zone: text_(r['Khu vực']),
        maxLoad: Number(r['Tải tối đa (Case)']) || DEFAULT_MAX_LOAD_,
        hasAccount: !!acc
      };
    });
}

function readSLARules_() {
  const sheet = getSheet_(APP_CONFIG.SHEETS.SLA);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const h = values[0].map(function (x) { return text_(x); });
  const col = function (name) { return h.indexOf(name); };
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row.some(function (c) { return c !== '' && c !== null; })) continue;
    out.push({
      row: i + 1,
      type: text_(row[col('Loại Case')]),
      group: text_(row[col('Nhóm vấn đề')]),
      priority: text_(row[col('Mức độ ưu tiên')]),
      hours: Number(row[col('SLA (giờ)')]) || 0,
      dept: text_(row[col('Bộ phận phụ trách')]),
      active: text_(row[col('Trạng thái áp dụng')]),
      note: col('Ghi chú') >= 0 ? text_(row[col('Ghi chú')]) : '',
      skill: col('Kỹ năng yêu cầu') >= 0 ? text_(row[col('Kỹ năng yêu cầu')]) : ''
    });
  }
  return out;
}

/** SLA của một Case, tính bằng phút (0 nếu không tìm thấy quy tắc) */
function slaMinutesFor_(c, rules) {
  const r = rules.find(function (x) {
    return x.type === c.type && x.group === c.group && x.active === 'Đang áp dụng';
  });
  return r ? Math.round(r.hours * 60) : 0;
}

/* ================= THỐNG KÊ PHÂN CÔNG TỪ Case_History ================= */

/**
 * Từ lịch sử, lấy cho từng nhân viên (khóa = họ tên viết thường):
 *  assigned : lần được giao việc gần nhất
 *  released : lần gần nhất gửi "Chờ xác nhận hoàn tất" (tức là đã làm xong phần việc của mình)
 *  shift    : số Case được giao trong ca hiện tại
 */
function readAssignStats_(now) {
  const stats = { assigned: {}, released: {}, shift: {} };
  let rows = [];
  try { rows = getRowsAsObjects_(APP_CONFIG.SHEETS.HISTORY); } catch (e) { return stats; }
  const winStart = shiftWindow_(now).start;

  rows.forEach(function (h) {
    const t = toTime_(h['Action_At']);
    if (!t) return;

    if (text_(h['Action_Type']) === 'Phân công') {
      const m = /giao cho (.+?)(?: \(| \||$)/.exec(text_(h['Action_Detail']));
      if (!m) return;
      const name = m[1].trim().toLowerCase();
      stats.assigned[name] = Math.max(stats.assigned[name] || 0, t);
      if (t >= winStart) stats.shift[name] = (stats.shift[name] || 0) + 1;
    } else if (text_(h['Status_Code']) === APP_CONFIG.CASE_STATUS.WAITING_CONFIRMATION) {
      const name = text_(h['Actor']).toLowerCase();
      if (name) stats.released[name] = Math.max(stats.released[name] || 0, t);
    }
  });
  return stats;
}

/* ================= CA LÀM VIỆC ================= */

/** Ca hiện tại: sáng 6–14h, chiều 14–22h, đêm 22–6h. Trả về tên ca, giờ bắt đầu, giờ kết thúc (ms) */
function shiftWindow_(now) {
  const tz = APP_CONFIG.TIMEZONE;
  const h = Number(Utilities.formatDate(new Date(now), tz, 'H'));
  const m = Number(Utilities.formatDate(new Date(now), tz, 'm'));
  const min = h * 60 + m;
  let name, since, until;
  if (h >= 6 && h < 14) { name = 'sáng'; since = min - 360; until = 840 - min; }
  else if (h >= 14 && h < 22) { name = 'chiều'; since = min - 840; until = 1320 - min; }
  else {
    name = 'đêm';
    since = h >= 22 ? min - 1320 : min + 120;
    until = h >= 22 ? 1440 - min + 360 : 360 - min;
  }
  return { name: name, start: now - since * 60000, end: now + until * 60000 };
}

function currentShift_(now) { return shiftWindow_(now).name; }

function nextShiftName_(name) { return name === 'sáng' ? 'chiều' : name === 'chiều' ? 'đêm' : 'sáng'; }

function sameStaff_(assignee, s) {
  const a = text_(assignee).toLowerCase();
  return !!a && (a === s.name.toLowerCase() || a === s.code.toLowerCase() || a === s.username.toLowerCase());
}

function fmtMinutes_(m) {
  if (m < 60) return m + ' phút';
  const h = Math.floor(m / 60), r = m % 60;
  return h + ' giờ' + (r ? ' ' + r + ' phút' : '');
}

/* ================= ĐỀ XUẤT PHÂN CÔNG TỐI ƯU – MÔ HÌNH 3 LỚP (FR-05, FR-19, BRULE-02, BRULE-11) ================= */

const DEFAULT_WEIGHTS_ = { T: 30, R: 25, K: 20, H: 15, V: 10 };
const WEIGHT_NAMES_ = {
  T: 'Tải công việc hiện tại', R: 'Thời gian rảnh', K: 'Kỹ năng phù hợp',
  H: 'Hiệu suất 30 ngày', V: 'Vị trí / khu vực'
};
const PRIORITY_RANK_ = { 'khẩn cấp': 3, 'cao': 2, 'bình thường': 1 };

function priorityRank_(p) { return PRIORITY_RANK_[text_(p).toLowerCase()] || 1; }

/** "Điện, Nước (phụ)" -> { 'điện': 1, 'nước': 0.5 }. Kỹ năng ghi "(phụ)" là kỹ năng phụ. */
function parseSkills_(value) {
  const map = {};
  text_(value).split(/[,;\n]/).forEach(function (item) {
    const t = item.trim();
    if (!t) return;
    const secondary = /\(\s*phụ\s*\)/i.test(t);
    const name = t.replace(/\(.*?\)/g, '').trim().toLowerCase();
    if (name) map[name] = secondary ? 0.5 : 1;
  });
  return map;
}

/** Tầng của phòng (501 -> 5). Khu vực nhân viên ghi danh sách tầng, ví dụ "4,5" hoặc "Tầng 5". */
function zoneScore_(room, zone) {
  const floor = Math.floor(Number(String(room).replace(/\D/g, '')) / 100);
  const floors = (text_(zone).match(/\d+/g) || []).map(Number);
  if (!floor || !floors.length) return 0.5;
  if (floors.indexOf(floor) !== -1) return 1;
  if (floors.some(function (f) { return Math.abs(f - floor) === 1; })) return 0.5;
  return 0;
}

/** Hiệu suất 30 ngày = trung bình (tỷ lệ đúng hạn, CSAT/5). Nhân viên chưa có dữ liệu: 0,7. */
function performanceScore_(s, cases, now) {
  const since = now - 30 * 86400000;
  const done = cases.filter(function (x) {
    return sameStaff_(x.assignee, s) && x.doneAt && x.doneAt >= since && x.deadline;
  });
  if (!done.length) return 0.7;
  const onTime = done.filter(isOnTimeFirst_).length / done.length;
  const rated = done.filter(function (x) { return x.rating; });
  if (!rated.length) return onTime;
  const csat = rated.reduce(function (t, x) { return t + x.rating; }, 0) / rated.length / 5;
  return (onTime + csat) / 2;
}

/**
 * LỚP 1 – RÀNG BUỘC CỨNG (loại khỏi danh sách, kèm lý do):
 *   khác bộ phận · đang nghỉ/không sẵn sàng · không thuộc ca hiện tại ·
 *   còn ít thời gian trong ca hơn min(SLA, 120 phút) · đã đủ tải tối đa ·
 *   thiếu kỹ năng bắt buộc của nhóm vấn đề · nhân viên Thử việc với Case Khiếu nại/Khẩn cấp ·
 *   nhân viên bị khách phàn nàn ở Case mở lại.
 * LỚP 2 – CHẤM ĐIỂM 0–100 = wT·T + wR·R + wK·K + wH·H + wV·V
 *   T = 1 − tải/tải tối đa · R = min(phút rảnh/60, 1) · K = 1 chính, 0,5 phụ, 0 không có
 *   H = hiệu suất 30 ngày · V = 1 cùng tầng, 0,5 tầng kề, 0 xa (thiếu dữ liệu K, V = 0,5).
 * LỚP 3 – HÀNG ĐỢI: xử lý ở getManagerData (ưu tiên cao trước, cộng tải tạm sau mỗi đề xuất).
 * Kết quả chỉ là ĐỀ XUẤT – Quản lý xác nhận, chọn người khác phải nhập lý do.
 */
function suggestStaff_(c, staff, cases, now, stats, slaMinutes, ctx) {
  ctx = ctx || {};
  const W = ctx.weights || getAssignWeights_();
  const extraLoad = ctx.extraLoad || {};
  const rule = ctx.rule || null;
  const win = shiftWindow_(now);
  const need = Math.min(slaMinutes || 0, 120);
  const S = APP_CONFIG.CASE_STATUS;
  const isComplaint = text_(c.type).toLowerCase().indexOf('khiếu nại') === 0;
  const isUrgent = priorityRank_(c.priority || (rule && rule.priority)) === 3;
  const reqSkill = rule && rule.skill ? rule.skill.toLowerCase() : '';
  const cands = [], excluded = [];

  staff.forEach(function (s) {
    if (!c.dept || s.dept.toLowerCase() !== c.dept.toLowerCase()) return;   // khác bộ phận: bỏ qua

    const key = s.name.toLowerCase();
    const mine = cases.filter(function (x) { return sameStaff_(x.assignee, s); });
    const open = mine.filter(function (x) { return !isClosedStatus_(x.status) && x.status !== S.WAITING_CONFIRMATION; });
    const load = open.length + (extraLoad[key] || 0);
    const hasSkillData = Object.keys(s.skillMap).length > 0;

    const why = [];
    const shiftText = s.shift.toLowerCase();
    if (!s.available) why.push('đang nghỉ / không sẵn sàng');
    if (shiftText && shiftText.indexOf(win.name) === -1) {
      why.push('không thuộc ca ' + win.name);
    } else if (need && shiftText.indexOf(nextShiftName_(win.name)) === -1) {
      const left = Math.round((win.end - now) / 60000);
      if (left < need) why.push('sắp hết ca (còn ' + left + ' phút)');
    }
    if (load >= s.maxLoad) why.push('đã đủ ' + s.maxLoad + ' Case');
    if (reqSkill && hasSkillData && !s.skillMap[reqSkill]) why.push('thiếu kỹ năng ' + rule.skill);
    if ((isComplaint || isUrgent) && s.level.toLowerCase() === 'thử việc') why.push('nhân viên Thử việc không nhận Case Khiếu nại/Khẩn cấp');
    if (c.complained && c.complained.toLowerCase() === key) why.push('khách đã phàn nàn về nhân viên này');
    if (why.length) { excluded.push({ code: s.code, name: s.name, why: why.join(', ') }); return; }

    let freeSince = win.start;
    mine.forEach(function (x) { if (x.doneAt) freeSince = Math.max(freeSince, x.doneAt); });
    freeSince = Math.max(freeSince, stats.released[key] || 0, stats.assigned[key] || 0);
    const idle = Math.max(0, Math.round((now - freeSince) / 60000));

    const x = {
      T: Math.max(0, 1 - load / s.maxLoad),
      R: Math.min(idle / 60, 1),
      K: !reqSkill || !hasSkillData ? 0.5 : s.skillMap[reqSkill],
      H: performanceScore_(s, cases, now),
      V: zoneScore_(c.room, s.zone)
    };
    const score = Math.round(W.T * x.T + W.R * x.R + W.K * x.K + W.H * x.H + W.V * x.V);

    cands.push({
      code: s.code, name: s.name, level: s.level, idle: idle, load: load,
      shiftCount: stats.shift[key] || 0, exp: s.exp,
      T: round2_(x.T), R: round2_(x.R), K: round2_(x.K), H: round2_(x.H), V: round2_(x.V), score: score
    });
  });

  cands.sort(function (a, b) {
    return (b.score - a.score) || (a.load - b.load) || (b.idle - a.idle) || (a.code < b.code ? -1 : 1);
  });

  const top = cands[0], second = cands[1];
  let reason;
  if (!top) {
    const inDept = staff.some(function (s) { return c.dept && s.dept.toLowerCase() === c.dept.toLowerCase(); });
    reason = !inDept
      ? 'Bộ phận "' + (c.dept || 'chưa xác định') + '" chưa có nhân viên trong sheet NhanVien. Quản lý tự xử lý hoặc giao cho nhân viên Chính thức phù hợp và ghi lý do.'
      : 'Không có nhân viên thỏa mọi ràng buộc cứng (' + excluded.map(function (e) { return e.name + ': ' + e.why; }).slice(0, 3).join('; ') + '). Quản lý phân công thủ công và ghi lý do.';
  } else {
    reason = top.name + ' có điểm phù hợp cao nhất: ' + top.score + '/100 (tải ' + top.T + ', rảnh ' + top.R +
      ', kỹ năng ' + top.K + ', hiệu suất ' + top.H + ', khu vực ' + top.V + ')' +
      (second ? '; người kế tiếp ' + second.name + ' ' + second.score + ' điểm.' : '; là người duy nhất đủ điều kiện.');
  }

  return {
    code: top ? top.code : '', name: top ? top.name : '', score: top ? top.score : null,
    reason: reason, weights: W, cands: cands.slice(0, 6), excluded: excluded
  };
}

function round2_(v) { return Math.round(v * 100) / 100; }

function ruleFor_(c, rules) {
  return rules.find(function (x) { return x.type === c.type && x.group === c.group && x.active === 'Đang áp dụng'; }) || null;
}

/** Lớp 3: xếp hàng đợi Chờ phân công theo ưu tiên rồi thời gian chờ; cộng tải tạm sau mỗi đề xuất. */
function buildAssignmentQueue_(cases, staff, rules, now, stats) {
  const weights = getAssignWeights_();
  const extraLoad = {};
  return cases.filter(function (c) {
    return c.status === APP_CONFIG.CASE_STATUS.PENDING_ASSIGNMENT && !c.assignee;
  }).sort(function (a, b) {
    return (priorityRank_(b.priority) - priorityRank_(a.priority)) || ((a.createdAt || 0) - (b.createdAt || 0));
  }).map(function (c, i) {
    const rule = ruleFor_(c, rules);
    const sg = suggestStaff_(c, staff, cases, now, stats, rule ? Math.round(rule.hours * 60) : 0,
      { weights: weights, extraLoad: extraLoad, rule: rule });
    if (sg.name) extraLoad[sg.name.toLowerCase()] = (extraLoad[sg.name.toLowerCase()] || 0) + 1;
    return { code: c.code, order: i + 1, priority: c.priority || (rule && rule.priority) || 'Bình thường', suggestion: sg };
  });
}

/* ================= DỮ LIỆU CHO TRANG QUẢN LÝ ================= */

function getManagerData(token) {
  const user = requireManager_(token);
  const now = Date.now();
  const cases = readCases_();
  const staff = readStaff_();
  const rules = readSLARules_();
  const stats = readAssignStats_(now);
  cases.forEach(function (c) { c.slaKey = computeSla_(c, now).key; });
  const warnings = [];

  if (!staff.length) warnings.push('Sheet NhanVien chưa có dữ liệu nhân viên, nên chưa đề xuất được người xử lý.');
  const noAccount = staff.filter(function (s) { return !s.hasAccount; }).length;
  if (staff.length && noAccount) warnings.push(noAccount + ' nhân viên chưa có tài khoản đăng nhập trong sheet Accounts (họ chưa thể nhận việc trên hệ thống).');

  // Hàng đợi Chờ phân công (đã sắp theo ưu tiên + thời gian chờ, có cộng tải tạm)
  const pending = buildAssignmentQueue_(cases, staff, rules, now, stats);

  return {
    now: now,
    user: { name: user.name, role: user.role },
    statuses: APP_CONFIG.CASE_STATUS,
    cases: cases,
    staff: staff.map(function (s) {
      return { code: s.code, name: s.name, gmail: s.gmail ? 'có' : '', dept: s.dept, shift: s.shift, available: s.available, exp: s.exp, level: s.level, zone: s.zone, skills: s.skills };
    }),
    weights: getAssignWeights_(),
    weightNames: WEIGHT_NAMES_,
    accounts: listAccounts_(),
    kpi: assignmentKpi_(cases, now),
    rules: APP_CONFIG.RULES,
    pending: pending,
    slaRules: rules,
    warnings: warnings,
    shift: currentShift_(now)
  };
}

/* ================= GHI DỮ LIỆU ================= */

function caseRowNumber_(sheet, code) {
  const values = sheet.getDataRange().getValues();
  const h = values[0].map(function (x) { return text_(x); });
  const col = h.indexOf('Mã Case');
  for (let i = 1; i < values.length; i++) if (text_(values[i][col]) === code) return { row: i + 1, headers: h };
  throw new Error('Không tìm thấy Case ' + code + '.');
}
function setCaseFields_(code, fields) {
  const sheet = getSheet_(APP_CONFIG.SHEETS.CASES);
  const found = caseRowNumber_(sheet, code);
  setRowFields_(sheet, found.row, fields);   // tự thêm cột nếu sheet chưa có
}

/**
 * Quản lý xác nhận phân công.
 * - Kiểm tra lại điều kiện ngay lúc xác nhận (đúng bộ phận, đang sẵn sàng).
 * - Nếu chọn người KHÁC với đề xuất của hệ thống thì BẮT BUỘC nhập lý do; lý do được lưu vào lịch sử.
 */
function confirmAssignment(token, caseCode, staffCode, reason) {
  const user = requireManager_(token);
  reason = text_(reason);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cases = readCases_();
    const c = cases.find(function (x) { return x.code === String(caseCode); });
    if (!c) throw new Error('Không tìm thấy Case ' + caseCode + '.');
    if (isClosedStatus_(c.status)) throw new Error('Case ' + caseCode + ' đã đóng, không thể phân công.');
    if (c.status !== APP_CONFIG.CASE_STATUS.PENDING_ASSIGNMENT) {
      throw new Error('Chỉ phân công Case đang ở trạng thái Chờ phân công (Case ' + caseCode + ' đang ở "' + c.status + '").');
    }
    if (c.assignee) throw new Error('Case ' + caseCode + ' đã có người phụ trách (' + c.assignee + ').');

    const staff = readStaff_();
    const s = staff.find(function (x) { return x.code === String(staffCode); });
    if (!s) throw new Error('Không tìm thấy nhân viên ' + staffCode + '.');
    // Khác bộ phận: cho phép khi Quản lý ghi lý do (UC-06, TC-12); lý do lưu vào lịch sử
    const crossDept = !!(c.dept && s.dept && c.dept.toLowerCase() !== s.dept.toLowerCase());
    if (crossDept && !reason) {
      throw new Error(s.name + ' thuộc bộ phận ' + s.dept + ', khác bộ phận ' + c.dept + ' của Case. Nếu vẫn giao, vui lòng nhập lý do ở ô ghi chú.');
    }
    if (!s.available) throw new Error(s.name + ' đang nghỉ / không sẵn sàng.');

    // So với đề xuất của hệ thống tại thời điểm xác nhận
    const now = Date.now();
    const rules = readSLARules_();
    const rule = ruleFor_(c, rules);
    const sg = suggestStaff_(c, staff, cases, now, readAssignStats_(now), rule ? Math.round(rule.hours * 60) : 0, { rule: rule });

    // BRULE-11: không được giao dù Quản lý chọn tay
    const isComplaint = text_(c.type).toLowerCase().indexOf('khiếu nại') === 0;
    const isUrgent = priorityRank_(c.priority || (rule && rule.priority)) === 3;
    if ((isComplaint || isUrgent) && s.level.toLowerCase() === 'thử việc') {
      throw new Error(s.name + ' đang Thử việc, không được giao Case Khiếu nại hoặc Khẩn cấp (BRULE-11).');
    }
    if (c.complained && c.complained.toLowerCase() === s.name.toLowerCase()) {
      throw new Error('Khách đã phàn nàn về ' + s.name + ' ở Case này, không giao lại cho nhân viên này (BRULE-11).');
    }

    // Chọn tay người bị hệ thống loại (đủ tải, ngoài ca, sắp hết ca...): phải ghi lý do để xác nhận
    const ex = (sg.excluded || []).find(function (e) { return e.code === s.code; });
    if (ex && !reason) {
      throw new Error(s.name + ' đang bị loại khỏi đề xuất vì: ' + ex.why + '. Nếu vẫn giao, vui lòng nhập lý do ở ô ghi chú.');
    }

    const changed = !!sg.code && sg.code !== s.code;
    if (changed && !reason) {
      throw new Error('Bạn chọn người khác với đề xuất (' + sg.name + '). Vui lòng nhập lý do ở ô ghi chú.');
    }
    if (!sg.code && !reason) {
      throw new Error('Không có nhân viên thỏa mọi ràng buộc cứng. Vui lòng nhập lý do khi phân công thủ công.');
    }
    const chosen = sg.cands.find(function (k) { return k.code === s.code; });

    const fields = {
      'Người phụ trách': s.name,
      'Phân công lúc': new Date(),
      'Điểm phân công': chosen ? chosen.score : '',
      'Lý do chọn khác': changed || !sg.code || crossDept ? reason : ''
    };
    if (!c.dept && s.dept) fields['Bộ phận phụ trách'] = s.dept;
    if (APP_CONFIG.CASE_STATUS.ASSIGNED) fields['Trạng thái'] = APP_CONFIG.CASE_STATUS.ASSIGNED;
    setCaseFields_(c.code, fields);

    try {
      staffAppendHistory_(staffEnsureHistorySheet_(), c.code,
        fields['Trạng thái'] || c.status, 'Phân công', user.name || user.username,
        'Quản lý giao cho ' + s.name +
        (changed ? ' (khác đề xuất: ' + sg.name + ')' : '') +
        (ex ? ' | Vượt ràng buộc: ' + ex.why : '') +
        (crossDept ? ' | Khác bộ phận: ' + s.dept + ' (Case thuộc ' + c.dept + ')' : '') +
        (reason ? ' | Ghi chú: ' + reason : ''));
    } catch (err) { console.error('Ghi lịch sử phân công lỗi:', err); }

    let mailed = false;
    if (s.gmail) {
      try {
        const deadline = c.deadline ? Utilities.formatDate(new Date(c.deadline), APP_CONFIG.TIMEZONE, 'HH:mm dd/MM/yyyy') : 'tính từ lúc bạn nhận việc';
        MailApp.sendEmail({
          to: s.gmail,
          subject: '[FIVITEL] Bạn được giao Case ' + c.code + ' – Phòng ' + c.room,
          body: 'Chào ' + s.name + ',\n\nQuản lý ' + user.name + ' vừa giao cho bạn Case ' + c.code + '.\n' +
            '- Phòng: ' + c.room + (c.guest ? ' (' + c.guest + ')' : '') + '\n- Loại: ' + c.type + ' – ' + c.group +
            '\n- Nội dung: ' + c.desc + '\n- Hạn SLA: ' + deadline + (reason ? '\n- Ghi chú của Quản lý: ' + reason : '') +
            '\n\nVui lòng đăng nhập hệ thống để tiếp nhận và cập nhật tiến độ:\n' + ScriptApp.getService().getUrl() + '?page=login\n\nFIVITEL Service Desk',
          name: APP_CONFIG.APP_NAME
        });
        mailed = true;
      } catch (err) { console.error('Gửi email giao việc lỗi:', err); }
    }
    return { success: true, message: 'Đã giao Case ' + c.code + ' cho ' + s.name + (mailed ? ' và gửi email thông báo.' : '.') };
  } finally {
    lock.releaseLock();
  }
}

/** Sửa một dòng trong sheet Config_SLA: số giờ SLA và trạng thái áp dụng. */
function updateSLARule(token, rowNumber, hours, active) {
  requireManager_(token);
  const h = Number(hours);
  if (!(h > 0 && h <= 720)) throw new Error('SLA (giờ) phải lớn hơn 0 và không quá 720.');
  const sheet = getSheet_(APP_CONFIG.SHEETS.SLA);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (x) { return text_(x); });
  const r = Number(rowNumber);
  if (!(r >= 2 && r <= sheet.getLastRow())) throw new Error('Dòng cấu hình không hợp lệ.');
  sheet.getRange(r, headers.indexOf('SLA (giờ)') + 1).setValue(h);
  sheet.getRange(r, headers.indexOf('Trạng thái áp dụng') + 1).setValue(active ? 'Đang áp dụng' : 'Ngưng áp dụng');
  return { success: true, message: 'Đã lưu cấu hình SLA.' };
}

/* ================= NHẮC QUÁ HẠN SLA QUA EMAIL ================= */

/** Chạy hàm này MỘT LẦN trong Apps Script Editor để bật kiểm tra SLA tự động mỗi 5 phút
 *  (để nhắc 15 phút / cảnh báo 80% không bị trễ quá 5 phút). */
function caiDatNhacSLA() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'kiemTraQuaHanSLA') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('kiemTraQuaHanSLA').timeBased().everyMinutes(5).create();
  return kiemTraQuaHanSLA();
}

/** Gửi MỘT email cho mỗi Case quá hạn tới Gmail của admin/manager (không gửi lặp, không trùng người nhận). */
function kiemTraQuaHanSLA() {
  const now = Date.now();
  kiemTraSapHetHan_(now);
  const props = PropertiesService.getScriptProperties();
  const sent = JSON.parse(props.getProperty('SLA_DA_NHAC') || '{}');
  try { kiemTraNhac15Phut_(now); } catch (err) { console.error('Nhắc 15 phút lỗi:', err); }
  const managers = getRowsAsObjects_(APP_CONFIG.SHEETS.ACCOUNTS)
    .filter(function (a) { return normalizeRole_(a['Vai trò']) === APP_CONFIG.ROLES.MANAGER && text_(a['Gmail']); })
    .map(function (a) { return text_(a['Gmail']); })
    .filter(function (g, i, arr) { return arr.indexOf(g) === i; });
  if (!managers.length) return 0;
  let count = 0;
  readCases_().forEach(function (c) {
    if (sent[c.code] || computeSla_(c, now).key !== 'OVERDUE') return;
    const late = Math.round((now - c.deadline) / 60000);
    try {
      MailApp.sendEmail({
        to: managers.join(','),
        subject: '[FIVITEL] Cảnh báo: Case ' + c.code + ' đang trễ hạn ' + late + ' phút',
        body: 'Case ' + c.code + ' đã vượt thời hạn xử lý ' + late + ' phút.\n- Phòng: ' + c.room +
          '\n- Loại: ' + c.type + ' – ' + c.group + '\n- Trạng thái: ' + c.status +
          '\n- Người phụ trách: ' + (c.assignee || 'chưa có') + '\n- Nội dung: ' + c.desc +
          '\n\nMở trang Quản lý để xử lý: ' + ScriptApp.getService().getUrl() + '?page=manager\n\nFIVITEL Service Desk',
        name: APP_CONFIG.APP_NAME
      });
      sent[c.code] = now; count++;
    } catch (err) { console.error('Gửi email cảnh báo SLA lỗi:', err); }
  });
  props.setProperty('SLA_DA_NHAC', JSON.stringify(sent));
  return count;
}

/** Nhắc nhân viên phụ trách khi Case "Sắp hết hạn" (từ 80% thời hạn, chưa xong). Mỗi Case nhắc 1 lần. */
function kiemTraSapHetHan_(now) {
  const props = PropertiesService.getScriptProperties();
  const sent = JSON.parse(props.getProperty('SLA_SAP_HET_HAN_DA_NHAC') || '{}');
  const staff = readStaff_();
  let count = 0;

  readCases_().forEach(function (c) {
    if (sent[c.code]) return;
    if (computeSla_(c, now).key !== 'WARNING') return;

    const s = staff.find(function (x) { return sameStaff_(c.assignee, x); });
    if (!s || !s.gmail) { sent[c.code] = now; return; }   // không có người/email thì thôi, không thử lại mãi

    const left = Math.max(0, Math.round((c.deadline - now) / 60000));
    try {
      MailApp.sendEmail({
        to: s.gmail,
        subject: '[FIVITEL] Nhắc nhở: Case ' + c.code + ' sắp hết hạn SLA (còn ' + left + ' phút)',
        body: 'Chào ' + s.name + ',\n\nCase ' + c.code + ' (phòng ' + c.room + ') bạn đang phụ trách ' +
          'đã dùng hơn 80% thời hạn xử lý, còn khoảng ' + left + ' phút.\n' +
          '- Loại: ' + c.type + ' – ' + c.group + '\n- Nội dung: ' + c.desc +
          '\n\nVui lòng hoàn tất hoặc cập nhật tiến độ: ' + ScriptApp.getService().getUrl() + '?page=login' +
          '\n\nFIVITEL Service Desk',
        name: APP_CONFIG.APP_NAME
      });
      sent[c.code] = now;
      count++;
    } catch (err) { console.error('Gửi email nhắc nhở SLA lỗi:', err); }
  });

  props.setProperty('SLA_SAP_HET_HAN_DA_NHAC', JSON.stringify(sent));
  return count;
}

/* ================= NHẮC 15 PHÚT (BRULE-03) ================= */

/**
 * - Case "Chờ phân công" quá 15 phút: email nhắc Quản lý.
 * - Case "Đã phân công" mà nhân viên chưa bấm Tiếp nhận quá 15 phút: email nhắc nhân viên, đồng gửi Quản lý (BRULE-03, TC-22).
 * Mỗi lượt chờ chỉ nhắc một lần.
 */
function kiemTraNhac15Phut_(now) {
  const props = PropertiesService.getScriptProperties();
  const sent = JSON.parse(props.getProperty('NHAC_15_PHUT') || '{}');
  const limit = APP_CONFIG.RULES.REMIND_MINUTES * 60000;
  const S = APP_CONFIG.CASE_STATUS;
  const staff = readStaff_();
  const managers = getRowsAsObjects_(APP_CONFIG.SHEETS.ACCOUNTS)
    .filter(function (a) { return normalizeRole_(a['Vai trò']) === APP_CONFIG.ROLES.MANAGER && text_(a['Gmail']); })
    .map(function (a) { return text_(a['Gmail']); })
    .filter(function (g, i, arr) { return arr.indexOf(g) === i; });
  const url = ScriptApp.getService().getUrl();

  readCases_().forEach(function (c) {
    if (c.status === S.PENDING_ASSIGNMENT && !c.assignee && c.createdAt && now - c.createdAt >= limit) {
      const key = 'P|' + c.code + '|' + (c.reopenCount || 0);
      if (sent[key] || !managers.length) return;
      try {
        MailApp.sendEmail({
          to: managers.join(','),
          subject: '[FIVITEL] Nhắc phân công: Case ' + c.code + ' chờ quá ' + APP_CONFIG.RULES.REMIND_MINUTES + ' phút',
          body: 'Case ' + c.code + ' (phòng ' + c.room + ', ' + c.type + ' – ' + c.group + ') đang chờ phân công quá ' +
            APP_CONFIG.RULES.REMIND_MINUTES + ' phút.\n\nMở trang Quản lý để xác nhận phân công: ' + url + '?page=login\n\nFIVITEL Service Desk',
          name: APP_CONFIG.APP_NAME
        });
        sent[key] = now;
      } catch (err) { console.error('Email nhắc phân công lỗi:', err); }
    }
    if (c.status === S.ASSIGNED && c.assignedAt && now - c.assignedAt >= limit) {
      const key = 'A|' + c.code + '|' + c.assignedAt;
      if (sent[key]) return;
      const s = staff.find(function (x) { return sameStaff_(c.assignee, x); });
      const staffMail = s && s.gmail ? s.gmail : '';
      const ccList = managers.filter(function (g) { return g !== staffMail; });
      if (!staffMail && !ccList.length) { sent[key] = now; return; }
      try {
        MailApp.sendEmail({
          to: staffMail || ccList.join(','),
          cc: staffMail ? ccList.join(',') : '',
          subject: '[FIVITEL] Nhắc tiếp nhận: Case ' + c.code + ' đã giao cho bạn quá ' + APP_CONFIG.RULES.REMIND_MINUTES + ' phút',
          body: 'Chào ' + (s ? s.name : c.assignee) + ',\n\nCase ' + c.code + ' (phòng ' + c.room + ') đã được giao cho ' + (s ? s.name : c.assignee) + ' nhưng chưa được Tiếp nhận.\n' +
            (staffMail ? '' : '(Nhân viên chưa có Gmail trong sheet, email này gửi Quản lý.)\n') +
            'Vui lòng đăng nhập và bấm Tiếp nhận để bắt đầu xử lý: ' + url + '?page=login\n\nFIVITEL Service Desk',
          name: APP_CONFIG.APP_NAME
        });
        sent[key] = now;
      } catch (err) { console.error('Email nhắc tiếp nhận lỗi:', err); }
    }
  });
  props.setProperty('NHAC_15_PHUT', JSON.stringify(sent));
}

/* ================= TRỌNG SỐ PHÂN CÔNG (FR-19, sheet Config_PhanCong) ================= */

function getAssignWeights_() {
  const w = Object.assign({}, DEFAULT_WEIGHTS_);
  let rows = [];
  try { rows = getRowsAsObjects_(APP_CONFIG.SHEETS.ASSIGN_CONFIG); } catch (e) { return w; }
  rows.forEach(function (r) {
    const k = text_(r['Mã tiêu chí']).toUpperCase();
    const v = Number(r['Trọng số']);
    if (Object.prototype.hasOwnProperty.call(w, k) && v >= 0) w[k] = v;
  });
  return w;
}

function updateAssignWeights(token, weights) {
  const user = requireManager_(token);
  const keys = Object.keys(DEFAULT_WEIGHTS_);
  const w = {};
  keys.forEach(function (k) {
    const v = Number(weights && weights[k]);
    if (!(v >= 0 && v <= 100) || Math.round(v) !== v) throw new Error('Trọng số ' + WEIGHT_NAMES_[k] + ' phải là số nguyên từ 0 đến 100.');
    w[k] = v;
  });
  const total = keys.reduce(function (t, k) { return t + w[k]; }, 0);
  if (total !== 100) throw new Error('Tổng 5 trọng số phải bằng 100 (hiện là ' + total + ').');

  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(APP_CONFIG.SHEETS.ASSIGN_CONFIG);
  if (!sheet) sheet = setupAssignConfigSheet_();
  const values = sheet.getDataRange().getValues();
  const h = values[0].map(function (x) { return text_(x); });
  keys.forEach(function (k) {
    for (let i = 1; i < values.length; i++) {
      if (text_(values[i][h.indexOf('Mã tiêu chí')]).toUpperCase() === k) {
        sheet.getRange(i + 1, h.indexOf('Trọng số') + 1).setValue(w[k]);
        sheet.getRange(i + 1, h.indexOf('Cập nhật bởi') + 1).setValue(user.name || user.username);
        sheet.getRange(i + 1, h.indexOf('Cập nhật lúc') + 1).setValue(new Date());
      }
    }
  });
  return { success: true, message: 'Đã lưu trọng số phân công. Đề xuất mới sẽ dùng trọng số này.' };
}

/* ================= TÀI KHOẢN (UC-01: Quản lý xem, khóa/mở) ================= */

function listAccounts_() {
  return getRowsAsObjects_(APP_CONFIG.SHEETS.ACCOUNTS)
    .filter(function (a) { return text_(a['Tên đăng nhập']); })
    .map(function (a) {
      const until = toTime_(a['Khóa đến']);
      return {
        username: text_(a['Tên đăng nhập']), name: text_(a['Họ tên']),
        role: normalizeRole_(a['Vai trò']), employeeId: text_(a['Mã nhân viên']),
        status: text_(a['Trạng thái tài khoản']) || 'Hoạt động',
        fails: Number(a['Số lần đăng nhập sai']) || 0,
        lockedUntil: until && until > Date.now() ? until : null
      };
    });
}

/**
 * Case thuộc bộ phận "Quản lý" được giao cho chính Quản lý (NV01 trong NhanVien):
 * Quản lý tự bấm Tiếp nhận / Gửi kết quả ngay trên trang Quản lý (cùng quy tắc như trang Nhân viên).
 */
function managerUpdateOwnCase(token, payload) {
  const user = requireManager_(token);
  return staffUpdateCaseProgressCore_({ name: user.name, username: user.username, employeeId: '' }, payload);
}

function managerSetAccountStatus(token, username, lock) {
  const user = requireManager_(token);
  username = text_(username);
  if (!username) throw new Error('Thiếu tên đăng nhập.');
  if (username.toLowerCase() === text_(user.username).toLowerCase()) throw new Error('Không thể tự khóa tài khoản của chính mình.');
  const ok = setAccountFields_(username, lock
    ? { 'Trạng thái tài khoản': 'Bị khóa' }
    : { 'Trạng thái tài khoản': 'Hoạt động', 'Số lần đăng nhập sai': 0, 'Khóa đến': '' });
  if (!ok) throw new Error('Không tìm thấy tài khoản ' + username + '.');
  return { success: true, message: (lock ? 'Đã khóa' : 'Đã mở khóa') + ' tài khoản ' + username + '.' };
}

/* ================= KPI PHÂN CÔNG (mục K trong báo cáo) ================= */

function assignmentKpi_(cases, now) {
  const since = now - 30 * 86400000;
  const recent = cases.filter(function (c) { return c.createdAt && c.createdAt >= since; });
  const assigned = recent.filter(function (c) { return c.assignedAt && c.createdAt; });
  const waits = assigned.map(function (c) { return (c.assignedAt - c.createdAt) / 60000; });
  const done = recent.filter(function (c) { return c.doneAt && c.deadline; });
  const scored = assigned.filter(function (c) { return c.assignedAt; });
  const overrides = scored.filter(function (c) { return c.overrideReason; });
  const closed = recent.filter(function (c) { return c.status === APP_CONFIG.CASE_STATUS.COMPLETED; });
  const again = closed.filter(function (c) { return c.reworkCount || c.reopenCount; });
  return {
    avgWaitMin: waits.length ? Math.round(waits.reduce(function (t, x) { return t + x; }, 0) / waits.length) : null,
    onTimePct: done.length ? Math.round(done.filter(isOnTimeFirst_).length * 100 / done.length) : null,
    overridePct: scored.length ? Math.round(overrides.length * 100 / scored.length) : null,
    reworkPct: closed.length ? Math.round(again.length * 100 / closed.length) : null
  };
}


/* ================= LỊCH SỬ XỬ LÝ CỦA MỘT CASE (cho cửa sổ xử lý) ================= */

function managerGetCaseHistory(token, caseCode) {
  requireManager_(token);
  const code = text_(caseCode).toUpperCase();
  if (!code) throw new Error('Thiếu mã Case.');
  const sheet = getSpreadsheet_().getSheetByName(RECEPTION_CONFIG.HISTORY_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getValues();
  const h = values[0].map(function (x) { return text_(x); });
  const col = function (name) { return h.indexOf(name); };
  const cId = col('Case_ID'), cSt = col('Status_Code'), cType = col('Action_Type'), cActor = col('Actor'), cAt = col('Action_At'), cDetail = col('Action_Detail');
  if (cId < 0) return [];
  return values.slice(1).filter(function (row) {
    return text_(row[cId]).toUpperCase() === code;
  }).map(function (row) {
    return {
      status: cSt >= 0 ? text_(row[cSt]) : '',
      actionType: cType >= 0 ? text_(row[cType]) : '',
      actor: cActor >= 0 ? text_(row[cActor]) : '',
      at: cAt >= 0 ? toTime_(row[cAt]) : null,
      detail: cDetail >= 0 ? text_(row[cDetail]) : ''
    };
  }).reverse();
}
