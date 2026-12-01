# Backend MVC – Hệ thống thuyết minh du lịch đa ngôn ngữ

Backend giữ các route `/api` để tương thích với ứng dụng mobile và tách theo
luồng:

> **API spec để test Postman:** xem [`api-docs.postman_collection.json`](../api-docs.postman_collection.json).
> Entry point hiện tại mount các route dưới `/api` (không phải `/api/v1`).

```text
src/repositories  Truy vấn PostgreSQL dùng parameterized query (gồm job_queue)
src/services      Nghiệp vụ POI, tour, lượt nghe, Gemini dịch + TTS, hàng đợi job
src/controllers   Chuyển request/response thành use case
src/routes        Khai báo endpoint và middleware phân quyền
src/jobs          Worker độc lập lấy job từ PostgreSQL
```

## API công khai

- `GET /api/health`
- `GET /api/languages`
- `GET /api/pois?lang=vi`
- `GET /api/sync?lang=vi` (gói nội dung offline kèm version)
- `GET /api/pois/:id/narration?lang=en`
- `POST /api/pois/:id/listen`
- `POST /api/listens/:id/finish`
- `POST /api/tracks`
- `GET /api/tours?lang=vi`
- `POST /api/sessions/heartbeat`

## API quản trị

Các endpoint dưới `/api/admin` yêu cầu JWT role `admin`.

- `GET /api/admin/stats`
- `GET /api/admin/listens`
- `GET /api/admin/listens/history`
- `GET /api/admin/analytics`
- `GET /api/admin/translations` (CMS bản dịch)
- `GET/POST /api/admin/pois`, `GET/PUT/DELETE /api/admin/pois/:id`
- `GET /api/admin/audio`, `DELETE /api/admin/audio/:file`, `POST /api/admin/pois/:id/audio/:lang/regenerate`
- `POST /api/admin/uploads?kind=image|audio`
- `GET/POST /api/admin/tours`, `PUT/DELETE /api/admin/tours/:id`, `PUT /api/admin/tours/:id/stops`
- `GET /api/admin/jobs` (trạng thái hàng đợi dịch/TTS)

Header xác thực:

```text
Authorization: Bearer <JWT>
```

Các bản dịch nằm ở bảng `*_translations`; vì vậy cùng một POI hoặc tour có thể
trả nội dung theo `vi`, `en`, `zh`, `ko`, `ja`, `fr` và tự dùng bản dự phòng khi
ngôn ngữ yêu cầu chưa có dữ liệu.

## Hàng đợi job

Khi thiếu bản dịch hoặc file audio, API ghi một job vào `job_queue` rồi trả ngay;
worker (`node src/jobs/worker.js`) lấy job và gọi `narration-service`. Job lỗi được
thử lại với thời gian lùi dần, job treo quá 10 phút được đưa lại hàng đợi.
Đặt `ENABLE_JOB_QUEUE=false` để quay lại xử lý đồng bộ trong request.
