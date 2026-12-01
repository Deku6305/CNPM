import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversine, pickGeofencePoi, parseTranslations, normalizeCode,
  clampPriority, validRadius, validCoordinates,
} from '../src/utils/validate.js';

const POI_A = { id: 1, code: 'POI_A', lat: 10.75, lng: 106.70, radius: 40, priority: 5, isActive: true };
const POI_B = { id: 2, code: 'POI_B', lat: 10.7501, lng: 106.7001, radius: 40, priority: 9, isActive: true };

test('haversine: 0 m khi trùng toạ độ', () => {
  assert.equal(haversine({ latitude: 10.75, longitude: 106.7 }, { latitude: 10.75, longitude: 106.7 }), 0);
});

test('haversine: khoảng cách ~111 m cho 0.001 độ vĩ', () => {
  const d = haversine({ latitude: 10.75, longitude: 106.7 }, { latitude: 10.751, longitude: 106.7 });
  assert.ok(d > 110 && d < 112, `nhận được ${d}`);
});

test('pickGeofencePoi: chọn POI priority cao hơn khi chồng vùng', () => {
  const point = { latitude: 10.75005, longitude: 106.70005, accuracy: 8 };
  assert.equal(pickGeofencePoi([POI_A, POI_B], point).id, 2);
});

test('pickGeofencePoi: bỏ qua POI ngoài bán kính', () => {
  const far = { ...POI_B, lat: 10.9 };
  const point = { latitude: 10.75005, longitude: 106.70005, accuracy: 8 };
  assert.equal(pickGeofencePoi([far], point), null);
});

test('pickGeofencePoi: bỏ qua khi GPS kém chính xác', () => {
  const point = { latitude: 10.75005, longitude: 106.70005, accuracy: 500 };
  assert.equal(pickGeofencePoi([POI_A], point), null);
});

test('pickGeofencePoi: bỏ qua POI đã tắt', () => {
  const point = { latitude: 10.75005, longitude: 106.70005, accuracy: 8 };
  assert.equal(pickGeofencePoi([{ ...POI_A, isActive: false }], point), null);
});

test('parseTranslations: giữ 4 ngôn ngữ hợp lệ, bỏ bản thiếu nội dung', () => {
  const result = parseTranslations({
    vi: { title: 'Cổng chính', narration: 'Nội dung', short: 'Mô tả' },
    en: { title: 'Main gate', narration: 'Content' },
    zh: { title: '正门', narration: '内容' },
    ko: { title: '정문', narration: '내용' },
    ja: { title: '', narration: '' },
    fr: { title: 'Portail', narration: 'Contenu' },
    de: { title: 'Halt', narration: 'Inhalt' },
  });
  assert.deepEqual(result.map((x) => x.languageCode), ['vi', 'en', 'zh', 'ko', 'fr']);
  assert.equal(result[0].short, 'Mô tả');
});

test('parseTranslations: bắt buộc tiếng Việt khi tạo mới', () => {
  assert.throws(() => parseTranslations({ en: { title: 'A', narration: 'B' } }), /tiếng Việt/i);
});

test('parseTranslations: cho phép thiếu tiếng Việt khi cập nhật', () => {
  const result = parseTranslations({ en: { title: 'A', narration: 'B' } }, undefined, { requireVietnamese: false });
  assert.equal(result.length, 1);
});

test('normalizeCode: bỏ dấu, khoảng trắng, ký tự lạ', () => {
  assert.equal(normalizeCode(' cổng chính 1 '), 'C_NG_CH_NH_1');
  assert.equal(normalizeCode('cong-chinh_2'), 'CONG_CHINH_2');
  assert.equal(normalizeCode(''), '');
});

test('clampPriority: kẹp trong 0..100', () => {
  assert.equal(clampPriority(-5), 0);
  assert.equal(clampPriority(150), 100);
  assert.equal(clampPriority('12'), 12);
  assert.equal(clampPriority('abc'), 0);
});

test('validRadius: chỉ nhận 5..2000 m', () => {
  assert.equal(validRadius(5), true);
  assert.equal(validRadius(2000), true);
  assert.equal(validRadius(4), false);
  assert.equal(validRadius(2001), false);
  assert.equal(validRadius('x'), false);
});

test('validCoordinates: chặn toạ độ ngoài phạm vi', () => {
  assert.equal(validCoordinates(10.75, 106.7), true);
  assert.equal(validCoordinates(91, 106.7), false);
  assert.equal(validCoordinates(10.75, 181), false);
});
