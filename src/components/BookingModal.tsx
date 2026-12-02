import { useState } from "react";
import { ApiError, TIME_SLOTS_30M, apiFetch, buildVnIso } from "../api/client";
import type { Booking, Room } from "../types";

interface BookingModalProps {
  open: boolean;
  rooms: Room[];
  defaultRoomId: string;
  defaultDate: string;
  onClose: () => void;
  onCreated: (booking: Booking) => void;
}

export function BookingModal({
  open,
  rooms,
  defaultRoomId,
  defaultDate,
  onClose,
  onCreated,
}: BookingModalProps) {
  const [roomId, setRoomId] = useState(defaultRoomId === "all" ? (rooms[0]?.id ?? "a") : defaultRoomId);
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await apiFetch<{ booking: Booking }>("/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          roomId,
          startAt: buildVnIso(date, startTime),
          endAt: buildVnIso(date, endTime),
          title,
        }),
      });
      setTitle("");
      onCreated(res.booking);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Không thể tạo lịch đặt phòng.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rb-modal-backdrop" role="dialog" aria-modal="true" aria-label="Đặt phòng học">
      <div className="rb-modal">
        <div className="rb-modal-head">
          <div>
            <span className="rb-tag">Đặt phòng theo giờ</span>
            <h2>Tạo lịch đặt phòng</h2>
          </div>
          <button
            type="button"
            className="rb-modal-close"
            aria-label="Đóng"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="rb-form" onSubmit={handleSubmit}>
          <label className="rb-field">
            <span>Phòng học</span>
            <select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.capacity} chỗ · {r.location})
                </option>
              ))}
            </select>
          </label>

          <label className="rb-field">
            <span>Ngày đặt</span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>

          <div className="rb-field-row">
            <label className="rb-field">
              <span>Giờ bắt đầu</span>
              <select value={startTime} onChange={(e) => setStartTime(e.target.value)}>
                {TIME_SLOTS_30M.slice(0, -1).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="rb-field">
              <span>Giờ kết thúc</span>
              <select value={endTime} onChange={(e) => setEndTime(e.target.value)}>
                {TIME_SLOTS_30M.slice(1).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="rb-field">
            <span>Mục đích sử dụng</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Học nhóm môn React"
            />
          </label>

          <p className="rb-form-hint">
            Giờ hoạt động: 07:00 – 21:00 (giờ Việt Nam), bước 30 phút, tối đa 4 giờ/lượt. Hai lịch liền kề được phép.
          </p>

          {error && (
            <div className="rb-form-error" role="alert">
              {error}
            </div>
          )}

          <div className="rb-modal-actions">
            <button type="button" className="rb-btn rb-btn-ghost" onClick={onClose}>
              Hủy bỏ
            </button>
            <button type="submit" className="rb-btn rb-btn-navy" disabled={loading}>
              {loading ? "Đang kiểm tra..." : "Xác nhận đặt phòng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
