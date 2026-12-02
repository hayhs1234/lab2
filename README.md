# RoomBook — MVP (React + Node.js API + PostgreSQL / Supabase)

Ứng dụng tra cứu và đặt phòng học nhóm với đầy đủ luồng thật:
- **Auth**: Đăng ký / Đăng nhập bằng Email + Mật khẩu, xác thực JWT trên server.
- **Xem lịch & Đặt phòng**: Lọc theo phòng và ngày, khung giờ `07:00 – 21:00` (`Asia/Ho_Chi_Minh`), bước `30 phút` (`[start, end)`), tối đa 4 giờ/lượt, chặn đặt quá khứ.
- **Chống trùng đồng thời**: PostgreSQL `EXCLUDE USING gist` (`tstzrange(start_at, end_at, '[)')`) chặn trùng tuyệt đối ở tầng DB (`409 Conflict` khi chồng chéo; cho phép hai lịch liền kề).
- **Lịch của tôi & Quyền sở hữu**: Xem lịch `active` / `cancelled`; chỉ chủ lịch được hủy (`active` → `cancelled`, người khác gọi API bị chặn `403 Forbidden`); khung giờ đã hủy được đặt lại ngay.

## Cài đặt Database trên Supabase (PostgreSQL)

1. Tạo project mới trên [Supabase](https://supabase.com/).
2. Mở **SQL Editor** trên Supabase Dashboard, chạy lần lượt:
   - `server/db/schema.sql` (bật `pgcrypto` + `btree_gist`, tạo bảng `users`, `rooms`, `bookings` và ràng buộc chống trùng `ex_bookings_no_overlap`).
   - `server/db/seed.sql` (thêm 3 phòng A, B, C).
3. Vào **Project Settings → Database → Connection string (URI)** để lấy `DATABASE_URL`.

## Chạy trên máy (Local)

### 1. Chạy Backend (`server/`)
Sao chép `server/.env.example` thành `server/.env`, điền `DATABASE_URL` (Supabase hoặc PostgreSQL local) và `JWT_SECRET`, sau đó:

```powershell
cd server
npm install
npm run dev
```

API mặc định chạy tại `http://localhost:4000`.

### 2. Chạy Frontend (thư mục gốc)
```powershell
npm install
npm run dev
```

Mở URL Vite (mặc định `http://localhost:5173`). Vite tự proxy `/api` sang `http://localhost:4000`.

## Kiểm thử & Xác minh
- Frontend lint & build: `npm run lint` và `npm run build`
- Backend build & test tích hợp + concurrency (cần `DATABASE_URL` trỏ tới PostgreSQL/Supabase đã chạy `schema.sql` + `seed.sql`):
  ```powershell
  cd server
  npm run build
  npm test
  ```

## Deploy
- **Database**: Supabase PostgreSQL.
- **Backend (`server/`)**: Deploy lên Render / Railway / Fly.io với các biến môi trường `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET`, `CORS_ORIGIN`.
- **Frontend**: Deploy lên Vercel / Netlify với biến môi trường `VITE_API_URL` trỏ tới URL Backend.
