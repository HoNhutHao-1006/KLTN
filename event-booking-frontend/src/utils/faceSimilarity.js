/**
 * Công thức chuẩn tính khoảng cách Euclidean và phần trăm độ giống khuôn mặt (128 chiều)
 * Dùng lại cùng một công thức toán học với máy chủ (Backend: src/utils/faceSimilarity.js).
 */

export const DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT = 75;
export const DEFAULT_FACE_SIMILARITY_FORMULA = 'FACE_API_CALIBRATED';
export const FACE_API_CALIBRATED_SIGMA = 0.65;

export const SUPPORTED_SIMILARITY_FORMULAS = {
  FACE_API_CALIBRATED: 'FACE_API_CALIBRATED',
  LINEAR_1_MINUS_D: 'LINEAR_1_MINUS_D',
  LINEAR_HALF_D: 'LINEAR_HALF_D',
  GAUSSIAN_EXP: 'GAUSSIAN_EXP'
};

export function vectorL2Norm(vec) {
  if (!Array.isArray(vec) || vec.length !== 128) return 0;
  let sumSq = 0;
  for (let i = 0; i < 128; i++) {
    const v = Number(vec[i]);
    if (!Number.isFinite(v)) return 0;
    sumSq += v * v;
  }
  return Math.sqrt(sumSq);
}

export function normalizeVectorToNorm(vec, targetNorm = 1.0) {
  const norm = vectorL2Norm(vec);
  if (!norm || !Number.isFinite(norm)) return vec;
  const scale = targetNorm / norm;
  return vec.map(v => Number((Number(v) * scale).toFixed(6)));
}

export function computeNormalizedCentroid(vectors, weights = null) {
  const valid = (vectors || []).filter(v => Array.isArray(v) && v.length === 128);
  if (valid.length === 0) return [];
  if (valid.length === 1) return valid[0].map(v => Number(Number(v).toFixed(6)));

  let avgNorm = 0;
  for (const v of valid) {
    avgNorm += vectorL2Norm(v);
  }
  avgNorm /= valid.length;

  const centroid = new Array(128).fill(0);
  let totalWeight = 0;
  for (let idx = 0; idx < valid.length; idx++) {
    const w = Array.isArray(weights) && Number.isFinite(weights[idx]) ? weights[idx] : 1.0;
    totalWeight += w;
    for (let i = 0; i < 128; i++) {
      centroid[i] += Number(valid[idx][i]) * w;
    }
  }
  if (totalWeight > 0) {
    for (let i = 0; i < 128; i++) {
      centroid[i] /= totalWeight;
    }
  }

  return avgNorm > 0 ? normalizeVectorToNorm(centroid, avgNorm) : centroid.map(v => Number(v.toFixed(6)));
}

export function euclideanDistance(v1, v2) {
  if (!Array.isArray(v1) || !Array.isArray(v2) || v1.length !== 128 || v2.length !== 128) {
    return Infinity;
  }
  let sum = 0;
  for (let i = 0; i < 128; i++) {
    const a = Number(v1[i]);
    const b = Number(v2[i]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return Infinity;
    const diff = a - b;
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Hàm duy nhất tính độ giống (%) từ khoảng cách Euclidean
 * Mặc định: FACE_API_CALIBRATED (ngưỡng 75% tương đương d <= 0.4926)
 */
export function similarityPercent(distance, options = {}) {
  const d = Number(distance);
  if (!Number.isFinite(d) || d < 0) {
    return 0;
  }

  const formula = typeof options === 'string'
    ? options
    : (options?.formula || DEFAULT_FACE_SIMILARITY_FORMULA);

  let rawPercent = 0;
  if (formula === SUPPORTED_SIMILARITY_FORMULAS.FACE_API_CALIBRATED) {
    rawPercent = Math.exp(-(d * d) / (2 * FACE_API_CALIBRATED_SIGMA * FACE_API_CALIBRATED_SIGMA)) * 100;
  } else if (formula === SUPPORTED_SIMILARITY_FORMULAS.LINEAR_HALF_D) {
    rawPercent = Math.max(0, 1 - d / 2) * 100;
  } else if (formula === SUPPORTED_SIMILARITY_FORMULAS.GAUSSIAN_EXP) {
    rawPercent = Math.exp(-(d * d) / (2 * 0.35 * 0.35)) * 100;
  } else {
    rawPercent = Math.max(0, 1 - d) * 100;
  }

  const clamped = Math.max(0, Math.min(100, rawPercent));
  return Number(clamped.toFixed(2));
}

export function maxDistanceForThreshold(thresholdPercent = DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT, options = DEFAULT_FACE_SIMILARITY_FORMULA) {
  const formula = typeof options === 'string'
    ? options
    : (options?.formula || DEFAULT_FACE_SIMILARITY_FORMULA);
  const t = Math.max(0, Math.min(100, Number(thresholdPercent) || DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT)) / 100;
  if (formula === SUPPORTED_SIMILARITY_FORMULAS.FACE_API_CALIBRATED) {
    if (t <= 0) return Infinity;
    if (t >= 1) return 0;
    return Number(Math.sqrt(-2 * FACE_API_CALIBRATED_SIGMA * FACE_API_CALIBRATED_SIGMA * Math.log(t)).toFixed(4));
  }
  if (formula === SUPPORTED_SIMILARITY_FORMULAS.LINEAR_HALF_D) {
    return Number((2 * (1 - t)).toFixed(4));
  }
  if (formula === SUPPORTED_SIMILARITY_FORMULAS.GAUSSIAN_EXP) {
    if (t <= 0) return Infinity;
    if (t >= 1) return 0;
    return Number(Math.sqrt(-2 * 0.35 * 0.35 * Math.log(t)).toFixed(4));
  }
  return Number(Math.max(0, 1 - t).toFixed(4));
}
