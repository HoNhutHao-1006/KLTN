// Bộ nạp mô hình nhận diện khuôn mặt dùng chung toàn hệ thống (Singleton Promise)
// Đảm bảo chỉ nạp 1 lần duy nhất từ đường dẫn tuyệt đối "/models" và kiểm tra đủ 3 mạng:
// 1) ssdMobilenetv1  2) faceLandmark68Net  3) faceRecognitionNet

export const FACE_MODEL_URI = '/models';

let faceapiModule = null;
let modelLoadPromise = null;
let modelsReady = false;

/**
 * Kiểm tra đồng bộ xem cả 3 mô hình đã nạp hoàn tất hay chưa
 */
export function areFaceModelsLoaded() {
  if (!modelsReady || !faceapiModule) return false;
  const nets = faceapiModule.nets;
  return Boolean(
    nets?.ssdMobilenetv1?.isLoaded &&
    nets?.faceLandmark68Net?.isLoaded &&
    nets?.faceRecognitionNet?.isLoaded
  );
}

/**
 * Trả về instance face-api đã nạp xong (hoặc null nếu chưa nạp)
 */
export function getLoadedFaceApi() {
  return areFaceModelsLoaded() ? faceapiModule : null;
}

/**
 * Cho phép xóa cache Promise khi nạp lỗi để người dùng bấm "Thử lại"
 */
export function resetFaceModelsCache() {
  if (!areFaceModelsLoaded()) {
    modelLoadPromise = null;
    modelsReady = false;
  }
}

/**
 * Nạp 3 mô hình chuẩn một lần duy nhất cho toàn bộ ứng dụng.
 * @param {(stageText: string) => void} [onProgress] Callback cập nhật trạng thái tiếng Việt trên giao diện
 * @returns {Promise<typeof import('face-api.js')>}
 */
export function loadFaceModels(onProgress) {
  if (areFaceModelsLoaded() && faceapiModule) {
    if (onProgress) onProgress('Mô hình nhận diện khuôn mặt đã sẵn sàng.');
    return Promise.resolve(faceapiModule);
  }

  if (modelLoadPromise) {
    if (onProgress) onProgress('Đang tải mô hình…');
    return modelLoadPromise;
  }

  modelLoadPromise = (async () => {
    try {
      if (onProgress) onProgress('Đang tải mô hình… (Khởi tạo thư viện AI)');
      const mod = await import('face-api.js');
      const faceapi = mod.default && mod.default.nets ? mod.default : mod;
      faceapiModule = faceapi;

      if (!faceapi.nets.ssdMobilenetv1.isLoaded) {
        if (onProgress) onProgress('Đang tải mô hình… (1/3: Phát hiện khuôn mặt SSD MobileNet V1)');
        await faceapi.nets.ssdMobilenetv1.loadFromUri(FACE_MODEL_URI);
      }

      if (!faceapi.nets.faceLandmark68Net.isLoaded) {
        if (onProgress) onProgress('Đang tải mô hình… (2/3: 68 điểm mốc khuôn mặt)');
        await faceapi.nets.faceLandmark68Net.loadFromUri(FACE_MODEL_URI);
      }

      if (!faceapi.nets.faceRecognitionNet.isLoaded) {
        if (onProgress) onProgress('Đang tải mô hình… (3/3: Mạng trích xuất đặc trưng 128 chiều)');
        await faceapi.nets.faceRecognitionNet.loadFromUri(FACE_MODEL_URI);
      }

      if (
        !faceapi.nets.ssdMobilenetv1.isLoaded ||
        !faceapi.nets.faceLandmark68Net.isLoaded ||
        !faceapi.nets.faceRecognitionNet.isLoaded
      ) {
        throw new Error('Một hoặc nhiều mô hình nhận diện chưa nạp hoàn tất từ "/models".');
      }

      modelsReady = true;
      if (onProgress) onProgress('Đã tải xong mô hình nhận diện khuôn mặt.');
      return faceapi;
    } catch (err) {
      modelsReady = false;
      modelLoadPromise = null;
      const detail = err?.message ? ` (${err.message})` : '';
      throw new Error(
        `Không thể nạp mô hình nhận diện khuôn mặt từ "${FACE_MODEL_URI}"${detail}. Vui lòng kiểm tra kết nối mạng và các tệp trọng số trong thư mục /models rồi thử lại.`
      );
    }
  })();

  return modelLoadPromise;
}

/**
 * Đo độ sáng trung bình của khung hình hoặc vùng khuôn mặt (0 - 255)
 */
export function measureFrameBrightness(mediaEl, box = null) {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 40;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return 128;

    const fullW = mediaEl.videoWidth || mediaEl.naturalWidth || mediaEl.width || 640;
    const fullH = mediaEl.videoHeight || mediaEl.naturalHeight || mediaEl.height || 480;
    if (!fullW || !fullH) return 128;

    const sx = box ? Math.max(0, box.x) : fullW * 0.2;
    const sy = box ? Math.max(0, box.y) : fullH * 0.15;
    const sw = box ? Math.min(box.width, fullW - sx) : fullW * 0.6;
    const sh = box ? Math.min(box.height, fullH - sy) : fullH * 0.7;
    if (sw <= 0 || sh <= 0) return 128;

    ctx.drawImage(mediaEl, sx, sy, sw, sh, 0, 0, 40, 40);
    const data = ctx.getImageData(0, 0, 40, 40).data;
    let sum = 0;
    const pixels = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    return Math.round(sum / pixels);
  } catch (_) {
    return 128;
  }
}

/**
 * Phân tích và trích xuất 1 khung hình chuẩn cho Đăng ký / Điểm danh:
 * - Chặn tuyệt đối nếu mô hình chưa nạp xong
 * - Kiểm tra độ sáng (thiếu sáng / quá chói)
 * - Từ chối nếu không có mặt hoặc có nhiều hơn 1 khuôn mặt trong khung hình
 * - Trích xuất bằng chuỗi chuẩn: detectSingleFace -> withFaceLandmarks -> withFaceDescriptor
 * - Chỉ trả về mảng số 128 chiều, KHÔNG trích xuất hay lưu ảnh gốc
 */
export async function analyzeSingleFaceFrame(mediaEl, minConfidence = 0.5) {
  if (!areFaceModelsLoaded() || !faceapiModule) {
    return {
      ok: false,
      code: 'MODEL_NOT_LOADED',
      reason: 'Mô hình nhận diện khuôn mặt chưa nạp xong. Vui lòng chờ thông báo tải hoàn tất!',
      faceCount: 0
    };
  }

  if (!mediaEl) {
    return {
      ok: false,
      code: 'NO_MEDIA',
      reason: 'Nguồn hình ảnh camera chưa sẵn sàng.',
      faceCount: 0
    };
  }

  if (mediaEl.tagName === 'VIDEO') {
    if (mediaEl.paused || mediaEl.ended || mediaEl.readyState < 2 || !mediaEl.videoWidth || !mediaEl.videoHeight) {
      return {
        ok: false,
        code: 'VIDEO_NOT_READY',
        reason: 'Camera đang khởi động khung hình, vui lòng giữ yên trong giây lát…',
        faceCount: 0
      };
    }
  }

  const faceapi = faceapiModule;
  const ambientBrightness = measureFrameBrightness(mediaEl, null);
  if (ambientBrightness < 38) {
    return {
      ok: false,
      code: 'LOW_LIGHT',
      reason: 'Môi trường quá thiếu sáng — Vui lòng bật thêm đèn hoặc di chuyển ra nơi đủ ánh sáng.',
      faceCount: 0,
      brightness: ambientBrightness
    };
  }

  const ssdOptions = new faceapi.SsdMobilenetv1Options({ minConfidence: Math.max(0.4, minConfidence - 0.05) });

  // Kiểm tra số lượng khuôn mặt để từ chối trường hợp nhiều người trong khung hình
  const allFaces = await faceapi.detectAllFaces(mediaEl, ssdOptions);
  if (!allFaces || allFaces.length === 0) {
    return {
      ok: false,
      code: 'NO_FACE',
      reason: 'Không tìm thấy khuôn mặt trong khung hình — Vui lòng nhìn thẳng vào khung hướng dẫn.',
      faceCount: 0,
      brightness: ambientBrightness
    };
  }

  if (allFaces.length > 1) {
    return {
      ok: false,
      code: 'MULTIPLE_FACES',
      reason: `Phát hiện ${allFaces.length} khuôn mặt trong khung hình — Chỉ cho phép đúng 01 người khi thực hiện!`,
      faceCount: allFaces.length,
      boxes: allFaces.map(f => f.box),
      brightness: ambientBrightness
    };
  }

  // Gọi đúng chuỗi chuẩn: detectSingleFace -> withFaceLandmarks -> withFaceDescriptor
  const singleResult = await faceapi
    .detectSingleFace(mediaEl, new faceapi.SsdMobilenetv1Options({ minConfidence }))
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!singleResult || !singleResult.descriptor || singleResult.descriptor.length !== 128) {
    return {
      ok: false,
      code: 'LOW_CONFIDENCE',
      reason: 'Khuôn mặt chưa đủ rõ nét — Vui lòng giữ yên, nhìn thẳng và không che mặt.',
      faceCount: 0,
      brightness: ambientBrightness
    };
  }

  const box = singleResult.detection.box;
  const faceBrightness = measureFrameBrightness(mediaEl, box);
  if (faceBrightness < 42) {
    return {
      ok: false,
      code: 'LOW_LIGHT',
      reason: 'Khuôn mặt bị tối / thiếu sáng — Vui lòng quay mặt về phía có ánh sáng.',
      faceCount: 1,
      detection: singleResult,
      brightness: faceBrightness
    };
  }
  if (faceBrightness > 245) {
    return {
      ok: false,
      code: 'OVEREXPOSED',
      reason: 'Khuôn mặt bị lóa sáng — Vui lòng tránh đứng ngược nguồn sáng mạnh.',
      faceCount: 1,
      detection: singleResult,
      brightness: faceBrightness
    };
  }

  const frameWidth = mediaEl.videoWidth || mediaEl.naturalWidth || mediaEl.width || 640;
  const faceRatio = box.width / frameWidth;
  if (faceRatio < 0.16) {
    return {
      ok: false,
      code: 'TOO_FAR',
      reason: 'Khuôn mặt ở quá xa camera — Vui lòng tiến lại gần khung hướng dẫn hơn.',
      faceCount: 1,
      detection: singleResult,
      brightness: faceBrightness,
      faceRatio
    };
  }

  // Trả về đúng vector 128 chiều dạng mảng số thực (tuyệt đối không lưu ảnh)
  const descriptorArray = Array.from(singleResult.descriptor, v => Number(Number(v).toFixed(6)));

  return {
    ok: true,
    code: 'OK',
    reason: '✓ Khuôn mặt hợp lệ, rõ nét và đạt chuẩn.',
    faceCount: 1,
    detection: singleResult,
    descriptor: descriptorArray,
    score: singleResult.detection.score,
    brightness: faceBrightness,
    faceRatio
  };
}
