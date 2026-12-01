export const C = {
  primary: '#9A3412', primaryLight: '#FFEDD5', bg: '#FFFBF5', card: '#FFFFFF',
  text: '#1F2937', muted: '#6B7280', border: '#E5E7EB',
  ok: '#15803D', okBg: '#DCFCE7', warn: '#B45309', warnBg: '#FEF3C7', danger: '#B91C1C', dangerBg: '#FEE2E2',
  info: '#1D4ED8', infoBg: '#DBEAFE',
  // bổ sung (không ảnh hưởng màn hình cũ)
  primaryDark: '#7C2D12', surface: '#FFF7ED', subtle: '#F3F4F6',
};
export const vnd = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
// Rút gọn số tiền cho nhãn biểu đồ: 1.250.000 -> 1,3tr ; 45.000 -> 45k
export const vndShort = (n) => {
  const v = Number(n) || 0;
  if (v >= 1e6) return (v / 1e6).toFixed(v % 1e6 === 0 ? 0 : 1).replace('.', ',') + 'tr';
  if (v >= 1e3) return Math.round(v / 1e3) + 'k';
  return String(Math.round(v));
};
