import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getPool } from "../db/pool.js";
import { requireAuth, signAuthToken } from "../middleware/auth.js";

const registerSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").max(255),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự.").max(100),
  displayName: z.string().trim().min(2, "Tên hiển thị phải có ít nhất 2 ký tự.").max(120),
});

const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const { password, displayName } = parsed.data;

  try {
    const pool = getPool();
    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email],
    );

    if (existing.rows.length > 0) {
      res.status(409).json({ error: "Email này đã được đăng ký." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const inserted = await pool.query(
      `
        INSERT INTO users (email, display_name, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, email, display_name
      `,
      [email, displayName, passwordHash],
    );

    const row = inserted.rows[0];
    const user = {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
    };
    const token = signAuthToken(user);

    res.status(201).json({ token, user });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === "23505") {
      res.status(409).json({ error: "Email này đã được đăng ký." });
      return;
    }
    console.error("Register error:", err);
    res.status(500).json({ error: "Không thể tạo tài khoản lúc này." });
  }
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const { password } = parsed.data;

  try {
    const pool = getPool();
    const result = await pool.query(
      "SELECT id, email, display_name, password_hash FROM users WHERE email = $1",
      [email],
    );

    const row = result.rows[0];
    if (!row) {
      res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
      return;
    }

    const matched = await bcrypt.compare(password, String(row.password_hash));
    if (!matched) {
      res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
      return;
    }

    const user = {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
    };
    const token = signAuthToken(user);

    res.json({ token, user });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Không thể đăng nhập lúc này." });
  }
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});
