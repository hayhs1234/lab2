import {
  formatVnDateLabel,
  formatVnTime,
  getTodayVnDate,
  shiftVnDate,
} from "../api/client";
import type { Booking, Room } from "../types";

interface ScheduleViewProps {
  rooms: Room[];
  selectedRoom: string;
  onSelectRoom: (roomId: string) => void;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  bookings: Booking[];
  loading: boolean;
  error: string;
  notice: string;
  onDismissNotice: () => void;
  onRequestBook: (roomId: string) => void;
}

export function ScheduleView({
  rooms,
  selectedRoom,
  onSelectRoom,
  selectedDate,
  onSelectDate,
  bookings,
  loading,
  error,
  notice,
  onDismissNotice,
  onRequestBook,
}: ScheduleViewProps) {
  const visibleRooms = rooms.filter(
    (item) => selectedRoom === "all" || item.id === selectedRoom,
  );

  return (
    <div className="js-reveal">
      <div className="rb-subpage-head">
        <div className="rb-eyebrow">
          <span className="rb-eyebrow-line" />
          <span>Dữ liệu thực từ PostgreSQL</span>
        </div>
        <h1>Lịch phòng học</h1>
        <p>
          Khung giờ mở cửa 07:00 – 21:00 (giờ Việt Nam). Chọn ngày và phòng để xem các lịch đang hoạt động.
        </p>
      </div>

      <div className="rb-toolbar">
        <div className="rb-filter-group" role="group" aria-label="Lọc theo phòng">
          <button
            type="button"
            className={`rb-chip ${selectedRoom === "all" ? "active" : ""}`}
            onClick={() => onSelectRoom("all")}
          >
            Tất cả phòng
          </button>
          {rooms.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`rb-chip ${selectedRoom === item.id ? "active" : ""}`}
              onClick={() => onSelectRoom(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>

        <div className="rb-filter-group">
          <button
            type="button"
            className="rb-chip"
            aria-label="Ngày trước"
            onClick={() => onSelectDate(shiftVnDate(selectedDate, -1))}
          >
            ←
          </button>
          <input
            type="date"
            className="rb-date-input"
            aria-label="Chọn ngày xem lịch"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onSelectDate(e.target.value);
            }}
          />
          <button
            type="button"
            className="rb-chip"
            aria-label="Ngày sau"
            onClick={() => onSelectDate(shiftVnDate(selectedDate, 1))}
          >
            →
          </button>
          <button
            type="button"
            className="rb-chip"
            onClick={() => onSelectDate(getTodayVnDate())}
          >
            Hôm nay
          </button>
          <button
            type="button"
            className="rb-btn rb-btn-navy"
            onClick={() => onRequestBook(selectedRoom)}
          >
            + Đặt phòng
          </button>
        </div>
      </div>

      {notice && (
        <div className="rb-notice" role="status">
          <span>{notice}</span>
          <button type="button" aria-label="Đóng thông báo" onClick={onDismissNotice}>
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="rb-form-error" role="alert" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      <div className="rb-schedule-meta">
        <strong>{formatVnDateLabel(selectedDate)}</strong>
        <span>
          {loading ? "Đang tải lịch..." : `${bookings.length} lịch đang hoạt động`}
        </span>
      </div>

      <div className="rb-room-schedule-grid">
        {visibleRooms.map((roomItem) => {
          const roomBookings = bookings.filter((b) => b.roomId === roomItem.id);
          return (
            <section key={roomItem.id} className="rb-card-white rb-room-schedule-card">
              <div className="rb-room-schedule-head">
                <div>
                  <h3>{roomItem.name}</h3>
                  <small>
                    {roomItem.capacity} chỗ · {roomItem.location}
                  </small>
                </div>
                <button
                  type="button"
                  className="rb-chip"
                  onClick={() => onRequestBook(roomItem.id)}
                >
                  + Đặt phòng này
                </button>
              </div>

              {loading ? (
                <p className="rb-empty-note">Đang tải dữ liệu...</p>
              ) : roomBookings.length === 0 ? (
                <p className="rb-empty-note">Chưa có lịch đặt nào trong ngày này.</p>
              ) : (
                <ul className="rb-booking-list">
                  {roomBookings.map((b) => (
                    <li
                      key={b.id}
                      className={`rb-booking-item ${b.isMine ? "mine" : ""}`}
                    >
                      <div className="rb-booking-time">
                        {formatVnTime(b.startAt)} – {formatVnTime(b.endAt)}
                      </div>
                      <div className="rb-booking-info">
                        <strong>{b.title}</strong>
                        <small>
                          Người đặt: {b.bookerName}
                          {b.isMine ? " (Của bạn)" : ""}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <div className="rb-panel-grid" style={{ marginTop: 24 }}>
        <article className="rb-panel">
          <h3>Quy tắc đặt phòng</h3>
          <p>
            Hoạt động 07:00 – 21:00 (giờ Việt Nam), bước 30 phút, tối thiểu 30 phút và tối đa 4 giờ/lượt. Không đặt thời gian trong quá khứ.
          </p>
        </article>
        <article className="rb-panel">
          <h3>Chống trùng &amp; Quyền sở hữu</h3>
          <p>
            Hai lịch liền kề (vd 09:00–10:00 và 10:00–11:00) được phép. Chồng chéo bị từ chối trên server. Chỉ chủ lịch mới được hủy ở mục Lịch của tôi.
          </p>
        </article>
      </div>
    </div>
  );
}

