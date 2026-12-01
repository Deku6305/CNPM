-- Chạy thủ công một lần trên database đã có dữ liệu bến xe cũ.
-- 1) Xoá POI/tuyến thuộc nội dung bến xe  2) Thêm nội dung điểm tham quan Chùa Linh Ứng.
-- Nội dung giống database/initdb/03_pagoda_pois.sql (dùng cho volume mới).
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'poi_category' AND e.enumlabel = 'bus_stop'
  ) THEN
    EXECUTE 'DELETE FROM pois WHERE category = ''bus_stop''';
  END IF;
END $$;

DELETE FROM pois WHERE code ~ '^(BS|BUS|BEN|STOP)_';
DELETE FROM tours WHERE code ~ '^TOUR_Q4';

INSERT INTO pois (code, category, latitude, longitude, trigger_radius_m, priority, map_url, sort_order, is_active) VALUES
  ('CONG_TAM_QUAN',  'gate',      16.100700, 108.277600, 25, 10, 'https://maps.google.com/?q=16.100700,108.277600', 1, TRUE),
  ('CHANH_DIEN',     'hall',      16.100400, 108.277950, 30, 20, 'https://maps.google.com/?q=16.100400,108.277950', 2, TRUE),
  ('VUON_LA_HAN',    'garden',    16.100100, 108.278350, 30, 20, 'https://maps.google.com/?q=16.100100,108.278350', 3, TRUE),
  ('THAP_XA_LOI',    'other',     16.100300, 108.278200, 25, 15, 'https://maps.google.com/?q=16.100300,108.278200', 4, TRUE),
  ('TUONG_QUAN_AM',  'statue',    16.099900, 108.278600, 40, 30, 'https://maps.google.com/?q=16.099900,108.278600', 5, TRUE),
  ('HO_SEN',         'garden',    16.100550, 108.277900, 20, 10, 'https://maps.google.com/?q=16.100550,108.277900', 6, TRUE),
  ('DIEM_NGAM_VINH', 'viewpoint', 16.099700, 108.278900, 30, 15, 'https://maps.google.com/?q=16.099700,108.278900', 7, TRUE)
ON CONFLICT (code) DO UPDATE SET
  category         = EXCLUDED.category,
  latitude         = EXCLUDED.latitude,
  longitude        = EXCLUDED.longitude,
  trigger_radius_m = EXCLUDED.trigger_radius_m,
  priority         = EXCLUDED.priority,
  map_url          = EXCLUDED.map_url,
  sort_order       = EXCLUDED.sort_order,
  is_active        = EXCLUDED.is_active;

INSERT INTO poi_translations (poi_id, language_code, title, short_description, narration_text)
SELECT p.id, v.lang, v.title, v.short, v.narration
FROM (VALUES
  ('CONG_TAM_QUAN', 'vi', 'Cổng Tam Quan', 'Lối vào chính của chùa Linh Ứng',
   'Cổng Tam Quan là lối vào chính của chùa Linh Ứng. Ba cửa tượng trưng cho Tam Bảo: Phật, Pháp và Tăng. Khi bước qua cổng, du khách nên giữ trang phục lịch sự, đi nhẹ và nói khẽ để giữ không gian thanh tịnh.'),
  ('CONG_TAM_QUAN', 'en', 'Tam Quan Gate', 'Main entrance of Linh Ung Pagoda',
   'The Tam Quan Gate is the main entrance to Linh Ung Pagoda. Its three doorways represent the Three Jewels: the Buddha, the Dharma and the Sangha. Visitors are asked to dress respectfully and keep their voices low to preserve the quiet atmosphere.'),
  ('CONG_TAM_QUAN', 'zh', '三门', '灵应寺正门',
   '三门是灵应寺的正门，三座门洞象征佛、法、僧三宝。请游客着装庄重、轻声慢步，共同保持寺院的清净。'),
  ('CONG_TAM_QUAN', 'ko', '삼문', '린응 사원 정문',
   '삼문은 린응 사원의 정문입니다. 세 개의 문은 불(佛)·법(法)·승(僧) 삼보를 상징합니다. 단정한 복장으로 조용히 걸으며 사찰의 고요함을 지켜 주세요.'),

  ('CHANH_DIEN', 'vi', 'Chánh điện', 'Nơi thờ Phật Thích Ca',
   'Chánh điện là trung tâm thờ tự của chùa, nơi tôn trí tượng Phật Thích Ca Mâu Ni. Đây là không gian trang nghiêm nhất trong khuôn viên. Du khách tham quan bên ngoài, không tự ý chạm vào hiện vật và hạn chế quay phim, chụp ảnh trong khu vực thờ tự.'),
  ('CHANH_DIEN', 'en', 'Main Hall', 'Hall of Shakyamuni Buddha',
   'The Main Hall is the spiritual centre of the pagoda and houses a statue of Shakyamuni Buddha. It is the most sacred space in the complex. Visitors are welcome to look from the designated areas; please do not touch the sacred objects and limit photography inside.'),
  ('CHANH_DIEN', 'zh', '大雄宝殿', '供奉释迦牟尼佛',
   '大雄宝殿是灵应寺的礼佛中心，供奉释迦牟尼佛像，也是寺内最庄严的空间。请在指定区域参观，请勿触摸法器，殿内请尽量减少拍照。'),
  ('CHANH_DIEN', 'ko', '대웅전', '석가모니불을 모신 전각',
   '대웅전은 린응 사원의 중심 예불 공간으로 석가모니 부처님을 모시고 있습니다. 사찰에서 가장 엄숙한 곳이므로 지정된 구역에서 관람하고, 불상을 만지거나 전각 안에서 촬영하는 것은 삼가 주세요.'),

  ('VUON_LA_HAN', 'vi', 'Vườn tượng La Hán', 'Khu tượng với nhiều tư thế sinh động',
   'Khu vườn tượng La Hán gồm nhiều pho tượng mang biểu cảm và tư thế khác nhau, tạo nên không gian vừa trang nghiêm vừa gần gũi. Mỗi pho tượng thể hiện một trạng thái thiền định hoặc suy tư. Du khách có thể đi bộ theo lối mòn và quan sát từng chi tiết.'),
  ('VUON_LA_HAN', 'en', 'Arhat Statue Garden', 'Lively statues in many poses',
   'The Arhat Statue Garden features many figures with different expressions and poses, creating a space that is both solemn and approachable. Each statue expresses a state of meditation or contemplation. Visitors can follow the footpaths and observe the details up close.'),
  ('VUON_LA_HAN', 'zh', '罗汉像园林', '姿态各异的罗汉像',
   '罗汉像园林中有许多表情与姿态各异的罗汉像，营造出庄严而亲切的氛围。每尊像都表现不同的禅定或沉思状态，游客可沿步道细看。'),
  ('VUON_LA_HAN', 'ko', '나한상 정원', '다양한 자세의 나한상',
   '나한상 정원에는 표정과 자세가 각기 다른 나한상이 늘어서 있어 엄숙하면서도 친근한 분위기를 만듭니다. 각 상은 선정과 사색의 모습을 담고 있으며, 산책로를 따라 자세히 둘러볼 수 있습니다.'),

  ('THAP_XA_LOI', 'vi', 'Tháp Xá Lợi', 'Công trình thờ xá lợi',
   'Tháp Xá Lợi là công trình thờ xá lợi Phật, thường được xây dựng theo kiến trúc tháp nhiều tầng. Khu vực tháp là nơi chiêm bái trang nghiêm; du khách nên giữ khoảng cách với các nghi lễ đang diễn ra và đi vòng quanh theo chiều kim đồng hồ nếu muốn chiêm bái.'),
  ('THAP_XA_LOI', 'en', 'Relic Stupa', 'Stupa enshrining Buddhist relics',
   'The Relic Stupa enshrines Buddhist relics and follows the multi-tiered stupa tradition. This is a solemn place of worship. If you wish to pay respects, walk clockwise around the stupa and keep a respectful distance from any ceremonies taking place.'),
  ('THAP_XA_LOI', 'zh', '舍利塔', '供奉佛舍利的塔',
   '舍利塔供奉佛舍利，采用多层塔式建筑。此处是庄严的礼拜场所，如需绕塔礼敬，请按顺时针方向行走，并与正在进行的法会保持距离。'),
  ('THAP_XA_LOI', 'ko', '사리탑', '부처님 사리를 모신 탑',
   '사리탑은 부처님의 사리를 모신 다층 탑입니다. 예배의 공간이므로 시계 방향으로 조용히 돌며 참배하고, 진행 중인 법회와는 거리를 두어 주세요.'),

  ('TUONG_QUAN_AM', 'vi', 'Tượng Quan Thế Âm Bồ Tát', 'Tượng Quan Âm hướng ra biển',
   'Pho tượng Quan Thế Âm Bồ Tát cao khoảng 67 mét, đặt trên đồi hướng ra Biển Đông. Tượng là điểm nhấn nổi bật của chùa Linh Ứng và là một trong những tượng Quan Âm lớn nhất Việt Nam. Từ khu vực tượng, du khách có thể phóng tầm mắt ra vịnh Đà Nẵng và bán đảo Sơn Trà.'),
  ('TUONG_QUAN_AM', 'en', 'Guanyin Bodhisattva Statue', 'Statue facing the East Sea',
   'The Guanyin Bodhisattva statue stands about 67 metres tall on a hill facing the East Sea. It is the landmark of Linh Ung Pagoda and one of the largest Guanyin statues in Vietnam. From here, visitors can enjoy views over Da Nang Bay and the Son Tra Peninsula.'),
  ('TUONG_QUAN_AM', 'zh', '观世音菩萨像', '面向东海的方向',
   '观世音菩萨像高约六十七米，矗立在面向东海的山坡上，是灵应寺的标志，也是越南最大的观音像之一。从这里可以远眺岘港湾和山茶半岛。'),
  ('TUONG_QUAN_AM', 'ko', '관세음보살상', '동해를 향한 불상',
   '관세음보살상은 높이 약 67미터로 동해를 향한 언덕에 서 있습니다. 린응 사원의 상징이자 베트남에서 가장 큰 관음상 중 하나입니다. 이곳에서 다낭만과 선짜 반도를 바라볼 수 있습니다.'),

  ('HO_SEN', 'vi', 'Hồ sen', 'Không gian cảnh quan tĩnh lặng',
   'Hồ sen là khoảng cảnh quan xanh mát trong khuôn viên chùa. Sen từ lâu được xem là biểu tượng của sự thanh khiết: mọc từ bùn nhưng vươn lên trong sạch. Đây là nơi thích hợp để dừng chân, hít thở và quan sát kiến trúc chùa từ một góc khác.'),
  ('HO_SEN', 'en', 'Lotus Pond', 'A quiet landscaped area',
   'The lotus pond is a cool, green space within the pagoda grounds. The lotus is a traditional symbol of purity: it grows from mud yet rises clean. This is a good place to pause, breathe and view the pagoda architecture from another angle.'),
  ('HO_SEN', 'zh', '莲花池', '宁静的园林空间',
   '莲花池是寺院中清凉的绿化空间。莲花自古象征清净：生于淤泥却能亭亭净植。这里适合稍作停留、放松呼吸，并从另一个角度欣赏寺院建筑。'),
  ('HO_SEN', 'ko', '연못', '고요한 조경 공간',
   '연못은 사찰 경내의 시원한 녹지 공간입니다. 연꽃은 진흙에서 피어나되 깨끗함을 지닌 청정의 상징입니다. 잠시 쉬어 가며 사찰 건축을 다른 각도에서 바라보기 좋은 곳입니다.'),

  ('DIEM_NGAM_VINH', 'vi', 'Điểm ngắm vịnh Đà Nẵng', 'Tầm nhìn ra biển và bán đảo Sơn Trà',
   'Từ điểm ngắm này, du khách có thể nhìn bao quát vịnh Đà Nẵng, thành phố ven biển và bán đảo Sơn Trà. Buổi sáng và lúc hoàng hôn là thời điểm ánh sáng đẹp nhất. Khi chụp ảnh, hãy chú ý an toàn và không vượt qua lan can bảo vệ.'),
  ('DIEM_NGAM_VINH', 'en', 'Da Nang Bay Viewpoint', 'Views over the sea and Son Tra Peninsula',
   'From this viewpoint, visitors can take in Da Nang Bay, the coastal city and the Son Tra Peninsula. Morning and sunset offer the best light. When taking photos, stay behind the safety railings and take care on the steps.'),
  ('DIEM_NGAM_VINH', 'zh', '岘港湾观景点', '眺望大海与山茶半岛',
   '在此观景点可以俯瞰岘港湾、海滨城市和山茶半岛。清晨和日落时分光线最美。拍照时请注意安全，不要越过防护栏。'),
  ('DIEM_NGAM_VINH', 'ko', '다낭만 전망대', '바다와 선짜 반도 전망',
   '이 전망대에서는 다낭만과 해안 도시, 선짜 반도를 한눈에 볼 수 있습니다. 아침과 해 질 무렵의 빛이 가장 아름답습니다. 사진을 찍을 때는 안전 난간을 넘지 않도록 주의하세요.')
) AS v(code, lang, title, short, narration)
JOIN pois p ON p.code = v.code
ON CONFLICT (poi_id, language_code) DO UPDATE SET
  title             = EXCLUDED.title,
  short_description = EXCLUDED.short_description,
  narration_text    = EXCLUDED.narration_text,
  updated_at        = now();

INSERT INTO tours (code, duration_minutes, is_active) VALUES ('TOUR_CHUALINHUNG', 45, TRUE)
ON CONFLICT (code) DO UPDATE SET
  duration_minutes = EXCLUDED.duration_minutes,
  is_active        = EXCLUDED.is_active;

INSERT INTO tour_translations (tour_id, language_code, name, description)
SELECT t.id, v.lang, v.name, v.description
FROM (VALUES
  ('vi', 'Tuyến tham quan Chùa Linh Ứng',
   'Lộ trình đi bộ qua các điểm chính trong chùa: cổng Tam Quan, chánh điện, vườn La Hán, tháp Xá Lợi, tượng Quan Âm, hồ sen và điểm ngắm vịnh Đà Nẵng.'),
  ('en', 'Linh Ung Pagoda Walking Tour',
   'A walking route through the main sites: Tam Quan Gate, Main Hall, Arhat Garden, Relic Stupa, Guanyin Statue, Lotus Pond and the Da Nang Bay viewpoint.'),
  ('zh', '灵应寺参访路线',
   '步行参观寺院主要景点：三门、大雄宝殿、罗汉园、舍利塔、观音像、莲花池和岘港湾观景点。'),
  ('ko', '린응 사원 산책 코스',
   '삼문, 대웅전, 나한상 정원, 사리탑, 관세음보살상, 연못, 다낭만 전망대를 잇는 도보 코스입니다.')
) AS v(lang, name, description)
JOIN tours t ON t.code = 'TOUR_CHUALINHUNG'
ON CONFLICT (tour_id, language_code) DO UPDATE SET
  name        = EXCLUDED.name,
  description = EXCLUDED.description;

DELETE FROM tour_pois WHERE tour_id = (SELECT id FROM tours WHERE code = 'TOUR_CHUALINHUNG');

INSERT INTO tour_pois (tour_id, poi_id, stop_order)
SELECT t.id, p.id, v.stop_order
FROM (VALUES
  ('CONG_TAM_QUAN', 1), ('CHANH_DIEN', 2), ('VUON_LA_HAN', 3), ('THAP_XA_LOI', 4),
  ('TUONG_QUAN_AM', 5), ('HO_SEN', 6), ('DIEM_NGAM_VINH', 7)
) AS v(code, stop_order)
JOIN tours t ON t.code = 'TOUR_CHUALINHUNG'
JOIN pois p ON p.code = v.code;

COMMIT;
