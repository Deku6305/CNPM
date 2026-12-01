import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LANGS = [
  { code: 'vi', label: 'Tiếng Việt' }, { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' }, { code: 'ko', label: '한국어' },
];

const D = {
  vi: {
    ...{
    tour_suggest: 'Gợi ý tham quan', no_tours: 'Chưa có tuyến tham quan.', route_invalid: 'Tuyến chưa có đủ tọa độ hợp lệ.', route_preview: 'Tuyến tham khảo theo đường thẳng, không phải chỉ đường đi bộ thực tế.',
    tab_explore: 'Khám phá', tab_map: 'Bản đồ', tab_services: 'Dịch vụ', tab_chat: 'Hỏi đáp AI',
    welcome: 'Chùa Linh Ứng', welcome_sub: 'Thuyết minh tự động theo vị trí của bạn',
    gps_on: 'Đang theo dõi vị trí – tự phát thuyết minh khi bạn đến gần (≈10 m)', gps_off: 'Chưa có quyền vị trí. Bạn vẫn có thể chọn điểm để nghe.',
    nearest: 'Điểm gần nhất', listen: 'Nghe thuyết minh', stop: 'Dừng', loading: 'Đang tải…',
    simulate: 'Giả lập: tôi đang đứng ở đây', directions: 'Chỉ đường', tours: 'Tuyến tham quan gợi ý', min: 'phút',
    book_title: 'Đặt dịch vụ', orders_mine: 'Đơn của tôi', no_orders: 'Bạn chưa có đơn nào.',
    name: 'Họ và tên', phone: 'Số điện thoại', qty: 'Số lượng', visit_date: 'Ngày sử dụng (YYYY-MM-DD)', note: 'Ghi chú',
    submit: 'Đặt & lấy mã QR', total: 'Tổng', st_pending: 'Chờ thanh toán', st_paid: 'Đã thanh toán', st_used: 'Đã sử dụng', st_cancelled: 'Đã huỷ',
    pay_info: 'Chuyển khoản theo thông tin dưới, nhân viên sẽ xác nhận và kích hoạt mã QR.', transfer: 'Nội dung chuyển khoản', show_qr: 'Xem mã QR',
    qr_hint: 'Đưa mã này cho nhân viên quét khi sử dụng dịch vụ.',
    chat_welcome: 'Xin chào! Tôi là trợ lý AI của chùa Linh Ứng. Bạn muốn hỏi gì?', chat_ph: 'Nhập câu hỏi…', send: 'Gửi',
    retry: 'Thử lại', load_error: 'Không tải được dữ liệu', no_spots: 'Chưa có điểm tham quan nào', no_services: 'Chưa có dịch vụ nào',
    you_are_near: 'Bạn đang ở gần', close: 'Đóng', staff_login: 'Nhân viên', admin_login: 'Quản trị',
    },
    tab_explore: 'Khám phá', tab_map: 'Bản đồ', tab_settings: 'Cài đặt',
    welcome: 'Chùa Linh Ứng', welcome_sub: 'Thuyết minh tự động theo vị trí của bạn',
    gps_on: 'Đang theo dõi vị trí – tự phát thuyết minh khi bạn đến gần điểm tham quan',
    gps_off: 'Chưa có quyền vị trí. Bạn vẫn có thể chọn điểm tham quan trên bản đồ để nghe.',
    nearest: 'Điểm gần nhất', listen: 'Nghe thuyết minh', stop: 'Dừng', loading: 'Đang tải…',
    simulate: 'Giả lập: tôi đang đứng ở đây', view_map: 'Xem trên bản đồ',
    retry: 'Thử lại', load_error: 'Không tải được dữ liệu', no_spots: 'Chưa có điểm tham quan nào',
    you_are_near: 'Bạn đang ở gần', close: 'Đóng', admin_login: 'Quản trị',
    offline_mode: 'Đang dùng dữ liệu tải sẵn (không có mạng)',
    offline_playing: 'Đang phát bản lưu offline',
    synced: 'Đã đồng bộ nội dung', bg_on: 'Theo dõi vị trí nền đang bật',
    bg_off: 'Theo dõi vị trí nền chưa bật',
    settings_title: 'Cài đặt', settings_hint: 'Tuỳ chỉnh độ nhạy vị trí và giọng đọc thuyết minh.',
    sens_title: 'Độ nhạy GPS', sens_low: 'Thấp', sens_normal: 'Vừa', sens_high: 'Cao',
    sens_hint: 'Cao: nhận vị trí kém chính xác hơn và kích hoạt nhanh hơn. Thấp: chỉ kích hoạt khi GPS ổn định.',
    radius_title: 'Bán kính kích hoạt', radius_small: 'Hẹp 0.75×', radius_normal: 'Chuẩn 1×', radius_wide: 'Rộng 1.25×',
    voice_title: 'Giọng đọc (TTS)', voice_default: 'Giọng mặc định của máy',
    voice_unavailable: 'Thiết bị không cung cấp danh sách giọng đọc, dùng giọng mặc định.',
    voice_missing: 'Máy chưa cài giọng đọc cho ngôn ngữ này. Hãy thêm trong Cài đặt hệ thống → Ngôn ngữ và nhập liệu → Chuyển văn bản thành giọng nói.',
    voice_sample: 'Nghe thử', rate_title: 'Tốc độ đọc', rate_slow: 'Chậm', rate_normal: 'Vừa', rate_fast: 'Nhanh',
    settings_saved: 'Đã lưu cài đặt',
  },
  en: {
    ...{
    tour_suggest: 'Suggested tours', no_tours: 'No suggested tours yet.', route_invalid: 'This route does not have enough valid stops.', route_preview: 'Straight-line preview, not actual walking directions.',
    tab_explore: 'Explore', tab_map: 'Map', tab_services: 'Services', tab_chat: 'AI Chat',
    welcome: 'Linh Ung Pagoda', welcome_sub: 'Automatic audio guide based on your location',
    gps_on: 'Tracking your location – narration plays automatically when you are within ≈10 m', gps_off: 'Location permission missing. You can still pick a spot to listen.',
    nearest: 'Nearest spot', listen: 'Listen to narration', stop: 'Stop', loading: 'Loading…',
    simulate: 'Simulate: I am standing here', directions: 'Directions', tours: 'Suggested routes', min: 'min',
    book_title: 'Book a service', orders_mine: 'My orders', no_orders: 'You have no orders yet.',
    name: 'Full name', phone: 'Phone number', qty: 'Quantity', visit_date: 'Date of use (YYYY-MM-DD)', note: 'Note',
    submit: 'Book & get QR code', total: 'Total', st_pending: 'Awaiting payment', st_paid: 'Paid', st_used: 'Used', st_cancelled: 'Cancelled',
    pay_info: 'Please transfer using the details below. Staff will confirm and activate your QR code.', transfer: 'Transfer note', show_qr: 'Show QR',
    qr_hint: 'Show this code to staff when you use the service.',
    chat_welcome: 'Hello! I am the AI assistant of Linh Ung Pagoda. How can I help?', chat_ph: 'Type your question…', send: 'Send',
    retry: 'Try again', load_error: 'Could not load data', no_spots: 'No spots yet', no_services: 'No services available',
    you_are_near: 'You are near', close: 'Close', staff_login: 'Staff', admin_login: 'Admin',
    },
    tab_explore: 'Explore', tab_map: 'Map', tab_settings: 'Settings',
    welcome: 'Linh Ung Pagoda', welcome_sub: 'Automatic audio guide based on your location',
    gps_on: 'Tracking your location – narration plays automatically when you reach a site',
    gps_off: 'Location permission missing. You can still pick a site on the map.',
    nearest: 'Nearest site', listen: 'Listen to narration', stop: 'Stop', loading: 'Loading…',
    simulate: 'Simulate: I am standing here', view_map: 'View on map',
    retry: 'Try again', load_error: 'Could not load data', no_spots: 'No sites yet',
    you_are_near: 'You are near', close: 'Close', admin_login: 'Admin',
    offline_mode: 'Using downloaded data (offline)',
    offline_playing: 'Playing the offline copy',
    synced: 'Content synced', bg_on: 'Background location tracking is on',
    bg_off: 'Background location tracking is off',
    settings_title: 'Settings', settings_hint: 'Tune location sensitivity and the narration voice.',
    sens_title: 'GPS sensitivity', sens_low: 'Low', sens_normal: 'Normal', sens_high: 'High',
    sens_hint: 'High accepts less accurate fixes and triggers sooner. Low triggers only on stable GPS.',
    radius_title: 'Trigger radius', radius_small: 'Narrow 0.75×', radius_normal: 'Normal 1×', radius_wide: 'Wide 1.25×',
    voice_title: 'Narration voice (TTS)', voice_default: 'System default voice',
    voice_unavailable: 'This device does not expose a voice list; the default voice is used.',
    voice_missing: 'No voice is installed for this language. Add one in System Settings → Language & input → Text-to-speech.',
    voice_sample: 'Preview', rate_title: 'Speech rate', rate_slow: 'Slow', rate_normal: 'Normal', rate_fast: 'Fast',
    settings_saved: 'Settings saved',
  },
  zh: {
    ...{
    tour_suggest: '推荐游览', no_tours: '暂无推荐路线。', route_invalid: '该路线没有足够的有效坐标。', route_preview: '直线参考路线，并非实际步行导航。',
    tab_explore: '探索', tab_map: '地图', tab_services: '服务', tab_chat: 'AI问答',
    welcome: '灵应寺', welcome_sub: '根据您的位置自动讲解',
    gps_on: '正在定位——靠近景点（约10米）时自动播放讲解', gps_off: '未开启定位权限，您仍可手动选择景点收听。',
    nearest: '最近的景点', listen: '收听讲解', stop: '停止', loading: '加载中…',
    simulate: '模拟：我正站在这里', directions: '导航', tours: '推荐路线', min: '分钟',
    book_title: '预订服务', orders_mine: '我的订单', no_orders: '暂无订单。',
    name: '姓名', phone: '电话号码', qty: '数量', visit_date: '使用日期 (YYYY-MM-DD)', note: '备注',
    submit: '预订并获取二维码', total: '合计', st_pending: '待付款', st_paid: '已付款', st_used: '已使用', st_cancelled: '已取消',
    pay_info: '请按下方信息转账，工作人员确认后将激活二维码。', transfer: '转账备注', show_qr: '查看二维码',
    qr_hint: '使用服务时请向工作人员出示此码。',
    chat_welcome: '您好！我是灵应寺的AI助手，有什么可以帮您？', chat_ph: '请输入问题…', send: '发送',
    retry: '重试', load_error: '无法加载数据', no_spots: '暂无景点', no_services: '暂无服务',
    you_are_near: '您已靠近', close: '关闭', staff_login: '员工', admin_login: '管理',
    },
    tab_explore: '探索', tab_map: '地图', tab_settings: '设置',
    welcome: '灵应寺', welcome_sub: '根据您的位置自动讲解',
    gps_on: '正在定位——到达景点时自动播放讲解',
    gps_off: '未开启定位权限，您仍可在地图上选择景点收听。',
    nearest: '最近的景点', listen: '收听讲解', stop: '停止', loading: '加载中…',
    simulate: '模拟：我正站在这里', view_map: '在地图上查看',
    retry: '重试', load_error: '无法加载数据', no_spots: '暂无景点',
    you_are_near: '您已靠近', close: '关闭', admin_login: '管理',
    offline_mode: '正在使用已下载的数据（离线）',
    offline_playing: '正在播放离线副本',
    synced: '内容已同步', bg_on: '后台定位已开启',
    bg_off: '后台定位未开启',
    settings_title: '设置', settings_hint: '调整定位灵敏度与讲解语音。',
    sens_title: 'GPS 灵敏度', sens_low: '低', sens_normal: '中', sens_high: '高',
    sens_hint: '高：接受较低精度并更快触发；低：仅在定位稳定时触发。',
    radius_title: '触发半径', radius_small: '窄 0.75×', radius_normal: '标准 1×', radius_wide: '宽 1.25×',
    voice_title: '讲解语音（TTS）', voice_default: '系统默认语音',
    voice_unavailable: '此设备未提供语音列表，将使用默认语音。',
    voice_missing: '设备尚未安装该语言的语音。请在系统设置 → 语言和输入法 → 文字转语音中添加。',
    voice_sample: '试听', rate_title: '语速', rate_slow: '慢', rate_normal: '中', rate_fast: '快',
    settings_saved: '设置已保存',
  },
  ko: {
    ...{
    tour_suggest: '추천 관광 코스', no_tours: '추천 코스가 없습니다.', route_invalid: '유효한 경유지 좌표가 부족합니다.', route_preview: '직선 참고 경로이며 실제 도보 길 안내가 아닙니다.',
    tab_explore: '둘러보기', tab_map: '지도', tab_services: '서비스', tab_chat: 'AI 문의',
    welcome: '린응사', welcome_sub: '위치 기반 자동 오디오 가이드',
    gps_on: '위치 추적 중 – 명소 약 10m 이내에 가면 자동으로 해설이 재생됩니다', gps_off: '위치 권한이 없습니다. 직접 명소를 선택해 들을 수 있습니다.',
    nearest: '가장 가까운 명소', listen: '해설 듣기', stop: '정지', loading: '로딩 중…',
    simulate: '시뮬레이션: 지금 여기에 있음', directions: '길 안내', tours: '추천 코스', min: '분',
    book_title: '서비스 예약', orders_mine: '내 주문', no_orders: '주문 내역이 없습니다.',
    name: '이름', phone: '전화번호', qty: '수량', visit_date: '이용 날짜 (YYYY-MM-DD)', note: '메모',
    submit: '예약하고 QR 받기', total: '합계', st_pending: '결제 대기', st_paid: '결제 완료', st_used: '사용 완료', st_cancelled: '취소됨',
    pay_info: '아래 정보로 송금해 주세요. 직원이 확인 후 QR을 활성화합니다.', transfer: '송금 메모', show_qr: 'QR 보기',
    qr_hint: '서비스 이용 시 직원에게 이 코드를 보여주세요.',
    chat_welcome: '안녕하세요! 린응사 AI 도우미입니다. 무엇을 도와드릴까요?', chat_ph: '질문을 입력하세요…', send: '보내기',
    retry: '다시 시도', load_error: '데이터를 불러오지 못했습니다', no_spots: '등록된 명소가 없습니다', no_services: '이용 가능한 서비스가 없습니다',
    you_are_near: '가까이 있습니다', close: '닫기', staff_login: '직원', admin_login: '관리자',
    },
    tab_explore: '둘러보기', tab_map: '지도', tab_settings: '설정',
    welcome: '린응 사원', welcome_sub: '위치 기반 자동 오디오 가이드',
    gps_on: '위치 추적 중 – 관광지에 도착하면 자동으로 해설이 재생됩니다',
    gps_off: '위치 권한이 없습니다. 지도에서 관광지를 선택해 들을 수 있습니다.',
    nearest: '가장 가까운 관광지', listen: '해설 듣기', stop: '정지', loading: '로딩 중…',
    simulate: '시뮬레이션: 지금 여기에 있음', view_map: '지도에서 보기',
    retry: '다시 시도', load_error: '데이터를 불러오지 못했습니다', no_spots: '등록된 관광지가 없습니다',
    you_are_near: '가까이 있습니다', close: '닫기', admin_login: '관리자',
    offline_mode: '다운로드한 데이터 사용 중 (오프라인)',
    offline_playing: '오프라인 사본 재생 중',
    synced: '콘텐츠 동기화 완료', bg_on: '백그라운드 위치 추적 켜짐',
    bg_off: '백그라운드 위치 추적 꺼짐',
    settings_title: '설정', settings_hint: '위치 민감도와 해설 음성을 조정합니다.',
    sens_title: 'GPS 민감도', sens_low: '낮음', sens_normal: '보통', sens_high: '높음',
    sens_hint: '높음: 정확도가 낮아도 더 빨리 감지합니다. 낮음: GPS가 안정적일 때만 감지합니다.',
    radius_title: '감지 반경', radius_small: '좁게 0.75×', radius_normal: '기본 1×', radius_wide: '넓게 1.25×',
    voice_title: '해설 음성 (TTS)', voice_default: '기기 기본 음성',
    voice_unavailable: '이 기기는 음성 목록을 제공하지 않아 기본 음성을 사용합니다.',
    voice_missing: '이 언어의 음성이 설치되어 있지 않습니다. 시스템 설정 → 언어 및 입력 → 텍스트 음성 변환에서 추가하세요.',
    voice_sample: '미리 듣기', rate_title: '말하기 속도', rate_slow: '느리게', rate_normal: '보통', rate_fast: '빠르게',
    settings_saved: '설정이 저장되었습니다',
  },
};

const Ctx = createContext(null);
export const useLang = () => useContext(Ctx);

const newId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState('vi');
  const [deviceId, setDeviceId] = useState(null);

  useEffect(() => {
    (async () => {
      let id = await AsyncStorage.getItem('device_id');
      if (!id) { id = newId(); await AsyncStorage.setItem('device_id', id); }
      setDeviceId(id);
      const saved = await AsyncStorage.getItem('lang');
      if (saved && D[saved]) return setLangState(saved);
      const loc = (Intl.DateTimeFormat().resolvedOptions().locale || 'vi').slice(0, 2);
      setLangState(D[loc] ? loc : 'en');
    })();
  }, []);

  const setLang = (l) => { setLangState(l); AsyncStorage.setItem('lang', l); };
  const t = (k) => D[lang]?.[k] ?? D.en[k] ?? k;
  if (!deviceId) return null;
  return <Ctx.Provider value={{ lang, setLang, t, deviceId }}>{children}</Ctx.Provider>;
}
