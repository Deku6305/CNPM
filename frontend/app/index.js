import React from 'react';
import { Redirect } from 'expo-router';

// Trang gốc chuyển thẳng vào khu người dùng (có tab Khám phá / Bản đồ)
export default function Index() {
  return <Redirect href="/user" />;
}
