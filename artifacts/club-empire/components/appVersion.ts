// Round 3 F7 (settings.support): the app's version and build number, read from the running binary
// through expo-constants (already a dependency; expo-application is not). Never hardcoded.
// Pure, so game/support-version.check.ts tests it headlessly with Constants-shaped objects.

export type ConstantsLike = {
  expoConfig?: { version?: string | null; ios?: { buildNumber?: string | null } | null } | null;
  platform?: { ios?: { buildNumber?: string | null } | null } | null;
};

const clean = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/**
 * version = the embedded app config's version (app.config.js: FCI_APP_VERSION, else app.json), i.e.
 * CFBundleShortVersionString. build = the native Info.plist CFBundleVersion (Constants.platform.ios),
 * falling back to the embedded config's ios.buildNumber (both null in Expo Go / on web).
 */
export function appVersionInfo(k: ConstantsLike | null | undefined): { version: string | null; build: string | null; text: string } {
  const version = clean(k?.expoConfig?.version);
  const build = clean(k?.platform?.ios?.buildNumber) ?? clean(k?.expoConfig?.ios?.buildNumber);
  const text = version ? (build ? `Version ${version} (build ${build})` : `Version ${version}`) : 'Version unavailable';
  return { version, build, text };
}

/** Round 3 F7: the optional, editable support-mail body line ("App version 2.0.0 (10)"); null when unknown. */
export function supportBodyLine(info: { version: string | null; build: string | null }): string | null {
  return info.version ? `App version ${info.version}${info.build ? ` (${info.build})` : ''}` : null;
}
