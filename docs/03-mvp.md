# 03 – Phạm vi MVP

## 1. Tuyên bố MVP

> Một khách tham quan mở app tại Chùa Linh Ứng, được tự động phát thuyết minh đúng điểm khi đến gần, bằng ngôn ngữ mình chọn, kể cả khi mất mạng — và ban quản lý có thể tự cập nhật điểm, bản dịch, audio cùng xem số liệu nghe mà không cần sửa mã nguồn.

## 2. Người dùng và nhu cầu

| Persona | Nhu cầu | Điều làm họ hài lòng |
|---|---|---|
| Khách nội địa đi tự túc | Biết mình đang ở đâu, nghe ngay không thao tác | Tự phát trong 2–8 giây khi vào vùng, tiếng Việt chuẩn |
| Khách quốc tế | Nội dung đúng ngôn ngữ, không phải đọc biển | en/zh/ko có audio riêng, chọn 1 lần là nhớ |
| Khách đi theo nhóm đông, mạng yếu | Không phụ thuộc 4G | Gói offline + audio tải sẵn |
| Ban quản lý chùa | Tự sửa nội dung, biết khách nghe gì | CMS 4 tab + dashboard, không cần lập trình viên |

## 3. Vòng lặp giá trị cốt lõi

```mermaid
flowchart LR
  A["Mở app"] --> B["Đồng bộ gói nội dung"]
  B --> C["Định vị trong khuôn viên"]
  C --> D["Geofence chọn POI"]
  D --> E["Tự phát thuyết minh đúng ngôn ngữ"]
  E --> F["Ghi lượt nghe ẩn danh"]
  F --> G["Admin xem số liệu, cải thiện nội dung"]
  G --> B
```

## 4. Phạm vi bắt buộc của MVP (Must)

| Module | Hạng mục | PR |
|---|---|---|
| Khách – nội dung | Danh sách + chi tiết 7 POI; phát audio/TTS; 4 ngôn ngữ; thuyết minh 8–10 câu | PR-01 → PR-07 |
| Khách – tự động | Quyền vị trí; geofence theo bán kính + priority; debounce/cooldown; lọc GPS nhiễu; popup mới thay cũ | PR-11 → PR-14, PR-09 |
| Khách – bản đồ | Bản đồ có vị trí, marker, bán kính | PR-17 |
| Khách – offline | Gói `/api/sync`, lưu thiết bị, dùng lại khi mất mạng | PR-19 |
| Quản trị | Đăng nhập; dashboard; CRUD POI; CMS bản dịch | PR-25 → PR-28 |
| Phi chức năng | Bảo mật JWT/validate, API phản hồi nhanh nhờ job queue, chịu lỗi mạng, web + native | NF-01 → NF-03, NF-07 |

## 5. Ngoài phạm vi MVP (rõ ràng để tránh trượt)

| Hạng mục | Lý do |
|---|---|
| QR code / quét mã tại điểm | Đã bị loại khỏi phạm vi đồ án; đã xoá khỏi DB, API và UI |
| Đăng nhập / tài khoản cho khách | Khách dùng ẩn danh bằng `deviceId`, giảm ma sát |
| Thanh toán, đặt vé, thương mại điện tử | Không thuộc mục tiêu thuyết minh |
| Nhiều chùa / nhiều địa điểm trong một app | Dữ liệu đã hỗ trợ mở rộng nhưng MVP chỉ 1 chùa, 7 POI |
| AR, chỉ đường turn-by-turn, chatbot | Giá trị cao nhưng không cần để chứng minh vòng lặp cốt lõi |
| Nội dung ja/fr | DB khai báo sẵn, chưa có bản dịch/audio và chưa có UI |
| Phát hành App Store / Google Play | MVP demo bằng Expo Go và bản web export |
| Đa ngôn ngữ cho toàn bộ trang admin | Admin dùng tiếng Việt |

## 6. User story MVP

| Mã | Story | Ưu tiên | Tiêu chí chấp nhận |
|---|---|---|---|
| US-01 | Là khách, tôi muốn nghe thuyết minh ngay khi đến gần một điểm mà không phải bấm gì | Must | Vào vùng POI → sau debounce, popup mở và audio phát; không phát lặp trong 10 phút |
| US-02 | Là khách quốc tế, tôi muốn chọn ngôn ngữ và nghe đúng tiếng đó | Must | Chọn EN → tiêu đề, mô tả, audio đều tiếng Anh |
| US-03 | Là khách, tôi muốn xem bản đồ để biết các điểm và khoảng cách | Must | Marker + vòng bán kính hiển thị đúng; chạm marker mở chi tiết |
| US-04 | Là khách ở nơi sóng yếu, tôi vẫn muốn nghe được | Must | Sau 1 lần đồng bộ, tắt mạng vẫn mở app và phát audio cache |
| US-05 | Là khách, tôi muốn âm thanh không chồng khi đi qua nhiều điểm | Must | Popup mới dừng bản đang đọc |
| US-06 | Là admin, tôi muốn đăng nhập an toàn | Must | Sai mật khẩu bị từ chối; token 12 giờ |
| US-07 | Là admin, tôi muốn thêm/sửa điểm và nghe thử ngay | Must | CRUD POI + audio; app khách cập nhật sau đồng bộ |
| US-08 | Là admin, tôi muốn sửa bản dịch từng ngôn ngữ | Must | Lưu bản dịch → `/api/sync` trả nội dung mới |
| US-09 | Là admin, tôi muốn biết điểm nào được nghe nhiều, nghe hết hay bỏ giữa chừng | Should | Dashboard + tab Thống kê hiển thị top POI, tỉ lệ hoàn thành |
| US-10 | Là admin, tôi muốn theo dõi khách đang truy cập | Should | Số online (15 giây) và phân bố ngôn ngữ |

## 7. Kế hoạch thực hiện (4 sprint)

| Sprint | Mục tiêu | Hạng mục | Kết quả |
|---|---|---|---|
| Sprint 0 | Dựng khung và dữ liệu | Docker Compose, schema 10 bảng, seed POI/ngôn ngữ/admin, API public + auth, 2 khu vực route | Chạy được API + DB, đăng nhập admin |
| Sprint 1 | Vòng lặp nghe cơ bản | Danh sách, chi tiết, phát audio/TTS, ghi lượt nghe, i18n 4 ngôn ngữ, chống trùng | Nghe thủ công được 7 POI |
| Sprint 2 | Tự động & offline | Geofence, debounce/cooldown, background task, gói `/api/sync`, cache audio, hàng đợi gửi lại, bản đồ, Cài đặt | Core loop hoàn chỉnh, demo được không mạng |
| Sprint 3 | Quản trị & vận hành | CMS POI/bản dịch/tuyến/audio, dashboard, lịch sử + CSV, phân tích + heatmap, job queue dịch/TTS, CI/CD | Sản phẩm đủ để bàn giao và bảo vệ |

## 8. Định nghĩa "MVP đạt" (Definition of Done)

1. 7/7 POI hiển thị đủ 4 ngôn ngữ, mỗi ngôn ngữ có audio.
2. Đứng trong bán kính một POI, sau debounce app tự mở popup và phát; đi sang POI khác không chồng tiếng.
3. Tắt mạng sau khi đã đồng bộ: app mở bình thường, phát được audio đã tải, lượt nghe được xếp hàng và gửi lại khi có mạng.
4. Admin đăng nhập, tạo/sửa POI và bản dịch, thấy thay đổi trên app sau đồng bộ.
5. Dashboard hiển thị số online, tổng lượt nghe, lượt nghe theo POI/ngôn ngữ, tỉ lệ nghe hết và heatmap.
6. `npm run check` + `npm run export:web` (frontend), `npm run lint` + `npm test` (backend), CI xanh.
7. Không còn thành phần QR trong DB, API và giao diện.

## 9. Kịch bản demo 5 phút

1. Mở app khách → giới thiệu danh sách 7 điểm, đổi ngôn ngữ EN.
2. Mở bản đồ → chạm marker Chánh điện → nghe thuyết minh.
3. Dùng nút giả lập (hoặc đi thật) → popup tự mở, audio tự phát; đi sang điểm khác → bản cũ dừng.
4. Bật chế độ máy bay sau khi đồng bộ → mở lại app, vẫn phát audio cache.
5. Vào `/admin` → dashboard số liệu → sửa một bản dịch → quay lại app, đồng bộ, thấy nội dung mới.

## 10. Chỉ số thành công

| Chỉ số | Cách đo | Ngưỡng kỳ vọng |
|---|---|---|
| Số lượt nghe / ngày | `poi_listens` theo ngày | Tăng sau mỗi lần cập nhật nội dung |
| Tỉ lệ nghe hết | `completed = true / tổng lượt` | ≥ 60% với bản thuyết minh 8–10 câu |
| Thời lượng TB | `avg(duration_ms)` | 60–120 giây/lượt |
| Top POI | `topPois` trong analytics | Xác định điểm cần ưu tiên bảo trì |
| Phân bố ngôn ngữ | `byLang` | Quyết định ngôn ngữ nào cần bổ sung |
| Số thiết bị online | heartbeat 30 giây (nhãn UI ghi "15 giây qua") | Theo dõi tải thực tế tại chùa |
| Độ phủ bản dịch | Tab Bản dịch | 7/7 POI đủ vi/en/zh/ko |

## 11. Rủi ro và giảm thiểu

| Rủi ro | Ảnh hưởng | Giảm thiểu |
|---|---|---|
| GPS trong khuôn viên sai số vài mét | Phát sai điểm / không phát | Debounce, lọc accuracy, cooldown, cho chỉnh bán kính + độ nhạy |
| Bản quyền và độ chính xác nội dung | Sai thông tin tôn giáo/lịch sử | Duyệt nội dung trong CMS, ghi rõ nguồn khi biên soạn |
| Giọng TTS không tự nhiên | Giảm trải nghiệm | Tiếng Việt dùng Google Translate TTS; các ngôn ngữ khác ưu tiên Gemini |
| Chi phí gọi Gemini | Tăng chi phí khi nhiều người | Cache audio theo POI+ngôn ngữ, hàng đợi tránh gọi lặp, fallback Google TTS |
| Pin và quyền nền trên iOS | Background không chạy | Foreground vẫn đủ dùng; background là best effort, có thông báo dịch vụ |
| Toạ độ mẫu chưa khảo sát | Sai vị trí thực tế | Ghi rõ trong README; hiệu chỉnh bằng CMS trước khi dùng chính thức |

## 12. Sau MVP (ưu tiên tiếp theo)

1. Kiểm thử và tinh chỉnh trên thiết bị thật (iOS/Android), đo pin và độ trễ kích hoạt.
2. Bổ sung nội dung ja/fr và mở giao diện tương ứng.
3. Khảo sát thực địa, số hoá toạ độ chính xác 7 POI và bổ sung POI mới.
4. Đa chùa/đa điểm: thêm `site_id` và phân quyền theo địa điểm.
5. Báo cáo định kỳ tự động (email/CSV) cho ban quản lý.
