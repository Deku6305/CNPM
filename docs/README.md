# Bộ tài liệu báo cáo – Chùa Linh Ứng Audio Guide

Thư mục này chỉ chứa tài liệu và file nguồn sơ đồ, **không sửa đổi code ứng dụng**.
Nội dung được tổng hợp trực tiếp từ mã nguồn ngày 2026-11-16 (schema DB, API routes, màn hình frontend).

## Mục lục

| File | Nội dung | Dùng để làm gì trong báo cáo |
|---|---|---|
| [01-tong-quan.md](01-tong-quan.md) | Bối cảnh, mục tiêu, tác nhân, kiến trúc, công nghệ, dữ liệu hiện có | Chương Giới thiệu / Phân tích hệ thống |
| [02-bang-pr.md](02-bang-pr.md) | Bảng Product Requirement (PR-01 → PR-34) theo module, ưu tiên MoSCoW, trạng thái, tiêu chí chấp nhận | Bảng yêu cầu chức năng |
| [03-mvp.md](03-mvp.md) | Phạm vi MVP, user story, kế hoạch sprint, chỉ số thành công, rủi ro | Chương phạm vi & kế hoạch |
| [04-erd.md](04-erd.md) | Sơ đồ ERD + từ điển dữ liệu 10 bảng, quan hệ, ràng buộc | Chương thiết kế cơ sở dữ liệu |
| [05-usecase.md](05-usecase.md) | Sơ đồ use case, bảng use case, đặc tả 4 use case chính | Chương thiết kế chức năng |
| [06-activity.md](06-activity.md) | 5 sơ đồ activity cho các luồng chính | Chương thiết kế xử lý |

## File nguồn sơ đồ (docs/diagrams)

| File | Sơ đồ |
|---|---|
| `architecture.puml` | Kiến trúc triển khai (component) |
| `erd.puml` | ERD dạng PlantUML (bản đầy đủ để xuất ảnh) |
| `usecase.puml` | Sơ đồ use case |
| `activity-01-tu-dong-phat.puml` | Activity: tự động phát thuyết minh theo vị trí |
| `activity-02-nghe-thu-cong.puml` | Activity: nghe thuyết minh thủ công |
| `activity-03-dong-bo-offline.puml` | Activity: đồng bộ nội dung & chế độ offline |
| `activity-04-dang-nhap-admin.puml` | Activity: đăng nhập quản trị |
| `activity-05-tao-poi-va-audio.puml` | Activity: tạo POI → dịch → sinh audio (job queue) |

## Cách render sơ đồ

**Mermaid** (các khối ` ```mermaid ` trong file .md):
- GitHub/GitLab, Typora, Obsidian, hoặc VS Code + extension *Markdown Preview Mermaid Support* render trực tiếp.
- Dán vào https://mermaid.live để xuất PNG/SVG.

**PlantUML** (file .puml):
- Dán nội dung file vào https://www.plantuml.com/plantuml/uml
- Hoặc xuất ảnh hàng loạt để chèn Word:
  ```bash
  java -jar plantuml.jar -tpng docs/diagrams/*.puml
  java -jar plantuml.jar -tsvg docs/diagrams/usecase.puml
  ```
- VS Code + extension *PlantUML* (cần Java) xem preview ngay trong editor.

## Quy ước đọc tài liệu

- **PR-xx**: mã yêu cầu sản phẩm, dùng xuyên suốt giữa bảng PR, MVP và use case.
- **UC-xx**: mã use case.
- **Trạng thái**: `Đạt` = đã có trong mã nguồn và đã kiểm chứng trên bản web export;
  `Một phần` = có code nhưng chưa kiểm chứng đủ trên thiết bị thật;
  `Chưa` = chưa triển khai.
- Số liệu dữ liệu thật: 7 POI, 4 ngôn ngữ có nội dung (vi/en/zh/ko), 1 tài khoản admin demo.
- QR đã bị loại khỏi phạm vi đồ án (đã xoá khỏi DB, API và giao diện) — không đưa lại vào báo cáo.
