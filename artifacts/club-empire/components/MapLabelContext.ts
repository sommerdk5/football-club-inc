// D3: camera scale, visible map area and the ui.typographyV2 floor switch for map labels
// (components/mapLabels.ts). Default = OFF, i.e. the RC label sizes and positions.
import React from 'react';
import type { MapView } from '@/components/mapLabels';

export type MapLabelState = { on: boolean; scale: number; view: MapView | null };
export const MapLabels = React.createContext<MapLabelState>({ on: false, scale: 1, view: null });
