"use strict";
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// artifacts/club-empire/game/config.ts
var DEPARTMENTS = ["Children", "Youth", "Talent", "Academy", "Senior"];
var DEFAULT_CONFIG = {
  // Club and squad
  fees: [1, 3, 2, 0.5, 0],
  teamSize: [10, 15, 15, 20, 25],
  // Short early development stages; a whole senior XI still needs investment.
  promotion: [3, 6, 10, 15],
  upgradeBase: [2, 4, 7, 10, 18],
  upgradeGrowth: 1.075,
  departmentGrowth: 2.2,
  prices: {
    coach: 8,
    balls: 3,
    equipment: 3,
    locker: 10,
    pitch: 25,
    clubhouse: 20,
    recruitment: 60,
    social: 45,
    department: 25,
    team: 25,
    stadium: 150,
    stand: 30,
    vip: 150,
    toilets: 15,
    food: 20,
    shop: 60,
    parking: 12,
    staff: 18,
    marketing: 70,
    campaign: 12
  },
  costGrowth: 1.45,
  // One-time game-dollar investments. Recruitment retains its existing base price.
  officePrices: {
    hr: 35,
    finance: 1,
    scouting: 90,
    maintenance: 45,
    marketing: 120,
    sponsorship: 150,
    ticket: 180,
    commercial: 220,
    logistics: 140,
    headquarters: 750
  },
  officeEffects: {
    coachHire: 0.1,
    coachWage: 0.05,
    facilityUpkeep: 0.05,
    recruitSpeed: 0.2,
    maintenance: 0.1,
    fans: 0.1,
    sponsors: 0.1,
    tickets: 0.05,
    merchandise: 0.1,
    stockBuy: 0.1,
    headquarters: 0.05
  },
  coachWage: 0.25,
  maintenancePerPlayer: 0.04,
  facilityUpkeep: 0.1,
  seniorWage: 0.02,
  /** SoMe center: game cash per minute for each level, scaled by the division money level. */
  socialIncome: 0.25,
  transferPerLevel: 0.5,
  // Senior careers. Seniors join at seniorStartAge and age one year per finished season.
  // Wage = level x seniorWage x (1 + seniorWageRaise)^(seasons as a senior), one charge.
  seniorStartAge: 18,
  seniorWageRaise: 0.05,
  retirementFromAge: 33,
  /** Chance a senior announces retirement at season end, by age from retirementFromAge.
   *  They play one more season, then retire. The last value must be 1 (no one plays past 38). */
  retirementRisk: [0.1, 0.2, 0.35, 0.6, 1],
  recruitSeconds: 45,
  recruitCost: 2,
  offlineHours: 2,
  // League
  matchMinutes: 5,
  matchesPerSeason: 12,
  divisions: 20,
  teamsPerDivision: 7,
  divisionBase: 1.2,
  divisionSteepness: 1.25,
  opponentGrowth: 0.05,
  opponentGrowthCap: 1.6,
  /** New-season opponents are at least this share of your Senior strength, so a strong club still meets real resistance. */
  opponentMatch: 0.6,
  moneyGrowth: 1.4,
  prizeBase: 40,
  seasonSponsor: 30,
  tvBase: 2,
  // Matchday and stadium
  startingFans: 20,
  fanBase: 500,
  fanAttendance: 0.6,
  ticketPrice: 0.5,
  baseCapacity: 40,
  standCapacity: 60,
  vipSeats: 10,
  vipMultiplier: 8,
  baseService: 50,
  serviceCapacity: 150,
  staffCapacity: 200,
  parkingRatio: 0.4,
  parkingPerLevel: 40,
  cleaningPerSpectator: 0.05,
  staffWage: 0.3,
  sponsorPerMarketing: 0.5,
  marketingFans: 2,
  campaignBoost: 0.4,
  youthGate: 0.3,
  // Matchday stock. Base USD prices at Division 20; like tickets they scale with the division
  // price level. Demand is units per served fan. Nothing sells without stock bought in advance.
  goodsBuy: { water: 0.5, soda: 1, beer: 2, hotdog: 2, burger: 3, scarf: 4, cap: 5, shirt: 10 },
  goodsSell: { water: 2, soda: 3, beer: 5, hotdog: 6, burger: 8, scarf: 12, cap: 15, shirt: 30 },
  goodsDemand: { water: 0.04, soda: 0.035, beer: 0.03, hotdog: 0.0125, burger: 8e-3, scarf: 6e-3, cap: 4e-3, shirt: 25e-4 },
  /** Storage per item for each food-stall or fan-shop level. */
  stockPerLevel: 100,
  /** Satisfaction lost when every wanted sale is missed (scaled by the missed share). */
  stockoutPenalty: 0.15,
  // Rewards (ads and IAP are not live yet)
  adIntervalMinutes: 10,
  rewardMin: 500,
  rewardMax: 1e3,
  rewardCooldownMinutes: 60,
  rewardNetMinutes: 10
};

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/util.js
var util_exports = {};
__export(util_exports, {
  BIGINT_FORMAT_RANGES: () => BIGINT_FORMAT_RANGES,
  CONSTANT_CATCH: () => CONSTANT_CATCH,
  Class: () => Class,
  NUMBER_FORMAT_RANGES: () => NUMBER_FORMAT_RANGES,
  aborted: () => aborted,
  allowsEval: () => allowsEval,
  assert: () => assert,
  assertEqual: () => assertEqual,
  assertIs: () => assertIs,
  assertNever: () => assertNever,
  assertNotEqual: () => assertNotEqual,
  assignProp: () => assignProp,
  attachSchema: () => attachSchema,
  base64ToUint8Array: () => base64ToUint8Array,
  base64urlToUint8Array: () => base64urlToUint8Array,
  cached: () => cached,
  captureStackTrace: () => captureStackTrace,
  cleanEnum: () => cleanEnum,
  cleanRegex: () => cleanRegex,
  clone: () => clone,
  cloneDef: () => cloneDef,
  codePointLength: () => codePointLength,
  constantCatch: () => constantCatch,
  createTransparentProxy: () => createTransparentProxy,
  defineLazy: () => defineLazy,
  defineLazyInternal: () => defineLazyInternal,
  derived: () => derived,
  esc: () => esc,
  escapeRegex: () => escapeRegex,
  explicitlyAborted: () => explicitlyAborted,
  extend: () => extend,
  finalizeIssue: () => finalizeIssue,
  floatSafeRemainder: () => floatSafeRemainder,
  getElementAtPath: () => getElementAtPath,
  getEnumValues: () => getEnumValues,
  getLengthableOrigin: () => getLengthableOrigin,
  getParsedType: () => getParsedType,
  getSizableOrigin: () => getSizableOrigin,
  hexToUint8Array: () => hexToUint8Array,
  hide: () => hide,
  installLazyProp: () => installLazyProp,
  isObject: () => isObject,
  isPlainObject: () => isPlainObject,
  issue: () => issue,
  joinValues: () => joinValues,
  jsonStringifyReplacer: () => jsonStringifyReplacer,
  members: () => members,
  merge: () => merge,
  mergeDefs: () => mergeDefs,
  normalizeParams: () => normalizeParams,
  nullish: () => nullish,
  numKeys: () => numKeys,
  objectClone: () => objectClone,
  omit: () => omit,
  optionalKeys: () => optionalKeys,
  own: () => own,
  parsedType: () => parsedType,
  partial: () => partial,
  pick: () => pick,
  prefixIssues: () => prefixIssues,
  primitiveTypes: () => primitiveTypes,
  promiseAllObject: () => promiseAllObject,
  propertyKeyTypes: () => propertyKeyTypes,
  randomString: () => randomString,
  rawShape: () => rawShape,
  required: () => required,
  safeExtend: () => safeExtend,
  shallowClone: () => shallowClone,
  sizeCaps: () => sizeCaps,
  slugify: () => slugify,
  stringifyPrimitive: () => stringifyPrimitive,
  toZod: () => toZod,
  uint8ArrayToBase64: () => uint8ArrayToBase64,
  uint8ArrayToBase64url: () => uint8ArrayToBase64url,
  uint8ArrayToHex: () => uint8ArrayToHex,
  unwrapMessage: () => unwrapMessage
});
function assertEqual(val) {
  return val;
}
function assertNotEqual(val) {
  return val;
}
function toZod() {
  return (schema) => schema;
}
function assertIs(_arg) {
}
function assertNever(_x) {
  throw new Error("Unexpected value in exhaustive check");
}
function assert(_) {
}
function getEnumValues(entries) {
  const numericValues = Object.values(entries).filter((v) => typeof v === "number");
  const values = Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
  return values;
}
function joinValues(array2, separator = "|") {
  return array2.map((val) => stringifyPrimitive(val)).join(separator);
}
function jsonStringifyReplacer(_, value) {
  if (typeof value === "bigint")
    return value.toString();
  return value;
}
var Cached = class {
  constructor(getter) {
    this._getter = getter;
    this._value = void 0;
  }
  get value() {
    const getter = this._getter;
    if (getter !== void 0) {
      this._value = getter();
      this._getter = void 0;
    }
    return this._value;
  }
};
function cached(getter) {
  return new Cached(getter);
}
function nullish(input) {
  return input === null || input === void 0;
}
function cleanRegex(source) {
  const start = source.startsWith("^") ? 1 : 0;
  const end = source.endsWith("$") ? source.length - 1 : source.length;
  return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
  const ratio = val / step;
  const roundedRatio = Math.round(ratio);
  const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(ratio), 1);
  if (Math.abs(ratio - roundedRatio) < tolerance)
    return 0;
  return ratio - roundedRatio;
}
var EVALUATING = /* @__PURE__ */ Symbol("evaluating");
function defineLazy(object2, key, getter) {
  let value = void 0;
  Object.defineProperty(object2, key, {
    get() {
      if (value === EVALUATING) {
        return void 0;
      }
      if (value === void 0) {
        value = EVALUATING;
        value = getter();
      }
      return value;
    },
    set(v) {
      Object.defineProperty(object2, key, {
        value: v
        // configurable: true,
      });
    },
    configurable: true
  });
}
function objectClone(obj) {
  return Object.create(Object.getPrototypeOf(obj), Object.getOwnPropertyDescriptors(obj));
}
function assignProp(target, prop, value) {
  Object.defineProperty(target, prop, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}
function rawShape(def) {
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  return desc?.get ? desc.get.raw : desc?.value;
}
function sourceShape(schema) {
  return rawShape(schema._zod.def) ?? schema._zod.def.shape;
}
function deferProp(target, key, getter) {
  Object.defineProperty(target, key, {
    get() {
      const value = getter();
      assignProp(this, key, value);
      return value;
    },
    enumerable: true,
    configurable: true
  });
}
function putProp(target, key, value) {
  if (key in target)
    assignProp(target, key, value);
  else
    target[key] = value;
}
function mirrorShape(target, source, keys, wrap) {
  const raw = sourceShape(source);
  for (const key of keys) {
    const desc = Object.getOwnPropertyDescriptor(raw, key);
    if (!desc.enumerable)
      continue;
    if (desc.get) {
      deferProp(target, key, () => {
        const value = source._zod.def.shape[key];
        return wrap ? wrap(value, key) : value;
      });
    } else
      putProp(target, key, wrap ? wrap(desc.value, key) : desc.value);
  }
}
function mirrorProps(target, source) {
  for (const key of Reflect.ownKeys(source)) {
    const desc = Object.getOwnPropertyDescriptor(source, key);
    if (!desc.enumerable)
      continue;
    if (desc.get)
      deferProp(target, key, () => source[key]);
    else
      putProp(target, key, desc.value);
  }
}
function mergeDefs(...defs) {
  const mergedDescriptors = {};
  for (const def of defs) {
    const descriptors = Object.getOwnPropertyDescriptors(def);
    Object.assign(mergedDescriptors, descriptors);
  }
  return Object.defineProperties({}, mergedDescriptors);
}
function cloneDef(schema) {
  return mergeDefs(schema._zod.def);
}
function getElementAtPath(obj, path) {
  if (!path)
    return obj;
  return path.reduce((acc, key) => acc?.[key], obj);
}
function promiseAllObject(promisesObj) {
  const keys = Object.keys(promisesObj);
  const promises = keys.map((key) => promisesObj[key]);
  return Promise.all(promises).then((results) => {
    const resolvedObj = {};
    for (let i = 0; i < keys.length; i++) {
      resolvedObj[keys[i]] = results[i];
    }
    return resolvedObj;
  });
}
function randomString(length = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  let str = "";
  for (let i = 0; i < length; i++) {
    str += chars[Math.floor(Math.random() * chars.length)];
  }
  return str;
}
function esc(str) {
  return JSON.stringify(str);
}
function slugify(input) {
  return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {
};
function isObject(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
var allowsEval = /* @__PURE__ */ cached(() => {
  if (globalConfig.jitless) {
    return false;
  }
  if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) {
    return false;
  }
  try {
    const F = Function;
    new F("");
    return true;
  } catch (_) {
    return false;
  }
});
function isPlainObject(o) {
  if (isObject(o) === false)
    return false;
  const ctor = o.constructor;
  if (ctor === void 0)
    return true;
  if (typeof ctor !== "function")
    return true;
  const prot = ctor.prototype;
  if (isObject(prot) === false)
    return false;
  if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) {
    return false;
  }
  return true;
}
function shallowClone(o) {
  if (isPlainObject(o))
    return { ...o };
  if (Array.isArray(o))
    return [...o];
  if (o instanceof Map)
    return new Map(o);
  if (o instanceof Set)
    return new Set(o);
  return o;
}
function numKeys(data) {
  let keyCount = 0;
  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      keyCount++;
    }
  }
  return keyCount;
}
var getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return "undefined";
    case "string":
      return "string";
    case "number":
      return Number.isNaN(data) ? "nan" : "number";
    case "boolean":
      return "boolean";
    case "function":
      return "function";
    case "bigint":
      return "bigint";
    case "symbol":
      return "symbol";
    case "object":
      if (Array.isArray(data)) {
        return "array";
      }
      if (data === null) {
        return "null";
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return "promise";
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return "map";
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return "set";
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return "date";
      }
      if (typeof File !== "undefined" && data instanceof File) {
        return "file";
      }
      return "object";
    default:
      throw new Error(`Unknown data type: ${t}`);
  }
};
var propertyKeyTypes = /* @__PURE__ */ new Set(["string", "number", "symbol"]);
var primitiveTypes = /* @__PURE__ */ new Set([
  "string",
  "number",
  "bigint",
  "boolean",
  "symbol",
  "undefined"
]);
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
  const cl = new inst._zod.constr(def ?? inst._zod.def);
  if (!def || params?.parent)
    cl._zod.parent = inst;
  return cl;
}
function normalizeParams(_params) {
  const params = _params;
  if (!params)
    return {};
  if (typeof params === "string")
    return { error: () => params };
  if (params?.message !== void 0) {
    if (params?.error !== void 0)
      throw new Error("Cannot specify both `message` and `error` params");
    params.error = params.message;
  }
  delete params.message;
  if (typeof params.error === "string")
    return { ...params, error: () => params.error };
  return params;
}
function createTransparentProxy(getter) {
  let target;
  return new Proxy({}, {
    get(_, prop, receiver) {
      target ?? (target = getter());
      return Reflect.get(target, prop, receiver);
    },
    set(_, prop, value, receiver) {
      target ?? (target = getter());
      return Reflect.set(target, prop, value, receiver);
    },
    has(_, prop) {
      target ?? (target = getter());
      return Reflect.has(target, prop);
    },
    deleteProperty(_, prop) {
      target ?? (target = getter());
      return Reflect.deleteProperty(target, prop);
    },
    ownKeys(_) {
      target ?? (target = getter());
      return Reflect.ownKeys(target);
    },
    getOwnPropertyDescriptor(_, prop) {
      target ?? (target = getter());
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
    defineProperty(_, prop, descriptor) {
      target ?? (target = getter());
      return Reflect.defineProperty(target, prop, descriptor);
    }
  });
}
function stringifyPrimitive(value) {
  if (typeof value === "bigint")
    return value.toString() + "n";
  if (typeof value === "string")
    return `"${value}"`;
  return `${value}`;
}
function optionalKeys(shape) {
  return Object.keys(shape).filter((k) => {
    return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
  });
}
var NUMBER_FORMAT_RANGES = /* @__PURE__ */ (() => ({
  safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295],
  float32: [-34028234663852886e22, 34028234663852886e22],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
var BIGINT_FORMAT_RANGES = {
  int64: [/* @__PURE__ */ BigInt("-9223372036854775808"), /* @__PURE__ */ BigInt("9223372036854775807")],
  uint64: [/* @__PURE__ */ BigInt(0), /* @__PURE__ */ BigInt("18446744073709551615")]
};
function pick(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".pick() cannot be used on object schemas containing refinements");
  }
  const newShape = {};
  mirrorShape(newShape, schema, maskedKeys(schema, mask));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function maskedKeys(schema, mask) {
  const raw = sourceShape(schema);
  const keys = [];
  for (const key of Reflect.ownKeys(mask)) {
    if (!Object.getOwnPropertyDescriptor(raw, key)?.enumerable) {
      throw new Error(`Unrecognized key: "${String(key)}"`);
    }
    if (mask[key])
      keys.push(key);
  }
  return keys;
}
function omit(schema, mask) {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(".omit() cannot be used on object schemas containing refinements");
  }
  const omitted = new Set(maskedKeys(schema, mask));
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)).filter((key) => !omitted.has(key)));
  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] }));
}
function extend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to extend: expected a plain object");
  }
  const checks = schema._zod.def.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    const existingShape = sourceShape(schema);
    for (const key of Reflect.ownKeys(shape)) {
      if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) {
        throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
      }
    }
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function extended(schema, shape) {
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
  mirrorProps(newShape, shape);
  return newShape;
}
function safeExtend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to safeExtend: expected a plain object");
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function merge(a, b) {
  if (!b?._zod?.def) {
    throw new Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
  }
  if (a._zod.def.checks?.length) {
    throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
  }
  const newShape = {};
  mirrorShape(newShape, a, Reflect.ownKeys(sourceShape(a)));
  mirrorShape(newShape, b, Reflect.ownKeys(sourceShape(b)));
  const def = mergeDefs(a._zod.def, {
    shape: newShape,
    get catchall() {
      return b._zod.def.catchall;
    },
    checks: b._zod.def.checks ?? []
  });
  return clone(a, def);
}
function partial(Class2, schema, mask, name = "partial") {
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    throw new Error(`.${name}() cannot be used on object schemas containing refinements`);
  }
  const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), Class2 && ((value, key) => selected && !selected.has(key) ? value : new Class2({ type: "optional", innerType: value })));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape, checks: [] }));
}
function required(Class2, schema, mask) {
  const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), (value, key) => (
    // overwrite with non-optional
    selected && !selected.has(key) ? value : new Class2({ type: "nonoptional", innerType: value })
  ));
  return clone(schema, mergeDefs(schema._zod.def, { shape: newShape }));
}
function aborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue !== true) {
      return true;
    }
  }
  return false;
}
function explicitlyAborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue === false) {
      return true;
    }
  }
  return false;
}
function prefixIssues(path, issues) {
  return issues.map((iss) => {
    var _a3;
    (_a3 = iss).path ?? (_a3.path = []);
    iss.path.unshift(path);
    return iss;
  });
}
function unwrapMessage(message) {
  return typeof message === "string" ? message : message?.message;
}
function sizeCaps(defChecks) {
  const caps = [];
  for (const ch of defChecks ?? []) {
    const d = ch._zod.def;
    if (!/_(length|size)$|_equals$/.test(d.check))
      break;
    const max = d.maximum ?? d.length ?? d.size;
    if (max >= 0)
      caps.push([max, ch]);
  }
  return caps;
}
function attachSchema(issues, start, inst) {
  var _a3;
  for (let i = start; i < issues.length; i++) {
    (_a3 = issues[i]).schema ?? (_a3.schema = inst);
  }
}
function finalizeIssue(iss, ctx, config2) {
  var _a3;
  const traits = iss.inst?._zod?.traits;
  if (traits?.has("$ZodType")) {
    if (traits.has("$ZodCheck"))
      (_a3 = iss).schema ?? (_a3.schema = iss.inst);
    else
      iss.schema = iss.inst;
  }
  const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
  const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config2.customError?.(iss)) ?? unwrapMessage(config2.localeError?.(iss)) ?? "Invalid input";
  const full = {};
  for (const k of Object.keys(iss)) {
    if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__")
      continue;
    full[k] = iss[k];
  }
  full.path ?? (full.path = []);
  full.message = message;
  if (ctx?.reportInput) {
    full.input = iss.input;
  }
  return full;
}
function getSizableOrigin(input) {
  if (input instanceof Set)
    return "set";
  if (input instanceof Map)
    return "map";
  if (input instanceof File)
    return "file";
  return "unknown";
}
var highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str) {
  const units = str.length;
  if (!highSurrogate.test(str))
    return units;
  let count2 = units;
  for (let i = 0; i < units - 1; i++) {
    if ((str.charCodeAt(i) & 64512) === 55296 && (str.charCodeAt(i + 1) & 64512) === 56320) {
      count2--;
      i++;
    }
  }
  return count2;
}
function getLengthableOrigin(input) {
  if (Array.isArray(input))
    return "array";
  if (typeof input === "string")
    return "string";
  return "unknown";
}
function parsedType(data) {
  const t = typeof data;
  switch (t) {
    case "number": {
      return Number.isNaN(data) ? "nan" : "number";
    }
    case "object": {
      if (data === null) {
        return "null";
      }
      if (Array.isArray(data)) {
        return "array";
      }
      const obj = data;
      if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) {
        return obj.constructor.name;
      }
    }
  }
  return t;
}
function issue(...args) {
  const [iss, input, inst] = args;
  if (typeof iss === "string") {
    return {
      message: iss,
      code: "custom",
      input,
      inst
    };
  }
  return { ...iss };
}
function cleanEnum(obj) {
  return Object.entries(obj).filter(([k, _]) => {
    return Number.isNaN(Number.parseInt(k, 10));
  }).map((el) => el[1]);
}
function base64ToUint8Array(base642) {
  const binaryString = atob(base642);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}
function uint8ArrayToBase64(bytes) {
  let binaryString = "";
  for (let i = 0; i < bytes.length; i++) {
    binaryString += String.fromCharCode(bytes[i]);
  }
  return btoa(binaryString);
}
function base64urlToUint8Array(base64url2) {
  const base642 = base64url2.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - base642.length % 4) % 4);
  return base64ToUint8Array(base642 + padding);
}
function uint8ArrayToBase64url(bytes) {
  return uint8ArrayToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}
function hexToUint8Array(hex) {
  const cleanHex = hex.replace(/^0x/, "");
  if (cleanHex.length % 2 !== 0) {
    throw new Error("Invalid hex string length");
  }
  const bytes = new Uint8Array(cleanHex.length / 2);
  for (let i = 0; i < cleanHex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(cleanHex.slice(i, i + 2), 16);
  }
  return bytes;
}
function uint8ArrayToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
var Class = class {
  constructor(..._args) {
  }
};
function members(proto, table) {
  for (const key in table) {
    const desc = Object.getOwnPropertyDescriptor(table, key);
    if (desc.get)
      Object.defineProperty(proto, key, { ...desc, enumerable: false });
    else
      defineBound(proto, key, desc.value);
  }
}
function own(inst, key, value, enumerable = true) {
  Object.defineProperty(inst, key, { configurable: true, writable: true, enumerable, value });
  return value;
}
function hide(inst, key, value) {
  return own(inst, key, value, false);
}
// @__NO_SIDE_EFFECTS__
function derived(computes, table) {
  for (const key in computes) {
    const compute = computes[key];
    Object.defineProperty(table, key, {
      configurable: true,
      enumerable: true,
      get() {
        return own(this, key, compute(this));
      },
      set(value) {
        own(this, key, value);
      }
    });
  }
  return table;
}
function defineBound(proto, key, fn) {
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      return this == null ? fn : own(this, key, fn.bind(this));
    },
    set(value) {
      own(this, key, value);
    }
  });
}
function claim(inst, sentinel) {
  const proto = Object.getPrototypeOf(inst);
  return sentinel in proto ? void 0 : proto;
}
var installing;
var broke = false;
var breaker = {
  configurable: true,
  get() {
    broke = true;
    return void 0;
  }
};
function defineLazyInternal(inst, key, compute) {
  const proto = Object.getPrototypeOf(inst._zod);
  if (key in proto && installing !== inst._zod) {
    installing = void 0;
    return;
  }
  installing = inst._zod;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      Object.defineProperty(this, key, breaker);
      const outer = broke;
      broke = false;
      try {
        const value = compute(this);
        if (broke)
          delete this[key];
        else
          Object.defineProperty(this, key, { configurable: true, writable: true, value });
        broke = broke || outer;
        return value;
      } catch (err) {
        delete this[key];
        broke = broke || outer;
        throw err;
      }
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, value });
    }
  });
}
function installLazyProp(inst, key, make, enumerable) {
  const proto = claim(inst, key);
  if (!proto)
    return;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      const desc = { configurable: true, writable: true, enumerable, value: void 0 };
      Object.defineProperty(this, key, desc);
      desc.value = make(this);
      Object.defineProperty(this, key, desc);
      return desc.value;
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, enumerable, value });
    }
  });
}
var CONSTANT_CATCH = "~constantCatch";
function constantCatch(value) {
  const fn = () => value;
  fn[CONSTANT_CATCH] = true;
  return fn;
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/core.js
var _a;
var _zodDesc = { value: void 0, enumerable: false };
var _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
  const E = _E;
  if (E) {
    const saved = E.stackTraceLimit;
    if (typeof saved === "number") {
      try {
        E.stackTraceLimit = 0;
      } catch {
        _E = null;
        return new Definition();
      }
      try {
        return new Definition();
      } finally {
        E.stackTraceLimit = saved;
      }
    }
  }
  return new Definition();
}
// @__NO_SIDE_EFFECTS__
function $constructor(name, initializer3, proto, params) {
  const zodProto = {};
  function Internals(def) {
    this.def = def;
    this.constr = _;
    this.traits = /* @__PURE__ */ new Set();
  }
  Internals.prototype = zodProto;
  const protoMembers = proto;
  const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
  function init(inst, def) {
    if (!inst._zod) {
      _zodDesc.value = new Internals(def);
      try {
        Object.defineProperty(inst, "_zod", _zodDesc);
      } finally {
        _zodDesc.value = void 0;
      }
    } else if (inst._zod.traits.has(name)) {
      return;
    }
    inst._zod.traits.add(name);
    initializer3(inst, def);
    if (initialized) {
      const own2 = Object.getPrototypeOf(inst);
      const ctorProto = inst._zod.constr.prototype;
      let up = own2;
      while (up && up !== ctorProto)
        up = Object.getPrototypeOf(up);
      const target = up ?? own2;
      if (!initialized.has(target)) {
        initialized.add(target);
        members(target, protoMembers);
      }
    }
    const proto2 = _.prototype;
    for (const k in proto2) {
      if (!Object.prototype.hasOwnProperty.call(proto2, k))
        continue;
      if (!(k in inst)) {
        inst[k] = proto2[k].bind(inst);
      }
    }
  }
  const Parent = params?.Parent ?? Object;
  class Definition extends Parent {
  }
  Object.defineProperty(Definition, "name", { value: name });
  function _(def) {
    const inst = params?.Parent ? newError(Definition) : this;
    init(inst, def);
    const deferred = inst._zod.deferred;
    if (deferred) {
      for (const fn of deferred) {
        fn();
      }
      inst._zod.deferred = void 0;
    }
    const pp = globalThis.__zod_globalConfig?.postProcessor;
    if (pp)
      pp(inst);
    return inst;
  }
  Object.defineProperty(_, "init", { value: init });
  Object.defineProperty(_, Symbol.hasInstance, {
    value: (inst) => {
      if (params?.Parent && inst instanceof params.Parent)
        return true;
      return inst?._zod?.traits?.has(name);
    }
  });
  Object.defineProperty(_, "name", { value: name });
  return _;
}
var $ZodAsyncError = class extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
};
var $ZodEncodeError = class extends Error {
  constructor(name) {
    super(`Encountered unidirectional transform during encode: ${name}`);
    this.name = "ZodEncodeError";
  }
};
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
  if (newConfig)
    Object.assign(globalConfig, newConfig);
  return globalConfig;
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/errors.js
function _getMessage() {
  const internals = this._zod;
  internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
  return internals.message;
}
function _setMessage(value) {
  this._zod.message = value;
}
var _messageDesc = {
  get: _getMessage,
  set: _setMessage,
  enumerable: true,
  configurable: true
};
var _issuesDesc = { value: void 0, enumerable: false };
var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
var initializer = (inst, def) => {
  inst.name = "$ZodError";
  _issuesDesc.value = def;
  Object.defineProperty(inst, "issues", _issuesDesc);
  _issuesDesc.value = void 0;
  Object.defineProperty(inst, "message", _messageDesc);
  const proto = Object.getPrototypeOf(inst);
  if (!_installedToString.has(proto)) {
    _installedToString.add(proto);
    Object.defineProperty(proto, "toString", {
      configurable: true,
      enumerable: false,
      get() {
        const value = () => this.message;
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
        return value;
      },
      set(value) {
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
      }
    });
  }
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, void 0, {
  Parent: Error
});
function node(obj, key, make) {
  if (!Object.prototype.hasOwnProperty.call(obj, key)) {
    if (key === "__proto__") {
      Object.defineProperty(obj, key, { value: make(), writable: true, enumerable: true, configurable: true });
    } else {
      obj[key] = make();
    }
  }
  return obj[key];
}
function flattenError(error2, mapper = (issue2) => issue2.message) {
  const fieldErrors = {};
  const formErrors = [];
  for (const sub of error2.issues) {
    if (sub.path.length > 0) {
      node(fieldErrors, sub.path[0], () => []).push(mapper(sub));
    } else {
      formErrors.push(mapper(sub));
    }
  }
  return { formErrors, fieldErrors };
}
function formatError(error2, mapper = (issue2) => issue2.message) {
  const fieldErrors = { _errors: [] };
  const processError = (error3, path = []) => {
    for (const issue2 of error3.issues) {
      if (issue2.code === "invalid_union" && issue2.errors.length) {
        issue2.errors.map((issues) => processError({ issues }, [...path, ...issue2.path]));
      } else if (issue2.code === "invalid_key") {
        processError({ issues: issue2.issues }, [...path, ...issue2.path]);
      } else if (issue2.code === "invalid_element") {
        processError({ issues: issue2.issues }, [...path, ...issue2.path]);
      } else {
        const fullpath = [...path, ...issue2.path];
        if (fullpath.length === 0) {
          fieldErrors._errors.push(mapper(issue2));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < fullpath.length) {
            const el = fullpath[i];
            const terminal = i === fullpath.length - 1;
            if (el === "_errors") {
              if (terminal)
                curr._errors.push(mapper(issue2));
              i++;
              continue;
            }
            if (!Object.prototype.hasOwnProperty.call(curr, el)) {
              Object.defineProperty(curr, el, {
                value: { _errors: [] },
                enumerable: true,
                writable: true,
                configurable: true
              });
            }
            const node2 = curr[el];
            if (terminal) {
              node2._errors.push(mapper(issue2));
            }
            curr = node2;
            i++;
          }
        }
      }
    }
  };
  processError(error2);
  return fieldErrors;
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/parse.js
function finalizeParams(callee, params) {
  return { callee: params?.callee ?? callee, Err: params?.Err };
}
var _parse = (_Err) => {
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
    const result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise) {
      throw new $ZodAsyncError();
    }
    if (result.issues.length) {
      const e = new (_params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, _params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var _parseAsync = (_Err) => {
  const fn = async (schema, value, _ctx, params) => {
    const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
    let result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise)
      result = await result;
    if (result.issues.length) {
      const e = new (params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var _safeParse = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise) {
    throw new $ZodAsyncError();
  }
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
function failure(Err, issues, ctx) {
  let error2;
  return {
    success: false,
    get error() {
      if (!error2) {
        error2 = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
        issues = void 0;
        ctx = void 0;
      }
      return error2;
    },
    set error(e) {
      error2 = e;
      issues = void 0;
      ctx = void 0;
    }
  };
}
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var COMPILE_INVALID = /* @__PURE__ */ Symbol.for("zod.compile.invalid");
var COMPILE_FALLBACK = /* @__PURE__ */ Symbol.for("zod.compile.fallback");
var validate = ((schema, value, _ctx) => {
  const validator = schema._zod.bag.validator;
  if (validator !== void 0) {
    if (validator(value) !== COMPILE_INVALID)
      return true;
    if (validator.definite === true && _ctx === void 0)
      return false;
  }
  return validateFallback(schema, value, _ctx);
});
function validateFallback(schema, value, _ctx) {
  const ctx = _ctx ? { ..._ctx, async: false, abortEarly: true } : { async: false, abortEarly: true };
  const fallbackRun = schema._zod.bag.fallbackRun;
  let result;
  if (fallbackRun) {
    ctx[COMPILE_FALLBACK] = true;
    result = fallbackRun({ value, issues: [] }, ctx);
  } else {
    result = schema._zod.run({ value, issues: [] }, ctx);
  }
  if (result instanceof Promise) {
    throw new $ZodAsyncError();
  }
  return result.issues.length === 0;
}
var validateAsync = async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true, abortEarly: true } : { async: true, abortEarly: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length === 0;
};
var _encode = (_Err) => {
  const parse2 = _parse(_Err);
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return parse2(schema, value, ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _decode = (_Err) => {
  const parse2 = _parse(_Err);
  const fn = (schema, value, _ctx, _params) => {
    return parse2(schema, value, _ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _encodeAsync = (_Err) => {
  const parseAsync2 = _parseAsync(_Err);
  const fn = async (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
    return await parseAsync2(schema, value, ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _decodeAsync = (_Err) => {
  const parseAsync2 = _parseAsync(_Err);
  const fn = async (schema, value, _ctx, _params) => {
    return await parseAsync2(schema, value, _ctx, finalizeParams(fn, _params));
  };
  return fn;
};
var _safeEncode = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParse(_Err)(schema, value, ctx);
};
var _safeDecode = (_Err) => (schema, value, _ctx) => {
  return _safeParse(_Err)(schema, value, _ctx);
};
var _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, direction: "backward" } : { direction: "backward" };
  return _safeParseAsync(_Err)(schema, value, ctx);
};
var _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
  return _safeParseAsync(_Err)(schema, value, _ctx);
};

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/regexes.js
var cuid = /^[cC][0-9a-z]{6,}$/;
var cuid2 = /^[0-9a-z]+$/;
var ulid = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/;
var xid = /^[0-9a-vA-V]{20}$/;
var ksuid = /^[A-Za-z0-9]{27}$/;
var nanoid = /^[a-zA-Z0-9_-]{21}$/;
function nanoidOfLength(length) {
  return new RegExp(`^[a-zA-Z0-9_-]{${length}}$`);
}
var duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
var uuid = (version2) => {
  if (!version2)
    return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
  return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version2}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
};
var email = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
var _emoji = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
function emoji() {
  return new RegExp(_emoji, "u");
}
var ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
var cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
var cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
var base64url = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/;
var httpProtocol = /^https?$/;
var e164 = /^\+[1-9]\d{6,14}$/;
var dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
function anchor(source) {
  return new RegExp(`^${source}$`);
}
var date = /* @__PURE__ */ anchor(dateSource);
function timeSource(args) {
  const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
  const regex = typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : args.seconds ? `${hhmm}:[0-5]\\d(?:\\.\\d+)?` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
  return regex;
}
function time(args) {
  return new RegExp(`^${timeSource(args)}$`);
}
function datetime(args) {
  const opts = ["Z"];
  if (args.offset)
    opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
  const qualified = `${timeSource({ precision: args.precision, seconds: true })}(?:${opts.join("|")})`;
  const timeRegex = args.local ? `${qualified}|${timeSource({ precision: args.precision })}` : qualified;
  return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
}
var anyString = /^[\s\S]{0,}$/;
var bigint = /^-?\d+n?$/;
var number = /^-?\d+(?:\.\d+)?$/;
var boolean = /^(?:true|false)$/i;
var lowercase = /^[^A-Z]*$/;
var uppercase = /^[^a-z]*$/;

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/checks.js
var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
  var _a3;
  inst._zod ?? (inst._zod = {});
  inst._zod.def = def;
  (_a3 = inst._zod).onattach ?? (_a3.onattach = []);
});
var _whenHasLength = (payload) => {
  const val = payload.value;
  return !nullish(val) && val.length !== void 0;
};
var numericOriginMap = {
  number: "number",
  bigint: "bigint",
  object: "date"
};
var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_big",
      maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_small",
      minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMultipleOf = /* @__PURE__ */ $constructor("$ZodCheckMultipleOf", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    if (typeof payload.value !== typeof def.value)
      throw new Error("Cannot mix number and bigint in multiple_of check.");
    const isMultiple = typeof payload.value === "bigint" ? (
      // `value % 0n` throws, and nothing is a multiple of zero — the number branch already fails this way via NaN
      def.value !== BigInt(0) && payload.value % def.value === BigInt(0)
    ) : floatSafeRemainder(payload.value, def.value) === 0;
    if (isMultiple)
      return;
    payload.issues.push({
      origin: typeof payload.value,
      code: "not_multiple_of",
      divisor: def.value,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  def.format = def.format || "float64";
  const isInt = def.format?.includes("int");
  const origin = isInt ? "int" : "number";
  const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
  inst._zod.check = (payload) => {
    const input = payload.value;
    if (isInt) {
      if (!Number.isInteger(input)) {
        payload.issues.push({
          expected: origin,
          format: def.format,
          code: "invalid_type",
          continue: false,
          input,
          inst
        });
        return;
      }
      if (!Number.isSafeInteger(input)) {
        if (input > 0) {
          payload.issues.push({
            input,
            code: "too_big",
            maximum: Number.MAX_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        } else {
          payload.issues.push({
            input,
            code: "too_small",
            minimum: Number.MIN_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        }
        return;
      }
    }
    if (input < minimum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input > maximum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units > def.maximum ? codePointLength(input) : units;
    if (length <= def.maximum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units;
    if (length >= def.minimum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLengthEquals = /* @__PURE__ */ $constructor("$ZodCheckLengthEquals", (inst, def) => {
  var _a3;
  $ZodCheck.init(inst, def);
  (_a3 = inst._zod.def).when ?? (_a3.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units >= def.length && units <= def.length * 2 ? codePointLength(input) : units;
    if (length === def.length)
      return;
    const origin = getLengthableOrigin(input);
    const tooBig = length > def.length;
    payload.issues.push({
      origin,
      ...tooBig ? { code: "too_big", maximum: def.length } : { code: "too_small", minimum: def.length },
      inclusive: true,
      exact: true,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
  var _a3, _b;
  $ZodCheck.init(inst, def);
  if (def.pattern)
    (_a3 = inst._zod).check ?? (_a3.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: def.format,
        input: payload.value,
        ...def.pattern ? { pattern: def.pattern.toString() } : {},
        inst,
        continue: !def.abort
      });
    });
  else
    (_b = inst._zod).check ?? (_b.check = () => {
    });
});
var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    def.pattern.lastIndex = 0;
    if (def.pattern.test(payload.value))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "regex",
      input: payload.value,
      pattern: def.pattern.toString(),
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckLowerCase = /* @__PURE__ */ $constructor("$ZodCheckLowerCase", (inst, def) => {
  def.pattern ?? (def.pattern = lowercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckUpperCase = /* @__PURE__ */ $constructor("$ZodCheckUpperCase", (inst, def) => {
  def.pattern ?? (def.pattern = uppercase);
  $ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckIncludes = /* @__PURE__ */ $constructor("$ZodCheckIncludes", (inst, def) => {
  $ZodCheck.init(inst, def);
  const escapedRegex = escapeRegex(def.includes);
  const pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position},}${escapedRegex}` : escapedRegex);
  def.pattern = pattern;
  inst._zod.check = (payload) => {
    if (payload.value.includes(def.includes, def.position))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "includes",
      includes: def.includes,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStartsWith = /* @__PURE__ */ $constructor("$ZodCheckStartsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.check = (payload) => {
    if (payload.value.startsWith(def.prefix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "starts_with",
      prefix: def.prefix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckEndsWith = /* @__PURE__ */ $constructor("$ZodCheckEndsWith", (inst, def) => {
  $ZodCheck.init(inst, def);
  const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
  def.pattern ?? (def.pattern = pattern);
  inst._zod.check = (payload) => {
    if (payload.value.endsWith(def.suffix))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "ends_with",
      suffix: def.suffix,
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckOverwrite = /* @__PURE__ */ $constructor("$ZodCheckOverwrite", (inst, def) => {
  $ZodCheck.init(inst, def);
  inst._zod.check = (payload) => {
    payload.value = def.tx(payload.value);
  };
});

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/doc.js
var Doc = class {
  constructor(args = [], closed = {}) {
    this.content = [];
    this.indent = 0;
    this.args = args;
    this.closed = closed;
  }
  // the compiler catches a child's throw and keeps writing into this doc, so the indent has to unwind with it
  indented(fn) {
    this.indent += 1;
    try {
      fn(this);
    } finally {
      this.indent -= 1;
    }
  }
  write(arg) {
    if (typeof arg === "function") {
      arg(this, { execution: "sync" });
      arg(this, { execution: "async" });
      return;
    }
    const content = arg;
    const lines = content.split("\n").filter((x) => x);
    const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
    const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
    for (const line2 of dedented) {
      this.content.push(line2);
    }
  }
  compile() {
    const F = Function;
    const content = this?.content ?? [``];
    const factory = new F(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {
${content.join("\n")}
};`);
    return factory(...Object.values(this.closed));
  }
};

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/versions.js
var version = {
  major: 4,
  minor: 6,
  patch: 7
};

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/schemas.js
var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
  var _a3;
  inst ?? (inst = {});
  inst._zod.def = def;
  inst._zod.bag = inst._zod.bag || {};
  inst._zod.version = version;
  const defChecks = inst._zod.def.checks;
  const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
  for (const ch of checks) {
    for (const fn of ch._zod.onattach) {
      fn(inst);
    }
  }
  if (checks.length === 0) {
    (_a3 = inst._zod).deferred ?? (_a3.deferred = []);
    inst._zod.deferred?.push(() => {
      inst._zod.run = inst._zod.parse;
    });
  } else {
    const runChecks = (payload, checks2, ctx) => {
      if (payload.memo)
        return payload;
      let isAborted = aborted(payload);
      let asyncResult;
      for (const ch of checks2) {
        if (ch._zod.def.when) {
          if (explicitlyAborted(payload))
            continue;
          const shouldRun = ch._zod.def.when(payload);
          if (!shouldRun)
            continue;
        } else if (isAborted) {
          continue;
        }
        const currLen = payload.issues.length;
        const _ = ch._zod.check(payload);
        if (_ instanceof Promise && ctx?.async === false) {
          throw new $ZodAsyncError();
        }
        if (asyncResult || _ instanceof Promise) {
          asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
            await _;
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              return;
            attachSchema(payload.issues, currLen, inst);
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          });
        } else {
          const nextLen = payload.issues.length;
          if (nextLen === currLen)
            continue;
          attachSchema(payload.issues, currLen, inst);
          if (!isAborted)
            isAborted = aborted(payload, currLen);
        }
      }
      if (asyncResult) {
        return asyncResult.then(() => {
          return payload;
        });
      }
      return payload;
    };
    const handleCanaryResult = (canary, payload, ctx) => {
      if (aborted(canary)) {
        canary.aborted = true;
        return canary;
      }
      const checkResult = runChecks(payload, checks, ctx);
      if (checkResult instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return checkResult.then((checkResult2) => inst._zod.parse(checkResult2, ctx));
      }
      return inst._zod.parse(checkResult, ctx);
    };
    inst._zod.run = (payload, ctx) => {
      if (ctx.skipChecks) {
        return inst._zod.parse(payload, ctx);
      }
      if (ctx.direction === "backward") {
        const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
        if (canary instanceof Promise) {
          return canary.then((canary2) => {
            return handleCanaryResult(canary2, payload, ctx);
          });
        }
        return handleCanaryResult(canary, payload, ctx);
      }
      const result = inst._zod.parse(payload, ctx);
      if (result instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return result.then((result2) => runChecks(result2, checks, ctx));
      }
      return runChecks(result, checks, ctx);
    };
  }
}, {
  // Wrappers extend this by installing a richer factory over it; reading it eagerly would defeat the laziness.
  get "~standard"() {
    return hide(this, "~standard", standardProps(this));
  },
  set "~standard"(value) {
    own(this, "~standard", value);
  }
});
var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync2(inst, value) {
  const ctx = { async: true };
  return toStandardResult(await inst._zod.run({ value, issues: [] }, ctx), ctx);
}
function standardProps(inst) {
  return {
    validate: (value) => {
      const ctx = { async: false };
      try {
        const r = inst._zod.run({ value, issues: [] }, ctx);
        if (!(r instanceof Promise))
          return toStandardResult(r, ctx);
      } catch (_) {
      }
      return validateAsync2(inst, value);
    },
    vendor: "zod",
    version: 1
  };
}
var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = def.pattern ?? anyString;
  inst._zod.parse = (payload, _) => {
    if (def.coerce)
      try {
        payload.value = String(payload.value);
      } catch (_2) {
      }
    if (typeof payload.value === "string")
      return payload;
    payload.issues.push({
      expected: "string",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodStringFormat = /* @__PURE__ */ $constructor("$ZodStringFormat", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  $ZodString.init(inst, def);
});
var $ZodGUID = /* @__PURE__ */ $constructor("$ZodGUID", (inst, def) => {
  def.pattern ?? (def.pattern = guid);
  $ZodStringFormat.init(inst, def);
});
var $ZodUUID = /* @__PURE__ */ $constructor("$ZodUUID", (inst, def) => {
  if (def.version) {
    const versionMap = {
      v1: 1,
      v2: 2,
      v3: 3,
      v4: 4,
      v5: 5,
      v6: 6,
      v7: 7,
      v8: 8
    };
    const v = versionMap[def.version];
    if (v === void 0)
      throw new Error(`Invalid UUID version: "${def.version}"`);
    def.pattern ?? (def.pattern = uuid(v));
  } else
    def.pattern ?? (def.pattern = uuid());
  $ZodStringFormat.init(inst, def);
});
var $ZodEmail = /* @__PURE__ */ $constructor("$ZodEmail", (inst, def) => {
  def.pattern ?? (def.pattern = email);
  $ZodStringFormat.init(inst, def);
});
var URL_BAD_FORMAT = 1;
var URL_UNPARSEABLE = 2;
function canParseURL(input) {
  try {
    if (typeof URL !== "undefined" && typeof URL.canParse === "function")
      return URL.canParse(input);
    new URL(input);
    return true;
  } catch {
    return false;
  }
}
function validateURL(trimmed, def) {
  if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) {
    return canParseURL(trimmed) || URL_UNPARSEABLE;
  }
  return parseURLObject(trimmed, def);
}
function parseURLObject(trimmed, def) {
  if (!def.normalize && def.protocol?.source === httpProtocol.source && !/^https?:\/\//i.test(trimmed)) {
    return URL_BAD_FORMAT;
  }
  try {
    if (typeof URL !== "undefined") {
      const URLStatic = URL;
      if (typeof URLStatic.parse === "function")
        return URLStatic.parse(trimmed) ?? URL_UNPARSEABLE;
    }
    return new URL(trimmed);
  } catch {
    return URL_UNPARSEABLE;
  }
}
var asciiTabOrNewline = /[\t\n\r]/g;
function stripTabAndNewline(value) {
  return value.replace(asciiTabOrNewline, "");
}
function urlHostnameOk(url, hostname) {
  hostname.lastIndex = 0;
  return hostname.test(url.hostname);
}
function urlProtocolOk(url, protocol) {
  protocol.lastIndex = 0;
  return protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol);
}
var $ZodURL = /* @__PURE__ */ $constructor("$ZodURL", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    try {
      const trimmed = payload.value.trim();
      const url = validateURL(trimmed, def);
      if (url === URL_BAD_FORMAT) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid URL format",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url === URL_UNPARSEABLE) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url === true) {
        payload.value = stripTabAndNewline(trimmed);
        return;
      }
      if (def.hostname && !urlHostnameOk(url, def.hostname)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid hostname",
          pattern: def.hostname.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      if (def.protocol && !urlProtocolOk(url, def.protocol)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid protocol",
          pattern: def.protocol.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      payload.value = def.normalize ? url.href : stripTabAndNewline(trimmed);
      return;
    } catch (_) {
      payload.issues.push({
        code: "invalid_format",
        format: "url",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodEmoji = /* @__PURE__ */ $constructor("$ZodEmoji", (inst, def) => {
  def.pattern ?? (def.pattern = emoji());
  $ZodStringFormat.init(inst, def);
});
var $ZodNanoID = /* @__PURE__ */ $constructor("$ZodNanoID", (inst, def) => {
  if (def.length !== void 0 && (!Number.isInteger(def.length) || def.length < 1))
    throw new Error(`Invalid nanoid length: ${def.length}`);
  def.pattern ?? (def.pattern = def.length === void 0 ? nanoid : nanoidOfLength(def.length));
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID = /* @__PURE__ */ $constructor("$ZodCUID", (inst, def) => {
  def.pattern ?? (def.pattern = cuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodCUID2 = /* @__PURE__ */ $constructor("$ZodCUID2", (inst, def) => {
  def.pattern ?? (def.pattern = cuid2);
  $ZodStringFormat.init(inst, def);
});
var $ZodULID = /* @__PURE__ */ $constructor("$ZodULID", (inst, def) => {
  def.pattern ?? (def.pattern = ulid);
  $ZodStringFormat.init(inst, def);
});
var $ZodXID = /* @__PURE__ */ $constructor("$ZodXID", (inst, def) => {
  def.pattern ?? (def.pattern = xid);
  $ZodStringFormat.init(inst, def);
});
var $ZodKSUID = /* @__PURE__ */ $constructor("$ZodKSUID", (inst, def) => {
  def.pattern ?? (def.pattern = ksuid);
  $ZodStringFormat.init(inst, def);
});
var $ZodISODateTime = /* @__PURE__ */ $constructor("$ZodISODateTime", (inst, def) => {
  def.pattern ?? (def.pattern = datetime(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODate = /* @__PURE__ */ $constructor("$ZodISODate", (inst, def) => {
  def.pattern ?? (def.pattern = date);
  $ZodStringFormat.init(inst, def);
});
var $ZodISOTime = /* @__PURE__ */ $constructor("$ZodISOTime", (inst, def) => {
  def.pattern ?? (def.pattern = time(def));
  $ZodStringFormat.init(inst, def);
});
var $ZodISODuration = /* @__PURE__ */ $constructor("$ZodISODuration", (inst, def) => {
  def.pattern ?? (def.pattern = duration);
  $ZodStringFormat.init(inst, def);
});
var $ZodIPv4 = /* @__PURE__ */ $constructor("$ZodIPv4", (inst, def) => {
  def.pattern ?? (def.pattern = ipv4);
  $ZodStringFormat.init(inst, def);
});
var ipv6Alphabet = /^[0-9a-fA-F:.]+$/;
function isValidIPv6(value) {
  if (!ipv6Alphabet.test(value))
    return false;
  return canParseURL(`http://[${value}]`);
}
var $ZodIPv6 = /* @__PURE__ */ $constructor("$ZodIPv6", (inst, def) => {
  def.pattern ?? (def.pattern = ipv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (!isValidIPv6(payload.value)) {
      payload.issues.push({
        code: "invalid_format",
        format: "ipv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCIDRv4 = /* @__PURE__ */ $constructor("$ZodCIDRv4", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv4);
  $ZodStringFormat.init(inst, def);
});
function isValidCIDRv6(value) {
  const parts = value.split("/");
  if (parts.length !== 2)
    return false;
  const [address, prefix] = parts;
  if (!prefix)
    return false;
  const prefixNum = Number(prefix);
  if (`${prefixNum}` !== prefix)
    return false;
  if (prefixNum < 0 || prefixNum > 128)
    return false;
  return isValidIPv6(address);
}
var $ZodCIDRv6 = /* @__PURE__ */ $constructor("$ZodCIDRv6", (inst, def) => {
  def.pattern ?? (def.pattern = cidrv6);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (!isValidCIDRv6(payload.value)) {
      payload.issues.push({
        code: "invalid_format",
        format: "cidrv6",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
function isValidBase64(data) {
  if (data === "")
    return true;
  if (/\s/.test(data))
    return false;
  if (data.length % 4 !== 0)
    return false;
  try {
    atob(data);
    return true;
  } catch {
    return false;
  }
}
var base64Charset = /^[0-9a-zA-Z+/]*={0,2}$/;
var $ZodBase64 = /* @__PURE__ */ $constructor("$ZodBase64", (inst, def) => {
  def.pattern ?? (def.pattern = base64Charset);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidBase64(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var base64urlCharset = /^[A-Za-z0-9_-]*$/;
function isValidBase64URL(data) {
  if (!base64urlCharset.test(data))
    return false;
  const base642 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
  const padded = base642.padEnd(Math.ceil(base642.length / 4) * 4, "=");
  return isValidBase64(padded);
}
var $ZodBase64URL = /* @__PURE__ */ $constructor("$ZodBase64URL", (inst, def) => {
  def.pattern ?? (def.pattern = base64urlCharset);
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidBase64URL(payload.value))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "base64url",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodE164 = /* @__PURE__ */ $constructor("$ZodE164", (inst, def) => {
  def.pattern ?? (def.pattern = e164);
  $ZodStringFormat.init(inst, def);
});
function isValidJWT(token, algorithm = null) {
  try {
    const tokensParts = token.split(".");
    if (tokensParts.length !== 3)
      return false;
    const [header] = tokensParts;
    if (!header)
      return false;
    const parsedHeader = JSON.parse(atob(header));
    if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT")
      return false;
    if (!parsedHeader.alg)
      return false;
    if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm))
      return false;
    return true;
  } catch {
    return false;
  }
}
var $ZodJWT = /* @__PURE__ */ $constructor("$ZodJWT", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    if (isValidJWT(payload.value, def.alg))
      return;
    payload.issues.push({
      code: "invalid_format",
      format: "jwt",
      input: payload.value,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = number;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Number(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) {
      return payload;
    }
    const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : void 0 : void 0;
    payload.issues.push({
      expected: "number",
      code: "invalid_type",
      input,
      inst,
      ...received ? { received } : {}
    });
    return payload;
  };
});
var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
  $ZodCheckNumberFormat.init(inst, def);
  $ZodNumber.init(inst, def);
});
var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = boolean;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Boolean(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "boolean")
      return payload;
    payload.issues.push({
      expected: "boolean",
      code: "invalid_type",
      input,
      inst
    });
    return payload;
  };
});
var $ZodBigInt = /* @__PURE__ */ $constructor("$ZodBigInt", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = bigint;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = BigInt(payload.value);
      } catch (_) {
      }
    if (typeof payload.value === "bigint")
      return payload;
    payload.issues.push({
      expected: "bigint",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodUnknown = /* @__PURE__ */ $constructor("$ZodUnknown", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload) => payload;
});
var $ZodNever = /* @__PURE__ */ $constructor("$ZodNever", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    payload.issues.push({
      expected: "never",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodDate = /* @__PURE__ */ $constructor("$ZodDate", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce) {
      try {
        payload.value = new Date(payload.value);
      } catch (_err) {
      }
    }
    const input = payload.value;
    const isDate = input instanceof Date;
    const isValidDate = isDate && !Number.isNaN(input.getTime());
    if (isValidDate)
      return payload;
    payload.issues.push({
      expected: "date",
      code: "invalid_type",
      input,
      ...isDate ? { received: "Invalid Date" } : {},
      inst
    });
    return payload;
  };
});
function capSize(inst, size) {
  const caps = sizeCaps(inst._zod.def.checks);
  if (!caps.length)
    return;
  const cap = Math.min(...caps.map((c) => c[0]));
  const parse2 = inst._zod.parse;
  inst._zod.parse = (payload, ctx) => {
    const n = size(payload.value);
    if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
      for (const [max, ch] of sizeCaps(inst._zod.def.checks)) {
        if (n > max && ch._zod.def.when(payload)) {
          const start = payload.issues.length;
          ch._zod.check(payload);
          payload.issues[start].continue = false;
          attachSchema(payload.issues, start, inst);
          return payload;
        }
      }
    }
    return parse2(payload, ctx);
  };
}
var arraySize = (input) => Array.isArray(input) ? input.length : -1;
function handleArrayResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
  $ZodType.init(inst, def);
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        expected: "array",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo2 ? memo2.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
    const proms = [];
    const abortEarly = ctx?.abortEarly;
    for (let i = 0; i < input.length; i++) {
      const item = input[i];
      const result = def.element._zod.run({
        value: item,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        proms.push(result.then((result2) => handleArrayResult(result2, payload, i)));
      } else {
        handleArrayResult(result, payload, i);
        if (abortEarly && result.issues.length !== 0 && aborted(result))
          break;
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
  capSize(inst, arraySize);
});
function handlePropertyResult(result, final, key, input, optin, optout) {
  const isPresent = key in input;
  const isOptionalOut = optout === "optional";
  if (!isPresent && isOptionalOut && optin === "optional") {
    return;
  }
  if (result.issues.length) {
    if (optin !== void 0 && isOptionalOut && !isPresent) {
      return;
    }
    final.issues.push(...prefixIssues(key, result.issues));
  }
  if (!isPresent && optin === void 0) {
    if (!result.issues.length) {
      final.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: void 0,
        path: [key]
      });
    }
    return;
  }
  if (result.value === void 0) {
    if (isPresent || optin === "defaulted" && !isOptionalOut) {
      final.value[key] = void 0;
    }
  } else {
    final.value[key] = result.value;
  }
}
var NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
  const keys = Object.keys(def.shape);
  const ownSymbols = Object.getOwnPropertySymbols(def.shape);
  const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
  const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
  for (const k of allKeys) {
    if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
      throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
    }
  }
  const okeys = optionalKeys(def.shape);
  return {
    ...def,
    allKeys,
    symbolKeys,
    // string-only: handleCatchall matches it against `for...in`, which never yields a symbol
    keySet: new Set(keys),
    numKeys: keys.length,
    optionalKeys: new Set(okeys)
  };
}
function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
  const unrecognized = [];
  const keySet = def.keySet;
  const _catchall = def.catchall._zod;
  const t = _catchall.def.type;
  const optin = _catchall.optin;
  const optout = _catchall.optout;
  let seen = 0;
  for (const key in input) {
    if (abortEarly && payload.issues.length !== seen) {
      if (aborted(payload, seen))
        break;
      seen = payload.issues.length;
    }
    if (keySet.has(key))
      continue;
    if (key === "__proto__") {
      if (t === "never")
        unrecognized.push(key);
      continue;
    }
    if (t === "never") {
      unrecognized.push(key);
      continue;
    }
    const r = _catchall.run({ value: input[key], issues: [] }, ctx);
    if (r instanceof Promise) {
      proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
    } else {
      handlePropertyResult(r, payload, key, input, optin, optout);
    }
  }
  if (unrecognized.length) {
    payload.issues.push({
      code: "unrecognized_keys",
      keys: unrecognized,
      input,
      inst,
      // Describes the shape of the input, not the validity of the parsed value, so it never aborts. The parse still fails; the schema's own checks just get to run first, and an enclosing intersection can reconcile the key against a sibling operand.
      continue: true
    });
  }
  if (!proms.length)
    return payload;
  return Promise.all(proms).then(() => {
    return payload;
  });
}
var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
  $ZodType.init(inst, def);
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  const sh = desc?.get ? desc.get.raw : def.shape ?? {};
  if (sh) {
    const get = () => {
      const newSh = { ...sh };
      Object.defineProperty(def, "shape", { value: newSh });
      get.raw = newSh;
      return newSh;
    };
    get.raw = sh;
    Object.defineProperty(def, "shape", { get });
  }
  const _normalized = cached(() => normalizeDef(def));
  defineLazyInternal(inst, "propValues", (zod) => {
    const shape = zod.def.shape;
    const propValues = {};
    for (const key in shape) {
      const field = shape[key]._zod;
      if (field.values) {
        if (!Object.prototype.hasOwnProperty.call(propValues, key)) {
          assignProp(propValues, key, /* @__PURE__ */ new Set());
        }
        for (const v of field.values)
          propValues[key].add(v);
        if (field.optin !== void 0)
          propValues[key].add(void 0);
      }
    }
    return propValues;
  });
  const isObject2 = isObject;
  const catchall = def.catchall;
  let value;
  const memo2 = globalConfig.memoizer;
  memo2?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo2 ? memo2.alloc(inst, payload, {}, ctx) : {};
    const proms = [];
    const shape = value.shape;
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const key of value.allKeys) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      if (key === "__proto__")
        continue;
      const el = shape[key];
      const optin = el._zod.optin;
      const optout = el._zod.optout;
      const r = el._zod.run({ value: input[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
      } else {
        handlePropertyResult(r, payload, key, input, optin, optout);
      }
    }
    if (!catchall) {
      return proms.length ? Promise.all(proms).then(() => payload) : payload;
    }
    return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
  };
});
var $ZodObjectJIT = /* @__PURE__ */ $constructor("$ZodObjectJIT", (inst, def) => {
  $ZodObject.init(inst, def);
  const superParse = inst._zod.parse;
  const _normalized = cached(() => normalizeDef(def));
  const memo2 = globalConfig.memoizer;
  const generateFastpass = (shape) => {
    const normalized = _normalized.value;
    const syms = normalized.symbolKeys;
    const doc = new Doc(["payload", "ctx"], { shape, inst, memo: memo2, syms });
    const parseStr = (k) => `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
    const prefixStr = (id, k) => `
          let ${id}_ab = false;
          for (let i = 0; i < ${id}.issues.length; i++) {
            const iss = ${id}.issues[i];
            iss.path = iss.path ? [${k}, ...iss.path] : [${k}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${id}_ab = true;
          }
          if (${id}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
    doc.write(`const input = payload.value;`);
    const ids = /* @__PURE__ */ Object.create(null);
    let counter = 0;
    for (const key of normalized.allKeys) {
      ids[key] = `key_${counter++}`;
    }
    doc.write(memo2 ? `const newResult = memo.alloc(inst, payload, {}, ctx);` : `const newResult = {};`);
    for (const key of normalized.allKeys) {
      if (key === "__proto__")
        continue;
      const id = ids[key];
      const k = typeof key === "symbol" ? `syms[${syms.indexOf(key)}]` : esc(key);
      const isPresent = `${k} in input`;
      const schema = shape[key];
      const optin = schema?._zod?.optin;
      const isOptionalIn = optin !== void 0;
      const isOptionalOut = schema?._zod?.optout === "optional";
      doc.write(`const ${id} = ${parseStr(k)};`);
      if (isOptionalIn && isOptionalOut) {
        const assign = optin === "optional" ? `${id}_present` : `${id}.value !== undefined || ${id}_present`;
        doc.write(`
        const ${id}_present = ${isPresent};
        if (!${id}.issues.length || ${id}_present) {
          if (${id}.issues.length) {${prefixStr(id, k)}
          }

          if (${assign}) {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
      } else if (!isOptionalIn) {
        doc.write(`
        const ${id}_present = ${isPresent};
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${id}_present) {
          newResult[${k}] = ${id}.value;
        }

      `);
      } else {
        doc.write(`
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
      `);
        if (optin === "defaulted") {
          doc.write(`newResult[${k}] = ${id}.value;`);
        } else {
          doc.write(`
        if (${id}.value !== undefined || ${isPresent}) {
          newResult[${k}] = ${id}.value;
        }
      `);
        }
      }
    }
    doc.write(`payload.value = newResult;`);
    doc.write(`return payload;`);
    return doc.compile();
  };
  let fastpass;
  const isObject2 = isObject;
  const jit = !globalConfig.jitless;
  const allowsEval2 = allowsEval;
  const fastEnabled = jit && allowsEval2.value;
  const catchall = def.catchall;
  let value;
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
      if (!fastpass)
        fastpass = generateFastpass(def.shape);
      payload = fastpass(payload, ctx);
      if (!catchall)
        return payload;
      return handleCatchall([], input, payload, ctx, value, inst, ctx?.abortEarly === true);
    }
    return superParse(payload, ctx);
  };
});
function handleUnionResults(results, final, inst, ctx) {
  for (const result of results) {
    if (result.issues.length === 0) {
      final.value = result.value;
      return final;
    }
  }
  const nonaborted = results.filter((r) => !aborted(r));
  if (nonaborted.length === 1) {
    final.value = nonaborted[0].value;
    return nonaborted[0];
  }
  final.issues.push({
    code: "invalid_union",
    input: final.value,
    inst,
    errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  });
  return final;
}
var $ZodUnion = /* @__PURE__ */ $constructor("$ZodUnion", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== void 0) ? "optional" : void 0);
  defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
  defineLazyInternal(inst, "values", (zod) => {
    if (zod.def.options.every((o) => o._zod.values)) {
      return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
    }
    return void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    if (zod.def.options.every((o) => o._zod.pattern)) {
      const patterns = zod.def.options.map((o) => o._zod.pattern);
      return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
    }
    return void 0;
  });
  const first = def.options.length === 1 ? def.options[0]._zod.run : null;
  inst._zod.parse = (payload, ctx) => {
    if (first) {
      return first(payload, ctx);
    }
    let async = false;
    const results = [];
    for (const option of def.options) {
      const result = option._zod.run({
        value: payload.value,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        results.push(result);
        async = true;
      } else {
        if (result.issues.length === 0)
          return result;
        results.push(result);
      }
    }
    if (!async)
      return handleUnionResults(results, payload, inst, ctx);
    return Promise.all(results).then((results2) => {
      return handleUnionResults(results2, payload, inst, ctx);
    });
  };
});
var $ZodIntersection = /* @__PURE__ */ $constructor("$ZodIntersection", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    const left = def.left._zod.run({ value: input, issues: [] }, ctx);
    const right = def.right._zod.run({ value: input, issues: [] }, ctx);
    const async = left instanceof Promise || right instanceof Promise;
    if (async) {
      return Promise.all([left, right]).then(([left2, right2]) => {
        return handleIntersectionResults(payload, left2, right2);
      });
    }
    return handleIntersectionResults(payload, left, right);
  };
});
function mergeValues(a, b) {
  if (a === b) {
    return { valid: true, data: a };
  }
  if (a instanceof Date && b instanceof Date && +a === +b) {
    return { valid: true, data: a };
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const bKeys = Object.keys(b);
    const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    if (Object.prototype.hasOwnProperty.call(newObj, "__proto__"))
      delete newObj.__proto__;
    for (const key of sharedKeys) {
      if (key === "__proto__")
        continue;
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
        };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return { valid: false, mergeErrorPath: [] };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return {
          valid: false,
          mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
        };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  }
  return { valid: false, mergeErrorPath: [] };
}
function handleIntersectionResults(result, left, right) {
  const unrecKeys = /* @__PURE__ */ new Map();
  let unrecIssue;
  const keyIssues = /* @__PURE__ */ new Map();
  const collect = (iss, side) => {
    let keys;
    if (iss.code === "unrecognized_keys" && !iss.path?.length) {
      unrecIssue ?? (unrecIssue = iss);
      keys = iss.keys;
    } else if (iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1) {
      const k = String(iss.path[0]);
      if (!keyIssues.has(k))
        keyIssues.set(k, iss);
      keys = [k];
    } else {
      return false;
    }
    for (const k of keys) {
      if (!unrecKeys.has(k))
        unrecKeys.set(k, {});
      unrecKeys.get(k)[side] = true;
    }
    return true;
  };
  for (const iss of left.issues) {
    if (!collect(iss, "l"))
      result.issues.push(iss);
  }
  for (const iss of right.issues) {
    if (!collect(iss, "r"))
      result.issues.push(iss);
  }
  const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
  if (bothKeys.length) {
    const aggregated = unrecIssue ? bothKeys.filter((k) => unrecIssue.keys.includes(k)) : [];
    if (aggregated.length)
      result.issues.push({ ...unrecIssue, keys: aggregated });
    for (const k of bothKeys) {
      if (!aggregated.includes(k) && keyIssues.has(k))
        result.issues.push(keyIssues.get(k));
    }
  }
  const merged = mergeValues(left.value, right.value);
  if (!merged.valid) {
    if (aborted(result))
      return result;
    throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
  }
  result.value = merged.data;
  return result;
}
var $ZodEnum = /* @__PURE__ */ $constructor("$ZodEnum", (inst, def) => {
  $ZodType.init(inst, def);
  const values = getEnumValues(def.entries);
  const valuesSet = new Set(values);
  inst._zod.values = valuesSet;
  defineLazyInternal(inst, "pattern", (zod) => {
    const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
    return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (valuesSet.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodTransform = /* @__PURE__ */ $constructor("$ZodTransform", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  globalConfig.memoizer?.guard(inst);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    const _out = def.transform(payload.value, payload);
    if (ctx.async) {
      const output = _out instanceof Promise ? _out : Promise.resolve(_out);
      return output.then((output2) => {
        payload.value = output2;
        return payload;
      });
    }
    if (_out instanceof Promise) {
      throw new $ZodAsyncError();
    }
    payload.value = _out;
    return payload;
  };
});
function handleOptionalResult(payload, result) {
  payload.value = result.issues.length ? void 0 : result.value;
  return payload;
}
var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  inst._zod.optout = "optional";
  defineLazyInternal(inst, "values", (zod) => {
    const values = zod.def.innerType._zod.values;
    return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === void 0) {
      if (def.innerType._zod.optin !== "defaulted")
        return payload;
      const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
      if (result instanceof Promise)
        return result.then((result2) => handleOptionalResult(payload, result2));
      return handleOptionalResult(payload, result);
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodExactOptional = /* @__PURE__ */ $constructor("$ZodExactOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  defineLazyInternal(inst, "pattern", (zod) => zod.def.innerType._zod.pattern);
  inst._zod.parse = (payload, ctx) => {
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
  });
  defineLazyInternal(inst, "values", (zod) => {
    return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === null)
      return payload;
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodDefault = /* @__PURE__ */ $constructor("$ZodDefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === void 0) {
      payload.value = def.defaultValue;
      return payload;
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => handleDefaultResult(result2, def));
    }
    return handleDefaultResult(result, def);
  };
});
function handleDefaultResult(payload, def) {
  if (payload.value === void 0) {
    payload.value = def.defaultValue;
  }
  return payload;
}
var $ZodPrefault = /* @__PURE__ */ $constructor("$ZodPrefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === void 0) {
      payload.value = def.defaultValue;
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNonOptional = /* @__PURE__ */ $constructor("$ZodNonOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => {
    const v = zod.def.innerType._zod.values;
    return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => handleNonOptionalResult(result2, inst));
    }
    return handleNonOptionalResult(result, inst);
  };
});
function handleNonOptionalResult(payload, inst) {
  if (!payload.issues.length && payload.value === void 0) {
    payload.issues.push({
      code: "invalid_type",
      expected: "nonoptional",
      input: payload.value,
      inst
    });
  }
  return payload;
}
function handleCatchResult(payload, result, def, ctx) {
  if (!result.issues.length) {
    payload.value = result.value;
    if (result.memo)
      payload.memo = true;
    return payload;
  }
  payload.value = def.catchValue({
    ...result,
    value: payload.value,
    error: {
      issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config()))
    },
    input: payload.value
  });
  return payload;
}
var $ZodCatch = /* @__PURE__ */ $constructor("$ZodCatch", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => handleCatchResult(payload, result2, def, ctx));
    }
    return handleCatchResult(payload, result, def, ctx);
  };
});
var $ZodPipe = /* @__PURE__ */ $constructor("$ZodPipe", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      const right = def.out._zod.run(payload, ctx);
      if (right instanceof Promise) {
        return right.then((right2) => handlePipeResult(right2, def.in, ctx));
      }
      return handlePipeResult(right, def.in, ctx);
    }
    const left = def.in._zod.run(payload, ctx);
    if (left instanceof Promise) {
      return left.then((left2) => handlePipeResult(left2, def.out, ctx));
    }
    return handlePipeResult(left, def.out, ctx);
  };
});
function handlePipeResult(left, next, ctx) {
  if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
    left.aborted = true;
    return left;
  }
  return next._zod.run({ value: left.value, issues: left.issues }, ctx);
}
var $ZodReadonly = /* @__PURE__ */ $constructor("$ZodReadonly", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.innerType._zod.propValues);
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType?._zod?.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType?._zod?.optout);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then(handleReadonlyResult);
    }
    return handleReadonlyResult(result);
  };
});
function handleReadonlyResult(payload) {
  if (!payload.memo)
    payload.value = Object.freeze(payload.value);
  return payload;
}
var $ZodCustom = /* @__PURE__ */ $constructor("$ZodCustom", (inst, def) => {
  $ZodCheck.init(inst, def);
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _) => {
    return payload;
  };
  inst._zod.check = (payload) => {
    const input = payload.value;
    const r = def.fn(input);
    if (r instanceof Promise) {
      return r.then((r2) => handleRefineResult(r2, payload, input, inst));
    }
    handleRefineResult(r, payload, input, inst);
    return;
  };
});
function handleRefineResult(result, payload, input, inst) {
  if (!result) {
    const _iss = {
      code: "custom",
      input,
      inst,
      // incorporates params.error into issue reporting
      path: [...inst._zod.def.path ?? []],
      // incorporates params.error into issue reporting
      continue: !inst._zod.def.abort
      // params: inst._zod.def.params,
    };
    if (inst._zod.def.params)
      _iss.params = inst._zod.def.params;
    payload.issues.push(issue(_iss));
  }
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/memoizer.js
var $ZodCyclicError = class extends Error {
  constructor() {
    super(`Cannot parse a reference cycle that closes through a transform`);
    this.name = "ZodCyclicError";
  }
};
var STATE = "~memo";
var NO_ISSUES = [];
function isRef(value) {
  return value !== null && typeof value === "object";
}
function cloneIssues(issues) {
  return issues.map((iss) => iss.path ? { ...iss, path: iss.path.slice() } : { ...iss });
}
var recursive = /* @__PURE__ */ new WeakMap();
var NONE = 0;
var ASSUMED = 1;
var PROVEN = 2;
function isRecursive(inst, stack, resolve) {
  const cached2 = recursive.get(inst);
  if (cached2 !== void 0)
    return cached2 ? PROVEN : NONE;
  if (stack.has(inst))
    return PROVEN;
  stack.add(inst);
  let result = NONE;
  const check = (child) => {
    if (result !== PROVEN && child?._zod) {
      const answer = isRecursive(child, stack, resolve);
      if (answer > result)
        result = answer;
    }
  };
  const shape = (sh, spread) => {
    let answer = NONE;
    for (const key of Reflect.ownKeys(sh)) {
      const desc = Object.getOwnPropertyDescriptor(sh, key);
      if (spread && !desc.enumerable)
        continue;
      const child = desc.get ? ASSUMED : desc.value?._zod ? isRecursive(desc.value, stack, resolve) : NONE;
      if (child > answer)
        answer = child;
    }
    return answer;
  };
  const merge2 = (answer) => {
    if (answer > result)
      result = answer;
  };
  const def = inst._zod.def;
  const kind = def.type;
  switch (kind) {
    case "object": {
      const raw = rawShape(def);
      merge2(raw ? shape(raw, true) : ASSUMED);
      check(def.catchall);
      break;
    }
    case "array":
      check(def.element);
      break;
    case "tuple":
      for (const el of def.items)
        check(el);
      check(def.rest);
      break;
    case "record":
    case "map":
      check(def.keyType);
      check(def.valueType);
      break;
    case "set":
      check(def.valueType);
      break;
    case "union":
      for (const el of def.options)
        check(el);
      break;
    case "intersection":
      check(def.left);
      check(def.right);
      break;
    case "optional":
    case "nullable":
    case "default":
    case "prefault":
    case "catch":
    case "readonly":
    case "nonoptional":
    case "promise":
    case "success":
      check(def.innerType);
      break;
    case "pipe":
      check(def.in);
      check(def.out);
      break;
    case "function":
      check(def.input);
      check(def.output);
      break;
    // `$ZodLazy` caches its inner on the def, so a resolved edge is followed exactly
    case "lazy": {
      const inner = def._cachedInner ?? (resolve ? inst._zod.innerType : void 0);
      merge2(inner ? isRecursive(inner, stack, false) : ASSUMED);
      break;
    }
    // a leaf by choice: `parts` are regex fragments, not data positions
    case "template_literal":
    // leaves
    case "string":
    case "number":
    case "int":
    case "boolean":
    case "bigint":
    case "symbol":
    case "undefined":
    case "null":
    case "void":
    case "never":
    case "any":
    case "unknown":
    case "date":
    case "nan":
    case "enum":
    case "literal":
    case "file":
    case "transform":
    case "custom":
      break;
    default: {
      kind;
      for (const key in def) {
        const desc = Object.getOwnPropertyDescriptor(def, key);
        if (!desc || desc.get)
          continue;
        const value = desc.value;
        if (!value || typeof value !== "object")
          continue;
        if (value._zod)
          check(value);
        else if (Array.isArray(value))
          for (const el of value)
            check(el);
      }
    }
  }
  stack.delete(inst);
  return settle(inst, result);
}
function settle(inst, answer) {
  if (answer !== ASSUMED)
    recursive.set(inst, answer === PROVEN);
  return answer;
}
function bucketFor(state, inst) {
  let bucket = state.buckets.get(inst);
  if (!bucket) {
    bucket = /* @__PURE__ */ new WeakMap();
    state.buckets.set(inst, bucket);
  }
  return bucket;
}
var handoff;
var open = [];
var memo = {
  alloc(_inst, payload, empty) {
    const bucket = handoff;
    if (!bucket)
      return empty;
    handoff = void 0;
    const entry = { value: empty, issues: null };
    bucket.set(payload.value, entry);
    open.push(entry);
    return empty;
  },
  guard(inst) {
    var _a3;
    (_a3 = inst._zod).deferred ?? (_a3.deferred = []);
    inst._zod.deferred.push(() => {
      const base2 = inst._zod.parse;
      const wrapped = (payload, ctx) => {
        if (ctx.direction !== "backward" && isBackEdge(ctx, payload.value))
          throw new $ZodCyclicError();
        return base2(payload, ctx);
      };
      inst._zod.parse = wrapped;
      if (inst._zod.run === base2)
        inst._zod.run = wrapped;
    });
  },
  attach(inst) {
    var _a3;
    let isRecursiveInst;
    let rechecked = false;
    let lastCtx;
    let lastBucket;
    (_a3 = inst._zod).deferred ?? (_a3.deferred = []);
    inst._zod.deferred.push(() => {
      const base2 = inst._zod.parse;
      const wrapped = (payload, ctx) => {
        if (isRecursiveInst === void 0) {
          const walked = isRecursive(inst, /* @__PURE__ */ new Set(), false);
          if (walked === NONE) {
            inst._zod.parse = base2;
            if (inst._zod.run === wrapped)
              inst._zod.run = base2;
            return base2(payload, ctx);
          }
          if (walked === PROVEN || rechecked)
            isRecursiveInst = true;
          else
            rechecked = true;
        }
        const input = payload.value;
        if (!isRef(input))
          return base2(payload, ctx);
        let state = ctx[STATE];
        if (!state) {
          state = { buckets: /* @__PURE__ */ new WeakMap(), backEdges: void 0 };
          ctx[STATE] = state;
        }
        let bucket;
        if (lastCtx === ctx) {
          bucket = lastBucket;
        } else {
          bucket = bucketFor(state, inst);
          lastCtx = ctx;
          lastBucket = bucket;
        }
        const hit = bucket.get(input);
        if (hit) {
          payload.value = hit.value;
          if (hit.issues) {
            if (hit.issues.length)
              payload.issues.push(...cloneIssues(hit.issues));
          } else {
            payload.memo = true;
            state.backEdges ?? (state.backEdges = /* @__PURE__ */ new WeakSet());
            state.backEdges.add(hit.value);
          }
          return payload;
        }
        handoff = bucket;
        const depth = open.length;
        const result = base2(payload, ctx);
        handoff = void 0;
        const entry = open.length > depth ? open.pop() : void 0;
        if (result instanceof Promise) {
          return result.then((r) => {
            if (entry)
              entry.issues = r.issues.length ? cloneIssues(r.issues) : NO_ISSUES;
            return r;
          });
        }
        if (entry)
          entry.issues = result.issues.length ? cloneIssues(result.issues) : NO_ISSUES;
        return result;
      };
      inst._zod.parse = wrapped;
      if (inst._zod.run === base2)
        inst._zod.run = wrapped;
    });
  }
};
function memoizer() {
  return memo;
}
function isBackEdge(ctx, value) {
  const backEdges = ctx[STATE]?.backEdges;
  return backEdges !== void 0 && isRef(value) && backEdges.has(value);
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/locales/en.js
var error = () => {
  const Sizable = {
    string: { unit: "characters", verb: "to have" },
    file: { unit: "bytes", verb: "to have" },
    array: { unit: "items", verb: "to have" },
    set: { unit: "items", verb: "to have" },
    map: { unit: "entries", verb: "to have" }
  };
  function getSizing(origin) {
    return Sizable[origin] ?? null;
  }
  const FormatDictionary = {
    regex: "input",
    email: "email address",
    url: "URL",
    emoji: "emoji",
    uuid: "UUID",
    uuidv4: "UUIDv4",
    uuidv6: "UUIDv6",
    nanoid: "nanoid",
    guid: "GUID",
    cuid: "cuid",
    cuid2: "cuid2",
    ulid: "ULID",
    xid: "XID",
    ksuid: "KSUID",
    datetime: "ISO datetime",
    date: "ISO date",
    time: "ISO time",
    duration: "ISO duration",
    ipv4: "IPv4 address",
    ipv6: "IPv6 address",
    mac: "MAC address",
    cidrv4: "IPv4 range",
    cidrv6: "IPv6 range",
    base64: "base64-encoded string",
    base64url: "base64url-encoded string",
    json_string: "JSON string",
    e164: "E.164 number",
    currency_code: "currency code",
    credit_card: "credit card number",
    iban: "IBAN",
    jwt: "JWT",
    template_literal: "input"
  };
  const TypeDictionary = {
    // Compatibility: "nan" -> "NaN" for display
    nan: "NaN"
    // All other type names omitted - they fall back to raw values via ?? operator
  };
  function getTypeName(type, input) {
    if (type === "number" && typeof input === "number" && !Number.isFinite(input)) {
      return String(input);
    }
    return TypeDictionary[type] ?? type;
  }
  return (issue2) => {
    switch (issue2.code) {
      case "invalid_type": {
        const expected = getTypeName(issue2.expected);
        const receivedType = parsedType(issue2.input);
        const received = getTypeName(receivedType, issue2.input);
        return `Invalid input: expected ${expected}, received ${received}`;
      }
      case "invalid_value":
        if (issue2.values.length === 1)
          return `Invalid input: expected ${stringifyPrimitive(issue2.values[0])}`;
        return `Invalid option: expected one of ${joinValues(issue2.values, "|")}`;
      case "too_big": {
        const adj = issue2.exact ? "exactly " : issue2.inclusive ? "<=" : "<";
        const sizing = getSizing(issue2.origin);
        if (sizing)
          return `Too big: expected ${issue2.origin ?? "value"} to have ${adj}${issue2.maximum.toString()} ${sizing.unit ?? "elements"}`;
        return `Too big: expected ${issue2.origin ?? "value"} to be ${adj}${issue2.maximum.toString()}`;
      }
      case "too_small": {
        const adj = issue2.exact ? "exactly " : issue2.inclusive ? ">=" : ">";
        const sizing = getSizing(issue2.origin);
        if (sizing) {
          return `Too small: expected ${issue2.origin} to have ${adj}${issue2.minimum.toString()} ${sizing.unit}`;
        }
        return `Too small: expected ${issue2.origin} to be ${adj}${issue2.minimum.toString()}`;
      }
      case "invalid_format": {
        const _issue = issue2;
        if (_issue.format === "starts_with") {
          return `Invalid string: must start with "${_issue.prefix}"`;
        }
        if (_issue.format === "ends_with")
          return `Invalid string: must end with "${_issue.suffix}"`;
        if (_issue.format === "includes")
          return `Invalid string: must include "${_issue.includes}"`;
        if (_issue.format === "regex")
          return `Invalid string: must match pattern ${_issue.pattern}`;
        return `Invalid ${FormatDictionary[_issue.format] ?? issue2.format}`;
      }
      case "not_multiple_of":
        return `Invalid number: must be a multiple of ${issue2.divisor}`;
      case "unrecognized_keys":
        return `Unrecognized key${issue2.keys.length > 1 ? "s" : ""}: ${joinValues(issue2.keys, ", ")}`;
      case "invalid_key":
        return `Invalid key in ${issue2.origin}`;
      case "invalid_union":
        if (issue2.options && Array.isArray(issue2.options) && issue2.options.length > 0) {
          const opts = issue2.options.map((o) => `'${o}'`).join(" | ");
          return `Invalid discriminator value. Expected ${opts}`;
        }
        if (issue2.inclusive === false) {
          return "Invalid input: more than one option matched";
        }
        return "Invalid input";
      case "invalid_element":
        return `Invalid value in ${issue2.origin}`;
      default:
        return `Invalid input`;
    }
  };
};
function en_default() {
  return {
    localeError: error()
  };
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/registries.js
var _a2;
var $ZodRegistry = class {
  constructor() {
    this._map = /* @__PURE__ */ new WeakMap();
    this._idmap = /* @__PURE__ */ new Map();
  }
  add(schema, ..._meta) {
    const meta2 = _meta[0];
    this._map.set(schema, meta2);
    if (meta2 && typeof meta2 === "object" && "id" in meta2) {
      this._idmap.set(meta2.id, schema);
    }
    return this;
  }
  clear() {
    this._map = /* @__PURE__ */ new WeakMap();
    this._idmap = /* @__PURE__ */ new Map();
    return this;
  }
  remove(schema) {
    const meta2 = this._map.get(schema);
    if (meta2 && typeof meta2 === "object" && "id" in meta2) {
      this._idmap.delete(meta2.id);
    }
    this._map.delete(schema);
    return this;
  }
  get(schema) {
    const p = schema._zod.parent;
    if (p) {
      const pm = { ...this.get(p) ?? {} };
      delete pm.id;
      const f = { ...pm, ...this._map.get(schema) };
      return Object.keys(f).length ? f : void 0;
    }
    return this._map.get(schema);
  }
  has(schema) {
    return this._map.has(schema);
  }
};
function registry() {
  return new $ZodRegistry();
}
(_a2 = globalThis).__zod_globalRegistry ?? (_a2.__zod_globalRegistry = registry());
var globalRegistry = globalThis.__zod_globalRegistry;

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
  if (def.checks)
    def.checks = [...def.checks];
  return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class2, params) {
  return new Class2(snapshotChecks({ type: "string", ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _coercedString(Class2, params) {
  return new Class2(snapshotChecks({ type: "string", coerce: true, ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _email(Class2, params) {
  return new Class2({
    type: "string",
    format: "email",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _guid(Class2, params) {
  return new Class2({
    type: "string",
    format: "guid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuid(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv4(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v4",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv6(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v6",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uuidv7(Class2, params) {
  return new Class2({
    type: "string",
    format: "uuid",
    check: "string_format",
    abort: false,
    version: "v7",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _url(Class2, params) {
  return new Class2({
    type: "string",
    format: "url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _emoji2(Class2, params) {
  return new Class2({
    type: "string",
    format: "emoji",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _nanoid(Class2, params) {
  return new Class2({
    type: "string",
    format: "nanoid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cuid(Class2, params) {
  return new Class2({
    type: "string",
    format: "cuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cuid2(Class2, params) {
  return new Class2({
    type: "string",
    format: "cuid2",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ulid(Class2, params) {
  return new Class2({
    type: "string",
    format: "ulid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _xid(Class2, params) {
  return new Class2({
    type: "string",
    format: "xid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ksuid(Class2, params) {
  return new Class2({
    type: "string",
    format: "ksuid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ipv4(Class2, params) {
  return new Class2({
    type: "string",
    format: "ipv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _ipv6(Class2, params) {
  return new Class2({
    type: "string",
    format: "ipv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cidrv4(Class2, params) {
  return new Class2({
    type: "string",
    format: "cidrv4",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _cidrv6(Class2, params) {
  return new Class2({
    type: "string",
    format: "cidrv6",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _base64(Class2, params) {
  return new Class2({
    type: "string",
    format: "base64",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _base64url(Class2, params) {
  return new Class2({
    type: "string",
    format: "base64url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _e164(Class2, params) {
  return new Class2({
    type: "string",
    format: "e164",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _jwt(Class2, params) {
  return new Class2({
    type: "string",
    format: "jwt",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDateTime(Class2, params) {
  return new Class2({
    type: "string",
    format: "datetime",
    check: "string_format",
    offset: false,
    local: false,
    precision: null,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDate(Class2, params) {
  return new Class2({
    type: "string",
    format: "date",
    check: "string_format",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoTime(Class2, params) {
  return new Class2({
    type: "string",
    format: "time",
    check: "string_format",
    precision: null,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _isoDuration(Class2, params) {
  return new Class2({
    type: "string",
    format: "duration",
    check: "string_format",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedNumber(Class2, params) {
  return new Class2(snapshotChecks({ type: "number", coerce: true, checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _int(Class2, params) {
  return new Class2({
    type: "number",
    check: "number_format",
    abort: false,
    format: "safeint",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class2, params) {
  return new Class2({
    type: "boolean",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedBoolean(Class2, params) {
  return new Class2({
    type: "boolean",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedBigint(Class2, params) {
  return new Class2({
    type: "bigint",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class2) {
  return new Class2({
    type: "unknown"
  });
}
// @__NO_SIDE_EFFECTS__
function _never(Class2, params) {
  return new Class2({
    type: "never",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _coercedDate(Class2, params) {
  return new Class2({
    type: "date",
    coerce: true,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _lt(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _multipleOf(value, params) {
  return new $ZodCheckMultipleOf({
    check: "multiple_of",
    ...normalizeParams(params),
    value
  });
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
  const ch = new $ZodCheckMaxLength({
    check: "max_length",
    ...normalizeParams(params),
    maximum
  });
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
  return new $ZodCheckMinLength({
    check: "min_length",
    ...normalizeParams(params),
    minimum
  });
}
// @__NO_SIDE_EFFECTS__
function _length(length, params) {
  return new $ZodCheckLengthEquals({
    check: "length_equals",
    ...normalizeParams(params),
    length
  });
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
  return new $ZodCheckRegex({
    check: "string_format",
    format: "regex",
    ...normalizeParams(params),
    pattern
  });
}
// @__NO_SIDE_EFFECTS__
function _lowercase(params) {
  return new $ZodCheckLowerCase({
    check: "string_format",
    format: "lowercase",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _uppercase(params) {
  return new $ZodCheckUpperCase({
    check: "string_format",
    format: "uppercase",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _includes(includes, params) {
  return new $ZodCheckIncludes({
    check: "string_format",
    format: "includes",
    ...normalizeParams(params),
    includes
  });
}
// @__NO_SIDE_EFFECTS__
function _startsWith(prefix, params) {
  return new $ZodCheckStartsWith({
    check: "string_format",
    format: "starts_with",
    ...normalizeParams(params),
    prefix
  });
}
// @__NO_SIDE_EFFECTS__
function _endsWith(suffix, params) {
  return new $ZodCheckEndsWith({
    check: "string_format",
    format: "ends_with",
    ...normalizeParams(params),
    suffix
  });
}
// @__NO_SIDE_EFFECTS__
function _overwrite(tx) {
  return new $ZodCheckOverwrite({
    check: "overwrite",
    tx
  });
}
// @__NO_SIDE_EFFECTS__
function _normalize(form) {
  return /* @__PURE__ */ _overwrite((input) => input.normalize(form));
}
// @__NO_SIDE_EFFECTS__
function _trim() {
  return /* @__PURE__ */ _overwrite((input) => input.trim());
}
// @__NO_SIDE_EFFECTS__
function _toLowerCase() {
  return /* @__PURE__ */ _overwrite((input) => input.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function _toUpperCase() {
  return /* @__PURE__ */ _overwrite((input) => input.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function _slugify() {
  return /* @__PURE__ */ _overwrite((input) => slugify(input));
}
// @__NO_SIDE_EFFECTS__
function _array(Class2, element, params) {
  return new Class2({
    type: "array",
    element,
    // get element() {
    //   return element;
    // },
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _refine(Class2, fn, _params) {
  const schema = new Class2({
    type: "custom",
    check: "custom",
    fn,
    ...normalizeParams(_params)
  });
  return schema;
}
// @__NO_SIDE_EFFECTS__
function _superRefine(fn, params) {
  const ch = /* @__PURE__ */ _check((payload) => {
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(issue(issue2, payload.value, ch._zod.def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        if (!("input" in _issue))
          _issue.input = payload.value;
        _issue.inst ?? (_issue.inst = ch);
        _issue.continue ?? (_issue.continue = !ch._zod.def.abort);
        payload.issues.push(issue(_issue));
      }
    };
    return fn(payload.value, payload);
  }, params);
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _check(fn, params) {
  const ch = new $ZodCheck({
    check: "custom",
    ...normalizeParams(params)
  });
  ch._zod.check = fn;
  return ch;
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/to-json-schema.js
function assignProps(target, ...sources) {
  for (const source of sources) {
    for (const key of Reflect.ownKeys(source)) {
      if (Object.prototype.propertyIsEnumerable.call(source, key)) {
        assignProp(target, key, source[key]);
      }
    }
  }
  return target;
}
function initializeContext(params) {
  let target = params?.target ?? "draft-2020-12";
  if (target === "draft-4")
    target = "draft-04";
  if (target === "draft-7")
    target = "draft-07";
  return {
    processors: params.processors ?? {},
    metadataRegistry: params?.metadata ?? globalRegistry,
    target,
    unrepresentable: params?.unrepresentable ?? "throw",
    override: params?.override ?? (() => {
    }),
    io: params?.io ?? "output",
    counter: 0,
    seen: /* @__PURE__ */ new Map(),
    sharedDefsExtractedFor: void 0,
    sharedEmitDoneFor: void 0,
    cycles: params?.cycles ?? "ref",
    reused: params?.reused ?? "inline",
    intersections: [],
    deferred: [],
    external: params?.external ?? void 0
  };
}
function handleUnrepresentable(schema, ctx, json, params, message) {
  const result = typeof ctx.unrepresentable === "function" ? ctx.unrepresentable({ zodSchema: schema, path: params.path, message }) : ctx.unrepresentable;
  if (result === "any")
    return false;
  if (result === void 0 || result === "throw")
    throw new Error(message);
  Object.assign(json, result);
  return true;
}
function processSchema(schema, ctx, _params = { path: [], schemaPath: [] }) {
  var _a3;
  const def = schema._zod.def;
  const seen = ctx.seen.get(schema);
  if (seen) {
    seen.count++;
    const isCycle = _params.schemaPath.includes(schema);
    if (isCycle) {
      seen.cycle = _params.path;
    }
    return seen.schema;
  }
  const result = { schema: {}, count: 1, cycle: void 0, path: _params.path };
  ctx.seen.set(schema, result);
  ctx.sharedDefsExtractedFor = void 0;
  ctx.sharedEmitDoneFor = void 0;
  const overrideSchema = schema._zod.toJSONSchema?.();
  if (overrideSchema) {
    result.schema = overrideSchema;
  } else {
    const params = {
      ..._params,
      schemaPath: [..._params.schemaPath, schema],
      path: _params.path
    };
    if (schema._zod.processJSONSchema) {
      schema._zod.processJSONSchema(ctx, result.schema, params);
    } else {
      const _json = result.schema;
      const processor = ctx.processors[def.type];
      if (!processor) {
        throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
      }
      processor(schema, ctx, _json, params);
    }
    const parent = schema._zod.parent;
    if (parent) {
      if (!result.ref)
        result.ref = parent;
      processSchema(parent, ctx, params);
      ctx.seen.get(parent).isParent = true;
    }
  }
  const meta2 = ctx.metadataRegistry.get(schema);
  if (meta2)
    assignProps(result.schema, meta2);
  if (ctx.io === "input" && isTransforming(schema)) {
    delete result.schema.examples;
    delete result.schema.default;
  }
  if (ctx.io === "input" && "_prefault" in result.schema)
    (_a3 = result.schema).default ?? (_a3.default = result.schema._prefault);
  delete result.schema._prefault;
  const _result = ctx.seen.get(schema);
  return _result.schema;
}
function encodeJSONPointerSegment(segment) {
  return segment.replace(/~/g, "~0").replace(/\//g, "~1");
}
function extractDefs(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  if (ctx.external && ctx.sharedDefsExtractedFor === ctx.external)
    return;
  const idToSchema = /* @__PURE__ */ new Map();
  for (const entry of ctx.seen.entries()) {
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      const existing = idToSchema.get(id);
      if (existing && existing !== entry[0]) {
        throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
      }
      idToSchema.set(id, entry[0]);
    }
  }
  const makeURI = (entry) => {
    const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
    if (ctx.external) {
      const externalId = ctx.external.registry.get(entry[0])?.id;
      const uriGenerator = ctx.external.uri ?? ((id2) => id2);
      if (externalId) {
        return { ref: uriGenerator(externalId) };
      }
      const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
      entry[1].defId = id;
      return { defId: id, ref: `${uriGenerator("__shared")}#/${defsSegment}/${encodeJSONPointerSegment(id)}` };
    }
    const uriPrefix = `#`;
    const defUriPrefix = `${uriPrefix}/${defsSegment}/`;
    if (entry[1] === root && !entry[1].schema.id) {
      return { ref: uriPrefix };
    }
    const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
    return { defId, ref: defUriPrefix + encodeJSONPointerSegment(defId) };
  };
  const extractToDef = (entry) => {
    if (entry[1].schema.$ref) {
      return;
    }
    const seen = entry[1];
    const { ref, defId } = makeURI(entry);
    seen.def = { ...seen.schema };
    if (defId)
      seen.defId = defId;
    const schema2 = seen.schema;
    for (const key in schema2) {
      delete schema2[key];
    }
    schema2.$ref = ref;
  };
  if (ctx.cycles === "throw") {
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (seen.cycle) {
        throw new Error(`Cycle detected: #/${seen.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
      }
    }
  }
  for (const entry of ctx.seen.entries()) {
    const seen = entry[1];
    if (schema === entry[0]) {
      extractToDef(entry);
      continue;
    }
    if (ctx.external) {
      const ext = ctx.external.registry.get(entry[0])?.id;
      if (schema !== entry[0] && ext) {
        extractToDef(entry);
        continue;
      }
    }
    const id = ctx.metadataRegistry.get(entry[0])?.id;
    if (id) {
      extractToDef(entry);
      continue;
    }
    if (seen.cycle) {
      extractToDef(entry);
      continue;
    }
    if (seen.count > 1) {
      if (ctx.reused === "ref") {
        extractToDef(entry);
      }
    }
  }
  if (ctx.external)
    ctx.sharedDefsExtractedFor = ctx.external;
}
function compactTypeUnion(schema) {
  const options = schema.anyOf;
  if (!Array.isArray(options) || options.length === 0 || schema.type !== void 0)
    return;
  const types = [];
  for (const option of options) {
    if (!option || typeof option !== "object")
      return;
    compactTypeUnion(option);
    const keys = Object.keys(option);
    if (keys.length !== 1 || keys[0] !== "type")
      return;
    const type = option.type;
    for (const member of Array.isArray(type) ? type : [type]) {
      if (typeof member !== "string")
        return;
      if (!types.includes(member))
        types.push(member);
    }
  }
  delete schema.anyOf;
  schema.type = types.length === 1 ? types[0] : types;
}
var FOLDABLE_KEYS = /* @__PURE__ */ new Set(["type", "properties", "required", "additionalProperties"]);
var UNION_KEYS = ["oneOf", "anyOf"];
function undeclaredConstraint(member) {
  const extra = member.additionalProperties;
  if (extra === void 0 || extra === false || typeof extra !== "object" || extra === null)
    return null;
  return Object.keys(extra).length ? extra : null;
}
function foldObjects(members2) {
  const objects = [];
  for (const member of members2) {
    if (typeof member !== "object" || member.type !== "object")
      return null;
    for (const key in member) {
      if (!FOLDABLE_KEYS.has(key))
        return null;
    }
    objects.push(member);
  }
  const properties = {};
  const required2 = /* @__PURE__ */ new Set();
  for (const object2 of objects) {
    for (const key in object2.properties) {
      if (Object.prototype.hasOwnProperty.call(properties, key))
        continue;
      const parts = [];
      for (const other of objects) {
        const part = other.properties?.[key] ?? undeclaredConstraint(other);
        if (part === null || part === void 0)
          continue;
        if (!parts.some((seen) => JSON.stringify(seen) === JSON.stringify(part)))
          parts.push(part);
      }
      const merged = parts.length === 1 ? parts[0] : foldObjects(parts) ?? { allOf: parts };
      assignProp(properties, key, merged);
    }
    for (const key of object2.required ?? [])
      required2.add(key);
  }
  const folded = { type: "object", properties };
  if (required2.size)
    folded.required = [...required2];
  if (objects.every((object2) => object2.additionalProperties === false)) {
    folded.additionalProperties = false;
  } else {
    const constraints = [];
    for (const object2 of objects) {
      const constraint = undeclaredConstraint(object2);
      if (constraint && !constraints.some((seen) => JSON.stringify(seen) === JSON.stringify(constraint)))
        constraints.push(constraint);
    }
    if (constraints.length === 1)
      folded.additionalProperties = constraints[0];
    else if (constraints.length > 1)
      folded.additionalProperties = { allOf: constraints };
  }
  return folded;
}
function foldIntersection(json) {
  const allOf = json.allOf;
  if (!Array.isArray(allOf) || allOf.length < 2)
    return;
  for (const key of FOLDABLE_KEYS)
    if (key in json)
      return;
  const unions = allOf.filter((m) => UNION_KEYS.some((k) => Array.isArray(m[k])));
  let folded = null;
  if (!unions.length) {
    folded = foldObjects(allOf);
  } else {
    const union2 = unions[0];
    const keyword = UNION_KEYS.find((k) => Array.isArray(union2[k]));
    if (Object.keys(union2).length !== 1)
      return;
    const rest = allOf.filter((m) => m !== union2);
    const branches = union2[keyword].map((branch) => foldObjects([...rest, branch]));
    if (branches.some((b) => !b))
      return;
    folded = { [keyword]: branches };
  }
  if (!folded)
    return;
  delete json.allOf;
  assignProps(json, folded);
}
function finalize(ctx, schema) {
  const root = ctx.seen.get(schema);
  if (!root)
    throw new Error("Unprocessed schema. This is a bug in Zod.");
  const flattenRef = (zodSchema) => {
    const seen = ctx.seen.get(zodSchema);
    if (seen.ref === null)
      return;
    const schema2 = seen.def ?? seen.schema;
    const _cached = { ...schema2 };
    const ref = seen.ref;
    seen.ref = null;
    if (ref) {
      flattenRef(ref);
      const refSeen = ctx.seen.get(ref);
      const refSchema = refSeen.schema;
      if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
        schema2.allOf = schema2.allOf ?? [];
        schema2.allOf.push(refSchema);
      } else {
        assignProps(schema2, refSchema);
      }
      assignProps(schema2, _cached);
      const isParentRef = zodSchema._zod.parent === ref;
      if (isParentRef) {
        for (const key in schema2) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (!(key in _cached)) {
            delete schema2[key];
          }
        }
      }
      if (refSchema.$ref && refSeen.def) {
        for (const key in schema2) {
          if (key === "$ref" || key === "allOf")
            continue;
          if (key in refSeen.def && JSON.stringify(schema2[key]) === JSON.stringify(refSeen.def[key])) {
            delete schema2[key];
          }
        }
      }
    }
    const parent = zodSchema._zod.parent;
    if (parent && parent !== ref) {
      flattenRef(parent);
      const parentSeen = ctx.seen.get(parent);
      if (parentSeen?.schema.$ref) {
        schema2.$ref = parentSeen.schema.$ref;
        if (parentSeen.def) {
          for (const key in schema2) {
            if (key === "$ref" || key === "allOf")
              continue;
            if (key in parentSeen.def && JSON.stringify(schema2[key]) === JSON.stringify(parentSeen.def[key])) {
              delete schema2[key];
            }
          }
        }
      }
    }
    ctx.override({
      zodSchema,
      jsonSchema: schema2,
      path: seen.path ?? []
    });
  };
  if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
    for (const entry of [...ctx.seen.entries()].reverse()) {
      flattenRef(entry[0]);
    }
    if (ctx.target !== "openapi-3.0") {
      for (const entry of ctx.seen.entries()) {
        compactTypeUnion(entry[1].def ?? entry[1].schema);
      }
    }
    for (const rewrite of ctx.deferred)
      rewrite();
    if (ctx.intersections.length) {
      const carriers = /* @__PURE__ */ new Map();
      for (const seen of ctx.seen.values()) {
        for (const json of [seen.schema, seen.def]) {
          const allOf = json?.allOf;
          if (!Array.isArray(allOf))
            continue;
          const existing = carriers.get(allOf);
          if (existing)
            existing.push(json);
          else
            carriers.set(allOf, [json]);
        }
      }
      for (const allOf of ctx.intersections) {
        for (const json of carriers.get(allOf) ?? [])
          foldIntersection(json);
      }
    }
  }
  const result = {};
  if (ctx.target === "draft-2020-12") {
    result.$schema = "https://json-schema.org/draft/2020-12/schema";
  } else if (ctx.target === "draft-07") {
    result.$schema = "http://json-schema.org/draft-07/schema#";
  } else if (ctx.target === "draft-04") {
    result.$schema = "http://json-schema.org/draft-04/schema#";
  } else if (ctx.target === "openapi-3.0") {
  } else {
  }
  if (ctx.external?.uri) {
    const id = ctx.external.registry.get(schema)?.id;
    if (!id)
      throw new Error("Schema is missing an `id` property");
    result.$id = ctx.external.uri(id);
  }
  assignProps(result, root.defId ? root.schema : root.def ?? root.schema);
  const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
  if (rootMetaId !== void 0 && result.id === rootMetaId)
    delete result.id;
  const defs = ctx.external?.defs ?? {};
  if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
    for (const entry of ctx.seen.entries()) {
      const seen = entry[1];
      if (seen.def && seen.defId) {
        if (seen.def.id === seen.defId)
          delete seen.def.id;
        assignProp(defs, seen.defId, seen.def);
      }
    }
  }
  if (ctx.external)
    ctx.sharedEmitDoneFor = ctx.external;
  if (ctx.external) {
  } else {
    if (Object.keys(defs).length > 0) {
      if (ctx.target === "draft-2020-12") {
        result.$defs = defs;
      } else {
        result.definitions = defs;
      }
    }
  }
  try {
    const finalized = JSON.parse(JSON.stringify(result));
    Object.defineProperty(finalized, "~standard", {
      value: {
        ...schema["~standard"],
        jsonSchema: {
          input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
          output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
        }
      },
      enumerable: false,
      writable: false
    });
    return finalized;
  } catch (_err) {
    throw new Error("Error converting schema to JSON.");
  }
}
function isTransforming(_schema, _ctx) {
  const ctx = _ctx ?? { seen: /* @__PURE__ */ new Set() };
  if (ctx.seen.has(_schema))
    return false;
  ctx.seen.add(_schema);
  const def = _schema._zod.def;
  if (def.type === "transform")
    return true;
  if (def.type === "array")
    return isTransforming(def.element, ctx);
  if (def.type === "set")
    return isTransforming(def.valueType, ctx);
  if (def.type === "lazy")
    return isTransforming(def.getter(), ctx);
  if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault" || def.type === "catch") {
    return isTransforming(def.innerType, ctx);
  }
  if (def.type === "intersection") {
    return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
  }
  if (def.type === "record" || def.type === "map") {
    return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
  }
  if (def.type === "pipe") {
    if (_schema._zod.traits.has("$ZodCodec"))
      return true;
    return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
  }
  if (def.type === "object") {
    for (const key in def.shape) {
      if (isTransforming(def.shape[key], ctx))
        return true;
    }
    return false;
  }
  if (def.type === "union") {
    for (const option of def.options) {
      if (isTransforming(option, ctx))
        return true;
    }
    return false;
  }
  if (def.type === "tuple") {
    for (const item of def.items) {
      if (isTransforming(item, ctx))
        return true;
    }
    if (def.rest && isTransforming(def.rest, ctx))
      return true;
    return false;
  }
  return false;
}
var createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
  const ctx = initializeContext({ ...params, processors });
  processSchema(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};
var createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
  const { libraryOptions, target } = params ?? {};
  const ctx = initializeContext({ ...libraryOptions ?? {}, target, io, processors });
  processSchema(schema, ctx);
  extractDefs(ctx, schema);
  return finalize(ctx, schema);
};

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/json-schema-processors.js
var narrowMin = (agg, key, value) => {
  if (agg[key] === void 0 || value > agg[key])
    agg[key] = value;
};
var narrowMax = (agg, key, value) => {
  if (agg[key] === void 0 || value < agg[key])
    agg[key] = value;
};
var narrowBoth = (agg, value) => {
  narrowMin(agg, "minimum", value);
  narrowMax(agg, "maximum", value);
};
var addDivisor = (agg, value) => {
  agg.multipleOf ?? (agg.multipleOf = []);
  if (!agg.multipleOf.includes(value))
    agg.multipleOf.push(value);
};
var addPattern = (agg, pattern) => {
  agg.patterns ?? (agg.patterns = /* @__PURE__ */ new Set());
  agg.patterns.add(pattern);
};
var intersectMime = (agg, mime) => {
  agg.mime = agg.mime ? agg.mime.filter((m) => mime.includes(m)) : [...mime];
};
var setFormat = (agg, format) => {
  agg.format = format;
  if (format.includes("int"))
    agg.isInt = true;
};
var minContributor = (agg, def) => narrowMin(agg, "minimum", def.minimum);
var maxContributor = (agg, def) => narrowMax(agg, "maximum", def.maximum);
var formatContributor = (ranges) => (agg, def) => {
  setFormat(agg, def.format);
  const [minimum, maximum] = ranges[def.format];
  narrowMin(agg, "minimum", minimum);
  narrowMax(agg, "maximum", maximum);
};
var contributors = {
  greater_than: (agg, def) => narrowMin(agg, def.inclusive ? "minimum" : "exclusiveMinimum", def.value),
  less_than: (agg, def) => narrowMax(agg, def.inclusive ? "maximum" : "exclusiveMaximum", def.value),
  multiple_of: (agg, def) => addDivisor(agg, def.value),
  number_format: formatContributor(NUMBER_FORMAT_RANGES),
  bigint_format: formatContributor(BIGINT_FORMAT_RANGES),
  min_length: minContributor,
  max_length: maxContributor,
  length_equals: (agg, def) => narrowBoth(agg, def.length),
  min_size: minContributor,
  max_size: maxContributor,
  size_equals: (agg, def) => narrowBoth(agg, def.size),
  string_format: (agg, def) => {
    setFormat(agg, def.format);
    if (def.pattern)
      addPattern(agg, def.pattern);
    if (def.format === "base64" || def.format === "base64url")
      agg.contentEncoding = def.format;
    if (def.local || def.precision === -1)
      agg.laxFormat = true;
  },
  mime_type: (agg, def) => intersectMime(agg, def.mime)
};
function aggregateChecks(schema) {
  const agg = {};
  const def = schema._zod.def;
  const list = schema._zod.traits.has("$ZodCheck") ? [schema, ...def.checks ?? []] : def.checks ?? [];
  for (const ch of list)
    contributors[ch._zod.def.check]?.(agg, ch._zod.def);
  const bag = schema._zod.bag;
  if (bag.minimum !== void 0)
    narrowMin(agg, "minimum", bag.minimum);
  if (bag.exclusiveMinimum !== void 0)
    narrowMin(agg, "exclusiveMinimum", bag.exclusiveMinimum);
  if (bag.maximum !== void 0)
    narrowMax(agg, "maximum", bag.maximum);
  if (bag.exclusiveMaximum !== void 0)
    narrowMax(agg, "exclusiveMaximum", bag.exclusiveMaximum);
  if (bag.multipleOf !== void 0)
    addDivisor(agg, bag.multipleOf);
  if (bag.format !== void 0) {
    agg.format ?? (agg.format = bag.format);
    if (bag.format.includes("int"))
      agg.isInt = true;
  }
  if (bag.mime)
    intersectMime(agg, bag.mime);
  for (const pattern of bag.patterns ?? [])
    addPattern(agg, pattern);
  return agg;
}
var formatMap = {
  guid: "uuid",
  url: "uri",
  datetime: "date-time",
  json_string: "json-string",
  regex: ""
  // do not set
};
var exactPatterns = /* @__PURE__ */ new Map([
  [base64Charset, base64],
  [base64urlCharset, base64url]
]);
var exactPattern = (p) => exactPatterns.get(p) ?? p;
var stringProcessor = (schema, ctx, _json, _params) => {
  const json = _json;
  json.type = "string";
  const { minimum, maximum, format, patterns, contentEncoding, laxFormat } = aggregateChecks(schema);
  if (typeof minimum === "number")
    json.minLength = minimum;
  if (typeof maximum === "number")
    json.maxLength = maximum;
  if (format) {
    json.format = formatMap[format] ?? format;
    if (json.format === "")
      delete json.format;
    if (format === "time" || laxFormat) {
      delete json.format;
    }
  }
  if (contentEncoding)
    json.contentEncoding = contentEncoding;
  if (patterns && patterns.size > 0) {
    const patternList = [...patterns].map(exactPattern);
    if (patternList.length === 1)
      json.pattern = patternList[0].source;
    else if (patternList.length > 1) {
      json.allOf = [
        ...patternList.map((regex) => ({
          ...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
          pattern: regex.source
        }))
      ];
    }
  }
};
var numberProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const { minimum, maximum, multipleOf, exclusiveMaximum, exclusiveMinimum, isInt } = aggregateChecks(schema);
  json.type = isInt ? "integer" : "number";
  const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
  const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
  const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
  if (exMin) {
    if (legacy) {
      json.minimum = exclusiveMinimum;
      json.exclusiveMinimum = true;
    } else {
      json.exclusiveMinimum = exclusiveMinimum;
    }
  } else if (typeof minimum === "number") {
    json.minimum = minimum;
  }
  if (exMax) {
    if (legacy) {
      json.maximum = exclusiveMaximum;
      json.exclusiveMaximum = true;
    } else {
      json.exclusiveMaximum = exclusiveMaximum;
    }
  } else if (typeof maximum === "number") {
    json.maximum = maximum;
  }
  if (multipleOf) {
    const divisors = /* @__PURE__ */ new Set();
    for (const divisor of multipleOf) {
      if (Number.isFinite(divisor) && divisor !== 0)
        divisors.add(Math.abs(divisor));
      else
        handleUnrepresentable(schema, ctx, json, params, `A multipleOf divisor of ${divisor} cannot be represented in JSON Schema`);
    }
    const [first, ...rest] = divisors;
    if (first !== void 0)
      json.multipleOf = first;
    if (rest.length)
      json.allOf = [...json.allOf ?? [], ...rest.map((m) => ({ multipleOf: m }))];
  }
};
var booleanProcessor = (_schema, _ctx, json, _params) => {
  json.type = "boolean";
};
var bigintProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "BigInt cannot be represented in JSON Schema");
};
var neverProcessor = (_schema, _ctx, json, _params) => {
  json.not = {};
};
var unknownProcessor = (_schema, _ctx, _json, _params) => {
};
var dateProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "Date cannot be represented in JSON Schema");
};
var enumProcessor = (schema, _ctx, json, _params) => {
  const def = schema._zod.def;
  const values = getEnumValues(def.entries);
  if (values.length === 0) {
    json.not = {};
    return;
  }
  if (values.every((v) => typeof v === "number"))
    json.type = "number";
  if (values.every((v) => typeof v === "string"))
    json.type = "string";
  json.enum = values;
};
var customProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "Custom types cannot be represented in JSON Schema");
};
var transformProcessor = (schema, ctx, json, params) => {
  handleUnrepresentable(schema, ctx, json, params, "Transforms cannot be represented in JSON Schema");
};
var arrayProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const def = schema._zod.def;
  const { minimum, maximum } = aggregateChecks(schema);
  if (typeof minimum === "number")
    json.minItems = minimum;
  if (typeof maximum === "number")
    json.maxItems = maximum;
  json.type = "array";
  json.items = processSchema(def.element, ctx, {
    ...params,
    path: [...params.path, "items"]
  });
};
function inputOptin(schema) {
  const def = schema._zod.def;
  if (def.type === "pipe" && def.in._zod.traits.has("$ZodTransform")) {
    return inputOptin(def.out);
  }
  if (def.type === "catch") {
    return inputOptin(def.innerType);
  }
  return schema._zod.optin;
}
var objectProcessor = (schema, ctx, _json, params) => {
  const json = _json;
  const def = schema._zod.def;
  const shape = def.shape;
  const symbolKeys = Object.getOwnPropertySymbols(shape);
  if (symbolKeys.length && handleUnrepresentable(schema, ctx, json, params, "Symbol keys cannot be represented in JSON Schema")) {
    return;
  }
  json.type = "object";
  json.properties = {};
  for (const key in shape) {
    assignProp(json.properties, key, processSchema(shape[key], ctx, {
      ...params,
      path: [...params.path, "properties", key]
    }));
  }
  const requiredKeys = [];
  for (const key of Object.keys(shape)) {
    const field = def.shape[key];
    if (ctx.io === "input" ? inputOptin(field) === void 0 : field._zod.optout === void 0) {
      requiredKeys.push(key);
    }
  }
  if (requiredKeys.length > 0) {
    json.required = requiredKeys;
  }
  if (def.catchall?._zod.def.type === "never") {
    json.additionalProperties = false;
  } else if (!def.catchall) {
    if (ctx.io === "output")
      json.additionalProperties = false;
  } else if (def.catchall) {
    json.additionalProperties = processSchema(def.catchall, ctx, {
      ...params,
      path: [...params.path, "additionalProperties"]
    });
  }
};
var unionProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const isExclusive = def.inclusive === false;
  const options = def.options.map((x, i) => processSchema(x, ctx, {
    ...params,
    path: [...params.path, isExclusive ? "oneOf" : "anyOf", i]
  }));
  if (isExclusive) {
    json.oneOf = options;
  } else {
    json.anyOf = options;
  }
};
var intersectionProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const a = processSchema(def.left, ctx, {
    ...params,
    path: [...params.path, "allOf", 0]
  });
  const b = processSchema(def.right, ctx, {
    ...params,
    path: [...params.path, "allOf", 1]
  });
  const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
  const allOf = [
    ...isSimpleIntersection(a) ? a.allOf : [a],
    ...isSimpleIntersection(b) ? b.allOf : [b]
  ];
  json.allOf = allOf;
  ctx.intersections.push(allOf);
};
var nullableProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  const inner = processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  if (ctx.target === "openapi-3.0") {
    seen.ref = def.innerType;
    json.nullable = true;
  } else {
    json.anyOf = [inner, { type: "null" }];
  }
};
var nonoptionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};
var UNREPRESENTABLE_DEFAULT = /* @__PURE__ */ Symbol();
function serializeDefaultValue(value, schema, ctx, json, params) {
  let unrepresentable = false;
  const serialized = JSON.stringify(value, (_, val) => {
    if (typeof val !== "bigint")
      return val;
    unrepresentable = true;
    return null;
  });
  if (!unrepresentable)
    return JSON.parse(serialized);
  handleUnrepresentable(schema, ctx, json, params, "BigInt defaults cannot be represented in JSON Schema");
  return UNREPRESENTABLE_DEFAULT;
}
var defaultProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
  if (value !== UNREPRESENTABLE_DEFAULT)
    json.default = value;
};
var prefaultProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  if (ctx.io !== "input")
    return;
  const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
  if (value !== UNREPRESENTABLE_DEFAULT)
    json._prefault = value;
};
var catchProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  let catchValue;
  try {
    catchValue = def.catchValue(void 0);
  } catch {
    handleUnrepresentable(schema, ctx, json, params, "Dynamic catch values are not supported in JSON Schema");
    return;
  }
  json.default = catchValue;
};
var pipeProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  const inIsTransform = def.in._zod.traits.has("$ZodTransform");
  const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
  processSchema(innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = innerType;
};
var readonlyProcessor = (schema, ctx, json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
  json.readOnly = true;
};
var optionalProcessor = (schema, ctx, _json, params) => {
  const def = schema._zod.def;
  processSchema(def.innerType, ctx, params);
  const seen = ctx.seen.get(schema);
  seen.ref = def.innerType;
};

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/errors.js
var _installedErrorProtos = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function _lazyMethod(proto, key, make) {
  Object.defineProperty(proto, key, {
    configurable: true,
    enumerable: false,
    get() {
      const value = make(this);
      Object.defineProperty(this, key, { value, configurable: true, writable: true });
      return value;
    },
    set(value) {
      Object.defineProperty(this, key, { value, configurable: true, writable: true });
    }
  });
}
var initializer2 = (inst, issues) => {
  $ZodError.init(inst, issues);
  inst.name = "ZodError";
  const proto = Object.getPrototypeOf(inst);
  if (_installedErrorProtos.has(proto))
    return;
  _installedErrorProtos.add(proto);
  _lazyMethod(proto, "format", (self) => (mapper) => formatError(self, mapper));
  _lazyMethod(proto, "flatten", (self) => (mapper) => flattenError(self, mapper));
  _lazyMethod(proto, "addIssue", (self) => (issue2) => {
    self.issues.push(issue2);
    self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
  });
  _lazyMethod(proto, "addIssues", (self) => (issues2) => {
    self.issues.push(...issues2);
    self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
  });
  Object.defineProperty(proto, "isEmpty", {
    configurable: true,
    enumerable: false,
    get() {
      return this.issues.length === 0;
    }
  });
};
var ZodRealError = /* @__PURE__ */ $constructor("ZodError", initializer2, void 0, {
  Parent: Error
});

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/parse.js
var parse = /* @__PURE__ */ _parse(ZodRealError);
var parseAsync = /* @__PURE__ */ _parseAsync(ZodRealError);
var safeParse = /* @__PURE__ */ _safeParse(ZodRealError);
var safeParseAsync = /* @__PURE__ */ _safeParseAsync(ZodRealError);
var encode = /* @__PURE__ */ _encode(ZodRealError);
var decode = /* @__PURE__ */ _decode(ZodRealError);
var encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
var decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
var safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
var safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
var safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
var safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/schemas.js
function _ensureDefaultLocale() {
  if (!globalConfig.localeError)
    config(en_default());
}
function _ensureDefaultMemoizer() {
  if (!globalConfig.memoizer)
    config({ memoizer: memoizer() });
}
var ZodType = /* @__PURE__ */ $constructor("ZodType", (inst, def) => {
  _ensureDefaultLocale();
  $ZodType.init(inst, def);
  inst.def = def;
  inst.type = def.type;
  return inst;
}, {
  check(...chks) {
    const def = this.def;
    return this.clone(util_exports.mergeDefs(def, {
      checks: [
        ...def.checks ?? [],
        ...chks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
      ]
    }), { parent: true });
  },
  with(...chks) {
    return this.check(...chks);
  },
  clone(def, params) {
    return clone(this, def, params);
  },
  brand() {
    return this;
  },
  register(reg, meta2) {
    reg.add(this, meta2);
    return this;
  },
  refine(check, params) {
    return this.check(refine(check, params));
  },
  superRefine(refinement, params) {
    return this.check(superRefine(refinement, params));
  },
  overwrite(fn) {
    return this.check(_overwrite(fn));
  },
  optional() {
    return optional(this);
  },
  exactOptional() {
    return exactOptional(this);
  },
  nullable() {
    return nullable(this);
  },
  nullish() {
    return optional(nullable(this));
  },
  nonoptional(params) {
    return nonoptional(this, params);
  },
  array() {
    return array(this);
  },
  or(arg) {
    return union([this, arg]);
  },
  and(arg) {
    return intersection(this, arg);
  },
  transform(tx) {
    return pipe(this, transform(tx));
  },
  default(d) {
    return _default(this, d);
  },
  prefault(d) {
    return prefault(this, d);
  },
  catch(params) {
    return _catch(this, params);
  },
  pipe(target) {
    return pipe(this, target);
  },
  readonly() {
    return readonly(this);
  },
  describe(description) {
    const cl = this.clone();
    globalRegistry.add(cl, { description });
    return cl;
  },
  meta(...args) {
    if (args.length === 0)
      return globalRegistry.get(this);
    const cl = this.clone();
    globalRegistry.add(cl, args[0]);
    return cl;
  },
  isOptional() {
    return this.safeParse(void 0).success;
  },
  isNullable() {
    return this.safeParse(null).success;
  },
  apply(fn, ...args) {
    return args.length === 0 ? fn(this) : fn(this, ...args);
  },
  // Overrides core's `~standard` to add `jsonSchema`. Must stay a prototype entry: redefining it per instance demotes instances to dictionary mode.
  get "~standard"() {
    return util_exports.hide(this, "~standard", {
      ...standardProps(this),
      jsonSchema: {
        input: createStandardJSONSchemaMethod(this, "input"),
        output: createStandardJSONSchemaMethod(this, "output")
      }
    });
  },
  set "~standard"(value) {
    util_exports.own(this, "~standard", value);
  },
  parse: function _parse2(data, params) {
    return parse(this, data, params, { callee: _parse2 });
  },
  parseAsync: async function _parseAsync2(data, params) {
    return await parseAsync(this, data, params, { callee: _parseAsync2 });
  },
  safeParse(data, params) {
    return safeParse(this, data, params);
  },
  async safeParseAsync(data, params) {
    return safeParseAsync(this, data, params);
  },
  // `spa` is an alias: same function object as `safeParseAsync`, as before.
  get spa() {
    return this?.safeParseAsync;
  },
  set spa(value) {
    util_exports.own(this, "spa", value);
  },
  validate(data, params) {
    return validate(this, data, params);
  },
  validateAsync(data, params) {
    return validateAsync(this, data, params);
  },
  encode: function _encode2(data, params) {
    return encode(this, data, params, { callee: _encode2 });
  },
  decode: function _decode2(data, params) {
    return decode(this, data, params, { callee: _decode2 });
  },
  encodeAsync: async function _encodeAsync2(data, params) {
    return await encodeAsync(this, data, params, { callee: _encodeAsync2 });
  },
  decodeAsync: async function _decodeAsync2(data, params) {
    return await decodeAsync(this, data, params, { callee: _decodeAsync2 });
  },
  safeEncode(data, params) {
    return safeEncode(this, data, params);
  },
  safeDecode(data, params) {
    return safeDecode(this, data, params);
  },
  async safeEncodeAsync(data, params) {
    return safeEncodeAsync(this, data, params);
  },
  async safeDecodeAsync(data, params) {
    return safeDecodeAsync(this, data, params);
  },
  toJSONSchema(params) {
    return createToJSONSchemaMethod(this, {})(params);
  },
  // Reads through to the registry on every access, so it must not cache.
  get description() {
    return globalRegistry.get(this)?.description;
  },
  // No setter: `schema._def = x` throws, as it did when `_def` was a non-writable own property.
  get _def() {
    return this._zod.def;
  }
});
var _ZodString = /* @__PURE__ */ $constructor(
  "_ZodString",
  (inst, def) => {
    $ZodString.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
  },
  /* @__PURE__ */ util_exports.derived({
    format: (inst) => aggregateChecks(inst).format ?? null,
    minLength: (inst) => aggregateChecks(inst).minimum ?? null,
    maxLength: (inst) => aggregateChecks(inst).maximum ?? null
  }, {
    regex(...args) {
      return this.check(_regex(...args));
    },
    includes(...args) {
      return this.check(_includes(...args));
    },
    startsWith(...args) {
      return this.check(_startsWith(...args));
    },
    endsWith(...args) {
      return this.check(_endsWith(...args));
    },
    min(...args) {
      return this.check(_minLength(...args));
    },
    max(...args) {
      return this.check(_maxLength(...args));
    },
    length(...args) {
      return this.check(_length(...args));
    },
    nonempty(...args) {
      return this.check(_minLength(1, ...args));
    },
    lowercase(params) {
      return this.check(_lowercase(params));
    },
    uppercase(params) {
      return this.check(_uppercase(params));
    },
    trim() {
      return this.check(_trim());
    },
    normalize(...args) {
      return this.check(_normalize(...args));
    },
    toLowerCase() {
      return this.check(_toLowerCase());
    },
    toUpperCase() {
      return this.check(_toUpperCase());
    },
    slugify() {
      return this.check(_slugify());
    }
  })
);
var ZodString = /* @__PURE__ */ $constructor("ZodString", (inst, def) => {
  $ZodString.init(inst, def);
  _ZodString.init(inst, def);
}, {
  email(params) {
    return this.check(_email(ZodEmail, params));
  },
  url(params) {
    return this.check(_url(ZodURL, params));
  },
  jwt(params) {
    return this.check(_jwt(ZodJWT, params));
  },
  emoji(params) {
    return this.check(_emoji2(ZodEmoji, params));
  },
  guid(params) {
    return this.check(_guid(ZodGUID, params));
  },
  uuid(params) {
    return this.check(_uuid(ZodUUID, params));
  },
  uuidv4(params) {
    return this.check(_uuidv4(ZodUUID, params));
  },
  uuidv6(params) {
    return this.check(_uuidv6(ZodUUID, params));
  },
  uuidv7(params) {
    return this.check(_uuidv7(ZodUUID, params));
  },
  nanoid(params) {
    return this.check(_nanoid(ZodNanoID, params));
  },
  cuid(params) {
    return this.check(_cuid(ZodCUID, params));
  },
  cuid2(params) {
    return this.check(_cuid2(ZodCUID2, params));
  },
  ulid(params) {
    return this.check(_ulid(ZodULID, params));
  },
  base64(params) {
    return this.check(_base64(ZodBase64, params));
  },
  base64url(params) {
    return this.check(_base64url(ZodBase64URL, params));
  },
  xid(params) {
    return this.check(_xid(ZodXID, params));
  },
  ksuid(params) {
    return this.check(_ksuid(ZodKSUID, params));
  },
  ipv4(params) {
    return this.check(_ipv4(ZodIPv4, params));
  },
  ipv6(params) {
    return this.check(_ipv6(ZodIPv6, params));
  },
  cidrv4(params) {
    return this.check(_cidrv4(ZodCIDRv4, params));
  },
  cidrv6(params) {
    return this.check(_cidrv6(ZodCIDRv6, params));
  },
  e164(params) {
    return this.check(_e164(ZodE164, params));
  },
  datetime(params) {
    return this.check(_isoDateTime(ZodISODateTime, params));
  },
  date(params) {
    return this.check(_isoDate(ZodISODate, params));
  },
  time(params) {
    return this.check(_isoTime(ZodISOTime, params));
  },
  duration(params) {
    return this.check(_isoDuration(ZodISODuration, params));
  }
});
function string2(params) {
  return _string(ZodString, params);
}
var ZodStringFormat = /* @__PURE__ */ $constructor("ZodStringFormat", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  _ZodString.init(inst, def);
});
var ZodISODateTime = /* @__PURE__ */ $constructor("ZodISODateTime", (inst, def) => {
  $ZodISODateTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISODate = /* @__PURE__ */ $constructor("ZodISODate", (inst, def) => {
  $ZodISODate.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISOTime = /* @__PURE__ */ $constructor("ZodISOTime", (inst, def) => {
  $ZodISOTime.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodISODuration = /* @__PURE__ */ $constructor("ZodISODuration", (inst, def) => {
  $ZodISODuration.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodEmail = /* @__PURE__ */ $constructor("ZodEmail", (inst, def) => {
  $ZodEmail.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodGUID = /* @__PURE__ */ $constructor("ZodGUID", (inst, def) => {
  $ZodGUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodUUID = /* @__PURE__ */ $constructor("ZodUUID", (inst, def) => {
  $ZodUUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodURL = /* @__PURE__ */ $constructor("ZodURL", (inst, def) => {
  $ZodURL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodEmoji = /* @__PURE__ */ $constructor("ZodEmoji", (inst, def) => {
  $ZodEmoji.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodNanoID = /* @__PURE__ */ $constructor("ZodNanoID", (inst, def) => {
  $ZodNanoID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCUID = /* @__PURE__ */ $constructor("ZodCUID", (inst, def) => {
  $ZodCUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCUID2 = /* @__PURE__ */ $constructor("ZodCUID2", (inst, def) => {
  $ZodCUID2.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodULID = /* @__PURE__ */ $constructor("ZodULID", (inst, def) => {
  $ZodULID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodXID = /* @__PURE__ */ $constructor("ZodXID", (inst, def) => {
  $ZodXID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodKSUID = /* @__PURE__ */ $constructor("ZodKSUID", (inst, def) => {
  $ZodKSUID.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodIPv4 = /* @__PURE__ */ $constructor("ZodIPv4", (inst, def) => {
  $ZodIPv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodIPv6 = /* @__PURE__ */ $constructor("ZodIPv6", (inst, def) => {
  $ZodIPv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCIDRv4 = /* @__PURE__ */ $constructor("ZodCIDRv4", (inst, def) => {
  $ZodCIDRv4.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodCIDRv6 = /* @__PURE__ */ $constructor("ZodCIDRv6", (inst, def) => {
  $ZodCIDRv6.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodBase64 = /* @__PURE__ */ $constructor("ZodBase64", (inst, def) => {
  $ZodBase64.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodBase64URL = /* @__PURE__ */ $constructor("ZodBase64URL", (inst, def) => {
  $ZodBase64URL.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodE164 = /* @__PURE__ */ $constructor("ZodE164", (inst, def) => {
  $ZodE164.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodJWT = /* @__PURE__ */ $constructor("ZodJWT", (inst, def) => {
  $ZodJWT.init(inst, def);
  ZodStringFormat.init(inst, def);
});
var ZodNumber = /* @__PURE__ */ $constructor(
  "ZodNumber",
  (inst, def) => {
    $ZodNumber.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
    inst.isFinite = true;
  },
  /* @__PURE__ */ util_exports.derived({
    minValue: (inst) => {
      const { minimum, exclusiveMinimum } = aggregateChecks(inst);
      return Math.max(minimum ?? Number.NEGATIVE_INFINITY, exclusiveMinimum ?? Number.NEGATIVE_INFINITY);
    },
    maxValue: (inst) => {
      const { maximum, exclusiveMaximum } = aggregateChecks(inst);
      return Math.min(maximum ?? Number.POSITIVE_INFINITY, exclusiveMaximum ?? Number.POSITIVE_INFINITY);
    },
    isInt: (inst) => {
      const { isInt, multipleOf } = aggregateChecks(inst);
      return !!isInt || !!multipleOf?.some(Number.isSafeInteger);
    },
    format: (inst) => aggregateChecks(inst).format ?? null
  }, {
    gt(value, params) {
      return this.check(_gt(value, params));
    },
    gte(value, params) {
      return this.check(_gte(value, params));
    },
    min(value, params) {
      return this.check(_gte(value, params));
    },
    lt(value, params) {
      return this.check(_lt(value, params));
    },
    lte(value, params) {
      return this.check(_lte(value, params));
    },
    max(value, params) {
      return this.check(_lte(value, params));
    },
    int(params) {
      return this.check(int(params));
    },
    safe(params) {
      return this.check(int(params));
    },
    positive(params) {
      return this.check(_gt(0, params));
    },
    nonnegative(params) {
      return this.check(_gte(0, params));
    },
    negative(params) {
      return this.check(_lt(0, params));
    },
    nonpositive(params) {
      return this.check(_lte(0, params));
    },
    multipleOf(value, params) {
      return this.check(_multipleOf(value, params));
    },
    step(value, params) {
      return this.check(_multipleOf(value, params));
    },
    finite() {
      return this;
    }
  })
);
var ZodNumberFormat = /* @__PURE__ */ $constructor("ZodNumberFormat", (inst, def) => {
  $ZodNumberFormat.init(inst, def);
  ZodNumber.init(inst, def);
});
function int(params) {
  return _int(ZodNumberFormat, params);
}
var ZodBoolean = /* @__PURE__ */ $constructor("ZodBoolean", (inst, def) => {
  $ZodBoolean.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
});
function boolean2(params) {
  return _boolean(ZodBoolean, params);
}
var ZodBigInt = /* @__PURE__ */ $constructor(
  "ZodBigInt",
  (inst, def) => {
    $ZodBigInt.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => bigintProcessor(inst, ctx, json, params);
  },
  /* @__PURE__ */ util_exports.derived({
    minValue: (inst) => aggregateChecks(inst).minimum ?? null,
    maxValue: (inst) => aggregateChecks(inst).maximum ?? null,
    format: (inst) => aggregateChecks(inst).format ?? null
  }, {
    gte(value, params) {
      return this.check(_gte(value, params));
    },
    min(value, params) {
      return this.check(_gte(value, params));
    },
    gt(value, params) {
      return this.check(_gt(value, params));
    },
    lt(value, params) {
      return this.check(_lt(value, params));
    },
    lte(value, params) {
      return this.check(_lte(value, params));
    },
    max(value, params) {
      return this.check(_lte(value, params));
    },
    positive(params) {
      return this.check(_gt(BigInt(0), params));
    },
    negative(params) {
      return this.check(_lt(BigInt(0), params));
    },
    nonpositive(params) {
      return this.check(_lte(BigInt(0), params));
    },
    nonnegative(params) {
      return this.check(_gte(BigInt(0), params));
    },
    multipleOf(value, params) {
      return this.check(_multipleOf(value, params));
    }
  })
);
var ZodUnknown = /* @__PURE__ */ $constructor("ZodUnknown", (inst, def) => {
  $ZodUnknown.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => unknownProcessor(inst, ctx, json, params);
});
function unknown() {
  return _unknown(ZodUnknown);
}
var ZodNever = /* @__PURE__ */ $constructor("ZodNever", (inst, def) => {
  $ZodNever.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
});
function never(params) {
  return _never(ZodNever, params);
}
var ZodDate = /* @__PURE__ */ $constructor(
  "ZodDate",
  (inst, def) => {
    $ZodDate.init(inst, def);
    ZodType.init(inst, def);
    inst._zod.processJSONSchema = (ctx, json, params) => dateProcessor(inst, ctx, json, params);
    inst.min = (value, params) => inst.check(_gte(value, params));
    inst.max = (value, params) => inst.check(_lte(value, params));
  },
  /* @__PURE__ */ util_exports.derived({
    minDate: (inst) => {
      const { minimum } = aggregateChecks(inst);
      return minimum ? new Date(minimum) : null;
    },
    maxDate: (inst) => {
      const { maximum } = aggregateChecks(inst);
      return maximum ? new Date(maximum) : null;
    }
  }, {})
);
var ZodArray = /* @__PURE__ */ $constructor("ZodArray", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodArray.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
  inst.element = def.element;
}, {
  min(n, params) {
    return this.check(_minLength(n, params));
  },
  nonempty(params) {
    return this.check(_minLength(1, params));
  },
  max(n, params) {
    return this.check(_maxLength(n, params));
  },
  length(n, params) {
    return this.check(_length(n, params));
  },
  unwrap() {
    return this.element;
  }
});
function array(element, params) {
  return _array(ZodArray, element, params);
}
var ZodObject = /* @__PURE__ */ $constructor("ZodObject", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodObjectJIT.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
  util_exports.installLazyProp(inst, "shape", (self) => self._zod.def.shape, false);
}, {
  keyof() {
    return _enum(Object.keys(this._zod.def.shape));
  },
  catchall(catchall) {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall }));
  },
  passthrough() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: unknown() }));
  },
  loose() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: unknown() }));
  },
  strict() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: never() }));
  },
  strip() {
    return this.clone(util_exports.mergeDefs(this._zod.def, { catchall: void 0 }));
  },
  extend(incoming) {
    return util_exports.extend(this, incoming);
  },
  safeExtend(incoming) {
    return util_exports.safeExtend(this, incoming);
  },
  merge(other) {
    return util_exports.merge(this, other);
  },
  pick(mask) {
    return util_exports.pick(this, mask);
  },
  omit(mask) {
    return util_exports.omit(this, mask);
  },
  partial(...args) {
    return util_exports.partial(ZodOptional, this, args[0]);
  },
  exactPartial(...args) {
    return util_exports.partial(ZodExactOptional, this, args[0], "exactPartial");
  },
  required(...args) {
    return util_exports.required(ZodNonOptional, this, args[0]);
  }
});
function object(shape, params) {
  const def = {
    type: "object",
    shape: shape ?? {},
    ...util_exports.normalizeParams(params)
  };
  return new ZodObject(def);
}
var ZodUnion = /* @__PURE__ */ $constructor("ZodUnion", (inst, def) => {
  $ZodUnion.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
  inst.options = def.options;
});
function union(options, params) {
  return new ZodUnion({
    type: "union",
    options,
    ...util_exports.normalizeParams(params)
  });
}
var ZodIntersection = /* @__PURE__ */ $constructor("ZodIntersection", (inst, def) => {
  $ZodIntersection.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
});
function intersection(left, right) {
  return new ZodIntersection({
    type: "intersection",
    left,
    right
  });
}
var ZodEnum = /* @__PURE__ */ $constructor("ZodEnum", (inst, def) => {
  $ZodEnum.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
  inst.enum = def.entries;
  inst.options = [...inst._zod.values];
  const keys = new Set(Object.keys(def.entries));
  inst.extract = (values, params) => {
    const newEntries = {};
    for (const value of values) {
      if (keys.has(value)) {
        newEntries[value] = def.entries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...util_exports.normalizeParams(params),
      entries: newEntries
    });
  };
  inst.exclude = (values, params) => {
    const newEntries = { ...def.entries };
    for (const value of values) {
      if (keys.has(value)) {
        delete newEntries[value];
      } else
        throw new Error(`Key ${value} not found in enum`);
    }
    return new ZodEnum({
      ...def,
      checks: [],
      ...util_exports.normalizeParams(params),
      entries: newEntries
    });
  };
});
function _enum(values, params) {
  const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
  return new ZodEnum({
    type: "enum",
    entries,
    ...util_exports.normalizeParams(params)
  });
}
var ZodTransform = /* @__PURE__ */ $constructor("ZodTransform", (inst, def) => {
  _ensureDefaultMemoizer();
  $ZodTransform.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
  inst._zod.parse = (payload, _ctx) => {
    if (_ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(util_exports.issue(issue2, payload.value, def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        if (!("input" in _issue))
          _issue.input = payload.value;
        _issue.inst ?? (_issue.inst = inst);
        payload.issues.push(util_exports.issue(_issue));
      }
    };
    const output = def.transform(payload.value, payload);
    if (output instanceof Promise) {
      return output.then((output2) => {
        payload.value = output2;
        return payload;
      });
    }
    payload.value = output;
    return payload;
  };
});
function transform(fn) {
  return new ZodTransform({
    type: "transform",
    transform: fn
  });
}
var ZodOptional = /* @__PURE__ */ $constructor("ZodOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function optional(innerType) {
  return new ZodOptional({
    type: "optional",
    innerType
  });
}
var ZodExactOptional = /* @__PURE__ */ $constructor("ZodExactOptional", (inst, def) => {
  $ZodExactOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function exactOptional(innerType) {
  return new ZodExactOptional({
    type: "optional",
    innerType
  });
}
var ZodNullable = /* @__PURE__ */ $constructor("ZodNullable", (inst, def) => {
  $ZodNullable.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nullable(innerType) {
  return new ZodNullable({
    type: "nullable",
    innerType
  });
}
var ZodDefault = /* @__PURE__ */ $constructor("ZodDefault", (inst, def) => {
  $ZodDefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeDefault = inst.unwrap;
});
function _default(innerType, defaultValue) {
  return new ZodDefault({
    type: "default",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
    }
  });
}
var ZodPrefault = /* @__PURE__ */ $constructor("ZodPrefault", (inst, def) => {
  $ZodPrefault.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function prefault(innerType, defaultValue) {
  return new ZodPrefault({
    type: "prefault",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : util_exports.shallowClone(defaultValue);
    }
  });
}
var ZodNonOptional = /* @__PURE__ */ $constructor("ZodNonOptional", (inst, def) => {
  $ZodNonOptional.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function nonoptional(innerType, params) {
  return new ZodNonOptional({
    type: "nonoptional",
    innerType,
    ...util_exports.normalizeParams(params)
  });
}
var ZodCatch = /* @__PURE__ */ $constructor("ZodCatch", (inst, def) => {
  $ZodCatch.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
  inst.removeCatch = inst.unwrap;
});
function _catch(innerType, catchValue) {
  return new ZodCatch({
    type: "catch",
    innerType,
    catchValue: typeof catchValue === "function" ? catchValue : util_exports.constantCatch(catchValue)
  });
}
var ZodPipe = /* @__PURE__ */ $constructor("ZodPipe", (inst, def) => {
  $ZodPipe.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
  inst.in = def.in;
  inst.out = def.out;
});
function pipe(in_, out2) {
  return new ZodPipe({
    type: "pipe",
    in: in_,
    out: out2
    // ...util.normalizeParams(params),
  });
}
var ZodReadonly = /* @__PURE__ */ $constructor("ZodReadonly", (inst, def) => {
  $ZodReadonly.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
  inst.unwrap = () => inst._zod.def.innerType;
});
function readonly(innerType) {
  return new ZodReadonly({
    type: "readonly",
    innerType
  });
}
var ZodCustom = /* @__PURE__ */ $constructor("ZodCustom", (inst, def) => {
  $ZodCustom.init(inst, def);
  ZodType.init(inst, def);
  inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
});
function refine(fn, _params = {}) {
  return _refine(ZodCustom, fn, _params);
}
function superRefine(fn, params) {
  return _superRefine(fn, params);
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/coerce.js
var coerce_exports = {};
__export(coerce_exports, {
  bigint: () => bigint2,
  boolean: () => boolean3,
  date: () => date2,
  number: () => number2,
  string: () => string3
});
function string3(params) {
  return _coercedString(ZodString, params);
}
function number2(params) {
  return _coercedNumber(ZodNumber, params);
}
function boolean3(params) {
  return _coercedBoolean(ZodBoolean, params);
}
function bigint2(params) {
  return _coercedBigint(ZodBigInt, params);
}
function date2(params) {
  return _coercedDate(ZodDate, params);
}

// lib/api-zod/src/generated/api.ts
var HealthCheckResponse = object({
  "status": string2()
});
var GetSponsorRewardStatusResponse = object({
  "serverTime": coerce_exports.date(),
  "adFreeEntitled": boolean2(),
  "lastClaimedAt": coerce_exports.date().nullable(),
  "cooldownUntil": coerce_exports.date().nullable()
});
var ClaimAdFreeSponsorRewardResponse = object({
  "transactionId": string2()
});

// lib/api-zod/src/shop.ts
var CASH_SHOP_PACKS = [
  {
    identifier: "club_empire_cash_small_v1",
    key: "small_investment",
    name: "Small Investment",
    rewardMinutes: 12
  },
  {
    identifier: "club_empire_cash_club_v1",
    key: "club_investment",
    name: "Club Investment",
    rewardMinutes: 30
  },
  {
    identifier: "club_empire_cash_major_v1",
    key: "major_investment",
    name: "Major Investment",
    rewardMinutes: 70
  },
  {
    identifier: "club_empire_cash_elite_v1",
    key: "elite_investment",
    name: "Elite Investment",
    rewardMinutes: 150
  },
  {
    identifier: "club_empire_cash_empire_v1",
    key: "empire_investment",
    name: "Empire Investment",
    rewardMinutes: 340
  }
];
var CASH_SHOP_REFERENCE_RATE_FLOOR = 4.45;
var CASH_SHOP_MAX_REWARD = 2e9;
function findCashShopPack(productId) {
  return CASH_SHOP_PACKS.find((pack) => pack.identifier === productId);
}
function calculateCashShopReward(productId, netCashPerMinute) {
  const pack = findCashShopPack(productId);
  if (!pack || !Number.isFinite(netCashPerMinute)) return void 0;
  const referenceRate = Math.max(CASH_SHOP_REFERENCE_RATE_FLOOR, netCashPerMinute);
  const cashAmount = Math.round(referenceRate * pack.rewardMinutes);
  if (!Number.isSafeInteger(cashAmount) || cashAmount < 1 || cashAmount > CASH_SHOP_MAX_REWARD) {
    return void 0;
  }
  return { cashAmount, referenceRate, rewardMinutes: pack.rewardMinutes };
}

// artifacts/club-empire/game/playerNames.ts
var words = (value) => value.split("|");
var NAME_POOLS = [
  {
    country: "DK",
    label: "Denmark",
    culture: "Danish",
    given: words("Mikkel|Magnus|Frederik|Christian|Emil|Viktor|William|Oscar|Oliver|Noah|Lucas|Elias|Valdemar|Malthe|Lauge|Villads|Aksel|August|Johan|Anton|Alfred|Carl|S\xF8ren|Anders|Jesper|Kasper|Rasmus|Nikolaj|Mathias|Tobias"),
    family: words("Jensen|Nielsen|Hansen|Pedersen|Andersen|Christensen|Larsen|S\xF8rensen|Rasmussen|J\xF8rgensen|Petersen|Madsen|Kristensen|Olsen|Thomsen|Christiansen|Poulsen|Johansen|M\xF8ller|Mortensen|Knudsen|Jakobsen|Jacobsen|Lund|Holm|Berg|Vestergaard|N\xF8rgaard|Henriksen|Lauridsen")
  },
  {
    country: "GB",
    label: "United Kingdom",
    culture: "English",
    given: words("Oliver|George|Arthur|Harry|Jack|Henry|Charlie|Thomas|Alfie|Freddie|Theo|William|Edward|James|Joshua|Samuel|Daniel|Benjamin|Alexander|Joseph|Jacob|Archie|Harrison|Stanley|Toby|Reuben|Nathan|Elliot|Finley|Lewis"),
    family: words("Smith|Jones|Taylor|Brown|Williams|Wilson|Johnson|Davies|Robinson|Wright|Thompson|Evans|Walker|White|Roberts|Green|Hall|Wood|Jackson|Clarke|Harris|Edwards|Turner|Martin|Cooper|Hill|Ward|Morris|Moore|Clark")
  },
  {
    country: "DE",
    label: "Germany",
    culture: "German",
    given: words("Lukas|Leon|Finn|Paul|Jonas|Elias|Noah|Felix|Ben|Maximilian|Julian|Emil|Anton|Oskar|Moritz|Johannes|Jakob|Niklas|Florian|Matthias|Tobias|Philipp|Simon|David|Sebastian|Fabian|Henrik|Lennard|Jannik|Vincent"),
    family: words("M\xFCller|Schmidt|Schneider|Fischer|Weber|Meyer|Wagner|Becker|Schulz|Hoffmann|Sch\xE4fer|Koch|Bauer|Richter|Klein|Wolf|Schr\xF6der|Neumann|Schwarz|Zimmermann|Braun|Kr\xFCger|Hofmann|Hartmann|Lange|Schmitt|Werner|Schmitz|Krause|Meier")
  },
  {
    country: "FR",
    label: "France",
    culture: "French",
    given: words("Gabriel|Rapha\xEBl|L\xE9o|Louis|Arthur|Jules|Hugo|Ma\xEBl|Noah|Adam|Lucas|Liam|Sacha|Gabin|Nathan|Aaron|Mohamed|Paul|\xC9den|Tom|No\xE9|Mathis|Ethan|Isaac|Victor|Antoine|Cl\xE9ment|Baptiste|\xC9tienne|Th\xE9o"),
    family: words("Martin|Bernard|Thomas|Petit|Robert|Richard|Durand|Dubois|Moreau|Laurent|Simon|Michel|Lefebvre|Leroy|Roux|David|Bertrand|Morel|Fournier|Girard|Bonnet|Dupont|Lambert|Fontaine|Rousseau|Vincent|Muller|Lef\xE8vre|Faure|Andr\xE9")
  },
  {
    country: "ES",
    label: "Spain",
    culture: "Spanish",
    twoFamilies: true,
    given: words("Alejandro|\xC1lvaro|Andr\xE9s|\xC1ngel|Antonio|Carlos|C\xE9sar|Cristian|Daniel|David|Diego|Eduardo|Emilio|Enrique|Esteban|Felipe|Fernando|Francisco|Gabriel|Gonzalo|Guillermo|H\xE9ctor|Hugo|Ignacio|Ismael|Iv\xE1n|Jaime|Javier|Jes\xFAs|Joaqu\xEDn|Jorge|Jos\xE9|Juan|Julio|Leo|Lucas|Luis|Manuel|Marcos|Mario|Mart\xEDn|Mateo|Mat\xEDas|Miguel|Nicol\xE1s|\xD3scar|Pablo|Pedro|Rafael|Ram\xF3n|Ra\xFAl|Ricardo|Roberto|Rodrigo|Rub\xE9n|Salvador|Samuel|Santiago|Sergio|Tom\xE1s|Valent\xEDn|Vicente|V\xEDctor|Adri\xE1n"),
    family: words("Garc\xEDa|Fern\xE1ndez|Gonz\xE1lez|Rodr\xEDguez|L\xF3pez|Mart\xEDnez|S\xE1nchez|P\xE9rez|G\xF3mez|Mart\xEDn|Jim\xE9nez|Ruiz|Hern\xE1ndez|D\xEDaz|Moreno|Mu\xF1oz|\xC1lvarez|Romero|Alonso|Guti\xE9rrez|Navarro|Torres|Dom\xEDnguez|V\xE1zquez|Ramos|Gil|Ram\xEDrez|Serrano|Blanco|Molina|Morales|Su\xE1rez|Ortega|Delgado|Castro|Ortiz|Rubio|Mar\xEDn|Sanz|N\xFA\xF1ez|Iglesias|Medina|Garrido|Cort\xE9s|Castillo|Santos|Lozano|Guerrero|Cano|Prieto|M\xE9ndez|Cruz|Calvo|Gallego|Vidal|Le\xF3n|Herrera|M\xE1rquez|Pe\xF1a|Flores|Cabrera|Campos|Vega|Fuentes")
  },
  {
    country: "PT",
    label: "Portugal",
    culture: "Portuguese",
    given: words("Jo\xE3o|Francisco|Afonso|Duarte|Tom\xE1s|Louren\xE7o|Santiago|Gabriel|Martim|Rodrigo|Guilherme|Miguel|Pedro|Rafael|Tiago|Diogo|Ant\xF3nio|Jos\xE9|Manuel|David|Leonardo|Sim\xE3o|Salvador|Vicente|Vasco|Gon\xE7alo|Henrique|Lu\xEDs|Rui|Nuno"),
    family: words("Silva|Santos|Ferreira|Pereira|Oliveira|Costa|Rodrigues|Martins|Jesus|Sousa|Fernandes|Gon\xE7alves|Gomes|Lopes|Marques|Alves|Almeida|Ribeiro|Pinto|Carvalho|Teixeira|Moreira|Correia|Mendes|Nunes|Soares|Vieira|Monteiro|Cardoso|Rocha")
  },
  {
    country: "BR",
    label: "Brazil",
    culture: "Brazilian Portuguese",
    given: words("Arthur|Bernardo|Heitor|Davi|Gabriel|Samuel|Pedro|Lucas|Matheus|Rafael|Gustavo|Felipe|Thiago|Vin\xEDcius|Bruno|Caio|Enzo|Lorenzo|Murilo|Breno|Danilo|Eduardo|Henrique|Igor|Leandro|Marcelo|Ot\xE1vio|Renato|V\xEDtor|Wesley"),
    family: words("da Silva|dos Santos|de Oliveira|de Souza|Rodrigues|Ferreira|Alves|Pereira|Lima|Gomes|Costa|Ribeiro|Martins|Carvalho|Almeida|Lopes|Soares|Fernandes|Vieira|Barbosa|Rocha|Dias|Nascimento|Andrade|Moreira|Nunes|Marques|Machado|Freitas|Cardoso")
  },
  {
    country: "JP",
    label: "Japan",
    culture: "Japanese, romanized",
    familyFirst: true,
    given: words("Haruto|Yuto|Sota|Yuki|Hayato|Ren|Minato|Haru|Riku|Kaito|Asahi|Itsuki|Sora|Hinata|Tsubasa|Takumi|Daiki|Ryota|Shota|Kenta|Naoki|Takuya|Hiroki|Yusuke|Kosuke|Shun|Keita|Taichi|Masato|Akira"),
    family: words("Sato|Suzuki|Takahashi|Tanaka|Watanabe|Ito|Yamamoto|Nakamura|Kobayashi|Kato|Yoshida|Yamada|Sasaki|Yamaguchi|Matsumoto|Inoue|Kimura|Hayashi|Shimizu|Yamazaki|Mori|Abe|Ikeda|Hashimoto|Ishikawa|Yamashita|Ogawa|Ishii|Hasegawa|Goto")
  },
  {
    country: "KR",
    label: "South Korea",
    culture: "Korean, romanized",
    familyFirst: true,
    given: words("Min-jun|Seo-jun|Do-yun|Ye-jun|Si-woo|Ha-jun|Ju-won|Ji-ho|Ji-hu|Jun-seo|Jun-woo|Do-hyun|Hyun-woo|Ji-hun|Woo-jin|Sun-woo|Jun-hyuk|Hyun-jun|Min-seok|Seung-hyun|Sung-min|Jae-hyun|Dong-hyun|Tae-hyun|Young-jun|Ji-sung|Seung-woo|Jae-min|Min-ho|Tae-min"),
    family: words("Kim|Lee|Park|Choi|Jung|Kang|Cho|Yoon|Jang|Lim|Han|Oh|Seo|Shin|Kwon|Hwang|Ahn|Song|Ryu|Hong|Jeon|Moon|Yang|Son|Baek|Heo|Nam|Shim|Noh|Ha")
  },
  {
    country: "CN",
    label: "China",
    culture: "Mandarin Chinese, pinyin",
    familyFirst: true,
    given: words("Wei|Jun|Lei|Tao|Hao|Jie|Peng|Bin|Feng|Ming|Qiang|Bo|Chao|Cheng|Dong|Gang|Guang|Hai|Hong|Jian|Kai|Liang|Long|Ning|Ping|Qiangsheng|Rui|Sheng|Tian|Yong"),
    family: words("Wang|Li|Zhang|Liu|Chen|Yang|Zhao|Huang|Zhou|Wu|Xu|Sun|Hu|Zhu|Gao|Lin|He|Guo|Ma|Luo|Liang|Song|Zheng|Xie|Han|Tang|Feng|Yu|Dong|Xiao")
  },
  {
    country: "NG",
    label: "Nigeria",
    culture: "Yoruba",
    given: words("Adeola|Adekunle|Ademola|Adebayo|Adedeji|Adegoke|Adeyemi|Akin|Akinola|Akinwale|Ayodeji|Ayotunde|Babatunde|Femi|Folarin|Gbenga|Kayode|Kehinde|Kunle|Lekan|Olamide|Olumide|Oluwaseun|Oluwafemi|Oluwatobi|Oluwatoyin|Segun|Taiwo|Tunde|Wale"),
    family: words("Adebisi|Adebayo|Adedoyin|Adegbite|Adekunle|Adeleke|Ademola|Adeniran|Adeniyi|Adesanya|Adesina|Adeyemi|Ajayi|Akinbiyi|Akinola|Akinsola|Akinwale|Alabi|Aremu|Awolowo|Babajide|Balogun|Bamgbose|Daramola|Fagbenle|Falade|Lawal|Ogundele|Ogunleye|Olatunji")
  }
];
var COUNTRY_LABELS = Object.freeze({
  ZZ: "Unspecified nationality",
  ...Object.fromEntries(NAME_POOLS.map((pool) => [pool.country, pool.label]))
});

// artifacts/club-empire/game/playerIdentity.ts
var NameSpaceExhaustedError = class extends Error {
};
var normalizePlayerName = (name) => name.normalize("NFKC").trim().replace(/\s+/gu, " ").toUpperCase().toLowerCase().normalize("NFKC");
function identityHash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  value ^= value >>> 16;
  return value >>> 0;
}
var poolSize = (pool) => pool.given.length * pool.family.length * (pool.twoFamilies ? pool.family.length - 1 : 1);
function identityAt(pool, index) {
  if (!Number.isSafeInteger(index) || index < 0 || index >= poolSize(pool)) throw new Error("Invalid player-name index.");
  const given = pool.given[index % pool.given.length];
  const familyIndex = Math.floor(index / pool.given.length);
  const first = familyIndex % pool.family.length;
  let family = pool.family[first];
  if (pool.twoFamilies) {
    const second = Math.floor(familyIndex / pool.family.length);
    family += ` ${pool.family[second >= first ? second + 1 : second]}`;
  }
  return { name: pool.familyFirst ? `${family} ${given}` : `${given} ${family}`, nationality: pool.country };
}
var gcd = (a, b) => {
  while (b) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a;
};
function generatePlayerIdentity(seed, id, occupied, pools = NAME_POOLS) {
  if (!Number.isSafeInteger(seed) || seed < 0 || !Number.isSafeInteger(id) || id < 0) throw new Error("Invalid player identity seed or ID.");
  const hash = identityHash(`${seed}:${id}`);
  const preferred = hash % pools.length;
  for (let country = 0; country < pools.length; country++) {
    const pool = pools[(preferred + country) % pools.length];
    const size = poolSize(pool);
    if (!size) continue;
    let stride = 1 + identityHash(`${hash}:${pool.country}:stride`) % size;
    while (gcd(stride, size) !== 1) stride = stride % size + 1;
    let position = identityHash(`${hash}:${pool.country}:offset`) % size;
    for (let tried = 0; tried < size; tried++, position = (position + stride) % size) {
      const identity = identityAt(pool, position);
      if (!occupied.has(normalizePlayerName(identity.name))) return identity;
    }
  }
  throw new NameSpaceExhaustedError("No unique player names remain. No recruit was charged or added; your stored save has not been overwritten.");
}

// artifacts/club-empire/game/offices.ts
var OFFICES = [
  { key: "recruitment", name: "Recruitment Office", department: 0, effect: "Automatic Children recruitment. Manual recruitment stays available." },
  { key: "hr", name: "HR Office", department: 1, effect: "10% cheaper coach hiring; 5% lower coach wages. Not senior wages." },
  { key: "finance", name: "Finance Office", department: 1, effect: "5% lower building upkeep." },
  { key: "scouting", name: "Scouting Office", department: 2, effect: "20% more automatic recruits per unit of time, when there is capacity." },
  { key: "maintenance", name: "Maintenance Office", department: 2, effect: "10% lower player maintenance." },
  { key: "marketing", name: "Marketing Office", department: 3, effect: "10% higher positive fan gains. Losses and the fan ceiling stay unchanged." },
  { key: "sponsorship", name: "Sponsorship Office", department: 3, effect: "10% higher passive sponsorship and top-three season sponsorship. No extra multiplier on ads, IAP or free sponsor claims." },
  { key: "ticket", name: "Ticket Office", department: 4, effect: "5% higher regular and VIP ticket revenue." },
  { key: "commercial", name: "Commercial Office", department: 4, effect: "10% higher merchandise sale prices. Food and drink stay unchanged." },
  { key: "logistics", name: "Logistics Office", department: 4, effect: "10% cheaper stock purchases, including restocking." },
  { key: "headquarters", name: "Club Headquarters", department: 4, effect: "A further 5% off wages, player maintenance, building upkeep and match cleaning, after other discounts. No discount on investments, training, recruitment or stock." }
];
var OFFICE_KEYS = OFFICES.map((o) => o.key);
var ownsOffice = (g, key) => g.offices?.[key] === true || key === "recruitment" && g.facilities.recruitment > 0;
var officePrice = (g, key) => key === "recruitment" ? g.config.prices.recruitment : g.config.officePrices[key];
function officeReason(g, key) {
  const office = OFFICES.find((o) => o.key === key);
  if (!office) return "Unknown office.";
  if (ownsOffice(g, key)) return "Permanently owned.";
  if (!g.unlocked[office.department]) return `Open ${DEPARTMENTS[office.department]} first.`;
  if (key === "headquarters" && OFFICES.some((o) => o.key !== key && !ownsOffice(g, o.key))) return "Own all ten offices first.";
  const price2 = officePrice(g, key);
  if (g.cash < 0 || g.cash < price2) return `Need $${price2.toFixed(2)} available club cash.`;
  return "";
}
var runningCostFactor = (g) => ownsOffice(g, "headquarters") ? 1 - g.config.officeEffects.headquarters : 1;
var officeDiscount = (g, key, effect) => ownsOffice(g, key) ? 1 - g.config.officeEffects[effect] : 1;
var officeBoost = (g, key, effect) => ownsOffice(g, key) ? 1 + g.config.officeEffects[effect] : 1;

// artifacts/club-empire/game/engine.ts
var STADIUM_KEYS = ["north", "south", "east", "west", "vip", "toilets", "food", "shop", "parking", "staff", "marketing"];
var STANDS = ["north", "south", "east", "west"];
var GOODS = [
  { key: "water", name: "Water", kind: "food" },
  { key: "soda", name: "Soda", kind: "food" },
  { key: "beer", name: "Beer", kind: "food" },
  { key: "hotdog", name: "Hot dogs", kind: "food" },
  { key: "burger", name: "Burgers", kind: "food" },
  { key: "scarf", name: "Scarves", kind: "shop" },
  { key: "cap", name: "Caps", kind: "shop" },
  { key: "shirt", name: "Club shirts", kind: "shop" }
];
var emptyStock = () => ({ water: 0, soda: 0, beer: 0, hotdog: 0, burger: 0, scarf: 0, cap: 0, shirt: 0 });
var towns = ["Riverside", "Oakfield", "Harbor", "Kingsbridge", "Millbrook", "Ashford", "Northgate", "Westbury", "Stonehill", "Lakeside", "Redcliff", "Brightwater", "Elmwood", "Granite", "Foxley", "Highfield", "Marston", "Crownhill", "Bayview", "Thornton", "Sunvale", "Copperton", "Wexley", "Pinecrest"];
var suffixes = ["United", "Rovers", "Athletic", "Town", "City", "Wanderers", "Albion", "FC", "Rangers", "Celtic"];
var kitColors = ["#D7263D", "#1B998B", "#2E86DE", "#F46036", "#6A4C93", "#E9B44C", "#3D5A80", "#8AC926", "#FF5D8F", "#0B3954", "#C1292E", "#00A6A6"];
var clone2 = (g) => JSON.parse(JSON.stringify(g));
var clamp = (n, a, b) => Math.max(a, Math.min(b, n));
function rand(g) {
  let t = g.rng = g.rng + 1831565813 >>> 0;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function poisson(g, lambda) {
  const limit = Math.exp(-lambda);
  let k = 0, p = 1;
  do {
    k++;
    p *= rand(g);
  } while (p > limit && k < 12);
  return k - 1;
}
function addEvent(g, kind, title, text, amount) {
  g.events.push({ id: ++g.eventId, kind, title, text, amount });
  if (g.events.length > 30) g.events.splice(0, g.events.length - 30);
}
var moneyMult = (g) => Math.pow(g.config.moneyGrowth, Math.max(0, g.config.divisions - g.league.division));
var divisionStrength = (g, division = g.league.division) => g.config.divisionBase * Math.pow(g.config.divisionSteepness, Math.max(0, g.config.divisions - division)) * g.league.growth;
var seasonStrength = (g) => Math.max(divisionStrength(g), clubStrength(g) * g.config.opponentMatch);
function clubStrength(g) {
  const levels = g.players.filter((p) => p.department === 4).map((p) => p.level).sort((a, b) => b - a).slice(0, 11);
  if (!levels.length) return 0.1;
  const entry = Math.min(g.config.promotion[3], DEFAULT_CONFIG.promotion[3]);
  const avg = levels.reduce((n, l) => n + Math.max(1, l - entry + 1), 0) / levels.length;
  return Math.max(0.1, avg * Math.sqrt(levels.length / 11));
}
var expectedGoals = (a, b) => clamp(1.35 * Math.pow(a / Math.max(0.05, b), 0.9), 0.08, 6);
function sortTable(rows) {
  return [...rows].sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf || Number(b.club) - Number(a.club));
}
function makeOpponents(g) {
  const n = Math.max(2, g.config.teamsPerDivision) - 1;
  const used = /* @__PURE__ */ new Set([g.club.name]);
  const out2 = [];
  const base2 = seasonStrength(g);
  for (let i = 0; i < n; i++) {
    let name = "";
    for (let tries = 0; tries < 30 && (!name || used.has(name)); tries++) name = `${towns[Math.floor(rand(g) * towns.length)]} ${suffixes[Math.floor(rand(g) * suffixes.length)]}`;
    used.add(name);
    out2.push({ name, color: kitColors[Math.floor(rand(g) * kitColors.length)], strength: base2 * (0.7 + 0.6 * (n === 1 ? 0.5 : i / (n - 1))) * (0.92 + rand(g) * 0.16) });
  }
  for (let i = out2.length - 1; i > 0; i--) {
    const j = Math.floor(rand(g) * (i + 1));
    [out2[i], out2[j]] = [out2[j], out2[i]];
  }
  return out2;
}
var emptyRow = (name, color, club) => ({ name, color, club, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
function newSeason(g) {
  g.league.opponents = makeOpponents(g);
  g.league.table = [emptyRow(g.club.name, g.club.primary, true), ...g.league.opponents.map((o) => emptyRow(o.name, o.color, false))];
  g.league.round = 0;
}
function record(row, gf, ga) {
  row.p++;
  row.gf += gf;
  row.ga += ga;
  if (gf > ga) {
    row.w++;
    row.pts += 3;
  } else if (gf === ga) {
    row.d++;
    row.pts++;
  } else row.l++;
}
var fanCeiling = (g) => g.config.fanBase * moneyMult(g);
var standLevels = (g) => STANDS.reduce((n, k) => n + g.stadium[k], 0);
var stadiumCapacity = (g) => g.config.baseCapacity + standLevels(g) * g.config.standCapacity;
function matchdayForecast(g) {
  const c = g.config, s = g.stadium;
  const capacity = stadiumCapacity(g);
  const demand = Math.floor(g.fans * c.fanAttendance * (g.campaign ? 1 + c.campaignBoost : 1));
  const attendance = Math.max(0, Math.min(capacity, demand));
  const need = Math.max(1, attendance);
  const cover = {
    toilets: (c.baseService + s.toilets * c.serviceCapacity) / need,
    food: (c.baseService + s.food * c.serviceCapacity) / need,
    parking: (20 + s.parking * c.parkingPerLevel) / Math.max(1, attendance * c.parkingRatio),
    staff: (100 + s.staff * c.staffCapacity) / need
  };
  const satisfaction = Object.values(cover).reduce((n, v) => n + Math.min(1, v), 0) / 4;
  const warnings = [];
  if (demand > capacity) warnings.push(`Sold out: ${demand - capacity} fans turned away. Build stands.`);
  if (cover.toilets < 0.8) warnings.push("Long toilet queues. Build toilets.");
  if (cover.food < 0.8) warnings.push("Food stalls sold out early. Add food stalls.");
  if (cover.parking < 0.8) warnings.push("Parking is full. Expand parking.");
  if (cover.staff < 0.8) warnings.push("Too few stewards. Hire staff.");
  return { capacity, demand, attendance, cover, satisfaction, warnings };
}
var stadiumPriceKey = (k) => STANDS.includes(k) ? "stand" : k;
function stadiumPrice(g, key) {
  return Math.ceil(g.config.prices[stadiumPriceKey(key)] * Math.pow(g.config.costGrowth, g.stadium[key]));
}
var campaignPrice = (g) => Math.ceil(g.config.prices.campaign * moneyMult(g));
function createGame(now = Date.now()) {
  const identitySeed = identityHash(`new-club:${now}`);
  const players = [];
  const occupied = /* @__PURE__ */ new Set();
  for (let id = 1; id <= 5; id++) {
    const identity = generatePlayerIdentity(identitySeed, id, occupied);
    players.push({ id, ...identity, department: 0, team: 0, level: 1 });
    occupied.add(normalizePlayerName(identity.name));
  }
  const g = {
    version: 2,
    club: { name: "Evergreen FC", shortName: "EFC", primary: "#147D50", secondary: "#FFD466", crest: "shield" },
    cash: 25,
    players,
    teams: [1, 0, 0, 0, 0],
    unlocked: [true, false, false, false, false],
    facilities: { coaches: 1, balls: 5, equipment: 5, lockers: 1, pitch: 1, clubhouse: 1, recruitment: 0, social: 0 },
    stadium: { north: 0, south: 0, east: 0, west: 0, vip: 0, toilets: 0, food: 0, shop: 0, parking: 0, staff: 0, marketing: 0 },
    stadiumOwned: false,
    offices: {},
    recruitmentPaused: false,
    fans: DEFAULT_CONFIG.startingFans,
    campaign: false,
    sponsorReadyAt: 0,
    problemStreak: 0,
    league: { division: DEFAULT_CONFIG.divisions, season: 1, round: 0, matchTimer: 0, growth: 1, opponents: [], table: [], reports: [], history: [], best: DEFAULT_CONFIG.divisions },
    events: [],
    eventId: 0,
    rng: (now >>> 0 ^ 2654435769) >>> 0,
    identitySeed,
    claimed: [],
    activeSeconds: 0,
    recruitProgress: 0,
    lastSeen: now,
    nextId: 6,
    shopReceiptIds: [],
    testAdClaimedAt: 0,
    cashShopRateHistory: [],
    stock: emptyStock(),
    config: JSON.parse(JSON.stringify(DEFAULT_CONFIG))
  };
  newSeason(g);
  return g;
}
var count = (g, d) => g.players.filter((p) => d === void 0 || p.department === d).length;
var teamCount = (g, d, team) => g.players.filter((p) => p.department === d && p.team === team).length;
function capacities(g) {
  const f = g.facilities;
  const values = { coaches: f.coaches * 5, balls: f.balls, equipment: f.equipment, lockers: f.lockers * 10, pitch: f.pitch * 10, clubhouse: f.clubhouse * 10 };
  const teams = g.teams.reduce((n, t, d) => n + t * g.config.teamSize[d], 0);
  return { ...values, teams, total: Math.min(...Object.values(values)) };
}
function leagueEligibility(g) {
  const minimum = 11;
  const seniorCount = count(g, 4);
  const shortfall = Math.max(0, minimum - seniorCount);
  const reason = !g.unlocked[4] ? "Open Senior and develop your first senior squad." : shortfall ? `Develop ${shortfall} more senior player${shortfall === 1 ? "" : "s"} (${seniorCount}/${minimum}).` : count(g) > capacities(g).total ? "Restore coaches and shared facilities for your whole squad." : !g.stadiumOwned ? "Build your Senior stadium to register for the league." : "";
  return { eligible: reason === "", minimum, seniorCount, shortfall, reason };
}
function organizeTeams(g) {
  for (let d = 0; d < 5; d++) {
    const players = g.players.filter((p) => p.department === d);
    const size = Math.min(d === 4 ? 25 : Infinity, g.config.teamSize[d]);
    const required2 = Math.ceil(players.length / size);
    g.teams[d] = d === 4 ? g.unlocked[d] ? 1 : 0 : Math.max(g.teams[d], required2, g.unlocked[d] ? 1 : 0);
    players.forEach((p, i) => {
      p.team = Math.floor(i / size);
    });
  }
}
function economy(g) {
  const c = g.config, f = g.facilities, s = g.stadium;
  const fees = g.players.reduce((n, p) => n + c.fees[p.department], 0);
  const sponsors = s.marketing * c.sponsorPerMarketing * moneyMult(g) * officeBoost(g, "sponsorship", "sponsors");
  const social = f.social * c.socialIncome * moneyMult(g);
  const income = fees + sponsors + social;
  const seniorWages = g.players.reduce((n, p) => n + seniorWage(g, p), 0);
  const wages = (f.coaches * c.coachWage * officeDiscount(g, "hr", "coachWage") + s.staff * c.staffWage) * runningCostFactor(g) + seniorWages;
  const maintenance = g.players.length * c.maintenancePerPlayer * officeDiscount(g, "maintenance", "maintenance") * runningCostFactor(g);
  const upkeep = c.facilityUpkeep * (1 + (g.recruitmentPaused ? 0 : f.recruitment)) * officeDiscount(g, "finance", "facilityUpkeep") * runningCostFactor(g);
  const expenses = wages + maintenance + upkeep;
  return { income, fees, sponsors, social, wages, seniorWages, maintenance, upkeep, expenses, net: income - expenses };
}
var CASH_SHOP_RATE_WINDOW_SECONDS = 60 * 60;
var CASH_SHOP_RATE_SAMPLE_INTERVAL_SECONDS = 60;
function cashShopReferenceRate(g) {
  const recent = (g.cashShopRateHistory ?? []).filter(
    (sample) => Number.isFinite(sample.activeSeconds) && Number.isFinite(sample.netCashPerMinute) && sample.activeSeconds <= g.activeSeconds && g.activeSeconds - sample.activeSeconds <= CASH_SHOP_RATE_WINDOW_SECONDS
  ).map((sample) => sample.netCashPerMinute).sort((a, b) => a - b);
  const rates = recent.length ? recent : [economy(g).net];
  const middle = Math.floor(rates.length / 2);
  const median = rates.length % 2 ? rates[middle] : (rates[middle - 1] + rates[middle]) / 2;
  return Math.max(CASH_SHOP_REFERENCE_RATE_FLOOR, median);
}
function recordCashShopRateSample(g) {
  const latest = g.cashShopRateHistory.at(-1);
  if (latest && g.activeSeconds - latest.activeSeconds < CASH_SHOP_RATE_SAMPLE_INTERVAL_SECONDS) {
    return;
  }
  g.cashShopRateHistory = [
    ...g.cashShopRateHistory.filter(
      (sample) => g.activeSeconds - sample.activeSeconds <= CASH_SHOP_RATE_WINDOW_SECONDS
    ),
    { activeSeconds: g.activeSeconds, netCashPerMinute: economy(g).net }
  ].slice(-60);
}
var seniorAge = (g, p) => p.age ?? g.config.seniorStartAge;
function seniorWage(g, p) {
  if (p.department !== 4) return 0;
  const seasons = Math.max(0, seniorAge(g, p) - g.config.seniorStartAge);
  return p.level * g.config.seniorWage * Math.pow(1 + g.config.seniorWageRaise, seasons) * runningCostFactor(g);
}
var retiringPlayers = (g) => g.players.filter((p) => p.department === 4 && p.retiring);
function retirementChance(g, age) {
  const r = g.config.retirementRisk, i = age - g.config.retirementFromAge;
  return i < 0 ? 0 : r[Math.min(i, r.length - 1)];
}
function seasonCareers(g) {
  for (const p of retiringPlayers(g)) addEvent(g, "season", `${p.name} retired`, `Retired at ${seniorAge(g, p)} after ${seniorAge(g, p) - g.config.seniorStartAge + 1} senior seasons.`);
  g.players = g.players.filter((p) => !(p.department === 4 && p.retiring));
  for (const p of g.players) {
    if (p.department !== 4) continue;
    p.age = seniorAge(g, p) + 1;
    if (rand(g) < retirementChance(g, p.age)) {
      p.retiring = true;
      addEvent(g, "warning", "Retirement announced", `${p.name} (${p.age}) will retire after this season. Develop a replacement in time.`);
    }
  }
}
var goodKind = (k) => GOODS.find((x) => x.key === k).kind;
var stockCapacity = (g, k) => (goodKind(k) === "food" ? g.stadium.food : g.stadium.shop) * g.config.stockPerLevel;
var goodBuyPrice = (g, k) => g.config.goodsBuy[k] * moneyMult(g) * officeDiscount(g, "logistics", "stockBuy");
var goodSellPrice = (g, k) => g.config.goodsSell[k] * moneyMult(g) * (goodKind(k) === "shop" ? officeBoost(g, "commercial", "merchandise") : 1);
function servedFans(g, attendance = matchdayForecast(g).attendance) {
  const f = matchdayForecast(g), staff = Math.min(1, f.cover.staff), cap = g.config.serviceCapacity;
  return { food: Math.floor(Math.min(attendance, g.stadium.food * cap) * staff), shop: Math.floor(Math.min(attendance, g.stadium.shop * cap) * staff) };
}
function expectedDemand(g, k, attendance) {
  const s = servedFans(g, attendance);
  return Math.round((goodKind(k) === "food" ? s.food : s.shop) * g.config.goodsDemand[k]);
}
var stockSpace = (g, k) => Math.max(0, stockCapacity(g, k) - g.stock[k]);
function refillPlan(g) {
  const need = GOODS.map((x) => ({ key: x.key, units: stockSpace(g, x.key) }));
  const full = need.reduce((n, x) => n + x.units * goodBuyPrice(g, x.key), 0);
  const share = full <= 0 ? 0 : Math.min(1, Math.max(0, g.cash) / full);
  const units = need.map((x) => ({ key: x.key, units: share >= 1 ? x.units : Math.floor(x.units * share) }));
  const cost = units.reduce((n, x) => n + x.units * goodBuyPrice(g, x.key), 0);
  return { units, cost, fullCost: full, complete: share >= 1 && full > 0 };
}
var facilityPriceKey = { coaches: "coach", balls: "balls", equipment: "equipment", lockers: "locker", pitch: "pitch", clubhouse: "clubhouse", recruitment: "recruitment", social: "social" };
function price(g, key) {
  const fkey = Object.keys(facilityPriceKey).find((k) => facilityPriceKey[k] === key);
  const level = fkey ? g.facilities[fkey] : 0;
  const exponent = key === "balls" || key === "equipment" ? Math.max(0, level / 5 - 1) : Math.max(0, level - 1);
  return Math.ceil(g.config.prices[key] * Math.pow(g.config.costGrowth, exponent));
}
var facilityPrice = (g, key) => key === "recruitment" ? officePrice(g, "recruitment") : key === "coaches" ? price(g, facilityPriceKey[key]) * officeDiscount(g, "hr", "coachHire") : price(g, facilityPriceKey[key]);
var unlockPrice = (g, d) => Math.ceil(g.config.prices.department * Math.pow(g.config.departmentGrowth, d - 1));
var upgradeCost = (g, p) => {
  const entry = p.department === 0 ? 1 : g.config.promotion[p.department - 1];
  return Math.ceil(g.config.upgradeBase[p.department] * Math.pow(g.config.upgradeGrowth, Math.max(0, p.level - entry)));
};
var saleValue = (g, p) => p.department === 4 ? Math.floor(p.level * g.config.transferPerLevel) : 0;
var atCap = (g, p) => p.department < 4 && p.level >= g.config.promotion[p.department];
var canPromote = (g, p) => p.department < 4 && g.unlocked[p.department + 1] && atCap(g, p);
function teamWithSpace(g, d) {
  const size = Math.min(d === 4 ? 25 : Infinity, g.config.teamSize[d]);
  for (let i = 0; i < g.teams[d]; i++) if (teamCount(g, d, i) < size) return i;
  if (d !== 4 && g.unlocked[d]) return g.teams[d]++;
  return -1;
}
function recruitReason(g) {
  if (count(g) >= capacities(g).total) return "Capacity reached. Expand the facility that limits your squad.";
  return "";
}
function addRecruit(g) {
  const id = g.nextId;
  const identity = generatePlayerIdentity(g.identitySeed, id, new Set(g.players.map((p) => normalizePlayerName(p.name))));
  g.players.push({ id, ...identity, department: 0, team: teamWithSpace(g, 0), level: 1 });
  g.nextId++;
}
var recruitInterval = (g) => Math.max(1, g.config.recruitSeconds / Math.max(1, g.facilities.recruitment)) / officeBoost(g, "scouting", "recruitSpeed");
var positiveFanGain = (g, gain) => gain > 0 ? gain * officeBoost(g, "marketing", "fans") : gain;
var seasonSponsorship = (g) => g.config.seasonSponsor * moneyMult(g) * officeBoost(g, "sponsorship", "sponsors");
var cleaningCost = (g, attendance) => attendance * g.config.cleaningPerSpectator * moneyMult(g) * runningCostFactor(g);
var ticketRevenue = (g, attendance) => {
  const c = g.config;
  const vipSold = Math.min(g.stadium.vip * c.vipSeats, Math.floor(g.fans * 0.05));
  return (attendance * c.ticketPrice * moneyMult(g) + vipSold * c.ticketPrice * moneyMult(g) * c.vipMultiplier) * officeBoost(g, "ticket", "tickets");
};
var matchSeconds = (g) => Math.max(6, g.config.matchMinutes * 60);
var sponsorUnlocked = (g) => g.league.history.length > 0;
var sponsorAmount = (g, r = 0.5) => Math.round(Math.min(g.config.rewardMin + r * (g.config.rewardMax - g.config.rewardMin), Math.max(25, economy(g).net * g.config.rewardNetMinutes)));
var sponsorReady = (g) => sponsorUnlocked(g) && g.activeSeconds >= g.sponsorReadyAt;
function playMatchday(g, activeAt = g.activeSeconds) {
  if (!leagueEligibility(g).eligible) return;
  const c = g.config, L = g.league;
  const opps = L.opponents;
  const oi = L.round % opps.length;
  const opp = opps[oi];
  const S = clubStrength(g);
  const gf = poisson(g, expectedGoals(S, opp.strength));
  const ga = poisson(g, expectedGoals(opp.strength, S));
  const row = (name) => L.table.find((r) => r.name === name);
  const clubRow = L.table.find((r) => r.club);
  clubRow.name = g.club.name;
  clubRow.color = g.club.primary;
  record(clubRow, gf, ga);
  const oppRow = row(opp.name);
  if (oppRow) record(oppRow, ga, gf);
  const rest = opps.filter((_, i) => i !== oi);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand(g) * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  for (let i = 0; i < rest.length; i += 2) {
    const a = rest[i], b = rest[i + 1] ?? rest[(i + 2) % rest.length];
    const ag = poisson(g, expectedGoals(a.strength, b.strength)), bg = poisson(g, expectedGoals(b.strength, a.strength));
    const ra = row(a.name);
    if (ra) record(ra, ag, bg);
    if (rest[i + 1]) {
      const rb = row(b.name);
      if (rb) record(rb, bg, ag);
    }
  }
  const mm = moneyMult(g);
  const f = matchdayForecast(g);
  const att = f.attendance;
  const tickets = ticketRevenue(g, att);
  let food = 0, shop = 0, wanted = 0, missed = 0;
  const sold = {}, short = [];
  for (const x of GOODS) {
    const want = expectedDemand(g, x.key, att);
    const n = Math.min(g.stock[x.key], want);
    g.stock[x.key] -= n;
    if (n) sold[x.key] = n;
    if (x.kind === "food") food += n * goodSellPrice(g, x.key);
    else shop += n * goodSellPrice(g, x.key);
    wanted += want;
    missed += want - n;
    if (want > n) short.push(x.name.toLowerCase());
  }
  const stock = 0;
  const satisfaction = f.satisfaction * (1 - c.stockoutPenalty * (wanted ? missed / wanted : 0));
  const cleaning = cleaningCost(g, att);
  const tv = c.tvBase * (mm - 1);
  const youth = [];
  const youthGate = 0;
  const net = tickets + food + shop + tv + youthGate - stock - cleaning;
  g.cash += net;
  const before = g.fans;
  let delta = gf > ga ? Math.max(2, g.fans * 0.03) : gf === ga ? g.fans * 0.01 : -g.fans * 5e-3;
  delta += g.players.filter((p) => p.department === 4 && p.level >= 50).length;
  delta += g.stadium.marketing * c.marketingFans;
  if (g.campaign) delta += Math.max(3, g.fans * 0.1);
  const warnings = [...f.warnings];
  if (short.length) warnings.push(`Sold out: ${short.join(", ")}. ${missed} sales missed. Restock in Stadium.`);
  if (att > 0 && satisfaction >= 0.85) delta += g.fans * 0.01;
  if (delta > 0) delta *= clamp(1 - g.fans / fanCeiling(g), 0.02, 1);
  if (att > 0 && satisfaction < 0.6) {
    delta -= g.fans * 0.03;
    g.problemStreak++;
  } else g.problemStreak = 0;
  const fanLimit = Math.max(10, fanCeiling(g));
  delta = positiveFanGain(g, delta);
  const fanTotal = g.fans + delta;
  g.fans = delta > 0 ? Math.max(10, Math.floor(Math.min(fanTotal, Math.max(g.fans, fanLimit)))) : Math.max(10, Math.round(fanTotal));
  if (g.problemStreak >= 3 && g.players.length > 1) {
    const leaving = [...g.players].sort((a, b) => a.level - b.level)[0];
    g.players = g.players.filter((p) => p.id !== leaving.id);
    warnings.push(`${leaving.name} left the club after repeated poor matchdays.`);
    g.problemStreak = 0;
  }
  if (count(g) > capacities(g).total && g.players.length > 1) {
    const leaving = [...g.players].sort((a, b) => a.level - b.level)[0];
    g.players = g.players.filter((p) => p.id !== leaving.id);
    warnings.push(`${leaving.name} left: not enough coaches or facilities for everyone.`);
  }
  g.campaign = false;
  const report = {
    id: g.eventId + 1,
    activeAt,
    season: L.season,
    round: L.round + 1,
    division: L.division,
    opponent: opp.name,
    opponentColor: opp.color,
    gf,
    ga,
    strength: S,
    opponentStrength: opp.strength,
    attendance: att,
    capacity: f.capacity,
    satisfaction,
    tickets,
    food,
    shop,
    tv,
    youthGate,
    stock,
    cleaning,
    net,
    fansDelta: g.fans - before,
    youth,
    warnings,
    sold,
    missed
  };
  L.reports.push(report);
  if (L.reports.length > 12) L.reports.splice(0, L.reports.length - 12);
  addEvent(g, "match", `${gf > ga ? "Win" : gf === ga ? "Draw" : "Loss"} ${gf}\u2013${ga} vs ${opp.name}`, `${att} fans \xB7 ${net >= 0 ? "+" : "-"}$${Math.abs(net).toFixed(0)} matchday`, net);
  for (const w of warnings) addEvent(g, "warning", "Matchday issue", w);
  L.round++;
  if (L.round >= c.matchesPerSeason) endSeason(g);
}
function endSeason(g) {
  const c = g.config, L = g.league;
  const table = sortTable(L.table);
  const pos = table.findIndex((r) => r.club) + 1;
  const teams = table.length;
  const mm = moneyMult(g);
  const prize = Math.round(c.prizeBase * mm * (teams - pos + 1) / teams + (pos <= 3 ? seasonSponsorship(g) : 0));
  g.cash += prize;
  const promoted = pos === 1 && L.division > 1;
  const relegated = pos === teams && L.division < c.divisions;
  L.history.push({ season: L.season, division: L.division, position: pos, promoted, relegated, prize });
  if (L.history.length > 120) L.history.splice(0, L.history.length - 120);
  if (pos <= teams - 2) L.growth = Math.min(c.opponentGrowthCap, L.growth * (1 + c.opponentGrowth));
  if (promoted) L.division--;
  if (relegated) L.division++;
  L.best = Math.min(L.best, L.division);
  addEvent(g, "season", `Season ${L.season} finished: ${ordinal(pos)}`, promoted ? `Promoted to Division ${L.division}!` : relegated ? `Relegated to Division ${L.division}.` : `Staying in Division ${L.division}.`, prize);
  L.season++;
  seasonCareers(g);
  newSeason(g);
}
var ordinal = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;
var MAX_OFFLINE_SECONDS = 7200;
function advance(input, seconds, offline = false, accounting) {
  const g = clone2(input);
  organizeTeams(g);
  let remaining = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  if (offline) remaining = Math.min(remaining, MAX_OFFLINE_SECONDS);
  if (!offline) g.activeSeconds += remaining;
  let iterations = 0;
  while (remaining > 0 && iterations++ < 5e5) {
    const auto = g.facilities.recruitment > 0 && !g.recruitmentPaused && !recruitReason(g);
    const interval = recruitInterval(g);
    const toRecruit = auto ? Math.max(0, interval - g.recruitProgress) : Infinity;
    const leagueActive = !offline && leagueEligibility(g).eligible;
    if (!offline && !leagueEligibility(g).eligible) g.league.matchTimer = 0;
    const toMatch = leagueActive ? Math.max(0, matchSeconds(g) - g.league.matchTimer) : Infinity;
    const step = Math.min(remaining, toRecruit, toMatch);
    const rate = economy(g);
    g.cash += rate.net * step / 60;
    if (accounting) {
      accounting.income += rate.income * step / 60;
      accounting.expenses += rate.expenses * step / 60;
    }
    if (auto) g.recruitProgress += step;
    else g.recruitProgress = 0;
    if (leagueActive) g.league.matchTimer += step;
    remaining -= step;
    if (auto && g.recruitProgress + 1e-8 >= interval) {
      g.recruitProgress = 0;
      if (g.cash >= g.config.recruitCost) {
        try {
          addRecruit(g);
          g.cash -= g.config.recruitCost;
          if (accounting) {
            accounting.recruitmentCost += g.config.recruitCost;
            accounting.recruited++;
          }
        } catch (error2) {
          if (!(error2 instanceof NameSpaceExhaustedError)) throw error2;
          addEvent(g, "warning", "Recruitment paused", error2.message);
        }
      }
    }
    if (leagueActive && g.league.matchTimer + 1e-8 >= matchSeconds(g)) {
      g.league.matchTimer = 0;
      playMatchday(g, g.activeSeconds - remaining);
    }
  }
  if (!offline && seconds > 0) recordCashShopRateSample(g);
  return g;
}
function reconcile(g, now) {
  const clockChanged = !Number.isFinite(now) || now < g.lastSeen;
  const safeNow = Number.isFinite(now) ? now : g.lastSeen;
  const elapsedSeconds = Math.max(0, (safeNow - g.lastSeen) / 1e3);
  const seconds = Math.min(elapsedSeconds, MAX_OFFLINE_SECONDS);
  const accounting = { income: 0, expenses: 0, recruitmentCost: 0, recruited: 0 };
  const game = advance(g, seconds, true, accounting);
  game.lastSeen = Math.max(g.lastSeen, safeNow);
  return {
    game,
    seconds,
    amount: game.cash - g.cash,
    clockChanged,
    ...accounting,
    elapsedSeconds,
    discardedSeconds: elapsedSeconds - seconds
  };
}
var MILESTONES = [
  { id: "first-level", title: "First steps", description: "Train any player to level 2.", reward: 5, eligible: (g) => g.players.some((p) => p.level >= 2) },
  { id: "first-win", title: "First win", description: "Win a league match.", reward: 10, eligible: (g) => g.league.table.some((r) => r.club && r.w > 0) || g.league.history.length > 0 },
  { id: "ten-players", title: "A proper club", description: "Have 10 players at once.", reward: 20, eligible: (g) => count(g) >= 10 },
  { id: "fans-100", title: "Local favourites", description: "Reach 100 fans.", reward: 40, eligible: (g) => g.fans >= 100 },
  { id: "youth", title: "The next generation", description: "Open the Youth department.", reward: 30, eligible: (g) => g.unlocked[1] },
  { id: "promoted", title: "Going up", description: "Win promotion.", reward: 100, eligible: (g) => g.league.history.some((h) => h.promoted) },
  { id: "stadium-500", title: "Proper stadium", description: "Reach a capacity of 500.", reward: 150, eligible: (g) => stadiumCapacity(g) >= 500 },
  { id: "academy", title: "School of football", description: "Open the Academy department.", reward: 250, eligible: (g) => g.unlocked[3] },
  { id: "senior", title: "The big stage", description: "Promote a Senior player.", reward: 500, eligible: (g) => count(g, 4) > 0 },
  { id: "div-10", title: "Halfway up", description: "Reach Division 10.", reward: 2e3, eligible: (g) => g.league.best <= 10 },
  { id: "div-1", title: "Top flight", description: "Reach Division 1.", reward: 5e4, eligible: (g) => g.league.best <= 1 }
];
function validConfig(c) {
  const check = (v, d) => {
    if (Array.isArray(d)) return Array.isArray(v) && v.length === d.length && v.every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1e9);
    if (typeof d === "number") return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e9;
    if (d && typeof d === "object") return !!v && typeof v === "object" && Object.keys(d).every((k) => check(v[k], d[k]));
    return false;
  };
  if (!check(c, DEFAULT_CONFIG)) return false;
  return c.teamSize.every((n) => Number.isInteger(n) && n > 0 && n <= 1e3) && c.promotion.every((n) => Number.isInteger(n) && n >= 1) && c.upgradeGrowth >= 1 && c.costGrowth >= 1 && c.recruitSeconds >= 1 && c.offlineHours <= 4 && Number.isInteger(c.divisions) && c.divisions >= 1 && c.divisions <= 100 && Number.isInteger(c.teamsPerDivision) && c.teamsPerDivision >= 3 && c.teamsPerDivision <= 20 && Number.isInteger(c.matchesPerSeason) && c.matchesPerSeason >= 1 && c.matchMinutes >= 0.1 && c.divisionSteepness >= 1 && c.opponentGrowthCap >= 1 && c.moneyGrowth >= 1 && c.rewardMax >= c.rewardMin && c.retirementRisk.every((r) => r <= 1) && c.retirementRisk[c.retirementRisk.length - 1] === 1 && Number.isInteger(c.seniorStartAge) && Number.isInteger(c.retirementFromAge) && c.retirementFromAge > c.seniorStartAge && Number.isInteger(c.stockPerLevel) && c.stockoutPenalty <= 1 && Object.values(c.officeEffects).every((v) => v <= 1);
}
function act(input, action) {
  const g = clone2(input);
  const fail = (message2) => ({ game: input, message: message2 });
  const pay = (cost) => {
    if (!Number.isFinite(cost) || g.cash < 0 || g.cash < cost) return false;
    g.cash -= cost;
    return true;
  };
  const broke2 = "Not enough cash. Purchases are blocked while in debt.";
  let message = "";
  switch (action.type) {
    case "office": {
      const reason = officeReason(g, action.key);
      if (reason) return fail(reason);
      if (!pay(officePrice(g, action.key))) return fail(broke2);
      g.offices ??= {};
      g.offices[action.key] = true;
      if (action.key === "recruitment") {
        g.facilities.recruitment = Math.max(1, g.facilities.recruitment);
        g.recruitmentPaused = false;
      }
      message = `${OFFICES.find((o) => o.key === action.key).name} permanently owned.`;
      break;
    }
    case "recruitment-toggle": {
      if (!ownsOffice(g, "recruitment")) return fail("Buy Recruitment Office first.");
      g.recruitmentPaused = !g.recruitmentPaused;
      g.recruitProgress = 0;
      message = `Automatic recruitment ${g.recruitmentPaused ? "paused" : "resumed"}. Your office and paid speed are retained.`;
      break;
    }
    case "club": {
      const club = action.club;
      if (!club.name.trim() || !club.shortName.trim() || club.name.length > 32 || club.shortName.length > 5 || !/^#[a-f0-9]{6}$/i.test(club.primary) || !/^#[a-f0-9]{6}$/i.test(club.secondary)) return fail("Choose a club name, 1\u20135 letter abbreviation and colors.");
      if (g.league.opponents.some((o) => o.name === club.name.trim())) return fail("A rival club already uses that name.");
      g.club = { ...club, name: club.name.trim(), shortName: club.shortName.trim().toUpperCase() };
      const row = g.league.table.find((r) => r.club);
      if (row) {
        row.name = g.club.name;
        row.color = g.club.primary;
      }
      message = "Club identity saved.";
      break;
    }
    case "recruit": {
      const reason = recruitReason(g);
      if (reason) return fail(reason);
      const rescue = g.players.length === 0;
      if (!rescue && !pay(g.config.recruitCost)) return fail(broke2);
      try {
        addRecruit(g);
      } catch (error2) {
        if (!(error2 instanceof NameSpaceExhaustedError)) throw error2;
        return fail(error2.message);
      }
      message = rescue ? "Free grassroots recruit joined. Membership fees help repay debt." : "A level 1 player joined Children.";
      break;
    }
    case "buy": {
      if (action.key === "recruitment") return act(input, { type: "office", key: "recruitment" });
      if (!(action.key in facilityPriceKey)) return fail("Unknown facility.");
      if (!pay(facilityPrice(g, action.key))) return fail(broke2);
      g.facilities[action.key] += action.key === "balls" || action.key === "equipment" ? 5 : 1;
      message = "Club facilities expanded.";
      break;
    }
    case "build-stadium": {
      if (g.stadiumOwned) return fail("Your stadium is already built.");
      if (!pay(g.config.prices.stadium)) return fail(broke2);
      g.stadiumOwned = true;
      message = "Senior stadium built. Buy each stand separately to add seats.";
      break;
    }
    case "stadium": {
      if (!g.stadiumOwned && (STANDS.includes(action.key) || action.key === "vip")) return fail("Build your Senior stadium before adding stands or VIP boxes.");
      if (!STADIUM_KEYS.includes(action.key)) return fail("Unknown stadium item.");
      if (action.key === "vip" && standLevels(g) < 4) return fail("VIP boxes need at least 4 stand levels.");
      if (!pay(stadiumPrice(g, action.key))) return fail(broke2);
      g.stadium[action.key]++;
      message = STANDS.includes(action.key) ? `Stand expanded. Capacity ${stadiumCapacity(g)}.` : "Stadium upgraded.";
      break;
    }
    case "campaign": {
      if (g.campaign) return fail("A campaign is already running for the next match.");
      if (!pay(campaignPrice(g))) return fail(broke2);
      g.campaign = true;
      message = "Campaign booked: bigger crowd and more new fans next match.";
      break;
    }
    case "sponsor": {
      if (!sponsorUnlocked(g)) return fail("Sponsor bonus opens after your first full season.");
      if (!sponsorReady(g)) return fail("Sponsor bonus is cooling down.");
      const amount = sponsorAmount(g, rand(g));
      g.cash += amount;
      g.sponsorReadyAt = g.activeSeconds + g.config.rewardCooldownMinutes * 60;
      addEvent(g, "reward", "Sponsor bonus", `A local sponsor paid $${amount}.`, amount);
      message = `Sponsor bonus: +$${amount}.`;
      break;
    }
    case "team": {
      return fail("Teams form automatically for free as your squad grows. Senior has one team, up to 25 players.");
    }
    case "unlock": {
      const d = action.department;
      if (d < 1 || d > 4 || g.unlocked[d] || !g.unlocked[d - 1]) return fail("Unlock departments in order.");
      if (!g.players.some((p) => p.department === d - 1 && p.level >= g.config.promotion[d - 1])) return fail(`A player at level ${g.config.promotion[d - 1]} in the previous department is required.`);
      if (g.facilities.clubhouse < d + 1 || g.facilities.lockers < d + 1 || g.facilities.pitch < d + 1) return fail(`Requires clubhouse, lockers and pitch level ${d + 1}.`);
      if (!pay(unlockPrice(g, d))) return fail(broke2);
      g.unlocked[d] = true;
      g.teams[d] = 1;
      message = "New department opened with its first team.";
      break;
    }
    case "upgrade": {
      if (![1, 5, 10, "max"].includes(action.amount)) return fail("Invalid upgrade amount.");
      if (count(g) > capacities(g).total) return fail("Restore capacity before training.");
      const selected = new Set(action.ids);
      let levels = 0, rounds = action.amount === "max" ? 1e4 : action.amount;
      while (rounds-- > 0 && levels < 1e5) {
        let changed = false;
        for (const p of g.players) {
          if (!selected.has(p.id) || atCap(g, p)) continue;
          if (pay(upgradeCost(g, p))) {
            p.level++;
            levels++;
            changed = true;
          }
        }
        if (!changed) break;
      }
      if (!levels) return fail(g.cash < 0 ? broke2 : "No affordable upgrades. Players at their limit must be promoted.");
      message = `Trained ${levels} level${levels === 1 ? "" : "s"}.`;
      break;
    }
    case "promote": {
      if (count(g) > capacities(g).total) return fail("Restore shared capacity before promoting players.");
      let promoted = 0;
      const ids = new Set(action.ids);
      for (const p of g.players) {
        if (!ids.has(p.id) || !canPromote(g, p)) continue;
        const team = teamWithSpace(g, p.department + 1);
        if (team < 0) continue;
        p.department++;
        p.team = team;
        promoted++;
        if (p.department === 4) {
          p.age = g.config.seniorStartAge;
          p.retiring = false;
        }
      }
      if (!promoted) return fail("No eligible players with room in the next department. Senior is limited to 25 players.");
      message = `Promoted ${promoted} player${promoted === 1 ? "" : "s"}.`;
      break;
    }
    case "sell": {
      const p = g.players.find((p2) => p2.id === action.id);
      if (!p) return fail("Player not found.");
      const value = saleValue(g, p);
      g.cash += value;
      g.players = g.players.filter((player) => player.id !== action.id);
      message = p.department === 4 ? `Player sold for $${value}.` : "Player released. Juniors have no transfer value.";
      break;
    }
    case "downsize": {
      if (action.key === "recruitment") {
        if (!ownsOffice(g, "recruitment") || g.recruitmentPaused) return fail("Automatic recruitment is already paused.");
        return act(input, { type: "recruitment-toggle" });
      }
      if (action.key === "staff" || action.key === "marketing") {
        if (g.stadium[action.key] <= 0) return fail("Nothing left to reduce.");
        g.stadium[action.key]--;
      } else {
        const min = action.key === "coaches" ? 1 : 0;
        if (g.facilities[action.key] <= min) return fail("Already at the minimum. One coach always stays.");
        g.facilities[action.key]--;
      }
      message = "Operating costs reduced.";
      break;
    }
    case "config": {
      if (!validConfig(action.config)) return fail("Invalid settings. Values must be finite and nonnegative; see limits in the developer notes.");
      g.config = JSON.parse(JSON.stringify(action.config));
      g.league.division = clamp(g.league.division, 1, g.config.divisions);
      message = "Development settings applied.";
      break;
    }
    case "claim": {
      const m = MILESTONES.find((m2) => m2.id === action.id);
      if (!m || g.claimed.includes(m.id) || !m.eligible(g)) return fail("Milestone not available.");
      g.cash += m.reward;
      g.claimed.push(m.id);
      message = `Milestone reward: $${m.reward}.`;
      break;
    }
    case "stock": {
      const good = GOODS.find((x) => x.key === action.key);
      if (!good || !Number.isSafeInteger(action.amount) || action.amount <= 0) return fail("Invalid stock order.");
      if (stockCapacity(g, good.key) <= 0) return fail(good.kind === "food" ? "Build a food stall to store food and drinks." : "Build a fan shop to store merchandise.");
      const units = Math.min(action.amount, stockSpace(g, good.key));
      if (units <= 0) return fail(`${good.name} storage is full.`);
      const cost = units * goodBuyPrice(g, good.key);
      if (cost > g.cash + 1e-9) return fail(`Need $${(cost - g.cash).toFixed(2)} more to buy ${units} ${good.name.toLowerCase()}.`);
      g.cash -= cost;
      g.stock[good.key] += units;
      message = `Bought ${units} ${good.name.toLowerCase()} for $${cost.toFixed(2)}.`;
      break;
    }
    case "refill": {
      const plan = refillPlan(g);
      const units = plan.units.reduce((n, x) => n + x.units, 0);
      if (units <= 0) return fail(plan.fullCost <= 0 ? "All storage is full." : "Not enough cash to restock anything.");
      g.cash -= plan.cost;
      for (const x of plan.units) g.stock[x.key] += x.units;
      message = `${plan.complete ? "Restocked everything" : "Restocked what cash allows"}: ${units} items for $${plan.cost.toFixed(2)}.`;
      break;
    }
  }
  organizeTeams(g);
  if (!leagueEligibility(g).eligible) g.league.matchTimer = 0;
  return { game: g, message };
}

// artifacts/club-empire/game/sim.ts
function tryAct(g, a) {
  const r = act(g, a);
  return r.game !== g ? r.game : null;
}
function autopilot(input, maxActions = 40) {
  let g = input;
  for (let i = 0; i < maxActions; i++) {
    const next = choose(g);
    if (!next) break;
    g = next;
  }
  return g;
}
function choose(g) {
  if (g.cash < 0) return null;
  const all = g.players.map((p) => p.id);
  const attempts = [{ type: "promote", ids: all }];
  for (const milestone of MILESTONES) if (!g.claimed.includes(milestone.id) && milestone.eligible(g)) attempts.push({ type: "claim", id: milestone.id });
  const next = g.unlocked.findIndex((u) => !u);
  if (next > 0) {
    if (g.players.some((p) => p.department === next - 1 && p.level >= g.config.promotion[next - 1])) {
      for (const k of ["clubhouse", "lockers", "pitch"]) {
        if (g.facilities[k] < next + 1) return tryAct(g, { type: "buy", key: k });
      }
      return tryAct(g, { type: "unlock", department: next });
    }
  }
  if (!g.stadiumOwned && count(g, 4) >= 11) return tryAct(g, { type: "build-stadium" });
  const cap = capacities(g);
  if (count(g) >= cap.total) {
    const order = ["coaches", "balls", "equipment", "lockers", "clubhouse", "pitch"];
    const limit = order.reduce((a, k) => cap[k] < cap[a] ? k : a, order[0]);
    attempts.push({ type: "buy", key: limit });
  } else attempts.push({ type: "recruit" });
  if (g.facilities.recruitment === 0 && g.cash > facilityPrice(g, "recruitment") * 2) attempts.push({ type: "buy", key: "recruitment" });
  if (facilityPrice(g, "social") < g.cash * 0.3 && facilityPrice(g, "social") < g.config.socialIncome * moneyMult(g) * 60) attempts.push({ type: "buy", key: "social" });
  const f = matchdayForecast(g);
  const fixes = [];
  if (leagueEligibility(g).eligible && f.demand > f.capacity) fixes.push(STANDS.reduce((a, k) => g.stadium[k] < g.stadium[a] ? k : a, STANDS[0]));
  if (f.cover.toilets < 1) fixes.push("toilets");
  if (f.cover.food < 1) fixes.push("food");
  if (f.cover.parking < 1) fixes.push("parking");
  if (f.cover.staff < 1) fixes.push("staff");
  if (g.stadium.shop < g.stadium.food / 2) fixes.push("shop");
  if (g.stadium.marketing < 1 + g.league.history.length / 4) fixes.push("marketing");
  if (leagueEligibility(g).eligible && GOODS.some((x) => g.stock[x.key] < expectedDemand(g, x.key) * 2)) attempts.push({ type: "refill" });
  for (const k of fixes) if (leagueEligibility(g).eligible && stadiumPrice(g, k) < g.cash * 0.5) attempts.push({ type: "stadium", key: k });
  for (const a of attempts) {
    const r = tryAct(g, a);
    if (r) return r;
  }
  const leadCount = count(g, 4) === 0 ? 1 : 11;
  const lead = [...g.players].filter((p) => p.department === 4 && !p.retiring || p.department < 4 && p.level < g.config.promotion[p.department]).sort((a, b) => b.department - a.department || b.level - a.level).slice(0, leadCount);
  const ageing = lead.some((p) => p.department === 4 && (p.age ?? 18) >= g.config.retirementFromAge - 4);
  const successors = ageing ? g.players.filter((p) => p.department === 4 && !p.retiring && !lead.includes(p)).sort((a, b) => (a.age ?? 18) - (b.age ?? 18)).slice(0, 6) : [];
  const trainable = [...lead, ...successors].map((p) => p.id);
  return tryAct(g, { type: "upgrade", ids: trainable, amount: 1 }) ?? tryAct(g, { type: "upgrade", ids: all, amount: 1 });
}

// CLAUDE_REVIEW/simulations/economy-lib.ts
var emptyFlows = () => ({ passiveIncome: 0, passiveExpense: 0, recruitAuto: 0, matchNet: 0, prize: 0, claims: 0, sponsor: 0, purchases: 0, spend: {}, matches: 0, inactiveLeagueMinutes: 0 });
function addFlows(a, b) {
  for (const k of Object.keys(a)) {
    if (k === "spend") for (const [s, v] of Object.entries(b.spend)) a.spend[s] = (a.spend[s] ?? 0) + v;
    else a[k] += b[k];
  }
}
function category(before, after) {
  if (after.claimed.length > before.claimed.length) return "claim";
  if (after.unlocked.some((u, i) => u !== before.unlocked[i])) return "unlock-dept";
  if (after.stadiumOwned !== before.stadiumOwned) return "stadium-build";
  for (const k of Object.keys(after.offices ?? {})) if (after.offices[k] && !before.offices?.[k]) return `office`;
  if (after.facilities.recruitment !== before.facilities.recruitment) return "office";
  for (const k of ["coaches", "balls", "equipment", "lockers", "pitch", "clubhouse"]) if (after.facilities[k] !== before.facilities[k]) return k === "coaches" ? "coaches" : "capacity";
  if (after.facilities.social !== before.facilities.social) return "social";
  for (const k of STADIUM_KEYS) if (after.stadium[k] !== before.stadium[k]) return ["north", "south", "east", "west"].includes(k) ? "stands" : k === "vip" ? "vip" : k === "marketing" ? "marketing" : "services";
  if (Object.keys(after.stock).some((k) => after.stock[k] !== before.stock[k])) return "stock";
  if (after.campaign && !before.campaign) return "campaign";
  if (after.players.length > before.players.length) return "recruit";
  return "training";
}
function apply(g, a, f) {
  const r = act(g, a);
  if (r.game === g) return g;
  book(g, r.game, f);
  return r.game;
}
function book(before, after, f) {
  const d = after.cash - before.cash;
  const c = category(before, after);
  if (c === "claim") f.claims += d;
  else if (d > 0) f.sponsor += d;
  else {
    f.purchases += -d;
    f.spend[c] = (f.spend[c] ?? 0) - d;
  }
}
function managerStep(g, f, maxActions = 40) {
  for (let i = 0; i < maxActions; i++) {
    const next = autopilot(g, 1);
    if (next === g) break;
    book(g, next, f);
    g = next;
  }
  return g;
}
function activeAdvance(g, seconds, f) {
  const acc = { income: 0, expenses: 0, recruitmentCost: 0, recruited: 0 };
  const reportsBefore = g.league.reports.length ? g.league.reports[g.league.reports.length - 1].id : -1;
  const histBefore = g.league.history.length ? g.league.history[g.league.history.length - 1].season : -1;
  const eligible = leagueEligibility(g).eligible;
  const next = advance(g, seconds, false, acc);
  f.passiveIncome += acc.income;
  f.passiveExpense += acc.expenses;
  f.recruitAuto += acc.recruitmentCost;
  for (const r of next.league.reports) if (r.id > reportsBefore && r.id !== void 0) {
    f.matchNet += r.net;
    f.matches++;
  }
  for (const h of next.league.history) if (h.season > histBefore) f.prize += h.prize;
  if (!eligible && g.league.history.length + g.league.reports.length > 0) f.inactiveLeagueMinutes += seconds / 60;
  return next;
}
function offlineSettle(g, clock, absenceSeconds, f) {
  g = { ...g, lastSeen: Math.max(g.lastSeen, clock.now) };
  clock.now += absenceSeconds * 1e3;
  const r = reconcile(g, clock.now);
  f.passiveIncome += r.income;
  f.passiveExpense += r.expenses;
  f.recruitAuto += r.recruitmentCost;
  return { game: r.game, credited: r.amount, seconds: r.seconds };
}
function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = s + 1831565813 >>> 0;
    let t = Math.imul(s ^ s >>> 15, s | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function buyOffices(g, f, reserve) {
  for (const o of OFFICES) {
    if (ownsOffice(g, o.key) || officeReason(g, o.key)) continue;
    if (g.cash >= officePrice(g, o.key) * reserve) g = apply(g, { type: "office", key: o.key }, f);
  }
  return g;
}
function claimSponsor(g, f) {
  return sponsorReady(g) ? apply(g, { type: "sponsor" }, f) : g;
}
function buyPack(g, packIndex, ctx) {
  const pack = CASH_SHOP_PACKS[packIndex];
  const reward = calculateCashShopReward(pack.identifier, cashShopReferenceRate(g));
  ctx.packs++;
  ctx.packCash += reward.cashAmount;
  return { ...g, cash: g.cash + reward.cashAmount, shopReceiptIds: [...g.shopReceiptIds, `sim-${ctx.packs}`] };
}
function policyStep(name, g, f, ctx) {
  switch (name) {
    case "idle":
      return g;
    case "manager":
      return managerStep(g, f);
    case "managerPlus": {
      g = claimSponsor(g, f);
      g = buyOffices(g, f, 3);
      return managerStep(g, f);
    }
    case "headstart": {
      if (ctx.packs === 0) g = buyPack(g, 4, ctx);
      return managerStep(g, f);
    }
    case "whale": {
      if (ctx.hour >= ctx.lastPackHour + 1 || ctx.packs === 0) {
        g = buyPack(g, 4, ctx);
        ctx.lastPackHour = Math.floor(ctx.hour);
      }
      g = claimSponsor(g, f);
      g = buyOffices(g, f, 1);
      return managerStep(g, f);
    }
    case "aggressive": {
      g = managerStep(g, f);
      const keys = [
        { type: "buy", key: "coaches" },
        { type: "buy", key: "balls" },
        { type: "buy", key: "equipment" },
        { type: "buy", key: "lockers" },
        { type: "buy", key: "pitch" },
        { type: "buy", key: "clubhouse" },
        { type: "buy", key: "social" },
        { type: "campaign" },
        ...STADIUM_KEYS.map((k) => ({ type: "stadium", key: k })),
        ...OFFICES.map((o) => ({ type: "office", key: o.key })),
        { type: "upgrade", ids: g.players.map((p) => p.id), amount: 1 }
      ];
      for (let i = 0; i < 60 && g.cash > 1; i++) {
        const a = keys[Math.floor(ctx.rng() * keys.length)];
        const action = a.type === "upgrade" ? { ...a, ids: g.players.map((p) => p.id) } : a;
        g = apply(g, action, f);
      }
      return g;
    }
    case "bad": {
      let budget = g.cash * 0.4;
      for (let i = 0; i < 20; i++) {
        const key = i % 2 ? "coaches" : "staff";
        const p = key === "coaches" ? facilityPrice(g, "coaches") : stadiumPrice(g, "staff");
        if (p > budget) continue;
        const before = g.cash;
        g = key === "coaches" ? apply(g, { type: "buy", key: "coaches" }, f) : apply(g, { type: "stadium", key: "staff" }, f);
        budget -= before - g.cash;
      }
      g = apply(g, { type: "campaign" }, f);
      return managerStep(g, f);
    }
  }
}
function snapshot(g) {
  const e = economy(g), fc = matchdayForecast(g), cap = capacities(g);
  const dept = [0, 1, 2, 3, 4].map((d) => count(g, d));
  const seniors = g.players.filter((p) => p.department === 4);
  const st = g.stadium;
  return {
    season: g.league.season,
    division: g.league.division,
    best: g.league.best,
    cash: g.cash,
    passiveNetPerMin: e.net,
    passiveIncomePerMin: e.income,
    passiveExpensePerMin: e.expenses,
    seniorWagesPerMin: e.seniorWages,
    players: count(g),
    dept,
    seniors: seniors.length,
    avgSeniorLevel: seniors.length ? seniors.reduce((n, p) => n + p.level, 0) / seniors.length : 0,
    strength: clubStrength(g),
    fans: g.fans,
    fanCeiling: fanCeiling(g),
    capacity: stadiumCapacity(g),
    attendance: fc.attendance,
    demand: fc.demand,
    standLevels: st.north + st.south + st.east + st.west,
    vip: st.vip,
    services: st.toilets + st.food + st.parking + st.staff,
    shop: st.shop,
    marketing: st.marketing,
    coaches: g.facilities.coaches,
    squadCap: cap.total,
    social: g.facilities.social,
    offices: Object.values(g.offices ?? {}).filter(Boolean).length + (g.facilities.recruitment > 0 && !g.offices?.recruitment ? 1 : 0),
    moneyMult: moneyMult(g),
    eligible: leagueEligibility(g).eligible,
    refRate: cashShopReferenceRate(g)
  };
}
function run(o) {
  let g = o.start ? JSON.parse(JSON.stringify(o.start)) : createGame(o.seed);
  if (o.configPatch) {
    const c = JSON.parse(JSON.stringify(g.config));
    o.configPatch(c);
    g.config = c;
  }
  const step = matchSeconds(g);
  const stepsPerHour = 3600 / step;
  const ctx = { hour: 0, minute: 0, rng: mulberry(o.seed * 7919 + 13), lastPackHour: 0, packs: 0, packCash: 0 };
  const total = emptyFlows();
  let hourFlows = emptyFlows();
  const rows = [];
  const hourly = [];
  const clock = { now: o.seed };
  let offlineCredited = 0;
  const firsts = {};
  const totalSteps = Math.round(o.hours * stepsPerHour);
  for (let s = 1; s <= totalSteps; s++) {
    ctx.hour = (s - 1) / stepsPerHour;
    ctx.minute = (s - 1) * step / 60;
    g = policyStep(o.policy, g, hourFlows, ctx);
    g = activeAdvance(g, step, hourFlows);
    if (o.profile === "casual" && s % 3 === 0) {
      const r = offlineSettle(g, clock, 5.75 * 3600, hourFlows);
      g = r.game;
      offlineCredited += r.credited;
    } else clock.now += step * 1e3;
    const hour = s / stepsPerHour;
    if (!firsts.league && g.league.reports.length) firsts.league = hour;
    for (const d of [15, 10, 5, 3, 1]) if (!firsts[`div${d}`] && g.league.best <= d) firsts[`div${d}`] = hour;
    if (!firsts.senior && count(g, 4) > 0) firsts.senior = hour;
    if (Number.isInteger(hour)) {
      addFlows(total, hourFlows);
      o.onHour?.(hour, g);
      if (o.hourlyRows) hourly.push({ hour, division: g.league.division, cash: g.cash, net: economy(g).net, strength: clubStrength(g), seniors: count(g, 4) });
      if (o.checkpoints.includes(hour)) rows.push({ hour, ...snapshot(g), flowsLastHour: hourFlows, flowsTotal: JSON.parse(JSON.stringify(total)), packs: ctx.packs, packCash: ctx.packCash, offlineCredited });
      hourFlows = emptyFlows();
    }
  }
  return { game: g, rows, firsts, hourly, ctx };
}
var fmt = (n) => {
  const a = Math.abs(n);
  if (a >= 1e9) return (n / 1e9).toFixed(2) + " mia";
  if (a >= 1e6) return (n / 1e6).toFixed(2) + " mio";
  if (a >= 1e4) return (n / 1e3).toFixed(1) + "k";
  if (a >= 100) return n.toFixed(0);
  return n.toFixed(2);
};

// CLAUDE_REVIEW/simulations/economy-softlock.ts
var import_node_fs = require("node:fs");
var out = [];
var log = (...a) => {
  const s = a.map((x) => typeof x === "string" ? x : JSON.stringify(x)).join(" ");
  out.push(s);
  console.log(s);
};
var clone3 = (g) => JSON.parse(JSON.stringify(g));
var base = {};
function managerAt(hours, seed = 0) {
  const k = `${seed}:${hours}`;
  if (!base[k]) base[k] = run({ policy: "manager", seed, hours, checkpoints: [], profile: "active" }).game;
  return clone3(base[k]);
}
var line = (g) => `div ${g.league.division} cash ${fmt(g.cash)} net/min ${fmt(economy(g).net)} seniors ${count(g, 4)} players ${count(g)}/${capacities(g).total} eligible ${leagueEligibility(g).eligible} str ${clubStrength(g).toFixed(1)}`;
function playUntil(g, hours, mode, stopWhen) {
  const f = emptyFlows();
  const step = matchSeconds(g);
  const clock = { now: g.lastSeen };
  let firstPositive = g.cash >= 0 ? 0 : null;
  let minCash = g.cash;
  for (let s = 1; s <= hours * 12; s++) {
    if (mode.endsWith("manager")) g = managerStep(g, f);
    g = activeAdvance(g, step, f);
    if (mode.startsWith("casual") && s % 3 === 0) g = offlineSettle(g, clock, 5.75 * 3600, f).game;
    else clock.now += step * 1e3;
    minCash = Math.min(minCash, g.cash);
    if (firstPositive === null && g.cash >= 0) firstPositive = s / 12;
    if (stopWhen && stopWhen(g)) return { g, firstPositive, minCash, stoppedAt: s / 12 };
  }
  return { g, firstPositive, minCash, stoppedAt: null };
}
log("## S0 Base states (manager, seed 0)");
for (const h of [3, 10, 20, 40, 100]) log(`hour ${h}:`, line(managerAt(h)));
log("\n## S1 Wage trap: spend ALL cash on coaches + stewards (exponential prices limit this)");
for (const h of [3, 10, 20, 40]) {
  let g = managerAt(h);
  const before = economy(g).net;
  let bought = 0;
  for (let i = 0; i < 500; i++) {
    const a = act(g, { type: "buy", key: "coaches" });
    const b = act(a.game, { type: "stadium", key: "staff" });
    if (a.game === g && b.game === a.game) break;
    bought += (a.game !== g ? 1 : 0) + (b.game !== a.game ? 1 : 0);
    g = b.game;
  }
  log(`hour ${h}: bought ${bought} coaches/stewards, net/min ${fmt(before)} -> ${fmt(economy(g).net)}, cash ${fmt(g.cash)}`);
}
log('\n## S2 Downsize lockout: in-debt player taps "Let one go" on coaches until 1 coach remains');
for (const h of [10, 20, 40, 100]) {
  let g = managerAt(h);
  const coaches = g.facilities.coaches;
  let rebuy = 0;
  {
    let t = clone3(g);
    t.facilities.coaches = 1;
    for (let c = 1; c < coaches; c++) {
      rebuy += facilityPrice(t, "coaches");
      t.facilities.coaches++;
    }
  }
  for (let i = 0; i < coaches; i++) g = act(g, { type: "downsize", key: "coaches" }).game;
  const saved = 0.25 * (coaches - 1);
  log(`hour ${h}: coaches ${coaches}->1 saves ${fmt(saved)}/min; ${line(g)}; rebuy cost ${fmt(rebuy)}; training: "${act(g, { type: "upgrade", ids: g.players.map((p) => p.id), amount: 1 }).message}"`);
  const r = playUntil(clone3(g), 30, "manager", (x) => leagueEligibility(x).eligible);
  log(`   manager autopilot: league eligible again after ${r.stoppedAt ?? ">30"} h; ${line(r.g)}`);
  let e = clone3(g);
  const over = count(e) - capacities(e).total;
  const juniors = e.players.filter((p) => p.department < 4).sort((a, b) => a.level - b.level).slice(0, over);
  for (const p of juniors) e = act(e, { type: "sell", id: p.id }).game;
  log(`   release ${juniors.length} lowest juniors instead: eligible=${leagueEligibility(e).eligible} (${leagueEligibility(e).reason || "ok"})`);
}
log("\n## S3 Constructed all-senior club (no fee-paying juniors) - the only way to get negative passive net");
function allSenior(level, age, division, stands) {
  const g = managerAt(10);
  g.players = g.players.filter((p) => p.department === 4).slice(0, 0);
  for (let i = 0; i < 25; i++) g.players.push({ id: 5e3 + i, name: `Senior ${i}`, nationality: "ZZ", department: 4, team: 0, level, age, retiring: false });
  g.nextId = 6e3;
  g.league.division = division;
  g.league.best = Math.min(g.league.best, division);
  g.stadium = { ...g.stadium, north: stands, south: stands, east: stands, west: stands };
  g.facilities = { ...g.facilities, coaches: Math.max(g.facilities.coaches, 5), balls: Math.max(g.facilities.balls, 25), equipment: Math.max(g.facilities.equipment, 25), lockers: Math.max(3, g.facilities.lockers), pitch: Math.max(3, g.facilities.pitch), clubhouse: Math.max(3, g.facilities.clubhouse) };
  g.cash = 0;
  return g;
}
for (const [lvl, age, div, stands] of [[60, 30, 20, 2], [150, 32, 18, 3], [150, 32, 12, 5]]) {
  const g = allSenior(lvl, age, div, stands);
  log(`all-senior L${lvl} age${age} div${div}: ${line(g)} seniorWages/min ${fmt(economy(g).seniorWages)}`);
  for (const mode of ["idle", "casual-idle", "manager", "casual-manager"]) {
    const r = playUntil(clone3(g), 50, mode);
    log(`   ${mode.padEnd(15)} 50h: minCash ${fmt(r.minCash)} end ${line(r.g)}`);
  }
}
log("\n## S4 Debt recovery mechanism: cash forced to -X at a base state, then play on");
for (const [h, debt] of [[3, -500], [10, -5e3], [20, -5e4], [40, -1e6]]) {
  const g = managerAt(h);
  g.cash = debt;
  for (const mode of ["manager", "idle", "casual-manager"]) {
    const r = playUntil(clone3(g), 100, mode);
    log(`hour ${h} debt ${fmt(debt)} ${mode.padEnd(15)}: back to >=0 after ${r.firstPositive ?? ">100"} h (min ${fmt(r.minCash)})`);
  }
}
log("\n## S5 Player stops managing (idle with league running) after N hours");
for (const h of [20, 50, 100]) {
  const g = managerAt(h);
  const r = playUntil(clone3(g), 200, "idle");
  log(`after manager ${h}h then idle 200h: start ${line(g)}`);
  log(`   end ${line(r.g)} minCash ${fmt(r.minCash)}`);
  const back = playUntil(clone3(r.g), 100, "manager", (x) => x.league.division <= g.league.division);
  log(`   resume manager: back to division ${g.league.division} after ${back.stoppedAt ?? ">100"} h`);
}
log("\n## S6 Zero players / zero cash rescue");
{
  let g = managerAt(3);
  g.players = [];
  g.cash = -10;
  const r = act(g, { type: "recruit" });
  log(`empty club in debt: recruit -> "${r.message}"; net/min after ${fmt(economy(r.game).net)}`);
}
log("\n## R Recovery after bad decisions (seeds 0-2; hours lost vs. control on the same seed)");
var bads = [
  { name: "sell ALL seniors at hour 20", at: 20, f: (g) => {
    for (const p of g.players.filter((p2) => p2.department === 4)) g = act(g, { type: "sell", id: p.id }).game;
    return g;
  } },
  { name: "sell ALL seniors at hour 60", at: 60, f: (g) => {
    for (const p of g.players.filter((p2) => p2.department === 4)) g = act(g, { type: "sell", id: p.id }).game;
    return g;
  } },
  { name: "downsize coaches to 1 at hour 20", at: 20, f: (g) => {
    for (let i = 0; i < 400; i++) g = act(g, { type: "downsize", key: "coaches" }).game;
    return g;
  } },
  { name: "blow all cash on VIP/marketing/campaign at hour 20", at: 20, f: (g) => {
    for (let i = 0; i < 400; i++) {
      const n = act(act(act(g, { type: "stadium", key: "marketing" }).game, { type: "stadium", key: "vip" }).game, { type: "campaign" }).game;
      if (n === g) break;
      g = n;
    }
    return g;
  } },
  { name: "release all juniors at hour 20", at: 20, f: (g) => {
    for (const p of g.players.filter((p2) => p2.department < 4)) g = act(g, { type: "sell", id: p.id }).game;
    return g;
  } }
];
for (const b of bads) {
  const res = [];
  for (const seed of [0, 1, 2]) {
    const g0 = managerAt(b.at, seed);
    const ctrlDivAt = [];
    const badDivAt = [];
    let c = clone3(g0), d = b.f(clone3(g0));
    const lost = { cashLost: g0.cash - d.cash };
    let ctrlHit = null, badHit = null;
    const goal = Math.max(1, g0.league.division - 3);
    const fc = emptyFlows();
    for (let s = 1; s <= 120 * 12; s++) {
      c = managerStep(c, fc);
      c = activeAdvance(c, 300, fc);
      d = managerStep(d, fc);
      d = activeAdvance(d, 300, fc);
      if (ctrlHit === null && c.league.division <= goal) ctrlHit = s / 12;
      if (badHit === null && d.league.division <= goal) badHit = s / 12;
      if (s % 120 === 0) {
        ctrlDivAt.push(c.league.division);
        badDivAt.push(d.league.division);
      }
    }
    res.push(`seed ${seed}: start div ${g0.league.division}; goal div ${goal}: control ${ctrlHit ?? ">120"} h vs bad ${badHit ?? ">120"} h; div every 10h ctrl [${ctrlDivAt}] bad [${badDivAt}]; immediate cash change ${fmt(-lost.cashLost)}`);
  }
  log(`${b.name}:`);
  for (const r of res) log("   " + r);
}
(0, import_node_fs.writeFileSync)("CLAUDE_REVIEW/simulations/economy-out/softlock.txt", out.join("\n") + "\n");
