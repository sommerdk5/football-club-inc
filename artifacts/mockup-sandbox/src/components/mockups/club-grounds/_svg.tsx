// @ts-nocheck
import React from 'react';
const svg = (tag:string) => ({children,...props}:any) => React.createElement(tag,props,children);
export const G=svg('g'), Defs=svg('defs'), Ellipse=svg('ellipse'), Circle=svg('circle'), Line=svg('line'), Path=svg('path'), Polygon=svg('polygon'), RadialGradient=svg('radialGradient'), Rect=svg('rect'), Stop=svg('stop'), Text=svg('text');
export default svg('svg');
