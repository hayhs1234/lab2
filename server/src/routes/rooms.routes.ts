import { Router } from "express";
import { getPool } from "../db/pool.js";

export const roomsRouter = Router();

roomsRouter.get("/", async (_req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      "SELECT id, name, capacity, location FROM rooms ORDER BY id",
    );

    res.json({ rooms: result.rows });
  } catch (err) {
    console.error("Get rooms error:", err);
    res.status(500).json({ error: "Không thể tải danh sách phòng." });
  }
});
