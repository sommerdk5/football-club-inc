// Browser-only adapter for inspecting the real native SVG component.
// No persistence, networking, purchases, game ticks or native performance claims.
// @ts-nocheck
import React, { useEffect, useRef } from 'react';
const flatten = (style: any): any => {
  const s = Object.assign({}, ...[style].flat(20).filter(Boolean));
  if (s.transform) s.transform = s.transform.map((v: any) => Object.entries(v).map(([k,n]) => `${k}(${n}${k === 'scale' ? '' : 'px'})`).join(' ')).join(' ');
  if (s.paddingHorizontal !== undefined) { s.paddingLeft = s.paddingRight = s.paddingHorizontal; delete s.paddingHorizontal; }
  if (s.paddingVertical !== undefined) { s.paddingTop = s.paddingBottom = s.paddingVertical; delete s.paddingVertical; }
  if (s.marginHorizontal !== undefined) { s.marginLeft = s.marginRight = s.marginHorizontal; delete s.marginHorizontal; }
  if (s.marginVertical !== undefined) { s.marginTop = s.marginBottom = s.marginVertical; delete s.marginVertical; }
  return s;
};
export const View = React.forwardRef(({ style, children, onLayout, pointerEvents, accessibilityLabel, ...props }: any, ref: any) => {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref) { const handle = { measureInWindow: (cb: any) => { const r = el.current!.getBoundingClientRect(); cb(r.x,r.y); } }; typeof ref === 'function' ? ref(handle) : ref.current = handle; } }, [ref]);
  useEffect(() => {
    if (!onLayout || !el.current) return;
    const observer = new ResizeObserver(([e]) => onLayout({ nativeEvent: { layout: { width:e.contentRect.width,height:e.contentRect.height } } }));
    observer.observe(el.current); return () => observer.disconnect();
  }, [onLayout]);
  const { onStartShouldSetResponder, ...rest } = props;
  return <div ref={el} aria-label={accessibilityLabel} style={{display:'flex',flexDirection:'column',position:'relative',boxSizing:'border-box',...flatten(style),pointerEvents:pointerEvents === 'none' ? 'none' : undefined}}>{children}</div>;
});
export const Text = ({style,children,numberOfLines,...rest}: any) => <span style={{fontFamily:'Inter, sans-serif',...flatten(style), ...(numberOfLines===1?{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}:{})}}>{children}</span>;
export const Pressable = ({style,children,onPress,accessibilityLabel}: any) => <button aria-label={accessibilityLabel} onClick={onPress} style={{display:'flex',flexDirection:'column',border:0,padding:0,background:'transparent',...flatten(typeof style==='function'?style({pressed:false}):style)}}>{children}</button>;
export const useWindowDimensions = () => ({width:window.innerWidth,height:window.innerHeight,fontScale:1,scale:1});
export const AppState = {currentState:'active',addEventListener:()=>({remove(){}})};
export const PanResponder = {create:()=>({panHandlers:{}})};
export const StyleSheet = {create:(x:any)=>x,absoluteFill:{position:'absolute',inset:0}};
export const Platform = {OS:'web'};
export const useSafeAreaInsets = () => ({top:0,bottom:0,left:0,right:0});
export const useFocusEffect = (cb:any) => useEffect(cb,[cb]);
export const useSharedValue = (value:any) => useRef({value}).current;
export const useAnimatedStyle = (fn:any) => fn();
export const useAnimatedProps = (fn:any) => fn();
export const useReducedMotion = () => true;
export const useFrameCallback = () => ({setActive(){}});
export const withTiming = (n:any) => n;
export const Easing = {out:(x:any)=>x,quad:(x:any)=>x,linear:(x:any)=>x,inOut:(x:any)=>x,sin:(x:any)=>x};
export const Ionicons = ({name,color,size}:any) => <span style={{color,fontSize:size}}>{({'add':'+','remove':'−','home-outline':'⌂','scan-outline':'⛶'} as any)[name]??'·'}</span>;
export const money = (n:number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2})}`;
const nativeAnimated = {View,createAnimatedComponent:(Component:any)=>({animatedProps,...p}:any)=><Component {...p} {...animatedProps}/>};
export default nativeAnimated;
