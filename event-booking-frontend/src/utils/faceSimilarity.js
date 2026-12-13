/**
 * Công thức chuẩn tính khoảng cách Euclidean và phần trăm độ giống khuôn mặt (128 chiều)
 * Dùng lại cùng một công thức toán học với máy chủ (Backend: src/utils/faceSimilarity.js).
 */

export const DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT = 89;
export const DEFAULT_FACE_SIMILARITY_FORMULA = 'LINEAR_1_MINUS_D';

export const SUPPORTED_SIMILARITY_FORMULAS = {
  LINEAR_1_MINUS_D: 'LINEAR_1_MINUS_D',
  LINEAR_HALF_D: 'LINEAR_HALF_D',
  GAUSSIAN_EXP: 'GAUSSIAN_EXP'
};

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
 * Hàm duy nhất tính độ giống (%) từ khoảng cách Euclidean:
 * Mặc định: similarity = max(0, 1 - distance) * 100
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
  if (formula === SUPPORTED_SIMILARITY_FORMULAS.LINEAR_HALF_D) {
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
  if (formula === SUPPORTED_SIMILARITY_FORMULAS.LINEAR_HALF_D) {
    return Number((2 * (1 - t)).toFixed(4));
  }
  if (formula === SUPPORTED_SIMILARITY_FORMULAS.GAUSSIAN_EXP) {
    if (t <= 0) return Infinity;
    return Number(Math.sqrt(-2 * 0.35 * 0.35 * Math.log(t)).toFixed(4));
  }
  return Number(Math.max(0, 1 - t).toFixed(4));
}
