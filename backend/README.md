# Backend MVC – Hệ thống thuyết minh du lịch đa ngôn ngữ

Backend giữ các route `/api` để tương thích với ứng dụng mobile và tách theo
luồng:

> **API spec để test Postman:** xem [API & Service Communication Contracts](../.github/modernize/assessment/engines/facts/api-service-contracts.md).
> Entry point hiện tại mount các route dưới `/api` (không phải `/api/v1`).

```text
src/model         Mô tả bảng và Relationship.js
src/repositories  Truy vấn PostgreSQL dùng parameterized query
src/services      Nghiệp vụ POI, tour, dịch vụ, đơn hàng, Gemini
src/controllers   Chuyển request/response thành use case
src/routes        Khai báo endpoint và middleware phân quyền
```

## API công khai

- `GET /api/pois?lang=vi`
- `GET /api/pois/:id/narration?lang=en`
- `POST /api/pois/:id/listen`
- `GET /api/tours?lang=vi`
- `GET /api/services?lang=vi`
- `POST /api/orders`
- `POST /api/sessions/heartbeat`

## API quản trị và nhân viên

Các endpoint dưới `/api/admin` yêu cầu JWT role `admin`; endpoint
`/api/staff` yêu cầu role `staff` hoặc `admin`.

- CRUD quản trị: `languages`, `pois`, `tours`, `services`, `orders`
- `POST /api/admin/pois` tạo POI cùng bản dịch và tự đưa vào tuyến toàn cảnh
- `POST /api/staff/orders/:id/confirm-payment`
- `POST /api/staff/checkin`

Header xác thực:

```text
Authorization: Bearer <JWT>
```

Các bản dịch nằm ở bảng `*_translations`; vì vậy cùng một POI, tour hoặc dịch
vụ có thể trả nội dung theo `vi`, `en`, `zh`, `ko` và tự dùng bản dự phòng khi
ngôn ngữ yêu cầu chưa có dữ liệu.
