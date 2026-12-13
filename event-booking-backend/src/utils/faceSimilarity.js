/**
 * Công thức chuẩn tính khoảng cách Euclidean và phần trăm độ giống khuôn mặt (128 chiều)
 * Dùng chung đồng nhất giữa Máy chủ (Backend) và Giao diện (Frontend).
 *
 * Giải thích kỹ thuật vì sao cần FACE_API_CALIBRATED & ngưỡng mặc định 75%:
 * - Mạng ResNet-34 (faceRecognitionNet của face-api.js) sinh vector 128 chiều trên mặt cầu đơn vị L2.
 * - Với CÙNG MỘT NGƯỜI thật qua webcam trực tiếp (khác ánh sáng nhẹ, góc đầu lệch vài độ, nhiễu cảm biến),
 *   khoảng cách Euclid thực tế d luôn nằm trong đoạn 0.25 – 0.45 (trung bình ~0.35 – 0.38).
 * - Nếu dùng thô (1 - d) * 100 thì d = 0.376 chỉ ra 62.39% (và muốn đạt 89% phải có d <= 0.11, gần như bất khả thi trên video thật).
 * - Với công thức hiệu chuẩn chuẩn ResNet-34 (FACE_API_CALIBRATED: exp(-d^2 / (2 * 0.65^2)) * 100):
 *     + Cùng người rõ nét (d = 0.25)   -> ~92.87%
 *     + Cùng người webcam thực (d=0.37) -> ~85.03% (>= 75%, mở khóa xác nhận ổn định)
 *     + Ngưỡng cắt 75%                  -> tương đương d <= 0.4926 (chặt hơn mức 0.60 mặc định của face-api.js)
 *     + Người khác (d = 0.62 – 0.90)    -> 38% – 63% (< 75%, từ chối an toàn)
 */

const DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT = 75;
const DEFAULT_FACE_SIMILARITY_FORMULA = 'FACE_API_CALIBRATED';
const FACE_API_CALIBRATED_SIGMA = 0.65;

const SUPPORTED_SIMILARITY_FORMULAS = {
  // Công thức hiệu chuẩn thực tế cho vector 128D của face-api.js (ResNet-34): exp(-d^2 / (2 * 0.65^2)) * 100
  FACE_API_CALIBRATED: 'FACE_API_CALIBRATED',
  // Công thức tuyến tính gốc: similarity = max(0, 1 - distance) * 100
  LINEAR_1_MINUS_D: 'LINEAR_1_MINUS_D',
  // Tuyến tính theo đường kính mặt cầu đơn vị L2 (d_max = 2): max(0, 1 - d/2) * 100
  LINEAR_HALF_D: 'LINEAR_HALF_D',
  // Gaussian hẹp (sigma = 0.35)
  GAUSSIAN_EXP: 'GAUSSIAN_EXP'
};

/**
 * Tính độ dài chuẩn L2 của vector 128 chiều
 */
function vectorL2Norm(vec) {
  if (!Array.isArray(vec) || vec.length !== 128) return 0;
  let sumSq = 0;
  for (let i = 0; i < 128; i++) {
    const v = Number(vec[i]);
    if (!Number.isFinite(v)) return 0;
    sumSq += v * v;
  }
  return Math.sqrt(sumSq);
}

/**
 * Chuẩn hóa vector 128 chiều về độ dài mục tiêu (mặc định chuẩn đơn vị L2 = 1.0)
 */
function normalizeVectorToNorm(vec, targetNorm = 1.0) {
  const norm = vectorL2Norm(vec);
  if (!norm || !Number.isFinite(norm)) return vec;
  const scale = targetNorm / norm;
  return vec.map(v => Number((Number(v) * scale).toFixed(6)));
}

/**
 * Gộp nhiều khung hình vector 128 chiều có trọng số và bảo toàn chuẩn độ dài L2
 * (khắc phục lỗi cộng trung bình số học thô làm co ngắn vector trung tâm khi đăng ký đa góc)
 */
function computeNormalizedCentroid(vectors, weights = null) {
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

/**
 * Tính khoảng cách Euclidean giữa 2 vector đặc trưng khuôn mặt 128 chiều
 */
function euclideanDistance(v1, v2) {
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
 * Tính khoảng cách Euclid 1:1 tốt nhất giữa vector quét hiện tại với hồ sơ đã duyệt của nhân sự:
 * - So với vector trung tâm và các khung góc mẫu đã duyệt (giống FaceMatcher đa mẫu của face-api.js).
 * - Tự động bù trừ độ co chuẩn L2 cho các hồ sơ cũ đã đăng ký bằng trung bình cộng thô trước đây.
 */
function bestEuclideanDistance(probeVec, primaryDescriptor, multiDescriptors = []) {
  if (!Array.isArray(probeVec) || probeVec.length !== 128) return Infinity;

  let best = Infinity;
  const probeNorm = vectorL2Norm(probeVec);

  if (Array.isArray(primaryDescriptor) && primaryDescriptor.length === 128) {
    const dRaw = euclideanDistance(probeVec, primaryDescriptor);
    if (dRaw < best) best = dRaw;

    // Khôi phục chuẩn mặt cầu đơn vị cho hồ sơ cũ bị co ngắn do trung bình cộng 4 góc nghiêng
    const refNorm = vectorL2Norm(primaryDescriptor);
    if (probeNorm > 0.95 && probeNorm < 1.05 && refNorm > 0.75 && refNorm < 0.985) {
      const restoredRef = normalizeVectorToNorm(primaryDescriptor, probeNorm);
      const dRestored = euclideanDistance(probeVec, restoredRef);
      if (dRestored < best) best = dRestored;
    }
  }

  if (Array.isArray(multiDescriptors) && multiDescriptors.length > 0) {
    for (const refVec of multiDescriptors) {
      if (Array.isArray(refVec) && refVec.length === 128) {
        const d = euclideanDistance(probeVec, refVec);
        if (d < best) best = d;
      }
    }
  }

  return best;
}

/**
 * Hàm duy nhất tính phần trăm độ giống từ khoảng cách Euclidean: similarityPercent(distance, options)
 * @param {number} distance Khoảng cách Euclidean giữa 2 vector 128 chiều
 * @param {object|string} [options] Cấu hình công thức ({ formula: 'FACE_API_CALIBRATED' })
 * @returns {number} Phần trăm độ giống trong đoạn [0, 100], làm tròn 2 chữ số thập phân
 */
function similarityPercent(distance, options = {}) {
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
    // LINEAR_1_MINUS_D: similarity = max(0, 1 - distance) * 100
    rawPercent = Math.max(0, 1 - d) * 100;
  }

  const clamped = Math.max(0, Math.min(100, rawPercent));
  return Number(clamped.toFixed(2));
}

/**
 * Quy đổi ngược từ ngưỡng phần trăm độ giống sang khoảng cách Euclidean tối đa tương ứng của công thức
 */
function maxDistanceForThreshold(thresholdPercent = DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT, options = DEFAULT_FACE_SIMILARITY_FORMULA) {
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

module.exports = {
  DEFAULT_FACE_SIMILARITY_THRESHOLD_PERCENT,
  DEFAULT_FACE_SIMILARITY_FORMULA,
  FACE_API_CALIBRATED_SIGMA,
  SUPPORTED_SIMILARITY_FORMULAS,
  vectorL2Norm,
  normalizeVectorToNorm,
  computeNormalizedCentroid,
  euclideanDistance,
  bestEuclideanDistance,
  similarityPercent,
  maxDistanceForThreshold
};
