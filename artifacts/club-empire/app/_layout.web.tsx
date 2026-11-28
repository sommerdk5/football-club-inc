import React from 'react';
import { MobileLanding } from '@/components/MobileLanding';

// A separate web root avoids loading native providers, fonts, saves or shops.
// All browser routes deliberately remain a non-playable holding page.
export default function WebLayout() {
  return <MobileLanding />;
}
