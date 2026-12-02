import { Router } from "express";
import { z } from "zod";
import { getPool } from "../db/pool.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { getDayBoundsFromVnDate, validateBookingWindow } from "../utils/time.js";

const createBookingSchema = z.object({
  roomId: z.string().trim().min(1, "Vui lòng chọn phòng."),
  startAt: z.string().trim().min(1, "Vui lòng chọn giờ bắt đầu."),
  endAt: z.string().trim().min(1, "Vui lòng chọn giờ kết thúc."),
  title: z.string().trim().min(2, "Vui lòng nhập mục đích đặt phòng.").max(200),
});

const uuidParamSchema = z.string().uuid("Mã lịch đặt không hợp lệ.");

export const bookingsRouter = Router();

bookingsRouter.get("/bookings", optionalAuth, async (req, res) => {
  const dateParam = typeof req.query.date === "string" ? req.query.date : "";
  const roomIdParam =
    typeof req.query.roomId === "string" && req.query.roomId !== "all"
      ? req.query.roomId.trim()
      : null;

  const bounds = getDayBoundsFromVnDate(dateParam);
  if (!bounds) {
    res.status(400).json({ error: "Tham số date phải có định dạng YYYY-MM-DD." });
    return;
  }

  try {
    const pool = getPool();
    const params: unknown[] = [bounds.start.toISOString(), bounds.end.toISOString()];
    let roomFilterSql = "";
    if (roomIdParam) {
      params.push(roomIdParam);
      roomFilterSql = `AND b.room_id = $${params.length}`;
    }

    const result = await pool.query(
      `
        SELECT
          b.id,
          b.room_id,
          b.user_id,
          b.start_at,
          b.end_at,
          b.title,
          b.status,
          u.display_name AS booker_name
        FROM bookings b
        INNER JOIN users u ON u.id = b.user_id
        WHERE b.status = 'active'
          AND b.start_at < $2
          AND b.end_at > $1
          ${roomFilterSql}
        ORDER BY b.start_at ASC
      `,
      params,
    );

    const currentUserId = req.user?.id.toLowerCase();
    const bookings = result.rows.map((row) => ({
      id: String(row.id),
      roomId: String(row.room_id),
      startAt: new Date(row.start_at).toISOString(),
      endAt: new Date(row.end_at).toISOString(),
      title: String(row.title),
      status: String(row.status),
      bookerName: String(row.booker_name),
      isMine: Boolean(currentUserId && String(row.user_id).toLowerCase() === currentUserId),
    }));

    res.json({ bookings });
  } catch (err) {
    console.error("Get bookings error:", err);
    res.status(500).json({ error: "Không thể tải lịch phòng." });
  }
});

bookingsRouter.post("/bookings", requireAuth, async (req, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." });
    return;
  }

  const { roomId, startAt, endAt, title } = parsed.data;
  const windowCheck = validateBookingWindow(startAt, endAt);
  if (!windowCheck.ok) {
    res.status(400).json({ error: windowCheck.message });
    return;
  }

  try {
    const pool = getPool();

    const roomCheck = await pool.query("SELECT id FROM rooms WHERE id = $1", [roomId]);
    if (roomCheck.rows.length === 0) {
      res.status(404).json({ error: "Không tìm thấy phòng đã chọn." });
      return;
    }

    // PostgreSQL EXCLUDE USING gist (ex_bookings_no_overlap) enforces atomically
    // that no two active bookings for the same room overlap in [start_at, end_at).
    const inserted = await pool.query(
      `
        INSERT INTO bookings (room_id, user_id, start_at, end_at, title, status)
        VALUES ($1, $2, $3, $4, $5, 'active')
        RETURNING id, room_id, start_at, end_at, title, status, created_at
      `,
      [
        roomId,
        req.user!.id,
        windowCheck.start.toISOString(),
        windowCheck.end.toISOString(),
        title,
      ],
    );

    const row = inserted.rows[0];
    res.status(201).json({
      booking: {
        id: String(row.id),
        roomId: String(row.room_id),
        startAt: new Date(row.start_at).toISOString(),
        endAt: new Date(row.end_at).toISOString(),
        title: String(row.title),
        status: String(row.status),
        createdAt: new Date(row.created_at).toISOString(),
        bookerName: req.user!.displayName,
        isMine: true,
      },
    });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    // 23P01 = exclusion_violation from ex_bookings_no_overlap
    if (pgErr?.code === "23P01") {
      res.status(409).json({
        error: "Khung giờ này đã có lịch đặt trước. Vui lòng chọn giờ hoặc phòng khác.",
      });
      return;
    }
    console.error("Create booking error:", err);
    res.status(500).json({ error: "Không thể tạo lịch đặt phòng lúc này." });
  }
});

bookingsRouter.get("/my-bookings", requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `
        SELECT
          b.id,
          b.room_id,
          r.name AS room_name,
          r.location AS room_location,
          b.start_at,
          b.end_at,
          b.title,
          b.status,
          b.created_at,
          b.cancelled_at
        FROM bookings b
        INNER JOIN rooms r ON r.id = b.room_id
        WHERE b.user_id = $1
        ORDER BY b.start_at DESC
      `,
      [req.user!.id],
    );

    const bookings = result.rows.map((row) => ({
      id: String(row.id),
      roomId: String(row.room_id),
      roomName: String(row.room_name),
      roomLocation: String(row.room_location),
      startAt: new Date(row.start_at).toISOString(),
      endAt: new Date(row.end_at).toISOString(),
      title: String(row.title),
      status: String(row.status),
      createdAt: new Date(row.created_at).toISOString(),
      cancelledAt: row.cancelled_at ? new Date(row.cancelled_at).toISOString() : null,
    }));

    res.json({ bookings });
  } catch (err) {
    console.error("Get my-bookings error:", err);
    res.status(500).json({ error: "Không thể tải lịch của bạn." });
  }
});

bookingsRouter.post("/bookings/:id/cancel", requireAuth, async (req, res) => {
  const idCheck = uuidParamSchema.safeParse(req.params.id);
  if (!idCheck.success) {
    res.status(400).json({ error: idCheck.error.issues[0]?.message ?? "Mã lịch không hợp lệ." });
    return;
  }

  const bookingId = idCheck.data;

  try {
    const pool = getPool();
    const existing = await pool.query(
      "SELECT id, user_id, start_at, status FROM bookings WHERE id = $1",
      [bookingId],
    );

    const row = existing.rows[0];
    if (!row) {
      res.status(404).json({ error: "Không tìm thấy lịch đặt phòng." });
      return;
    }

    if (String(row.user_id).toLowerCase() !== req.user!.id.toLowerCase()) {
      res.status(403).json({ error: "Bạn không có quyền hủy lịch đặt của người khác." });
      return;
    }

    if (row.status !== "active") {
      res.status(409).json({ error: "Lịch này đã được hủy trước đó." });
      return;
    }

    if (new Date(row.start_at).getTime() <= Date.now()) {
      res.status(400).json({ error: "Không thể hủy lịch đã bắt đầu hoặc đã qua." });
      return;
    }

    const updated = await pool.query(
      `
        UPDATE bookings
        SET status = 'cancelled',
            cancelled_at = NOW()
        WHERE id = $1 AND user_id = $2 AND status = 'active'
        RETURNING id, status, cancelled_at
      `,
      [bookingId, req.user!.id],
    );

    const cancelled = updated.rows[0];
    res.json({
      booking: {
        id: String(cancelled.id),
        status: String(cancelled.status),
        cancelledAt: new Date(cancelled.cancelled_at).toISOString(),
      },
    });
  } catch (err) {
    console.error("Cancel booking error:", err);
    res.status(500).json({ error: "Không thể hủy lịch lúc này." });
  }
});
