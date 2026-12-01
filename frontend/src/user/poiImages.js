import { API_URL } from '../config';

// Ảnh minh hoạ đóng gói sẵn theo mã POI, dùng khi POI chưa có imageUrl từ CMS.
export const POI_IMAGES = {
  CONG_TAM_QUAN: require('../../assets/pois/cong-tam-quan.jpg'),
  CHANH_DIEN: require('../../assets/pois/chanh-dien.jpg'),
  VUON_LA_HAN: require('../../assets/pois/vuon-la-han.jpg'),
  THAP_XA_LOI: require('../../assets/pois/thap-xa-loi.jpg'),
  TUONG_QUAN_AM: require('../../assets/pois/tuong-quan-am.jpg'),
  HO_SEN: require('../../assets/pois/ho-sen.jpg'),
  DIEM_NGAM_VINH: require('../../assets/pois/diem-ngam-vinh.jpg'),
};

export const poiImage = (code) => POI_IMAGES[code] || null;

// Ưu tiên ảnh từ CMS, sau đó mới đến ảnh đóng gói sẵn.
export const poiImageSource = (poi) => {
  const url = poi?.imageUrl;
  if (url) return { uri: /^https?:/.test(url) ? url : `${API_URL}${url}` };
  return poiImage(poi?.code);
};
