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

const aliases = { LU_GATE: 'CONG_TAM_QUAN', LU_MAINHALL: 'CHANH_DIEN', LU_ARHAT: 'VUON_LA_HAN', LU_STATUE: 'TUONG_QUAN_AM', LU_VIEW: 'DIEM_NGAM_VINH' };
export const poiImage = (code) => POI_IMAGES[code] || POI_IMAGES[aliases[code]] || null;
