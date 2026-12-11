import React from 'react';
import { useSearchParams } from 'react-router-dom';
import ScreenTestPattern from '@/components/shared/ScreenTestPattern';
import { SCREENS } from '@/lib/screens';

// 32.9.0 · /screen-test?screen=tv — δοκιμαστική εικόνα που ανοίγεις σε οποιαδήποτε συσκευή (από Admin → Οθόνες → QR).
export default function ScreenTest() {
  const [params] = useSearchParams();
  const id = SCREENS.some((s) => s.id === params.get('screen')) ? params.get('screen') : 'tv';
  return <ScreenTestPattern screen={id} settings={null} page />;
}
