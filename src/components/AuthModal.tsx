import { useState } from "react";
import { ApiError, apiFetch, setAuthToken } from "../api/client";
import type { User } from "../types";

interface AuthModalProps {
  open: boolean;
  initialMode?: "login" | "register";
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export function AuthModal({
  open,
  initialMode = "login",
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { email, password, displayName };

      const data = await apiFetch<{ token: string; user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setAuthToken(data.token);
      onSuccess(data.user);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Không thể kết nối máy chủ.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rb-modal-backdrop" role="dialog" aria-modal="true" aria-label="Đăng nhập RoomBook">
      <div className="rb-modal">
        <div className="rb-modal-head">
          <div>
            <span className="rb-tag">{mode === "login" ? "Tài khoản" : "Tạo tài khoản"}</span>
            <h2>{mode === "login" ? "Đăng nhập RoomBook" : "Đăng ký tài khoản mới"}</h2>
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
          {mode === "register" && (
            <label className="rb-field">
              <span>Tên hiển thị</span>
              <input
                type="text"
                required
                minLength={2}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
              />
            </label>
          )}

          <label className="rb-field">
            <span>Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sinhvien@example.edu.vn"
            />
          </label>

          <label className="rb-field">
            <span>Mật khẩu</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ít nhất 6 ký tự"
            />
          </label>

          {error && (
            <div className="rb-form-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="rb-btn rb-btn-navy" disabled={loading}>
            {loading
              ? "Đang xử lý..."
              : mode === "login"
                ? "Đăng nhập"
                : "Đăng ký"}
          </button>
        </form>

        <div className="rb-modal-foot">
          {mode === "login" ? (
            <span>
              Chưa có tài khoản?{" "}
              <button
                type="button"
                className="rb-link-btn"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
              >
                Đăng ký ngay
              </button>
            </span>
          ) : (
            <span>
              Đã có tài khoản?{" "}
              <button
                type="button"
                className="rb-link-btn"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
              >
                Đăng nhập
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

