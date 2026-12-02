import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { closePool, getPool } from "../src/db/pool.js";

const app = createApp();

// Use a future date in +07:00 so tests are always valid regardless of current clock
const TEST_DATE = "2027-05-20";
const OTHER_DATE = "2027-05-21";
const RUN_ID = Date.now();
const EMAIL_A = `test-a-${RUN_ID}@roombook.local`;
const EMAIL_B = `test-b-${RUN_ID}@roombook.local`;

let tokenA = "";
let tokenB = "";
let userIdA = "";
let userIdB = "";

function vnIso(dateStr: string, timeStr: string): string {
  return `${dateStr}T${timeStr}:00+07:00`;
}

describe("RoomBook API integration & concurrency", () => {
  beforeAll(async () => {
    await getPool().query("SELECT 1");

    const resA = await request(app).post("/api/auth/register").send({
      email: EMAIL_A,
      password: "Password123!",
      displayName: "Sinh viên A",
    });
    expect(resA.status).toBe(201);
    tokenA = resA.body.token;
    userIdA = resA.body.user.id;

    const resB = await request(app).post("/api/auth/register").send({
      email: EMAIL_B,
      password: "Password123!",
      displayName: "Sinh viên B",
    });
    expect(resB.status).toBe(201);
    tokenB = resB.body.token;
    userIdB = resB.body.user.id;
  });

  afterAll(async () => {
    const pool = getPool();
    await pool.query("DELETE FROM bookings WHERE user_id = ANY($1::uuid[])", [
      [userIdA, userIdB],
    ]);
    await pool.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [
      [userIdA, userIdB],
    ]);
    await closePool();
  });

  it("rejects unauthenticated booking creation and my-bookings", async () => {
    const createRes = await request(app).post("/api/bookings").send({
      roomId: "a",
      startAt: vnIso(TEST_DATE, "09:00"),
      endAt: vnIso(TEST_DATE, "10:00"),
      title: "Chưa đăng nhập",
    });
    expect(createRes.status).toBe(401);

    const myRes = await request(app).get("/api/my-bookings");
    expect(myRes.status).toBe(401);
  });

  it("creates a valid booking, persists on reload, and filters by room/date", async () => {
    const createRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        roomId: "a",
        startAt: vnIso(TEST_DATE, "09:00"),
        endAt: vnIso(TEST_DATE, "10:00"),
        title: "Học nhóm React",
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.booking.roomId).toBe("a");
    expect(createRes.body.booking.status).toBe("active");

    const listRoomA = await request(app)
      .get(`/api/bookings?date=${TEST_DATE}&roomId=a`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(listRoomA.status).toBe(200);
    expect(listRoomA.body.bookings).toHaveLength(1);
    expect(listRoomA.body.bookings[0].title).toBe("Học nhóm React");
    expect(listRoomA.body.bookings[0].isMine).toBe(true);

    const listRoomB = await request(app).get(`/api/bookings?date=${TEST_DATE}&roomId=b`);
    expect(listRoomB.status).toBe(200);
    expect(listRoomB.body.bookings).toHaveLength(0);

    const listOtherDate = await request(app).get(`/api/bookings?date=${OTHER_DATE}&roomId=a`);
    expect(listOtherDate.status).toBe(200);
    expect(listOtherDate.body.bookings).toHaveLength(0);
  });

  it("rejects partial and containing overlaps (409), allows adjacent and different room", async () => {
    // Partial overlap: 09:30-10:30 on room a
    const partialRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        roomId: "a",
        startAt: vnIso(TEST_DATE, "09:30"),
        endAt: vnIso(TEST_DATE, "10:30"),
        title: "Trùng một phần",
      });
    expect(partialRes.status).toBe(409);

    // Containing overlap: 08:30-10:30 on room a
    const containRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        roomId: "a",
        startAt: vnIso(TEST_DATE, "08:30"),
        endAt: vnIso(TEST_DATE, "10:30"),
        title: "Bao chứa",
      });
    expect(containRes.status).toBe(409);

    // Adjacent: 10:00-11:00 on room a -> allowed
    const adjacentRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        roomId: "a",
        startAt: vnIso(TEST_DATE, "10:00"),
        endAt: vnIso(TEST_DATE, "11:00"),
        title: "Liền kề hợp lệ",
      });
    expect(adjacentRes.status).toBe(201);

    // Different room same hour: 09:00-10:00 on room b -> allowed
    const diffRoomRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        roomId: "b",
        startAt: vnIso(TEST_DATE, "09:00"),
        endAt: vnIso(TEST_DATE, "10:00"),
        title: "Khác phòng cùng giờ",
      });
    expect(diffRoomRes.status).toBe(201);
  });

  it("rejects invalid time ranges, non-30-min steps, out-of-hours, and past dates (400)", async () => {
    const startAfterEnd = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        roomId: "c",
        startAt: vnIso(TEST_DATE, "11:00"),
        endAt: vnIso(TEST_DATE, "10:00"),
        title: "Sai thứ tự",
      });
    expect(startAfterEnd.status).toBe(400);

    const badStep = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        roomId: "c",
        startAt: vnIso(TEST_DATE, "09:15"),
        endAt: vnIso(TEST_DATE, "10:15"),
        title: "Lẻ 15 phút",
      });
    expect(badStep.status).toBe(400);

    const outOfHours = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        roomId: "c",
        startAt: vnIso(TEST_DATE, "20:00"),
        endAt: vnIso(TEST_DATE, "21:30"),
        title: "Quá giờ đóng cửa",
      });
    expect(outOfHours.status).toBe(400);

    const pastDate = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        roomId: "c",
        startAt: vnIso("2020-01-01", "09:00"),
        endAt: vnIso("2020-01-01", "10:00"),
        title: "Quá khứ",
      });
    expect(pastDate.status).toBe(400);
  });

  it("enforces ownership on cancel (403) and allows rebooking after owner cancels", async () => {
    const myResA = await request(app)
      .get("/api/my-bookings")
      .set("Authorization", `Bearer ${tokenA}`);
    expect(myResA.status).toBe(200);
    const bookingA = myResA.body.bookings.find(
      (b: { roomId: string; status: string }) => b.roomId === "a" && b.status === "active",
    );
    expect(bookingA).toBeDefined();

    // User B tries to cancel User A's booking -> 403
    const forbiddenCancel = await request(app)
      .post(`/api/bookings/${bookingA.id}/cancel`)
      .set("Authorization", `Bearer ${tokenB}`);
    expect(forbiddenCancel.status).toBe(403);

    // User A cancels their own booking -> 200
    const ownerCancel = await request(app)
      .post(`/api/bookings/${bookingA.id}/cancel`)
      .set("Authorization", `Bearer ${tokenA}`);
    expect(ownerCancel.status).toBe(200);
    expect(ownerCancel.body.booking.status).toBe("cancelled");

    // User B can now rebook 09:00-10:00 on room a
    const rebookRes = await request(app)
      .post("/api/bookings")
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        roomId: "a",
        startAt: vnIso(TEST_DATE, "09:00"),
        endAt: vnIso(TEST_DATE, "10:00"),
        title: "Đặt lại khung đã hủy",
      });
    expect(rebookRes.status).toBe(201);
  });

  it("prevents double booking under concurrent requests", async () => {
    const payload = {
      roomId: "c",
      startAt: vnIso(TEST_DATE, "14:00"),
      endAt: vnIso(TEST_DATE, "15:00"),
      title: "Đặt đồng thời",
    };

    const [res1, res2] = await Promise.all([
      request(app).post("/api/bookings").set("Authorization", `Bearer ${tokenA}`).send(payload),
      request(app).post("/api/bookings").set("Authorization", `Bearer ${tokenB}`).send(payload),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    // Confirm only 1 active booking exists in DB for room c at 14:00-15:00
    const listRes = await request(app).get(`/api/bookings?date=${TEST_DATE}&roomId=c`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.bookings).toHaveLength(1);
  });
});

