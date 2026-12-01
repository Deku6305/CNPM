import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LANGS = [
  { code: 'vi', label: 'Tiếng Việt' }, { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' }, { code: 'ko', label: '한국어' },
];

const D = {
  vi: {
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
    kicker: 'Chùa Linh Ứng · Bán đảo Sơn Trà',
    all_spots: 'Điểm tham quan', listen_short: 'Nghe',
    map_title: 'Bản đồ chùa', map_sub: 'Chạm vào điểm đánh dấu để nghe thuyết minh',
    legend_spot: 'Điểm tham quan', legend_radius: 'Vùng phát thuyết minh',
    gps_chip_on: 'Đang theo dõi vị trí', gps_chip_off: 'Chưa bật vị trí',
    bg_chip_on: 'Nền bật', bg_chip_off: 'Nền tắt', offline_chip: 'Ngoại tuyến',
    settings_saved: 'Đã lưu cài đặt',
  },
  en: {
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
    kicker: 'Linh Ung Pagoda · Son Tra',
    all_spots: 'Sites', listen_short: 'Listen',
    map_title: 'Temple map', map_sub: 'Tap a marker to hear its narration',
    legend_spot: 'Sites', legend_radius: 'Narration zone',
    gps_chip_on: 'Location tracking on', gps_chip_off: 'Location off',
    bg_chip_on: 'Background on', bg_chip_off: 'Background off', offline_chip: 'Offline',
    settings_saved: 'Settings saved',
  },
  zh: {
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
    kicker: '灵应寺 · 山茶半岛',
    all_spots: '景点', listen_short: '收听',
    map_title: '寺院地图', map_sub: '轻触标记即可收听讲解',
    legend_spot: '景点', legend_radius: '讲解范围',
    gps_chip_on: '正在定位', gps_chip_off: '定位关闭',
    bg_chip_on: '后台开', bg_chip_off: '后台关', offline_chip: '离线',
    settings_saved: '设置已保存',
  },
  ko: {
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
    kicker: '린응 사원 · 선짜',
    all_spots: '관광지', listen_short: '듣기',
    map_title: '사찰 지도', map_sub: '표시를 눌러 해설을 들어 보세요',
    legend_spot: '관광지', legend_radius: '해설 범위',
    gps_chip_on: '위치 추적 중', gps_chip_off: '위치 꺼짐',
    bg_chip_on: '백그라운드 켜짐', bg_chip_off: '백그라운드 꺼짐', offline_chip: '오프라인',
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
