// Public API of game/contracts (WP04). Contract: CLAUDE_REVIEW/impl/kontrakter/wp04-config-api.md.
export { FLAG_NAMES, FLAG_REGISTRY, isFlagName, type FlagDef, type FlagName, type TfBuild } from './flagRegistry';
export {
  FLAGS_ENV_VAR, applyKillSwitch, clearKillSwitch, compiledFlagRefusals, featureFlagSnapshot, isFeatureEnabled,
  parseFlagList, parseKillSwitch, resolveCompiledFlags, subscribeFeatureFlags,
  type CompiledFlags, type FlagBuildEnv, type FlagSnapshot, type KillSwitchPayload, type KillSwitchResult,
} from './featureFlags';
export {
  TUNING_KEYS, TUNING_SCHEMA, TUNING_UNITS, isTuningKey,
  type StadiumStageCondition, type StadiumStageRule, type TuningCategory, type TuningKey, type TuningKeyDef, type TuningStatus,
  type TuningUnit, type TuningValueMap, type WinChanceBands,
} from './tuningSchema';
export { getTuning, isTuningSet, requireTuning, tuningDef, unsetTuningKeys, validateTuningSchema, validateTuningValues, type TuningIssue, type TuningValues } from './tuning';
export { capacity, installProviders, promoteSuggestion, resetProviders, saleValue, wagePerMin, RC_PROVIDERS, type CapacityInfo, type PromoteSuggestion, type Providers } from './providers';
export { CALENDAR_EVENT_TYPES, CONSEQUENCE_KINDS, type CalendarEventType, type ConsequenceKind } from './registries';
export { PRIVACY_POLICY_URL, SAVE_EXPORT_FORBIDDEN_FIELDS, findForbiddenIdentifiers } from './privacy';
