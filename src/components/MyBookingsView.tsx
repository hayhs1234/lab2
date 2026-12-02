import { useState } from "react";
import { ApiError, apiFetch, formatVnDateLabel, formatVnTime } from "../api/client";
import type { MyBooking, User } from "../types";

interface MyBookingsViewProps {
  user: User | null;
  bookings: MyBooking[];
  loading: boolean;
  error: string;
  onOpenAuth: () => void;
  onGoSchedule: () => void;
  onCancelled: () => void;
}

export function MyBookingsView({
  user,
  bookings,
  loading,
  error,
  onOpenAuth,
  onGoSchedule,
  onCancelled,
}: MyBookingsViewProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [nowMs] = useState(() => Date.now());

  if (!user) {
    return (
      <div className="rb-card-white rb-empty-auth">
        <h2>Đăng nhập để xem lịch của bạn</h2>
        <p>
          Bạn cần đăng nhập tài khoản RoomBook để theo dõi các phòng đã đặt và hủy lịch khi kế hoạch thay đổi.
        </p>
        <button type="button" className="rb-btn rb-btn-navy" onClick={onOpenAuth}>
          Đăng nhập / Đăng ký
        </button>
      </div>
    );
  }

  async function handleCancel(bookingId: string) {
    setActionError("");
    setCancellingId(bookingId);
    try {
      await apiFetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
      });
      setConfirmId(null);
      onCancelled();
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError("Không thể hủy lịch lúc này.");
      }
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="js-reveal">
      <div className="rb-subpage-head">
        <div className="rb-eyebrow">
          <span className="rb-eyebrow-line" />
          <span>Quản lý cá nhân</span>
        </div>
        <h1>Lịch của tôi</h1>
        <p>
          Tài khoản: <strong>{user.displayName}</strong> ({user.email}). Bạn chỉ có thể hủy lịch đang hoạt động trước giờ bắt đầu.
        </p>
      </div>

      {(error || actionError) && (
        <div className="rb-form-error" role="alert" style={{ marginBottom: 18 }}>
          {actionError || error}
        </div>
      )}

      {loading ? (
        <div className="rb-card-white">
          <p className="rb-empty-note">Đang tải danh sách lịch của bạn...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rb-card-white rb-empty-auth">
          <h3>Bạn chưa có lịch đặt phòng nào</h3>
          <p>Hãy xem lịch trống để đặt phòng học nhóm tiếp theo.</p>
          <button type="button" className="rb-btn rb-btn-navy" onClick={onGoSchedule}>
            Xem lịch phòng
          </button>
        </div>
      ) : (
        <div className="rb-my-list">
          {bookings.map((b) => {
            const canCancel =
              b.status === "active" && new Date(b.startAt).getTime() > nowMs;

            return (
              <article key={b.id} className="rb-card-white rb-my-card">
                <div className="rb-my-card-main">
                  <div className="rb-my-badges">
                    <span
                      className={`rb-status-pill ${b.status === "active" ? "active" : "cancelled"}`}
                    >
                      {b.status === "active" ? "Đang hoạt động" : "Đã hủy"}
                    </span>
                    <span className="rb-tag">
                      {b.roomName} · {b.roomLocation}
                    </span>
                  </div>
                  <h3>{b.title}</h3>
                  <p className="rb-my-time">
                    {formatVnDateLabel(b.startAt)} ·{" "}
                    <strong>
                      {formatVnTime(b.startAt)} – {formatVnTime(b.endAt)}
                    </strong>
                  </p>
                </div>

                <div className="rb-my-actions">
                  {canCancel && confirmId !== b.id && (
                    <button
                      type="button"
                      className="rb-btn rb-btn-danger-outline"
                      onClick={() => setConfirmId(b.id)}
                    >
                      Hủy lịch
                    </button>
                  )}

                  {canCancel && confirmId === b.id && (
                    <div className="rb-confirm-group">
                      <button
                        type="button"
                        className="rb-btn rb-btn-danger"
                        disabled={cancellingId === b.id}
                        onClick={() => handleCancel(b.id)}
                      >
                        {cancellingId === b.id ? "Đang hủy..." : "Xác nhận hủy"}
                      </button>
                      <button
                        type="button"
                        className="rb-btn rb-btn-ghost"
                        onClick={() => setConfirmId(null)}
                      >
                        Giữ lại
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
