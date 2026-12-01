# 02 – Bảng Product Requirements (PR)

**Cách đọc**
- **Ưu tiên** theo MoSCoW: `Must` (bắt buộc cho MVP), `Should` (nên có), `Could` (tuỳ chọn).
- **Trạng thái**: `Đạt` = đã có trong mã nguồn và đã kiểm chứng trên bản web export;
  `Một phần` = đã có code nhưng chưa kiểm chứng đủ (thường là phần native);
  `Chưa` = chưa triển khai.
- **UC** ánh xạ tới use case trong [05-usecase.md](05-usecase.md).
- Cột "Nguồn" ghi màn hình / endpoint tương ứng để đối chiếu khi bảo vệ đồ án.
- Tổng: 34 yêu cầu chức năng (15 `Must`, 16 `Should`, 3 `Could`) + 7 yêu cầu phi chức năng (NF).

## A. Nội dung & thuyết minh (khách tham quan)

| Mã | Yêu cầu | Hành vi / phạm vi | Ưu tiên | Trạng thái | Tiêu chí chấp nhận | Nguồn |
|---|---|---|---|---|---|---|
| PR-01 | Xem danh sách điểm tham quan | Tải toàn bộ POI đang hoạt động theo ngôn ngữ đang chọn; sắp theo `sort_order` | Must | Đạt | Mở tab Khám phá thấy đủ 7 POI, đúng tiêu đề ngôn ngữ | `/api/pois`, `app/user/index.js` |
| PR-02 | Xem chi tiết điểm tham quan | Ảnh, mô tả ngắn, nội dung thuyết minh, nút nghe, nút bản đồ | Must | Đạt | Chạm thẻ POI mở `/poi/:id`, hiển thị đủ 3 trường | `app/poi/[id].js` |
| PR-03 | Phát audio thuyết minh có sẵn | Ưu tiên file audio từ `audio_url`; lỗi/không có thì đọc bằng TTS thiết bị | Must | Đạt | Nghe được cả 7 POI ở 4 ngôn ngữ | `/api/pois/:id/narration`, `NarrationPlayer` |
| PR-04 | Tự dịch & sinh audio khi thiếu | Thiếu bản dịch → xếp job dịch; thiếu audio → xếp job TTS | Should | Đạt | POI mới không có bản en/zh/ko vẫn tự sinh sau ít phút | `jobsService`, `job_queue` |
| PR-05 | Giao diện 4 ngôn ngữ | vi / en / zh / ko, lưu lựa chọn vào thiết bị | Must | Đạt | Đổi ngôn ngữ đổi toàn bộ nhãn + nội dung | `src/shared/i18n.js` |
| PR-06 | Nội dung thuyết minh dài, có chiều sâu | 8–10 câu/POI/ngôn ngữ, dựa trên tư liệu chùa | Must | Đạt | 28 bản thuyết minh, mỗi bản ≥ 8 câu | `database/initdb/03_pagoda_pois.sql` |
| PR-07 | Điều khiển phát | Phát / dừng; phát hết tự ghi nhận hoàn thành | Must | Đạt | Bấm Nghe phát ngay; bấm Dừng tắt tiếng | `NarrationPlayer`, `narrator.js` |
| PR-08 | Chống phát trùng | Client: bỏ qua cùng POI+ngôn ngữ trong 30 giây. Server: chặn lượt `auto` trùng 30 giây | Should | Đạt | Đứng yên trong vùng không phát lặp liên tục | `narrator.js`, `analyticsRepository.recentListen` |
| PR-09 | Popup mới thay popup cũ | Bản mới tự dừng bản đang đọc trước khi phát | Must | Đạt | Đi từ POI A sang B chỉ còn tiếng của B | `guide.js showPopup` |
| PR-10 | Giả lập vị trí để demo | Nút "Giả lập: tôi đang đứng ở đây" trên trang chi tiết | Could | Đạt | Bấm là mở popup + phát như geofence thật | `guide.js simulate` |

## B. Định vị & tự động phát

| Mã | Yêu cầu | Hành vi / phạm vi | Ưu tiên | Trạng thái | Tiêu chí chấp nhận | Nguồn |
|---|---|---|---|---|---|---|
| PR-11 | Xin quyền & theo dõi vị trí | Foreground: `watchPositionAsync` sai số cao, cách 5 m / 3 s | Must | Đạt | Có quyền → chip "Đang theo dõi vị trí" | `guide.js` |
| PR-12 | Geofence theo bán kính + ưu tiên | Chọn POI trong `trigger_radius_m`, ưu tiên `priority` cao rồi gần tâm | Must | Đạt | Vùng chồng nhau luôn chọn POI ưu tiên cao | `shared/geofence.js` |
| PR-13 | Debounce & cooldown | Ở trong vùng liên tục 2–8 s mới phát; cooldown 10 phút/POI, lưu bền | Should | Đạt | Đi ngang rồi quay lại không phát lại ngay | `geofence.js`, `AsyncStorage` |
| PR-14 | Lọc GPS nhiễu | Bỏ điểm sai số > ngưỡng cài đặt; bỏ toạ độ nhảy > 35 m/s | Should | Đạt | Đứng trong nhà GPS kém không kích hoạt sai | `createGeofenceTracker` |
| PR-15 | Theo dõi khi app ở nền | Background task tự kiểm geofence bằng gói offline, phát TTS best effort, lưu POI chờ | Should | Một phần | Tắt màn hình vẫn phát khi vào vùng | `user/backgroundTask.js` |
| PR-16 | Tuỳ chỉnh độ nhạy / bán kính | 3 mức độ nhạy (35/60/100 m), 3 mức bán kính (0.75/1/1.25×) | Should | Đạt | Đổi mức → geofence phản ứng khác rõ rệt | `shared/prefs.js` |

## C. Bản đồ, offline, cài đặt

| Mã | Yêu cầu | Hành vi / phạm vi | Ưu tiên | Trạng thái | Tiêu chí chấp nhận | Nguồn |
|---|---|---|---|---|---|---|
| PR-17 | Bản đồ chùa | Hiển thị vị trí hiện tại, marker từng POI, vòng bán kính phát | Must | Đạt | Marker chạm được, vòng bán kính đúng toạ độ | `app/user/map.web.js`, `map.js` |
| PR-18 | Điểm gần nhất | Thẻ "Điểm gần nhất" + khoảng cách mét | Should | Đạt | Hiện đúng POI gần nhất khi có GPS | `app/user/index.js`, `distanceTo` |
| PR-19 | Gói nội dung offline | `GET /api/sync` lưu SQLite (native) / AsyncStorage (web) | Must | Đạt | Tắt mạng mở lại vẫn thấy 7 POI | `user/offline.js`, `contentStore.native.js` |
| PR-20 | Nghe offline | Tải trước tối đa 40 file audio; phát bản cache khi mất mạng | Should | Đạt | Chế độ máy bay vẫn phát được audio đã tải | `precacheAudio`, `getCachedNarration` |
| PR-21 | Hàng đợi khi mất mạng | Lượt nghe (tối đa 300) và toạ độ (tối đa 1000) chờ gửi lại | Should | Đạt | Có mạng lại → dữ liệu được đẩy lên, hàng đợi rỗng | `flushListens`, `flushTracks` |
| PR-22 | Trang Cài đặt | Độ nhạy GPS, bán kính, giọng TTS theo ngôn ngữ, tốc độ đọc, nghe thử | Should | Đạt | Nghe thử đúng giọng/tốc độ đã chọn | `app/user/settings.js` |
| PR-23 | Heartbeat thiết bị | Gửi 30 giây/lần để đếm "đang truy cập" | Could | Đạt | Admin thấy số online thay đổi | `/api/sessions/heartbeat` |
| PR-24 | Ghi tuyến GPS ẩn danh | Gom điểm, gửi theo lô 15 điểm hoặc 1 phút | Should | Đạt | Bảng `location_tracks` tăng khi di chuyển | `/api/tracks` |

## D. Quản trị (admin)

| Mã | Yêu cầu | Hành vi / phạm vi | Ưu tiên | Trạng thái | Tiêu chí chấp nhận | Nguồn |
|---|---|---|---|---|---|---|
| PR-25 | Đăng nhập quản trị | Email + mật khẩu, bcrypt, JWT hạn 12 giờ | Must | Đạt | Sai mật khẩu bị chặn; token hết hạn tự đăng xuất | `/api/auth/login`, `LoginScreen` |
| PR-26 | Dashboard tổng quan | Online 30 giây (nhãn UI ghi "15 giây qua"), tổng người dùng, lượt nghe, điểm GPS; lượt nghe theo ngôn ngữ/POI | Must | Đạt | Số liệu khớp với DB | `/api/admin/stats`, `/listens` |
| PR-27 | CRUD điểm tham quan | Mã, category, toạ độ, bán kính 5–2000 m, priority 0–100, ảnh, map link, thứ tự, bật/tắt | Must | Đạt | Tạo/sửa/xoá POI phản ánh ngay trên app | `/api/admin/pois` |
| PR-28 | CMS bản dịch | Xem độ phủ ngôn ngữ, sửa tiêu đề / mô tả / thuyết minh từng ngôn ngữ | Must | Đạt | Lưu bản dịch → app thấy nội dung mới sau đồng bộ | `/api/admin/translations` |
| PR-29 | Quản lý tuyến | CRUD tuyến, thời lượng, bật/tắt, thứ tự điểm dừng, bản dịch | Should | Đạt | Tuyến hiển thị đúng thứ tự điểm | `/api/admin/tours` |
| PR-30 | Quản lý file audio | Liệt kê file, nghe thử, tải về, xoá; tái tạo TTS theo POI + ngôn ngữ | Should | Đạt | Xoá file → `audio_url` tương ứng được xoá | `/api/admin/audio` |
| PR-31 | Lịch sử lượt nghe | Lọc 7/14/30/90 ngày, phân trang, xuất CSV | Should | Đạt | CSV mở đúng cột thời gian/POI/ngôn ngữ | `/api/admin/listens/history` |
| PR-32 | Phân tích hành vi | Top POI, theo ngày, theo giờ, theo ngôn ngữ, thời lượng TB, tỉ lệ nghe hết, heatmap | Should | Đạt | Đổi khoảng ngày → biểu đồ đổi theo | `/api/admin/analytics` |
| PR-33 | Upload ảnh / audio | Multer, tối đa 20 MB | Should | Đạt | Upload ảnh → POI dùng được URL mới | `/api/admin/uploads` |
| PR-34 | Trạng thái hàng đợi job | Đếm pending/processing/done/failed | Could | Đạt | Thấy job dịch/TTS đang chạy | `/api/admin/jobs` |

## E. Yêu cầu phi chức năng & hạ tầng

| Mã | Yêu cầu | Hành vi / phạm vi | Ưu tiên | Trạng thái | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| NF-01 | Bảo mật cơ bản | Mật khẩu hash bcrypt; JWT `requireRole('admin')`; kiểm tra đầu vào toạ độ/bán kính/priority | Must | Đạt | Gọi API admin không token → 401 |
| NF-02 | Hiệu năng API | Dịch/TTS chạy nền, API trả ngay; index cho `pois`, `poi_listens`, `location_tracks`, `job_queue` | Must | Đạt | Tạo POI phản hồi < 1 s dù chưa có audio |
| NF-03 | Chịu lỗi mạng | Cache nội dung + audio, hàng đợi gửi lại, fallback API rút gọn | Must | Đạt | Ngắt mạng giữa chừng không mất lượt nghe |
| NF-04 | Triển khai | Docker Compose 5 dịch vụ (db, api, worker, narration, adminer) | Should | Đạt | `docker compose up -d --build` chạy đủ health check |
| NF-05 | CI | Lint + unit test backend (validate/geofence), check + export web, build image | Should | Đạt | Push nhánh chính chạy xanh toàn bộ job |
| NF-06 | Tài liệu API | Postman collection + README backend/frontend | Could | Đạt | Import collection gọi được các endpoint chính |
| NF-07 | Tương thích | Web + iOS + Android (Expo) | Must | Một phần | Web đã kiểm chứng; native cần kiểm thử thiết bị thật |

## F. Truy vết PR → Use case

| Use case | PR liên quan |
|---|---|
| UC-01 Xem danh sách & chi tiết POI | PR-01, PR-02 |
| UC-02 Chọn ngôn ngữ | PR-05, PR-06 |
| UC-03 Tự động phát theo vị trí | PR-11 → PR-16, PR-08, PR-09 |
| UC-04 Nghe thủ công | PR-03, PR-07, PR-10 |
| UC-05 Bản đồ & điểm gần nhất | PR-17, PR-18 |
| UC-06 Cài đặt thuyết minh | PR-16, PR-22 |
| UC-07 Dùng khi mất mạng | PR-19, PR-20, PR-21, NF-03 |
| UC-08 Ghi nhận lượt nghe & tuyến GPS | PR-23, PR-24, PR-08 |
| UC-09 Đăng nhập quản trị | PR-25, NF-01 |
| UC-10 Dashboard | PR-26 |
| UC-11 Quản lý POI | PR-27, PR-33 |
| UC-12 Quản lý bản dịch | PR-28, PR-04 |
| UC-13 Quản lý tuyến | PR-29 |
| UC-14 Quản lý audio / tái tạo TTS | PR-30, PR-04 |
| UC-15 Lịch sử lượt nghe | PR-31 |
| UC-16 Phân tích hành vi | PR-32, PR-34 |
