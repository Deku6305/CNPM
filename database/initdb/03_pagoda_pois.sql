-- =====================================================================
--  Nội dung mẫu Chùa Linh Ứng: POI, thuyết minh 4 ngôn ngữ và tuyến đi bộ.
--  Toạ độ chỉ là tương đối, cần kiểm chứng thực địa trong CMS trước khi dùng.
--  Có thể chạy lại nhiều lần: upsert theo mã POI/tuyến, không tạo bản trùng.
-- =====================================================================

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
   'Cổng Tam Quan là lối vào chính của chùa Linh Ứng Bãi Bụt, mở ra trước mắt du khách ngay từ chân đồi Sơn Trà. Cổng được dựng theo kiểu kiến trúc cổ truyền Việt Nam với mái ngói lưu ly cong vút, trên mái trang trí hình rồng chầu, phượng múa quen thuộc. Ba lối đi tượng trưng cho Tam Bảo gồm Phật, Pháp và Tăng, nhắc người bước qua cổng hướng tâm về điều thiện. Lối giữa thường dành cho khách tham quan và người hành lễ, hai lối bên nhỏ hơn dành cho việc đi lại thường ngày. Ngay phía sau cổng là khoảng sân rộng, nơi du khách dừng chân chỉnh lại trang phục và lấy hơi trước khi lên các bậc đá. Chùa Linh Ứng Bãi Bụt được khởi công năm 2004 và khánh thành tháng 7 năm 2010, là ngôi chùa có quy mô lớn nhất Đà Nẵng. Tên Linh Ứng mang ý nghĩa linh thiêng ứng nghiệm, gắn với niềm tin của người dân địa phương vào sự che chở của đức Quan Thế Âm. Khi bước qua cổng, du khách nên đi nhẹ, nói khẽ và giữ trang phục kín đáo để tôn trọng không gian thanh tịnh. Từ đây, con đường dẫn lên chánh điện, vườn La Hán và tượng Quan Âm, mở đầu cho hành trình tham quan chùa.'),
  ('CONG_TAM_QUAN', 'en', 'Tam Quan Gate', 'Main entrance of Linh Ung Pagoda',
   'The Tam Quan Gate is the main entrance to Linh Ung Pagoda on Bai But hill, welcoming visitors from the foot of Son Tra. It is built in the traditional Vietnamese style, with curved glazed-tile roofs decorated with dragon and phoenix motifs. Its three doorways represent the Three Jewels: the Buddha, the Dharma and the Sangha, a reminder to turn the mind toward good as one steps through. The central passage is usually kept for pilgrims and visitors, while the two smaller side passages serve everyday movement. Just behind the gate lies an open courtyard where visitors pause to tidy their clothing and catch their breath before climbing the stone steps. Linh Ung Pagoda broke ground in 2004 and was inaugurated in July 2010, making it the largest pagoda in Da Nang. Its name, Linh Ung, means sacred and responsive, reflecting local faith in the protection of Guanyin. Visitors are asked to dress modestly, walk softly and speak quietly to preserve the calm of the grounds. From here, the path leads up to the Main Hall, the Arhat Garden and the Guanyin Statue, opening the walking route through the pagoda.'),
  ('CONG_TAM_QUAN', 'zh', '三门', '灵应寺正门',
   '三门是灵应寺白布山的正门，游客从山茶半岛山脚一路走来，最先看到的就是它。山门采用越南传统建筑样式，琉璃瓦屋顶向上翘起，屋脊装饰着龙飞凤舞的图案。三座门洞象征佛、法、僧三宝，提醒人们跨过山门时把心转向善念。中间的门道通常供礼佛者和游客通行，两侧较小的门道则用于日常往来。穿过山门是一片宽阔的庭院，游客常在这里整理衣装、稍作呼吸，再拾级而上。灵应寺于2004年动工，2010年7月落成，是岘港规模最大的寺院。寺名“灵应”意为灵验感应，寄托着当地人对观音护佑的信仰。进入山门后请着装庄重、脚步轻缓、说话轻声，共同维护寺院的清净。从这里往前，步道依次通往大雄宝殿、罗汉园和观音像，参访路线由此展开。'),
  ('CONG_TAM_QUAN', 'ko', '삼문', '린응 사원 정문',
   '삼문은 바이붓 언덕의 린응 사원 정문으로, 선짜 반도 기슭에서 올라오는 길에 가장 먼저 맞이하는 관문입니다. 삼문은 베트남 전통 건축 양식으로 지어졌으며, 유리기와 지붕은 위로 솟아오르고 용과 봉황 문양으로 장식되어 있습니다. 세 개의 문은 불(佛)·법(法)·승(僧) 삼보를 상징하며, 문을 지날 때 마음을 선한 쪽으로 돌리라는 의미를 담고 있습니다. 가운데 통로는 예불객과 관람객이 주로 이용하고, 좌우의 작은 통로는 일상적인 통행에 쓰입니다. 문을 지나면 넓은 마당이 펼쳐져 관람객들이 옷매무새를 고치고 숨을 고른 뒤 돌계단을 오릅니다. 린응 사원은 2004년에 착공해 2010년 7월에 준공되었으며, 다낭에서 규모가 가장 큰 사찰입니다. ''린응(靈應)''이라는 이름은 영험하게 응답한다는 뜻으로, 관세음보살의 가호에 대한 지역 주민의 믿음을 담고 있습니다. 문 안에서는 단정한 복장으로 조용히 걸으며 사찰의 고요함을 지켜 주세요. 이곳에서부터 대웅전, 나한상 정원, 관세음보살상으로 이어지는 관람 코스가 시작됩니다.'),

  ('CHANH_DIEN', 'vi', 'Chánh điện', 'Nơi thờ Phật Thích Ca',
   'Chánh điện là trung tâm thờ tự của chùa Linh Ứng, nơi tôn trí tượng Phật Thích Ca Mâu Ni ở vị trí trang trọng nhất. Công trình mang dáng dấp kiến trúc chùa Việt truyền thống với mái ngói cong, cột gỗ và những đường chạm trổ tinh xảo. Hai bên tượng Phật trung tâm là các pho tượng Văn Thù Bồ Tát và Phổ Hiền Bồ Tát, tượng trưng cho trí tuệ và hạnh nguyện. Bước vào chánh điện, du khách sẽ cảm nhận được sự tĩnh lặng khác hẳn với không gian náo nhiệt bên ngoài. Ánh sáng dịu, hương trầm và tiếng chuông thỉnh thoảng vọng lại tạo nên bầu không khí chiêm bái ấm áp. Đây cũng là nơi diễn ra các nghi lễ Phật giáo quan trọng trong những dịp lễ lớn của chùa. Du khách nên tham quan từ khu vực được chỉ dẫn, không tự ý chạm vào hiện vật và hạn chế chụp ảnh trong khu vực thờ tự. Nếu đang có người hành lễ, hãy đứng sang một bên, giữ im lặng và nhường lối đi. Trước khi rời đi, nhiều người chọn đứng lại vài phút, hít thở sâu để giữ lại cảm giác bình an của nơi này.'),
  ('CHANH_DIEN', 'en', 'Main Hall', 'Hall of Shakyamuni Buddha',
   'The Main Hall is the spiritual heart of Linh Ung Pagoda, where a statue of Shakyamuni Buddha is honoured in the most prominent place. The building follows traditional Vietnamese temple architecture, with curved tiled roofs, wooden columns and finely carved details. Flanking the central Buddha are statues of Manjushri Bodhisattva and Samantabhadra Bodhisattva, representing wisdom and vowed practice. Stepping inside, visitors feel a stillness that contrasts sharply with the busy world outside. Soft light, incense and the occasional sound of a bell create a warm atmosphere for worship. This is also where important Buddhist ceremonies take place on the pagoda''s major festival days. Visitors should stay within the marked areas, avoid touching the sacred objects and limit photography in the worship space. If a ceremony is under way, stand to one side, keep silent and leave the passage clear. Before leaving, many people pause for a few minutes and breathe deeply to keep the calm of this place with them.'),
  ('CHANH_DIEN', 'zh', '大雄宝殿', '供奉释迦牟尼佛',
   '大雄宝殿是灵应寺的礼佛中心，释迦牟尼佛像供奉在最为尊贵的位置。殿宇承袭越南传统寺院建筑，屋顶铺瓦、檐角翘起，木柱与雕刻细节都十分精细。中央佛像两侧供奉文殊菩萨与普贤菩萨，分别象征智慧与行愿。走进殿内，游客会感到一种与门外喧闹截然不同的宁静。柔和的光线、檀香的气味与偶而传来的钟声，营造出温暖的礼佛氛围。寺院的重要法会也在大殿举行，尤其每逢重大节日。参观时请在指定区域停留，请勿触摸法器，并尽量减少在礼佛区域的拍照。如遇正在进行的法会，请站到一旁、保持安静并让出通道。离开之前，许多人都愿意静立几分钟、深呼吸，把这份安宁留在心里。'),
  ('CHANH_DIEN', 'ko', '대웅전', '석가모니불을 모신 전각',
   '대웅전은 린응 사원의 예불 중심 공간으로, 석가모니 부처님 상이 가장 존귀한 자리에 모셔져 있습니다. 전각은 베트남 전통 사찰 건축을 따라 기와지붕과 처마가 곡선을 이루고, 목기둥과 조각 장식이 정교합니다. 중앙 불상 좌우에는 문수보살과 보현보살이 모셔져 있으며, 각각 지혜와 행원을 상징합니다. 문 안으로 들어서면 밖의 번잡함과 확연히 다른 고요함이 느껴집니다. 은은한 빛과 향, 때때로 울려 퍼지는 범종 소리가 따뜻한 예불 분위기를 만듭니다. 이곳은 사찰의 큰 법회가 열리는 중요한 장소이기도 합니다. 관람은 안내된 구역 안에서 하고, 불상을 함부로 만지거나 예불 공간에서 촬영하는 것은 삼가 주세요. 법회가 진행 중이라면 한쪽으로 비켜 서서 조용히 하고 통로를 비워 주세요. 나가기 전에 잠시 서서 깊게 숨을 들이쉬며 이곳의 평온을 마음에 담는 사람도 많습니다.'),

  ('VUON_LA_HAN', 'vi', 'Vườn tượng La Hán', 'Khu tượng với nhiều tư thế sinh động',
   'Vườn tượng La Hán là khu vực được nhiều du khách yêu thích nhất khi tham quan chùa Linh Ứng. Khu vườn có 18 pho tượng La Hán bằng đá trắng, được chế tác từ đá khai thác tại Thanh Hóa. Mỗi pho tượng mang một dáng vẻ riêng: người ngồi thiền, người chống gậy, người vuốt râu suy tư, người mỉm cười hiền hậu. Nhờ vậy, khu vườn vừa trang nghiêm vừa gần gũi, như một cuộc trò chuyện thầm lặng giữa người xem và các vị đệ tử của Phật. La Hán trong Phật giáo là những bậc tu hành đã đạt quả vị, thoát khỏi vòng luân hồi và được tôn kính vì trí tuệ cũng như lòng từ bi. Đường đi trong vườn được lát đá, uốn theo thế đất đồi nên du khách có thể chậm rãi ngắm từng pho tượng. Vào buổi sáng, nắng chiếu xiên qua tán cây làm nổi bật những đường nét chạm khắc trên đá. Đây là nơi lý tưởng để nghỉ chân, chụp ảnh và cảm nhận sự cân bằng giữa thiên nhiên với nghệ thuật điêu khắc. Khi ngắm tượng, du khách nên giữ khoảng cách, không leo trèo hay tì tay lên tượng để bảo vệ hiện vật.'),
  ('VUON_LA_HAN', 'en', 'Arhat Statue Garden', 'Lively statues in many poses',
   'The Arhat Statue Garden is the area most visitors enjoy during a tour of Linh Ung Pagoda. It holds 18 Arhat statues carved from white stone quarried in Thanh Hoa province. Each figure has its own character: some sit in meditation, some lean on a staff, some stroke their beards in thought, others smile gently. As a result the garden feels both solemn and approachable, like a silent conversation between the viewer and the Buddha''s disciples. In Buddhism, Arhats are practitioners who have attained the fruit of practice, escaped the cycle of rebirth and are respected for their wisdom and compassion. The paths are paved with stone and follow the slope of the hill, so visitors can take their time with each statue. In the morning, sunlight slants through the trees and brings out the carved lines in the stone. It is a good place to rest, take photos and feel the balance between nature and sculpture. When looking at the statues, please keep a respectful distance and do not climb on them or lean on them.'),
  ('VUON_LA_HAN', 'zh', '罗汉园', '姿态各异的罗汉像',
   '罗汉园是游客参访灵应寺时最喜欢停留的地方。园中供奉十八尊罗汉像，全部用清化省开采的白石雕成。每尊像神态各异：有的结跏趺坐，有的拄杖而立，有的抚须沉思，有的面带慈祥微笑。因此这片园林既庄严又亲切，仿佛观众与佛陀弟子之间的一场无声对话。在佛教中，罗汉是已证果位、脱离轮回的修行者，因智慧与慈悲而受人敬重。园内步道以石块铺成，顺着山坡起伏，游客可以放慢脚步逐尊观赏。清晨阳光斜照穿过树梢，把石像上的雕刻线条照得分外清晰。这里是歇脚、拍照、感受自然与雕刻艺术相互平衡的好地方。观赏时请保持距离，不要攀爬或倚靠石像，以保护这些文物。'),
  ('VUON_LA_HAN', 'ko', '나한상 정원', '다양한 자세의 나한상',
   '나한상 정원은 린응 사원을 찾은 관람객이 가장 좋아하는 공간입니다. 이곳에는 타인호아성에서 채굴한 흰 돌로 조각한 나한상 18존이 모셔져 있습니다. 각 상은 모습이 모두 달라, 좌선하는 이, 지팡이를 짚은 이, 수염을 쓰다듬으며 사색하는 이, 온화하게 미소 짓는 이가 있습니다. 그래서 이 정원은 엄숙하면서도 친근하며, 관람객과 부처님 제자 사이의 조용한 대화처럼 느껴집니다. 불교에서 나한은 수행의 과위를 이루어 윤회를 벗어난 성자로, 지혜와 자비로 존경받습니다. 정원의 길은 돌로 포장되어 언덕의 지형을 따라 이어지므로 천천히 걸으며 상을 하나씩 살펴볼 수 있습니다. 아침에는 햇빛이 나무 사이로 비스듬히 들어와 돌에 새겨진 선을 또렷하게 비춥니다. 잠시 쉬어 가며 사진을 찍고 자연과 조각 예술의 조화를 느끼기 좋은 곳입니다. 상을 볼 때는 거리를 지키고, 올라가거나 기대지 말아 주세요.'),

  ('THAP_XA_LOI', 'vi', 'Tháp Xá Lợi', 'Công trình thờ xá lợi',
   'Tháp Xá Lợi là công trình thờ xá lợi Phật, đứng sừng sững giữa khuôn viên chùa Linh Ứng. Ngọn tháp cao gần ba mươi mét, được xây theo kiểu tháp nhiều tầng với các bậc thu nhỏ dần lên đỉnh. Trong Phật giáo, xá lợi là những hạt kết tinh còn lại sau khi trà tỳ thân Phật hoặc các bậc cao tăng, được tôn kính như biểu tượng của giới hạnh và trí tuệ. Tháp xá lợi vì thế không chỉ là công trình kiến trúc mà còn là nơi để người Phật tử hướng tâm chiêm bái. Kiến trúc tháp nhiều tầng vốn du nhập từ Ấn Độ, theo chân các nhà sư sang Việt Nam và dần hòa quyện với thẩm mỹ bản địa. Màu gạch trầm của tháp nổi bật giữa màu xanh của cây cối và nền trời, tạo nên điểm nhấn cổ kính cho khu vực. Du khách muốn chiêm bái có thể đi vòng quanh tháp theo chiều kim đồng hồ, giữ khoảng cách với các nghi lễ đang diễn ra. Đây là nơi thích hợp để dừng lại vài phút, lắng nghe tiếng gió và tiếng chuông thay vì vội vã chụp ảnh.'),
  ('THAP_XA_LOI', 'en', 'Relic Stupa', 'Stupa enshrining Buddhist relics',
   'The Relic Stupa is the shrine that honours the Buddha''s relics, standing at the centre of the Linh Ung Pagoda grounds. The tower rises nearly thirty metres and is built in the multi-tiered stupa tradition, with each level smaller than the one below. In Buddhism, relics are the crystalline remains left after the cremation of the Buddha or of great monks, venerated as symbols of ethical conduct and wisdom. The relic stupa is therefore more than a piece of architecture: it is a place for Buddhists to turn their hearts in reverence. The multi-tiered stupa form came from India, travelled with monks to Vietnam and gradually blended with local aesthetics. Its dark brick colour stands out against the green of the trees and the sky, giving the area a timeless feel. Visitors who wish to pay respects may walk clockwise around the stupa, keeping a respectful distance from any ceremony in progress. This is a good place to pause for a few minutes and listen to the wind and the bell instead of rushing to take photos.'),
  ('THAP_XA_LOI', 'zh', '舍利塔', '供奉佛舍利的塔',
   '舍利塔是供奉佛陀舍利的建筑，矗立在灵应寺院中央。塔高近三十米，采用多层塔式结构，越往上塔身越小。在佛教中，舍利是佛陀或高僧荼毗后留下的结晶体，被视为戒行与智慧的象征而受到尊敬。因此舍利塔不只是建筑，更是信众寄托虔诚、礼敬佛陀的地方。多层塔的形制源自印度，随僧人传入越南，逐渐与本地审美融合。塔身深砖的色调在绿树与天空之间格外醒目，为这一带平添古朴的气息。想要礼敬的游客可以顺时针绕塔而行，并与正在进行的法会保持距离。这里适合停下几分钟，听风声与钟声，而不必急着拍照。'),
  ('THAP_XA_LOI', 'ko', '사리탑', '부처님 사리를 모신 탑',
   '사리탑은 부처님의 사리를 모신 건축물로, 린응 사원 경내 한가운데에 서 있습니다. 탑의 높이는 약 30미터이며, 위로 갈수록 좁아지는 다층 탑 형식으로 지어졌습니다. 불교에서 사리는 부처님이나 고승을 다비한 뒤 남은 결정체로, 계행과 지혜의 상징으로 존중받습니다. 그래서 사리탑은 건축물을 넘어 신도들이 마음을 모아 예경하는 장소입니다. 다층 탑의 형식은 인도에서 시작되어 스님들을 따라 베트남에 전해졌고, 점차 토착의 미감과 어우러졌습니다. 어두운 벽돌빛 탑은 녹음과 하늘 사이에서 유난히 돋보이며 이 일대에 고즈넉한 분위기를 더합니다. 참배하고 싶다면 탑을 시계 방향으로 돌며 예를 올리고, 진행 중인 법회와는 거리를 두어 주세요. 이곳은 잠시 멈춰 바람 소리와 종소리에 귀 기울이기 좋은 자리입니다.'),

  ('TUONG_QUAN_AM', 'vi', 'Tượng Quan Thế Âm Bồ Tát', 'Tượng Quan Âm hướng ra biển',
   'Tượng Quan Thế Âm Bồ Tát là hình ảnh biểu tượng của chùa Linh Ứng Bãi Bụt. Pho tượng cao 67 mét, đặt trên một đài sen có đường kính khoảng 35 mét, hướng mặt ra Biển Đông. Đây là một trong những tượng Quan Âm lớn nhất Việt Nam và là điểm nhấn du khách có thể nhìn thấy từ xa khi đi dọc bờ biển Đà Nẵng. Bên trong phần đài sen có nhiều tầng, mỗi tầng đặt các pho tượng Phật nhỏ, tạo thành không gian chiêm bái riêng. Tương truyền, ngư dân địa phương từng phát hiện một pho tượng Quan Âm trôi dạt vào bãi Bụt, và chùa được dựng lên từ niềm tin thiêng liêng ấy. Quan Thế Âm trong Phật giáo là vị Bồ Tát lắng nghe tiếng kêu cứu của chúng sinh, tượng trưng cho lòng từ bi vô lượng. Dáng tượng đứng trên đài sen, tay cầm cành dương và bình tịnh thủy, thể hiện ước nguyện ban an lành cho muôn loài. Từ khu vực tượng, du khách có thể phóng tầm mắt ra vịnh Đà Nẵng, bán đảo Sơn Trà và thành phố ven biển. Khi lên đây, hãy đi theo lối dành cho khách, giữ im lặng ở khu vực thờ tự và chú ý an toàn khi chụp ảnh.'),
  ('TUONG_QUAN_AM', 'en', 'Guanyin Bodhisattva Statue', 'Statue facing the East Sea',
   'The Guanyin Bodhisattva statue is the emblem of Linh Ung Pagoda on Bai But hill. The figure stands 67 metres tall on a lotus pedestal about 35 metres in diameter, facing the East Sea. It is one of the largest Guanyin statues in Vietnam and a landmark visible from far along the Da Nang coast. Inside the lotus base there are several floors, each housing small Buddha statues and forming a separate devotional space. Legend says local fishermen once found a Guanyin statue drifting ashore at Bai But, and the pagoda was founded from that sacred discovery. In Buddhism, Guanyin is the Bodhisattva who hears the cries of those who suffer, a symbol of boundless compassion. The statue stands on the lotus, holding a willow branch and a vase of pure water, expressing the wish to bring peace to all beings. From the statue terrace, visitors can look out over Da Nang Bay, the Son Tra Peninsula and the coastal city. Please follow the visitor paths, keep quiet in the worship areas and take care when taking photos.'),
  ('TUONG_QUAN_AM', 'zh', '观世音菩萨像', '面向东海的方向',
   '观世音菩萨像是灵应寺白布山的标志。菩萨像高六十七米，立于直径约三十五米的莲台之上，面朝东海。它是越南最大的观音像之一，也是沿岘港海岸远远就能望见的地标。莲台内部有多层，每层供奉小佛像，形成独立的礼拜空间。相传当地渔民曾在白布海滩发现一尊漂来的观音像，寺院便由这份神圣的因缘而起。在佛教中，观世音菩萨聆听众生呼救的声音，是无限慈悲的象征。菩萨立于莲台之上，手持杨柳枝与净水瓶，寄托着为众生带来平安的愿望。从佛像所在的平台，游客可以远眺岘港湾、山茶半岛与海滨城市。请沿游客通道行走，在礼佛区域保持安静，拍照时注意安全。'),
  ('TUONG_QUAN_AM', 'ko', '관세음보살상', '동해를 향한 불상',
   '관세음보살상은 바이붓 언덕 린응 사원의 상징입니다. 불상은 높이 67미터로, 지름 약 35미터의 연화대 위에 서서 동해를 바라보고 있습니다. 베트남에서 가장 큰 관음상 중 하나이며, 다낭 해안을 따라 멀리서도 보이는 랜드마크입니다. 연화대 내부에는 여러 층이 있어 층마다 작은 불상을 모시고 별도의 예불 공간을 이룹니다. 전하는 이야기에 따르면, 지역 어부가 바이붓 해변에 떠밀려온 관음상을 발견했고, 그 신성한 인연에서 사찰이 세워졌다고 합니다. 불교에서 관세음보살은 중생의 구원 소리를 듣는 분으로, 무한한 자비를 상징합니다. 연화대 위에 서서 버들가지와 정수병을 든 모습은 모든 존재에게 평안을 주고자 하는 서원을 담고 있습니다. 불상 앞에서는 다낭만과 선짜 반도, 해안 도시를 한눈에 바라볼 수 있습니다. 관람객 통로를 따라 걷고, 예불 구역에서는 조용히 하며, 사진을 찍을 때 안전에 유의하세요.'),

  ('HO_SEN', 'vi', 'Hồ sen', 'Không gian cảnh quan tĩnh lặng',
   'Hồ sen là khoảng cảnh quan xanh mát nằm trong khuôn viên chùa Linh Ứng. Mặt hồ phẳng lặng phản chiếu bóng mái chùa, hàng cây và những khoảng trời, tạo nên vẻ đẹp yên bình rất riêng. Sen từ lâu đã là biểu tượng của sự thanh khiết trong văn hóa Việt Nam và Phật giáo: hoa mọc từ bùn lầy nhưng không hề vướng mùi bùn. Hình ảnh sen được dùng để nhắc con người giữ tâm trong sạch giữa những bon chen thường nhật. Vào mùa hè, hồ nở hoa, hương sen nhẹ lan tỏa khiến không gian càng thêm dịu mát. Đây là nơi thích hợp để dừng chân sau khi leo bộ, ngồi xuống nghỉ ngơi và quan sát kiến trúc chùa từ một góc khác. Du khách cũng có thể nhìn thấy hình ảnh sen trên các họa tiết trang trí của chùa, từ lan can đến mái cổng. Hãy giữ vệ sinh, không hái hoa hay ném vật lạ xuống hồ để bảo vệ cảnh quan chung.'),
  ('HO_SEN', 'en', 'Lotus Pond', 'A quiet landscaped area',
   'The lotus pond is a cool green space inside the Linh Ung Pagoda grounds. Its still surface mirrors the temple roofs, the trees and patches of sky, creating a quiet beauty of its own. The lotus has long been a symbol of purity in Vietnamese culture and Buddhism: it grows out of mud yet carries no trace of it. The image of the lotus reminds people to keep the mind clear amid everyday distractions. In summer the pond blooms and a light fragrance spreads, making the air even softer. This is a good place to rest after the climb, sit down and see the temple architecture from another angle. Visitors can also find lotus motifs in the pagoda''s decorations, from railings to gate roofs. Please keep the area clean and do not pick the flowers or throw objects into the pond.'),
  ('HO_SEN', 'zh', '莲花池', '宁静的园林空间',
   '莲花池是灵应寺院内一片清凉的绿地。平静的水面倒映着殿宇的屋顶、树影和天空，自有一种宁静之美。莲花在越南文化与佛教中自古象征清净：生于淤泥却不染污泥。人们常用莲花的形象提醒自己，在纷扰的日常中保持心地清明。夏季池中花开，淡淡荷香随风散开，让空气更加柔和。爬完台阶后，这里是歇脚、坐下休息并从另一个角度欣赏寺院建筑的好地方。寺中的栏杆、山门屋顶等装饰上也常见莲花纹样。请保持环境整洁，不要摘花或向池中投掷杂物。'),
  ('HO_SEN', 'ko', '연못', '고요한 조경 공간',
   '연못은 린응 사원 경내의 시원한 녹지 공간입니다. 잔잔한 수면에는 전각의 지붕과 나무, 하늘이 비쳐 고요한 아름다움을 자아냅니다. 연꽃은 베트남 문화와 불교에서 오래전부터 청정의 상징이었습니다. 진흙에서 피어나지만 진흙에 물들지 않기 때문입니다. 그래서 연꽃은 분주한 일상 속에서도 마음을 맑게 지키라는 가르침으로 쓰입니다. 여름에는 연꽃이 피어 은은한 향이 퍼지며 공기가 한결 부드러워집니다. 계단을 오른 뒤 잠시 쉬며 앉아 사찰 건축을 다른 각도에서 바라보기 좋은 곳입니다. 난간과 산문 지붕 등 사찰 장식 곳곳에서도 연꽃 문양을 볼 수 있습니다. 청결을 지키고 꽃을 따거나 연못에 물건을 던지지 말아 주세요.'),

  ('DIEM_NGAM_VINH', 'vi', 'Điểm ngắm vịnh Đà Nẵng', 'Tầm nhìn ra biển và bán đảo Sơn Trà',
   'Điểm ngắm vịnh Đà Nẵng là nơi kết thúc hành trình tham quan chùa Linh Ứng. Từ đây, du khách có thể nhìn bao quát vịnh Đà Nẵng, bán đảo Sơn Trà và thành phố trải dài ven biển. Phía trước là màu xanh của biển và những bãi cát cong mềm, phía sau là màu xanh của rừng núi Sơn Trà. Buổi sáng, mặt biển hiền hòa, ánh nắng nhẹ còn buổi chiều, hoàng hôn nhuộm hồng cả vùng trời. Chùa Linh Ứng Bãi Bụt nằm cách trung tâm Đà Nẵng khoảng mười ki-lô-mét, trên sườn đồi nhìn ra biển nên tầm nhìn ở đây rất thoáng đãng. Đây cũng là lý do ngôi chùa trở thành một trong ba ngôi chùa Linh Ứng nổi tiếng, cùng với chùa trên bán đảo Bà Nà và chùa ở Ngũ Hành Sơn. Đứng ở điểm ngắm, du khách có thể cảm nhận trọn vẹn sự giao hòa giữa kiến trúc tâm linh và thiên nhiên Sơn Trà. Khi chụp ảnh, hãy giữ khoảng cách an toàn, không vượt lan can và cẩn thận khi di chuyển trên các bậc đá. Trước khi rời đi, hãy dành một phút nhìn lại toàn cảnh để lưu giữ kỷ niệm về chuyến thăm.'),
  ('DIEM_NGAM_VINH', 'en', 'Da Nang Bay Viewpoint', 'Views over the sea and Son Tra Peninsula',
   'The Da Nang Bay viewpoint is where the walk through Linh Ung Pagoda comes to an end. From here visitors can take in the whole of Da Nang Bay, the Son Tra Peninsula and the city stretched along the coast. In front are the blue sea and soft curved beaches; behind are the green forests and mountains of Son Tra. In the morning the sea is calm and the light gentle, while in the late afternoon the sunset turns the sky pink. Linh Ung Pagoda on Bai But hill lies about ten kilometres from central Da Nang, on a slope facing the sea, which gives it this wide open view. That position is also why it is counted among the three famous Linh Ung pagodas, together with the one on Ba Na hills and the one at Ngu Hanh Son. Standing at the viewpoint, visitors can feel the harmony between spiritual architecture and the nature of Son Tra. When taking photos, keep a safe distance, do not climb over the railings and watch your step on the stone stairs. Before leaving, spare a minute to look back at the whole scene and keep a memory of the visit.'),
  ('DIEM_NGAM_VINH', 'zh', '岘港湾观景点', '眺望大海与山茶半岛',
   '岘港湾观景点是灵应寺参访路线的终点。从这里可以俯瞰整个岘港湾、山茶半岛以及沿海延伸的城市。前方是碧蓝的海水和弯弯的沙滩，身后是山茶山的绿色林海。清晨海面平静、阳光柔和，傍晚夕阳则把整片天空染成粉红色。白布山的灵应寺距岘港市中心约十公里，坐落在面向大海的山坡上，因此视野十分开阔。也正因如此，它与巴拿山上的灵应寺、五行山的灵应寺并称为三座著名的灵应寺。站在观景点，游客能完整体会宗教建筑与山茶自然之间的和谐。拍照时请保持安全距离，不要越过栏杆，在石阶上行走要小心。离开之前，不妨花一分钟回望全景，为这趟参访留下记忆。'),
  ('DIEM_NGAM_VINH', 'ko', '다낭만 전망대', '바다와 선짜 반도 전망',
   '다낭만 전망대는 린응 사원 관람 코스의 마지막 지점입니다. 이곳에서는 다낭만과 선짜 반도, 해안을 따라 이어지는 도시를 한눈에 볼 수 있습니다. 앞쪽에는 푸른 바다와 부드럽게 굽은 백사장이, 뒤쪽에는 선짜의 녹색 산림이 펼쳐집니다. 아침에는 바다가 잔잔하고 햇빛이 부드러우며, 늦은 오후에는 노을이 하늘을 붉게 물들입니다. 바이붓 언덕의 린응 사원은 다낭 중심가에서 약 10킬로미터 떨어져 있고 바다를 향한 비탈에 자리해 전망이 매우 탁 트여 있습니다. 그래서 이 사찰은 바나힐의 린응 사원, 응우한산의 린응 사원과 함께 손꼽히는 세 곳의 린응 사원으로 불립니다. 전망대에 서면 종교 건축과 선짜의 자연이 어우러진 풍경을 온전히 느낄 수 있습니다. 사진을 찍을 때는 안전거리를 지키고 난간을 넘지 말며 돌계단에서 조심하세요. 떠나기 전에 잠시 전체 풍경을 되돌아보며 여행의 기억을 남겨 보세요.')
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
