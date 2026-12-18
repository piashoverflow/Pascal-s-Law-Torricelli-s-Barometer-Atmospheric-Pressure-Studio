export const GRAVITY = 9.80665; // m/s^2
export const SEA_LEVEL_PA = 101325; // Pa (1 atm)
export const RHO_HG = 13595.1; // kg/m^3 -> 101325 / (13595.1 * 9.80665) = 0.7600 m = 76.00 cm
export const RHO_WATER = 1000; // kg/m^3 -> 101325 / (1000 * 9.80665) = 10.332 m

export interface PascalResult {
  a1Cm2: number;
  a2Cm2: number;
  a1M2: number;
  a2M2: number;
  areaRatio: number;
  pressurePa: number;
  pressureKPa: number;
  loadPressureKPa: number;
  f2N: number;
  loadWeightN: number;
  netForceN: number;
  minRequiredF1N: number;
  l1Cm: number; // + downward on left, - pushed upward on left
  l2Cm: number; // + upward lift on right, - downward sink on right
  state: 'lifting' | 'balanced' | 'sinking';
  workInputJ: number;
  workOutputJ: number;
  loadWorkJ: number;
}

export function computeHydrostaticTargetL1Cm(
  f2N: number,
  loadWeightN: number,
  maxDownCm: number,
  maxUpCm = 28
): number {
  const netForceN = f2N - loadWeightN;
  const tol = Math.max(12, loadWeightN * 0.005);
  if (Math.abs(netForceN) <= tol) return 0;

  const effectiveDelta = Math.sign(netForceN) * (Math.abs(netForceN) - tol);
  const hydroScaleN = Math.max(2500, loadWeightN * 0.55);
  const ratio = effectiveDelta / hydroScaleN;
  return effectiveDelta >= 0 ? maxDownCm * Math.tanh(ratio) : maxUpCm * Math.tanh(ratio);
}

export function computePascalPress(
  f1N: number,
  d1Cm: number,
  d2Cm: number,
  loadMassKg: number,
  currentL1Cm: number
): PascalResult {
  const r1Cm = d1Cm / 2;
  const r2Cm = d2Cm / 2;
  const a1Cm2 = Math.PI * r1Cm * r1Cm;
  const a2Cm2 = Math.PI * r2Cm * r2Cm;
  const a1M2 = a1Cm2 * 1e-4;
  const a2M2 = a2Cm2 * 1e-4;

  const areaRatio = a2Cm2 / a1Cm2; // equals (d2 / d1)^2
  const pressurePa = f1N / a1M2;
  const pressureKPa = pressurePa / 1000;

  const f2N = f1N * areaRatio;
  const loadWeightN = loadMassKg * GRAVITY;
  const loadPressureKPa = loadWeightN / a2M2 / 1000;
  const netForceN = f2N - loadWeightN;
  const minRequiredF1N = loadWeightN / areaRatio;

  const balanceTolerance = Math.max(12, loadWeightN * 0.005);
  let state: 'lifting' | 'balanced' | 'sinking';
  if (netForceN > balanceTolerance) {
    state = 'lifting';
  } else if (netForceN < -balanceTolerance) {
    state = 'sinking';
  } else {
    state = 'balanced';
  }

  // Signed displacement from the shared horizontal equilibrium level (0 cm):
  // l1 > 0: left goes DOWN, right lifts UP (l2 > 0)
  // l1 < 0: left goes UP, right sinks DOWN (l2 < 0)
  // Exact incompressible fluid volume conservation at every instant: A1 * l1 = A2 * l2
  const l1Cm = currentL1Cm;
  const l2Cm = l1Cm / areaRatio;

  // Hydraulic work conservation: W1 = F1 * |l1| === F2 * |l2| = W2
  const workInputJ = f1N * (Math.abs(l1Cm) / 100);
  const workOutputJ = f2N * (Math.abs(l2Cm) / 100);
  const loadWorkJ = loadWeightN * (l2Cm / 100);

  return {
    a1Cm2,
    a2Cm2,
    a1M2,
    a2M2,
    areaRatio,
    pressurePa,
    pressureKPa,
    loadPressureKPa,
    f2N,
    loadWeightN,
    netForceN,
    minRequiredF1N,
    l1Cm,
    l2Cm,
    state,
    workInputJ,
    workOutputJ,
    loadWorkJ,
  };
}

export interface AltitudePressureResult {
  pressurePa: number;
  pressureKPa: number;
  pressureHPa: number;
  pressureAtm: number;
  cmHg: number;
  mmHg: number;
  columnHeightM: number;
  columnHeightCm: number;
  slantedLengthCm: number;
  slantedLengthM: number;
  relativeAirDensity: number; // 1.0 at sea level
  isTubeFilled: boolean;
}

/**
 * Exponential barometric scale-height model (H = 8000 m):
 * At 0 m -> 76.00 cmHg (101.325 kPa)
 * At 2042 m (Darjeeling) -> ~58.9 cmHg
 * At 8848 m (Mt. Everest) -> ~25.15 cmHg (matches ~25 cmHg textbook reference)
 */
export function computeTorricelliAltitude(
  altitudeM: number,
  tiltDeg: number,
  fluid: 'mercury' | 'water'
): AltitudePressureResult {
  const scaleHeight = 8000;
  const relativeAirDensity = Math.exp(-altitudeM / scaleHeight);
  const pressurePa = SEA_LEVEL_PA * relativeAirDensity;
  const pressureKPa = pressurePa / 1000;
  const pressureHPa = pressurePa / 100;
  const pressureAtm = pressurePa / SEA_LEVEL_PA;

  const cmHg = (pressurePa / (RHO_HG * GRAVITY)) * 100;
  const mmHg = cmHg * 10;

  const rho = fluid === 'mercury' ? RHO_HG : RHO_WATER;
  const columnHeightM = pressurePa / (rho * GRAVITY);
  const columnHeightCm = columnHeightM * 100;

  const tiltRad = (tiltDeg * Math.PI) / 180;
  const cosTheta = Math.max(0.2, Math.cos(tiltRad));
  const rawSlantedCm = columnHeightCm / cosTheta;

  const maxTubeCm = fluid === 'mercury' ? 100 : 1200;
  const isTubeFilled = rawSlantedCm >= maxTubeCm;
  const slantedLengthCm = Math.min(rawSlantedCm, maxTubeCm);
  const slantedLengthM = slantedLengthCm / 100;

  return {
    pressurePa,
    pressureKPa,
    pressureHPa,
    pressureAtm,
    cmHg,
    mmHg,
    columnHeightM,
    columnHeightCm,
    slantedLengthCm,
    slantedLengthM,
    relativeAirDensity,
    isTubeFilled,
  };
}

export interface CanCrushResult {
  externalPa: number;
  internalPa: number;
  netCrushPa: number;
  netCrushKPa: number;
  netForceN: number;
  crushFactor: number; // 0 (intact) to 1 (fully crushed)
  stage: 'intact' | 'buckling' | 'crushed';
}

export function computeCanCrush(evacuationPercent: number): CanCrushResult {
  const frac = Math.max(0, Math.min(0.98, evacuationPercent / 100));
  const externalPa = SEA_LEVEL_PA;
  const internalPa = SEA_LEVEL_PA * (1 - frac);
  const netCrushPa = externalPa - internalPa;
  const netCrushKPa = netCrushPa / 1000;

  // Typical 350 mL thin-walled aluminum/tin lab can surface area ~ 0.032 m^2
  const canSurfaceAreaM2 = 0.032;
  const netForceN = netCrushPa * canSurfaceAreaM2;

  // Buckling starts around 42% evacuation (~42.5 kPa delta), fully crushed by 82%
  let crushFactor = 0;
  if (evacuationPercent > 38) {
    const t = Math.min(1, (evacuationPercent - 38) / 46);
    // Smooth non-linear snap buckling curve
    crushFactor = t * t * (3 - 2 * t);
  }

  let stage: 'intact' | 'buckling' | 'crushed' = 'intact';
  if (crushFactor > 0.72) stage = 'crushed';
  else if (crushFactor > 0.12) stage = 'buckling';

  return {
    externalPa,
    internalPa,
    netCrushPa,
    netCrushKPa,
    netForceN,
    crushFactor,
    stage,
  };
}

export type WeatherCondition = 'rain' | 'storm' | 'clear' | 'gusty' | 'steady';

export interface WeatherAnalysis {
  condition: WeatherCondition;
  hPa: number;
  humidityPct: number;
  airDensityKgM3: number;
  windSpeedKmh: number;
  vaporFraction: number; // 0.05 to 0.45 visual ratio
}

export function classifyWeather(cmHg: number, rateCmHgPer6h: number): WeatherAnalysis {
  const pressurePa = (cmHg / 100) * RHO_HG * GRAVITY;
  const hPa = pressurePa / 100;

  let condition: WeatherCondition = 'steady';
  if (rateCmHgPer6h <= -1.0 || cmHg < 73.4) {
    condition = 'storm';
  } else if (rateCmHgPer6h <= -0.2 || cmHg < 75.3) {
    condition = 'rain';
  } else if (rateCmHgPer6h >= 1.0) {
    condition = 'gusty';
  } else if (rateCmHgPer6h >= 0.2 || cmHg > 76.6) {
    condition = 'clear';
  }

  // Humidity rises when pressure falls; dry air dominates when pressure rises
  const rawHumidity =
    55 - (cmHg - 76) * 10 - rateCmHgPer6h * 16 + (condition === 'storm' ? 12 : 0);
  const humidityPct = Math.max(20, Math.min(98, Math.round(rawHumidity)));

  // Moist air has lower molar mass (H2O = 18 g/mol vs dry air = 28.97 g/mol)
  const vaporFraction = (humidityPct / 100) * 0.04;
  const effectiveMolarMass = 28.97 * (1 - vaporFraction) + 18.015 * vaporFraction;
  const tempK = 295; // ~22 C
  const R = 8.314;
  const airDensityKgM3 = (pressurePa * (effectiveMolarMass / 1000)) / (R * tempK);

  // Wind speed scales steeply with magnitude of pressure rate of change
  const baseWind = 8 + Math.abs(rateCmHgPer6h) * 34 + (cmHg < 74 ? (74 - cmHg) * 18 : 0);
  const windSpeedKmh = Math.round(Math.max(4, Math.min(125, baseWind)));

  return {
    condition,
    hPa,
    humidityPct,
    airDensityKgM3,
    windSpeedKmh,
    vaporFraction: Math.max(0.08, Math.min(0.45, (humidityPct - 15) / 180)),
  };
}
