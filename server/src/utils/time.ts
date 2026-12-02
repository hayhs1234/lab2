const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const OPEN_MINUTES = 7 * 60; // 07:00
const CLOSE_MINUTES = 21 * 60; // 21:00
const MIN_DURATION_MINUTES = 30;
const MAX_DURATION_MINUTES = 240;

interface VnWallClock {
  dateStr: string;
  minutesOfDay: number;
  seconds: number;
  milliseconds: number;
}

function toVnWallClock(date: Date): VnWallClock {
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  return {
    dateStr: `${year}-${month}-${day}`,
    minutesOfDay: hours * 60 + minutes,
    seconds: shifted.getUTCSeconds(),
    milliseconds: shifted.getUTCMilliseconds(),
  };
}

export function getDayBoundsFromVnDate(dateStr: string): { start: Date; end: Date } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const start = new Date(`${dateStr}T00:00:00+07:00`);
  if (Number.isNaN(start.getTime())) {
    return null;
  }
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

export function validateBookingWindow(
  startIso: string,
  endIso: string,
  now: Date = new Date(),
): { ok: true; start: Date; end: Date } | { ok: false; message: string } {
  const start = new Date(startIso);
  const end = new Date(endIso);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { ok: false, message: "Thời gian bắt đầu hoặc kết thúc không hợp lệ." };
  }

  if (start.getTime() >= end.getTime()) {
    return { ok: false, message: "Giờ bắt đầu phải trước giờ kết thúc." };
  }

  if (start.getTime() <= now.getTime()) {
    return { ok: false, message: "Không thể đặt phòng cho thời gian trong quá khứ." };
  }

  const vnStart = toVnWallClock(start);
  const vnEnd = toVnWallClock(end);

  if (vnStart.seconds !== 0 || vnStart.milliseconds !== 0 || vnEnd.seconds !== 0 || vnEnd.milliseconds !== 0) {
    return { ok: false, message: "Giờ đặt phải tròn theo mốc 30 phút (không có giây lẻ)." };
  }

  if (vnStart.minutesOfDay % 30 !== 0 || vnEnd.minutesOfDay % 30 !== 0) {
    return { ok: false, message: "Khung giờ phải theo bước 30 phút (ví dụ 09:00, 09:30)." };
  }

  if (vnStart.dateStr !== vnEnd.dateStr) {
    return { ok: false, message: "Lượt đặt phòng phải nằm trong cùng một ngày." };
  }

  if (vnStart.minutesOfDay < OPEN_MINUTES || vnEnd.minutesOfDay > CLOSE_MINUTES) {
    return { ok: false, message: "Phòng chỉ hoạt động từ 07:00 đến 21:00 (giờ Việt Nam)." };
  }

  const durationMinutes = (end.getTime() - start.getTime()) / 60000;
  if (durationMinutes < MIN_DURATION_MINUTES || durationMinutes > MAX_DURATION_MINUTES) {
    return { ok: false, message: "Thời lượng mỗi lượt đặt phải từ 30 phút đến tối đa 4 giờ." };
  }

  return { ok: true, start, end };
}

