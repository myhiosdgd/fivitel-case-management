/**
 * FIVITEL SERVICE DESK – SKELETON (Sprint 3)
 * 60_NotificationService.gs – Dịch vụ ngoài: Gmail (NTF-01 … NTF-07).
 * Backlog B08 · FR-13, FR-09
 */

/** Skeleton chỉ ghi log, không gửi thư thật. Sprint 4 đổi thành false khi đã có email thử. */
const EMAIL_DRY_RUN = true;

/**
 * Gửi email HTML. Mọi service gửi thư qua hàm này.
 * @param {string} to
 * @param {string} subject
 * @param {string} htmlBody
 */
function sendEmail_(to, subject, htmlBody) {
  if (EMAIL_DRY_RUN) {
    console.log('[DRY RUN] Email tới ' + to + ' | ' + subject);
    return false;
  }
  MailApp.sendEmail({ to: to, subject: subject, htmlBody: htmlBody, name: APP_CONFIG.APP_NAME });
  return true;
}

/** Danh mục email theo sự kiện (Repository Data mục 3.2). */
const NOTIFICATIONS = {
  'NTF-01': 'Tạo Case – gửi mã Case cho khách',
  'NTF-02': 'Case loại "Khác" cần phân loại – gửi Lễ tân',
  'NTF-03': 'Được phân công Case – gửi nhân viên',
  'NTF-04': 'Nhân viên tiếp nhận – gửi khách',
  'NTF-05': 'Nhân viên gửi kết quả – gửi khách (kèm link đánh giá)',
  'NTF-06': 'Hoàn tất Case – gửi khách',
  'NTF-07': 'Nhắc việc và cảnh báo SLA – gửi Quản lý, nhân viên'
};
