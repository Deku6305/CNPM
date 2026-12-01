// Cache gói nội dung offline cho web: AsyncStorage.
// Trên native, contentStore.native.js dùng SQLite và được Metro ưu tiên.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const K_BUNDLE = 'offline_bundle_v1';
export const K_BUNDLE_AT = 'offline_bundle_at_v1';

const read = async (key) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getBundle = () => read(K_BUNDLE);

export const getBundleAt = () => read(K_BUNDLE_AT);

export const saveBundle = async (bundle) => {
  try {
    await AsyncStorage.setItem(K_BUNDLE, JSON.stringify(bundle));
    await AsyncStorage.setItem(K_BUNDLE_AT, JSON.stringify({
      at: Date.now(), version: bundle?.version || null,
    }));
  } catch { }
};

export const clearBundle = async () => {
  try {
    await AsyncStorage.multiRemove([K_BUNDLE, K_BUNDLE_AT]);
  } catch { }
};

export default { K_BUNDLE, K_BUNDLE_AT, getBundle, getBundleAt, saveBundle, clearBundle };
