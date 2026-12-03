/** Web: CanvasKit (wasm) must load before any Skia module runs; the spike is code-split behind WithSkiaWeb and only
 *  mounted in the browser (never during static rendering). canvaskit.wasm is NOT committed: copy it into the export
 *  (see tools/grounds-art/README.md) for screenshots. */
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
export function SpikeHost() {
  const [client, setClient] = useState(false);
  useEffect(() => setClient(true), []);
  if (!client) return <Text style={{ padding: 20 }}>Loading…</Text>;
  return <WithSkiaWeb opts={{ locateFile: (file: string) => `/${file}` }} getComponent={() => import('@/components/grounds-v2/SkiaSpike')} fallback={<Text style={{ padding: 20 }}>Loading CanvasKit…</Text>} />;
}
