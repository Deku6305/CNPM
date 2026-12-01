# 01 – Tổng quan đồ án

## 1. Thông tin chung

| Hạng mục | Nội dung |
|---|---|
| Tên đề tài | Ứng dụng thuyết minh tự động tại Chùa Linh Ứng (bán đảo Sơn Trà, Đà Nẵng) |
| Loại sản phẩm | Ứng dụng di động đa nền tảng (iOS/Android) + phiên bản web, kèm trang quản trị nội dung |
| Đối tượng dùng | Khách tham quan trong khuôn viên chùa (không cần đăng nhập) |
| Người quản trị | Ban quản lý chùa / bộ phận nội dung (đăng nhập bằng tài khoản admin) |
| Ngôn ngữ | Giao diện 4 ngôn ngữ: Tiếng Việt, English, 中文, 한국어. Tầng dữ liệu khai báo 6 ngôn ngữ (thêm 日本語, Français) để mở rộng sau |
| Số điểm tham quan | 7 POI: Cổng Tam Quan, Chánh điện, Vườn tượng La Hán, Tháp Xá Lợi, Tượng Quan Thế Âm, Hồ sen, Điểm ngắm vịnh Đà Nẵng |
| Tuyến mẫu | 1 tuyến đi bộ 45 phút nối các điểm |

## 2. Vấn đề và mục tiêu

**Vấn đề.** Khách tham quan chùa đông, nhiều quốc tịch; thuyết minh hiện phụ thuộc biển bảng, loa phát chung hoặc hướng dẫn viên. Khách đi tự do không biết mình đang đứng ở đâu, điểm nào đáng nghe, và nội dung không có bản dịch phù hợp.

**Mục tiêu.**
1. Tự phát thuyết minh đúng điểm khi khách đến gần, không cần bấm tìm.
2. Nội dung và audio đa ngôn ngữ, phát được cả khi mất mạng.
3. Ban quản lý tự cập nhật điểm, bản dịch, audio và xem số liệu khách nghe mà không cần lập trình viên.
4. Ghi nhận số liệu ẩn danh (lượt nghe, tuyến di chuyển) để cải thiện nội dung.

**Giá trị cốt lõi.** Định vị → tự phát → nghe đúng thứ tiếng → cập nhật nội dung qua CMS → đo lường bằng analytics.

## 3. Tác nhân

| Tác nhân | Loại | Quyền / trách nhiệm |
|---|---|---|
| Khách tham quan | Người dùng chính | Xem điểm, nghe thuyết minh, xem bản đồ, tuỳ chỉnh cài đặt; không đăng nhập |
| Quản trị viên | Người dùng quản trị | Đăng nhập JWT; quản lý POI, bản dịch, tuyến, audio; xem thống kê, lịch sử |
| GPS thiết bị | Hệ thống ngoài | Cung cấp toạ độ foreground/background |
| narration-service (+ Gemini API / Google TTS) | Hệ thống ngoài | Dịch nội dung và tổng hợp giọng nói |
| Worker hàng đợi job | Tiến trình nội bộ | Xử lý job dịch/TTS chạy nền trong PostgreSQL |

## 4. Kiến trúc hệ thống

```mermaid
flowchart LR
  Guest["Khách tham quan"] --> App["Expo App<br/>React Native + Web"]
  Admin["Quản trị viên"] --> App
  App -->|"REST /api/* · JWT"| API["Express API :3001"]
  API --> DB[("PostgreSQL 16")]
  API --> Audio[("audio/ · WAV/MP3")]
  API -->|"HTTP nội bộ"| Narration["narration-service :3003"]
  Worker["Worker job_queue"] --> DB
  Worker --> Narration
  Narration --> AI["Gemini API / Google TTS"]
  Narration --> Audio
  Adminer["Adminer :8080"] --> DB
```

Bản PlantUML: [diagrams/architecture.puml](diagrams/architecture.puml)

**Thành phần**

| Thành phần | Vai trò | Công nghệ |
|---|---|---|
| Ứng dụng | 2 khu vực tách biệt: `/user` (khách) và `/admin` (quản trị) | Expo SDK 58, React Native 0.88, react-native-web 0.21, expo-router |
| API | REST công khai + REST quản trị, xác thực JWT, validate dữ liệu | Node.js, Express 5, pg |
| Cơ sở dữ liệu | Nội dung, tài khoản, phiên ẩn danh, lượt nghe, toạ độ, hàng đợi job | PostgreSQL 16 |
| narration-service | Dịch nội dung + tổng hợp giọng nói, tách khỏi API | Express, Gemini, Google TTS |
| Worker | Lấy job trong `job_queue` bằng `FOR UPDATE SKIP LOCKED`, gọi narration-service | Node.js |
| Lưu trữ audio | File `.wav`/`.mp3` phục vụ qua `/audio/*` | Ổ đĩa / volume Docker |
| Adminer | Xem DB khi phát triển | Adminer |
| CI/CD | Lint, unit test, export web, build image, deploy SSH | GitHub Actions, GHCR |

## 5. Công nghệ sử dụng

| Lớp | Công nghệ chính |
|---|---|
| Frontend | Expo SDK 58, React Native 0.88, React 19, expo-router, react-native-web |
| Vị trí | expo-location (foreground + background), expo-task-manager |
| Âm thanh | expo-audio (file audio), expo-speech (TTS thiết bị) |
| Lưu offline | expo-sqlite (native), AsyncStorage (web + web fallback), expo-file-system (cache audio) |
| Bản đồ | Leaflet (web), react-native-maps (native) |
| Backend | Express 5, JWT (jsonwebtoken, hạn 12 giờ), mật khẩu hash bcrypt qua `pgcrypto`, multer (upload ≤ 20 MB) |
| Dữ liệu | PostgreSQL 16, `pgcrypto` cho `crypt()`/`gen_salt()` |
| AI | Gemini API (dịch, TTS), Google Translate TTS cho giọng tiếng Việt |
| Hạ tầng | Docker Compose (db, api, worker, narration, adminer), GitHub Actions, GHCR |

## 6. Luồng nghiệp vụ chính

1. **Chuẩn bị nội dung (admin):** tạo POI kèm bản dịch tiếng Việt → job dịch các ngôn ngữ còn lại → job TTS sinh audio → kiểm tra trong tab Bản dịch / Audio.
2. **Sử dụng (khách):** mở app → tải gói nội dung `/api/sync` → cấp quyền vị trí → đi trong chùa → geofence chọn POI → popup + phát thuyết minh đúng ngôn ngữ → ghi lượt nghe.
3. **Ngoại tuyến:** gói nội dung + audio được lưu sẵn; lượt nghe và toạ độ xếp hàng chờ, tự gửi lại khi có mạng.
4. **Đo lường:** heartbeat 30 giây cho số "đang truy cập"; lượt nghe có thời lượng và trạng thái nghe hết; toạ độ ẩn danh gom thành heatmap.

## 7. Cấu trúc mã nguồn

```
├─ backend/              Express API, worker, repositories, services
│  ├─ src/routes/        publicRoute, adminRoute, authRoute
│  ├─ src/services/      ContentService, publicService, adminService, jobsService
│  └─ src/jobs/worker.js
├─ database/initdb/      schema + seed + nội dung 7 POI
├─ database/migrations/  job_queue, nội dung chùa, thuyết minh dài
├─ narration-service/    dịch + TTS qua HTTP
├─ frontend/
│  ├─ app/user/          Khám phá, Bản đồ, Cài đặt, chi tiết POI
│  ├─ app/admin/         Đăng nhập + 7 tab quản trị
│  └─ src/user/          guide (state), offline, geofence, narrator, UI
├─ docker-compose.yml
└─ .github/workflows/    CI/CD
```

## 8. Dữ liệu hiện có (seed)

| Dữ liệu | Số lượng | Ghi chú |
|---|---|---|
| POI | 7 | Đủ 4 ngôn ngữ vi/en/zh/ko, mỗi ngôn ngữ có audio |
| Bản dịch POI | 28 | 7 POI × 4 ngôn ngữ; nội dung 8–10 câu/POI |
| Tuyến | 1 | Tuyến đi bộ 45 phút, có thứ tự điểm dừng |
| Ngôn ngữ khai báo | 6 | vi, en, zh, ko, ja, fr (ja/fr chưa có nội dung) |
| Tài khoản admin | 1 | `admin1@demo.com` / `123456` (chỉ dùng demo) |

## 9. Ưu điểm và hạn chế

**Ưu điểm**
- Tự động hoá hoàn toàn vòng lặp nghe, không cần bấm.
- Nội dung tách khỏi mã nguồn: sửa trong CMS là app cập nhật qua `/api/sync`.
- Chịu được mạng kém: cache nội dung, cache audio, hàng đợi gửi lại.
- Dịch/TTS chạy nền qua job queue nên API không bị chặn.

**Hạn chế / hướng phát triển**
- Toạ độ 7 POI là tương đối, cần khảo sát thực địa.
- Thuyết minh nền (khi app bị đưa xuống nền) mới kiểm chứng ở mức code, cần thử trên thiết bị thật.
- Chưa có ứng dụng đóng gói phát hành store; hiện chạy Expo Go / bản web export.
- Chưa có nhiều chùa/địa điểm (mô hình dữ liệu đã sẵn sàng mở rộng).
- Chưa có nội dung ja/fr và chưa có giao diện ja/fr.
