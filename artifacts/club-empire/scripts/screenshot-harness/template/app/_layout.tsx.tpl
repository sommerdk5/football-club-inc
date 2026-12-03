// Screenshot harness only (never part of the app bundle): re-exports the REAL native root
// layout, so the web render uses the same providers, tabs and screens as the iOS app.
export { default } from '@app/_layout.tsx';
