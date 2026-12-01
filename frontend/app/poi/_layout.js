import React from 'react';
import { Stack } from 'expo-router';
import { VisitorGate } from '../../src/shared/VisitorSession';
export default function PoiLayout() { return <VisitorGate><Stack screenOptions={{ headerShown: false }} /></VisitorGate>; }
