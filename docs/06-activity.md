# 06 – Sơ đồ Activity

Năm luồng dưới đây bao phủ toàn bộ nghiệp vụ chính. Mỗi sơ đồ có file nguồn riêng trong
`docs/diagrams/` để xuất PNG/SVG chèn báo cáo.

## 1. UC-03 – Tự động phát thuyết minh theo vị trí

```plantuml
@startuml
title UC-03 · Tự động phát thuyết minh theo vị trí

start
:Mở ứng dụng, khởi động GuideProvider;
:Đồng bộ gói nội dung (xem sơ đồ 3);
:Xin quyền vị trí foreground;
if (Được cấp quyền?) then (Có)
  :Bật theo dõi nền (expo-task-manager);
  :Đăng ký watchPositionAsync\nsai số cao, mỗi 5 m hoặc 3 giây;
  repeat
    :Nhận điểm GPS mới;
    if (Điểm dùng được?\naccuracy ≤ ngưỡng và tốc độ ≤ 35 m/s) then (Có)
      :Chọn POI trong bán kính\nưu tiên priority, sau đó khoảng cách;
      if (Có POI trong vùng?) then (Có)
        if (Đã ở trong vùng ≥ debounce\n2–8 giây theo cài đặt?) then (Có)
          if (Đã hết cooldown 10 phút?) then (Có)
            :Lưu cooldown vào AsyncStorage;
            :Dừng bản đang phát;
            :Mở popup và phát audio/TTS;
            :Ghi lượt nghe source = auto;
          else (Không)
            :Bỏ qua để tránh phát lặp;
          endif
        else (Chưa)
          :Giữ POI làm ứng viên,\nchờ điểm GPS tiếp theo;
        endif
      else (Không)
        :Xoá trạng thái trong vùng;
      endif
    else (Không)
      :Bỏ qua điểm GPS nhiễu;
    endif
  repeat while (Ứng dụng còn chạy?) is (Có)
  :Dừng theo dõi vị trí khi thoát;
else (Không)
  :Chỉ nghe thủ công từ danh sách hoặc bản đồ;
endif
stop
@enduml
```

**Ghi chú thiết kế**
- Debounce chống rung biên GPS; cooldown 10 phút chống phát lặp khi khách đi vòng quanh một điểm.
- Khi app ở nền, cùng thuật toán chạy trong `backgroundTask.js` với gói nội dung offline, tối đa một lần phát mỗi 15 giây.

## 2. UC-04 – Nghe thuyết minh thủ công

```plantuml
@startuml
title UC-04 · Nghe thuyết minh thủ công

start
:Chọn điểm tham quan\ntừ danh sách, thẻ gần nhất, marker hoặc popup;
:Mở trang chi tiết POI;
:Bấm "Nghe thuyết minh";
:Gọi GET /api/pois/:id/narration?lang=xx;
if (Máy chủ phản hồi?) then (Có)
  if (Có audioUrl?) then (Có)
    :Phát file audio bằng expo-audio;
  else (Không)
    :Đọc bằng TTS thiết bị (expo-speech);
  endif
else (Không)
  :Đọc bản lưu offline (getCachedNarration);
  if (Không có bản lưu?) then (Có)
    :Báo "Không kết nối được máy chủ",\ncho phép thử lại;
    stop
  endif
endif
:Ghi lượt nghe\nPOST /api/pois/:id/listen kèm clientId;
if (Mạng lỗi khi ghi?) then (Có)
  :Đưa lượt nghe vào hàng đợi offline;
endif
:Phát hết hoặc khách bấm dừng;
:Gửi POST /api/listens/:id/finish\nvới durationMs và completed;
stop
@enduml
```

**Ghi chú thiết kế**
- `clientId` sinh một lần cho mỗi lượt nghe, server dùng UNIQUE để chống ghi trùng khi app gửi lại.
- Nếu API trả về bản dịch chưa đúng ngôn ngữ (đang chờ job dịch), client vẫn đọc bản hiện có và lần sau nhận bản đúng.

## 3. UC-07 – Đồng bộ nội dung và chế độ offline

```plantuml
@startuml
title UC-07 · Đồng bộ nội dung và dùng offline

start
:Mở app (GuideProvider.load);
:Đọc gói nội dung đã lưu\nSQLite trên native, AsyncStorage trên web;
if (Có cache?) then (Có)
  :Hiển thị ngay nội dung từ cache;
endif
:Gọi GET /api/sync?lang=xx;
if (Thành công?) then (Có)
  :Lưu gói mới: POI, bản dịch, tuyến;
  :Tải trước audio trên native (tối đa 40 file);
  :Gửi lượt nghe và toạ độ đang chờ;
  :Tắt nhãn "Ngoại tuyến";
else (Không)
  if (Có cache?) then (Có)
    :Bật chế độ ngoại tuyến,\nvẫn phát audio đã tải;
  else (Không)
    :Thử API rút gọn /api/pois và /api/tours;
    if (Cũng thất bại?) then (Có)
      :Hiển thị "Không tải được dữ liệu",\ncho phép thử lại;
      stop
    else (Không)
      :Hiển thị dữ liệu rút gọn,\nđánh dấu ngoại tuyến;
    endif
  endif
endif
stop
@enduml
```

**Ghi chú thiết kế**
- Gói `/api/sync` trả `version`, `generatedAt`, danh sách ngôn ngữ, toàn bộ POI + bản dịch và tuyến.
- Hàng đợi offline giới hạn 300 lượt nghe và 1000 điểm GPS để không phình bộ nhớ thiết bị.

## 4. UC-09 – Đăng nhập quản trị

```plantuml
@startuml
title UC-09 · Đăng nhập quản trị

start
:Truy cập /admin;
if (Đã có token hợp lệ?) then (Có)
  :Mở trang Tổng quan;
  stop
endif
:Hiển thị form đăng nhập;
:Nhập email và mật khẩu;
:Gửi POST /api/auth/login;
if (Tài khoản tồn tại, đúng mật khẩu\nvà is_active = true?) then (Có)
  :Ký JWT {id, role} hạn 12 giờ;
  :Lưu token trên thiết bị;
  :Mở /admin;
  :Mọi request admin gắn Bearer token,\ngặp 401 thì tự đăng xuất;
else (Không)
  :Hiển thị "Sai email hoặc mật khẩu";
  :Giữ nguyên form để nhập lại;
endif
stop
@enduml
```

**Ghi chú thiết kế**
- So khớp mật khẩu bằng bcrypt (`crypt` / `pgcrypto`), không lưu mật khẩu thô.
- Token ngắn hạn 12 giờ, không có refresh token trong MVP.

## 5. UC-11 + UC-12 + UC-14 – Tạo POI, dịch và sinh audio

```plantuml
@startuml
title UC-11/12/14 · Tạo POI → dịch → sinh audio qua job queue

start
:Admin mở tab POI, bấm "＋ Thêm";
:Nhập mã, category, toạ độ, bán kính,\npriority, ảnh, map link, thứ tự;
:Nhập bản dịch tiếng Việt bắt buộc;
:Gửi POST /api/admin/pois;
if (Dữ liệu hợp lệ?) then (Có)
  :Mở transaction;
  :INSERT pois + poi_translations;
  :COMMIT;
  if (Còn ngôn ngữ cần dịch?) then (Có)
    :Xếp job poi.translate (dedupe theo POI + ngôn ngữ);
    :Worker lấy job bằng FOR UPDATE SKIP LOCKED;
    :Gọi narration-service /translate;
    :Lưu bản dịch, is_auto_translated = true;
    :Xếp job poi.tts;
    :TTS sinh file WAV/MP3\nvi dùng Google TTS, ngôn ngữ khác ưu tiên Gemini;
    :Cập nhật poi_translations.audio_url;
  else (Không)
    :POI hiển thị ngay trên app khách;
  endif
else (Không)
  :ROLLBACK, trả lỗi 400;
  stop
endif
:Admin kiểm tra tab Bản dịch và Audio;
:Tuỳ chọn: bấm "Tái tạo TTS" cho từng ngôn ngữ;
stop
@enduml
```

**Ghi chú thiết kế**
- Job thất bại được retry lùi 30 giây × số lần (dịch tối đa 3, TTS tối đa 5); job treo được requeue định kỳ.
- Audio chỉ sinh khi đã có đúng bản dịch của ngôn ngữ đó; nhờ vậy không tạo file sai tiếng.
