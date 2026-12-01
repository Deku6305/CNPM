# Chùa Linh Ứng – App thuyết minh tự động (React Native / Expo)

```
chua-linh-ung-guide/
├─ docker-compose.yml     # PostgreSQL + API + narration-service + worker + Adminer
├─ backend/.env.example   # copy thành backend/.env
├─ database/initdb/       # schema, seed tài khoản/ngôn ngữ, nội dung mẫu điểm tham quan
├─ backend/               # Express API (JWT, hàng đợi job, Gemini dịch + TTS)
├─ narration-service/     # Dịch + tổng hợp giọng nói qua HTTP
└─ frontend/              # Expo (React Native) – 2 khu vực tách biệt
   ├─ app/user/           # Trang khách (không đăng nhập)
   ├─ app/admin/          # Trang admin (đăng nhập)
   └─ src/                # code dùng chung (api, i18n, ui) + src/user
```

## 1. Chạy backend + database (Docker)
```bash
cp backend/.env.example backend/.env   # điền GEMINI_API_KEY (https://aistudio.google.com/apikey)
docker compose up -d --build
curl http://localhost:3001/api/health
```
- Adminer: http://localhost:8080 (server `db`, user/pass/db trong `.env`)
- Reset dữ liệu: `docker compose down -v && docker compose up -d --build`
- Database khởi tạo có 6 ngôn ngữ, tài khoản admin và **7 điểm tham quan mẫu trong chùa** (cổng Tam Quan, chánh điện, vườn La Hán, tháp Xá Lợi, tượng Quan Âm, hồ sen, điểm ngắm vịnh Đà Nẵng) kèm thuyết minh vi/en/zh/ko và tuyến đi bộ 45 phút.
- Toạ độ mẫu chỉ là tương đối – cần kiểm chứng thực địa và chỉnh lại trong CMS.
- Database đã tạo từ phiên bản trước: chạy `database/migrations/2026-11-16_job_queue_and_remove_qr.sql` (thêm `job_queue`, bỏ cột QR) và `database/migrations/2026-11-16_pagoda_content.sql` (dọn POI bến xe cũ, thêm nội dung Chùa Linh Ứng).

## 2. Chạy app trên điện thoại
```bash
cd frontend
npm install
npm run setup        # cài đúng phiên bản thư viện theo Expo SDK hiện hành
npm start
```
Cài **Expo Go** trên điện thoại (cùng Wi-Fi với máy tính), mở project bằng mã trong terminal.
App tự lấy IP máy chạy Expo để gọi API cổng 3001. Nếu dùng tunnel/backend máy khác:
`EXPO_PUBLIC_API_URL=http://<ip>:3001 npm start`.

## 3. Hai khu vực
| Khu vực | Đường dẫn | Đăng nhập |
|---|---|---|
| Khách | `/user` (mặc định) | không |
| Admin | `/admin` | `admin1@demo.com` / `123456` |

Link admin nằm ở cuối trang Khám phá; hoặc mở trực tiếp `exp://<ip>:8081/--/admin`.

## Tính năng
**Khách**
- Thuyết minh 6 ngôn ngữ (vi/en/zh/ko/ja/fr): audio lấy từ `/api/pois/:id/narration` (Gemini TTS sinh & cache; riêng tiếng Việt dùng giọng gốc Google Translate cho phát âm chuẩn), chưa có thì đọc bằng TTS của máy.
- Geofence có ưu tiên `priority`, chống rung biên (debounce), cooldown lưu bền; theo dõi cả khi app ở nền bằng `expo-location` + `expo-task-manager`.
- Hàng đợi phát + chống trùng 30 giây ở client và server; popup mới tự dừng bản đang đọc.
- Offline: gói nội dung `/api/sync` lưu bằng **SQLite** trên native (AsyncStorage trên web), tải sẵn audio, xếp hàng lượt nghe/toạ độ khi mất mạng.
- Trang **Cài đặt**: độ nhạy GPS, bán kính kích hoạt, chọn giọng TTS, tốc độ đọc, nghe thử.
- Bản đồ hiển thị vị trí, các điểm tham quan trong chùa và bán kính (theo tuỳ chọn người dùng); danh sách POI + điểm gần nhất.

**Admin**
- Thống kê truy cập, lượt nghe, thời lượng trung bình, tỉ lệ nghe hết, heatmap GPS ẩn danh.
- CMS POI: sửa toạ độ/bán kính/priority/map link của từng điểm tham quan, tải ảnh & audio, tạo lại TTS theo ngôn ngữ.
- CMS **Bản dịch**: xem độ phủ ngôn ngữ và sửa tiêu đề/mô tả/thuyết minh từng ngôn ngữ.
- Quản lý tuyến, file audio, lịch sử lượt nghe và trạng thái hàng đợi job (`/api/admin/jobs`).

## Hàng đợi job
Dịch bản thiếu và sinh TTS được đẩy vào bảng `job_queue` (PostgreSQL) để API trả phản hồi ngay.
Container `worker` lấy job bằng `FOR UPDATE SKIP LOCKED`, gọi `narration-service`, lưu kết quả vào
`poi_translations`/`audio_url`. Tắt hàng đợi bằng `ENABLE_JOB_QUEUE=false` (API sẽ dịch/TTS đồng bộ).

## CI/CD
`.github/workflows/ci.yml` chạy lint/test backend, kiểm tra narration-service, check + export web,
build Docker. Khi push lên `main`/`master`, image API/narration được đẩy lên GHCR; job deploy qua SSH
chỉ chạy khi có secret `DEPLOY_HOST` (kèm `DEPLOY_USER`, `DEPLOY_KEY`, tuỳ chọn `DEPLOY_PORT`,
`DEPLOY_PATH`, `GHCR_TOKEN` nếu package private).

## Lưu ý
- Toạ độ/nội dung thuyết minh từng điểm trong chùa cần nhập và kiểm chứng thực địa trong CMS trước khi dùng chính thức.
- GPS trong khuôn viên chùa có sai số vài mét; bán kính kích hoạt chỉnh được trong CMS hoặc trang Cài đặt.
- Đổi `JWT_SECRET` và mật khẩu DB trước khi triển khai thật.
- Tên model Gemini/TTS đặt trong `.env` (`GEMINI_MODEL`, `GEMINI_TTS_MODEL`) – đổi nếu Google đổi tên model.
- Giọng tiếng Việt mặc định là Google Translate (không cần API key). Muốn dùng Gemini cho tiếng Việt thì đặt `TTS_PROVIDER_VI=gemini` và cần `GEMINI_API_KEY` hợp lệ.
