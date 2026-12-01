# 05 – Sơ đồ & đặc tả Use Case

## 1. Tác nhân

| Tác nhân | Mô tả |
|---|---|
| Khách tham quan | Người dùng ẩn danh, không đăng nhập, dùng app trong khuôn viên chùa |
| Quản trị viên | Tài khoản `role = admin`, đăng nhập JWT để quản lý nội dung và xem số liệu |
| GPS thiết bị | Nguồn cung cấp toạ độ (foreground + background) |
| narration-service | Dịch nội dung và tổng hợp giọng nói (Gemini / Google TTS) |

## 2. Sơ đồ use case tổng quát

```plantuml
@startuml
left to right direction
skinparam shadowing false
skinparam packageStyle rectangle

actor "Khách tham quan" as Guest
actor "Quản trị viên" as Admin
actor "GPS thiết bị" as GPS <<system>>
actor "narration-service" as Narration <<system>>

rectangle "Ứng dụng thuyết minh Chùa Linh Ứng" {
  usecase "UC-01 Xem danh sách\n& chi tiết điểm tham quan" as UC01
  usecase "UC-02 Chọn ngôn ngữ" as UC02
  usecase "UC-03 Tự động phát\ntheo vị trí" as UC03
  usecase "UC-04 Nghe thuyết minh\nthủ công" as UC04
  usecase "UC-05 Xem bản đồ\n& điểm gần nhất" as UC05
  usecase "UC-06 Tuỳ chỉnh\ncài đặt thuyết minh" as UC06
  usecase "UC-07 Dùng ứng dụng\nkhi mất mạng" as UC07
  usecase "UC-08 Ghi nhận lượt nghe\n& tuyến GPS ẩn danh" as UC08
  usecase "UC-09 Đăng nhập quản trị" as UC09
  usecase "UC-10 Xem dashboard thống kê" as UC10
  usecase "UC-11 Quản lý điểm tham quan" as UC11
  usecase "UC-12 Quản lý bản dịch" as UC12
  usecase "UC-13 Quản lý tuyến tham quan" as UC13
  usecase "UC-14 Quản lý file audio\n& tái tạo TTS" as UC14
  usecase "UC-15 Xem lịch sử lượt nghe" as UC15
  usecase "UC-16 Xem phân tích hành vi" as UC16
}

Guest --> UC01
Guest --> UC02
Guest --> UC03
Guest --> UC04
Guest --> UC05
Guest --> UC06
Guest --> UC07
GPS --> UC03

UC03 ..> UC04 : <<include>>
UC03 ..> UC08 : <<include>>
UC04 ..> UC08 : <<include>>
UC04 <.. UC05 : <<extend>>
UC04 <.. UC01 : <<extend>>

Admin --> UC09
Admin --> UC10
Admin --> UC11
Admin --> UC12
Admin --> UC13
Admin --> UC14
Admin --> UC15
Admin --> UC16
UC10 ..> UC15 : <<include>>
UC10 ..> UC16 : <<include>>
UC11 ..> UC12 : <<include>>
UC11 ..> UC14 : <<include>>
UC12 ..> Narration : <<gọi>>
UC14 ..> Narration : <<gọi>>

note bottom of UC09
  Mọi use case quản trị đều yêu cầu
  đăng nhập trước (JWT 12 giờ).
end note
@enduml
```

Bản rời để xuất ảnh: [diagrams/usecase.puml](diagrams/usecase.puml)

## 3. Danh sách use case

| Mã | Use case | Tác nhân chính | Mức độ | PR | Màn hình / API |
|---|---|---|---|---|---|
| UC-01 | Xem danh sách & chi tiết điểm tham quan | Khách | Người dùng | PR-01, PR-02 | `/user`, `/poi/:id` |
| UC-02 | Chọn ngôn ngữ | Khách | Người dùng | PR-05 | Bộ chọn ngôn ngữ |
| UC-03 | Tự động phát thuyết minh theo vị trí | Khách, GPS | Nghiệp vụ cốt lõi | PR-09, PR-11 → PR-16 | `guide.js`, background task |
| UC-04 | Nghe thuyết minh thủ công | Khách | Người dùng | PR-03, PR-07, PR-08 | `/poi/:id`, NarrationPlayer |
| UC-05 | Xem bản đồ & điểm gần nhất | Khách | Người dùng | PR-17, PR-18 | tab Bản đồ, thẻ "Điểm gần nhất" |
| UC-06 | Tuỳ chỉnh cài đặt thuyết minh | Khách | Người dùng | PR-16, PR-22 | `/user/settings` |
| UC-07 | Dùng ứng dụng khi mất mạng | Khách | Hệ thống | PR-19 → PR-21 | `offline.js`, `/api/sync` |
| UC-08 | Ghi nhận lượt nghe & tuyến GPS ẩn danh | Hệ thống | Hệ thống | PR-23, PR-24 | `/api/pois/:id/listen`, `/api/tracks` |
| UC-09 | Đăng nhập quản trị | Admin | Người dùng | PR-25 | `/admin/login` |
| UC-10 | Xem dashboard thống kê | Admin | Người dùng | PR-26 | `/admin` |
| UC-11 | Quản lý điểm tham quan | Admin | Nghiệp vụ | PR-27, PR-33 | `/admin/pois` |
| UC-12 | Quản lý bản dịch | Admin | Nghiệp vụ | PR-28 | `/admin/translations` |
| UC-13 | Quản lý tuyến tham quan | Admin | Nghiệp vụ | PR-29 | `/admin/tours` |
| UC-14 | Quản lý file audio & tái tạo TTS | Admin | Nghiệp vụ | PR-30 | `/admin/audio` |
| UC-15 | Xem lịch sử lượt nghe | Admin | Nghiệp vụ | PR-31 | `/admin/listens` |
| UC-16 | Xem phân tích hành vi | Admin | Nghiệp vụ | PR-32, PR-34 | `/admin/analytics` |

## 4. Đặc tả use case chính

### UC-03 – Tự động phát thuyết minh theo vị trí

| Hạng mục | Nội dung |
|---|---|
| Tác nhân | Khách tham quan, GPS thiết bị |
| Mục tiêu | Phát thuyết minh đúng POI khi khách đến gần mà không cần thao tác |
| Tiền điều kiện | App đã có gói nội dung (online hoặc cache); khách đã cấp quyền vị trí foreground |
| Hậu điều kiện | Popup mở, audio/TTS phát đúng ngôn ngữ, một lượt nghe `source=auto` được ghi (hoặc xếp hàng offline) |
| Kích hoạt | Có điểm GPS mới từ `watchPositionAsync` (hoặc background task) |

**Luồng chính**
1. Hệ thống nhận điểm GPS, kiểm tra tính dùng được (sai số ≤ ngưỡng; tốc độ suy ra ≤ 35 m/s).
2. Chọn POI đang hoạt động nằm trong `trigger_radius_m × radiusScale`, ưu tiên `priority` cao nhất, sau đó gần tâm nhất.
3. Nếu POI mới trùng ứng viên trước và đã ở trong vùng ≥ debounce (2–8 giây theo cài đặt) → xác nhận vào vùng.
4. Kiểm tra cooldown 10 phút cho POI đó (lưu bền trong AsyncStorage).
5. Dừng bản đang phát, mở popup và phát thuyết minh theo ngôn ngữ hiện tại.
6. Ghi lượt nghe `source=auto`; nếu mất mạng thì đưa vào hàng đợi.

**Luồng thay thế / ngoại lệ**
- 3a. Chưa đủ thời gian debounce → giữ ứng viên, chờ điểm tiếp theo.
- 4a. Còn trong cooldown → bỏ qua để không phát lặp.
- 2a. Không có POI trong vùng → reset trạng thái "đang ở trong vùng".
- 1a. GPS sai số lớn hoặc toạ độ nhảy → bỏ điểm, không đổi trạng thái.
- App ở nền: background task kiểm tra bằng gói offline, phát TTS best effort và lưu POI chờ; khi khách mở lại app, popup được mở nhưng không đọc lại nếu vừa phát < 45 giây.
- Không có quyền vị trí: chỉ dùng nghe thủ công từ danh sách/bản đồ.

**Dữ liệu liên quan:** `pois`, `poi_translations`, `poi_listens`, `app_sessions`.

### UC-04 – Nghe thuyết minh thủ công

| Hạng mục | Nội dung |
|---|---|
| Tác nhân | Khách tham quan |
| Mục tiêu | Nghe thuyết minh một POI do khách chủ động chọn |
| Tiền điều kiện | Đã mở được danh sách hoặc bản đồ |
| Hậu điều kiện | Audio/TTS phát; lượt nghe được ghi kèm tiến độ và trạng thái hoàn thành |
| Kích hoạt | Khách bấm "Nghe thuyết minh" hoặc chạm marker |

**Luồng chính**
1. Khách chọn POI từ danh sách, thẻ gần nhất, marker bản đồ hoặc popup.
2. Hệ thống gọi `GET /api/pois/:id/narration?lang=xx`.
3. Server trả bản dịch đúng ngôn ngữ và `audioUrl` nếu file tồn tại.
4. Client phát file audio; nếu không có audio thì đọc bằng TTS thiết bị.
5. Client ghi lượt nghe `POST /api/pois/:id/listen` với `clientId` chống trùng.
6. Khi phát hết hoặc khách dừng, gửi `POST /api/listens/:id/finish` kèm `durationMs`, `completed`.

**Luồng thay thế / ngoại lệ**
- 2a. Mất mạng → dùng `getCachedNarration` (gói offline) và phát file audio đã tải; nếu không có bản lưu thì báo lỗi và cho thử lại.
- 3a. Thiếu bản dịch → server xếp job dịch, trả bản gần nhất; lần sau có bản dịch đúng.
- 3b. Thiếu audio → server xếp job TTS (hoặc sinh đồng bộ nếu tắt hàng đợi); client đọc TTS thiết bị trong lúc chờ.
- 5a. Ghi lượt nghe lỗi mạng → đưa vào hàng đợi offline, tự gửi lại sau.
- Khách bấm dừng giữa chừng → ghi `completed = false`.

**Dữ liệu liên quan:** `poi_translations`, `poi_listens`.

### UC-09 – Đăng nhập quản trị

| Hạng mục | Nội dung |
|---|---|
| Tác nhân | Quản trị viên |
| Mục tiêu | Nhận JWT hợp lệ để truy cập khu vực quản trị |
| Tiền điều kiện | Có tài khoản `is_active = true` trong `accounts` |
| Hậu điều kiện | Token 12 giờ được lưu; vào được `/admin` |
| Kích hoạt | Mở `/admin` khi chưa có token |

**Luồng chính**
1. Hệ thống kiểm tra token đã lưu; hợp lệ thì vào thẳng dashboard.
2. Hiển thị form email + mật khẩu.
3. Gửi `POST /api/auth/login`.
4. Server tìm tài khoản, so khớp bcrypt, kiểm tra `is_active`.
5. Server ký JWT `{id, role}` hạn 12 giờ, trả `{token, user}`.
6. Client lưu token, chuyển tới `/admin`; mọi request admin gắn `Authorization: Bearer`.

**Luồng thay thế / ngoại lệ**
- 4a. Sai email/mật khẩu → 401 "Sai email hoặc mật khẩu".
- 4b. Thiếu trường → 400.
- 6a. Token hết hạn hoặc `JWT_SECRET` đổi → request trả 401, app tự đăng xuất về trang đăng nhập.
- Truy cập API admin không token/quyền → 401/403.

**Dữ liệu liên quan:** `accounts`.

### UC-11 – Quản lý điểm tham quan

| Hạng mục | Nội dung |
|---|---|
| Tác nhân | Quản trị viên |
| Mục tiêu | Thêm/sửa/xoá POI và cấu hình vị trí, bán kính, ưu tiên, ảnh |
| Tiền điều kiện | Đã đăng nhập admin |
| Hậu điều kiện | Dữ liệu POI cập nhật trong DB; app khách nhận qua `/api/sync` |
| Kích hoạt | Tab POI → "＋ Thêm" hoặc "Sửa" |

**Luồng chính**
1. Admin nhập mã, category, toạ độ, bán kính, priority, ảnh, map link, thứ tự, trạng thái.
2. Nhập bản dịch tiếng Việt (tiêu đề + thuyết minh bắt buộc).
3. Gửi `POST /api/admin/pois` hoặc `PUT /api/admin/pois/:id`.
4. Server validate toạ độ, bán kính 5–2000 m, priority 0–100, chuẩn hoá mã.
5. Với tạo mới: mở transaction, insert `pois` + `poi_translations`, commit.
6. Các ngôn ngữ còn thiếu được xếp job dịch → job TTS sinh audio.
7. Admin có thể tải ảnh/audio qua `POST /api/admin/uploads` (≤ 20 MB).

**Luồng thay thế / ngoại lệ**
- 4a. Dữ liệu sai → 400, transaction rollback, không tạo bản ghi dở.
- 2a. Thiếu bản dịch tiếng Việt → từ chối tạo.
- 6a. Chưa cấu hình Gemini/narration-service → POI vẫn lưu, audio sinh sau.
- Xoá POI → cascade bản dịch, điểm dừng tuyến và lượt nghe liên quan.

**Dữ liệu liên quan:** `pois`, `poi_translations`, `job_queue`, `tour_pois`, `poi_listens`.

## 5. Quan hệ include / extend (giải thích nhanh)

| Quan hệ | Ý nghĩa |
|---|---|
| UC-03 **include** UC-04 | Tự động phát dùng chung cơ chế phát thuyết minh với nghe thủ công |
| UC-03, UC-04 **include** UC-08 | Mọi lần phát đều ghi nhận lượt nghe |
| UC-05, UC-01 **extend** UC-04 | Từ bản đồ/danh sách, khách có thể mở nghe (tuỳ chọn) |
| UC-10 **include** UC-15, UC-16 | Dashboard tổng hợp từ lịch sử và phân tích |
| UC-11 **include** UC-12, UC-14 | Tạo POI kéo theo quản lý bản dịch và audio |
| UC-12, UC-14 **gọi** narration-service | Sinh bản dịch/audio khi thiếu hoặc khi tái tạo |
