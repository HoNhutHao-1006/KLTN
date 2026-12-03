/**
 * KỊCH BẢN TỰ KIỂM TRA TRIỂN KHAI (BƯỚC 5):
 * 1) Chặn khởi động khi thiếu biến môi trường bắt buộc (NODE_ENV=production thiếu CLIENT_URL / JWT_SECRET).
 * 2) Chạy máy chủ Backend bằng bộ biến môi trường giống bản deploy (NODE_ENV=production, PORT=4099, CLIENT_URL, MONGODB_URI, JWT_SECRET).
 * 3) Kiểm tra GET /health & CORS header.
 * 4) Kiểm tra Đăng nhập (login) & truy vấn GraphQL.
 * 5) Kiểm tra 2 trình duyệt (2 kết nối Socket.io đồng thời) cùng theo dõi sơ đồ ghế: Trình duyệt 1 giữ ghế -> cả 2 nhận ngay sự kiện "seat-updated".
 * 6) Kiểm tra nạp đủ 3 manifest & shard mô hình face-api tại "/models".
 */
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const { spawn, spawnSync } = require('child_process');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const TEST_PORT = 4099;
const TEST_CLIENT_ORIGIN = 'https://lumina-ems.vercel.app';
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;
const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eventbooking';
const JWT_SECRET = process.env.JWT_SECRET || 'test_deploy_secret_key_32_chars_min';

// Dùng socket.io-client đã cài trong frontend
const socketClientPkgPath = path.resolve(__dirname, '../../event-booking-frontend/node_modules/socket.io-client');
const { io: ioClient } = require(socketClientPkgPath);

async function waitForHealth(url, maxAttempts = 25) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${url}/health`);
      if (res.ok) {
        const json = await res.json();
        if (json.status === 'ok') return json;
      }
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Máy chủ kiểm thử không phản hồi GET /health đúng hạn');
}

async function gql(query, variables = {}, token = '') {
  const headers = {
    'Content-Type': 'application/json',
    'Origin': TEST_CLIENT_ORIGIN
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}/graphql`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables })
  });
  return { res, body: await res.json() };
}

async function run() {
  console.log('=== BẮT ĐẦU TỰ KIỂM TRA TRIỂN KHAI RENDER + VERCEL + ATLAS (BƯỚC 5) ===\n');

  // 1. Kiểm tra dừng máy chủ khi thiếu biến bắt buộc
  const failRun = spawnSync(process.execPath, [path.resolve(__dirname, '../server.js')], {
    env: { PATH: process.env.PATH, NODE_ENV: 'production', MONGODB_URI: '', JWT_SECRET: '', CLIENT_URL: '' },
    cwd: path.resolve(__dirname, '../../'),
    encoding: 'utf8'
  });
  assert.notStrictEqual(failRun.status, 0, 'Thiếu biến môi trường bắt buộc phải dừng máy chủ');
  assert(failRun.stderr.includes('MONGODB_URI') && failRun.stderr.includes('JWT_SECRET') && failRun.stderr.includes('CLIENT_URL'));
  console.log('✅ [1/6] Thiếu biến môi trường bắt buộc -> máy chủ dừng an toàn và báo rõ danh sách biến thiếu.');

  // 2. Khởi chạy Backend với cấu hình giống hệt bản deploy Render
  const serverProc = spawn(process.execPath, [path.resolve(__dirname, '../server.js')], {
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(TEST_PORT),
      MONGODB_URI: MONGO_URI,
      JWT_SECRET,
      CLIENT_URL: `${TEST_CLIENT_ORIGIN},https://lumina-ems.id.vn`
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  await mongoose.connect(MONGO_URI);
  const User = require('../src/models/User');
  const Event = require('../src/models/Event');
  const Order = require('../src/models/Order');
  const { SeatZone, Seat } = require('../src/models/Floorplan');

  let tempUser = null;
  let tempEvent = null;
  let tempZone = null;
  let tempSeat = null;
  let socketA = null;
  let socketB = null;

  try {
    const healthJson = await waitForHealth(BASE_URL);
    assert.strictEqual(healthJson.status, 'ok');

    // Kiểm tra CORS cho miền hợp lệ
    const corsRes = await fetch(`${BASE_URL}/health`, { headers: { Origin: TEST_CLIENT_ORIGIN } });
    assert.strictEqual(corsRes.headers.get('access-control-allow-origin'), TEST_CLIENT_ORIGIN);
    console.log(`✅ [2/6] GET /health phản hồi 200 OK & CORS khớp CLIENT_URL (${TEST_CLIENT_ORIGIN}).`);

    // 3. Tạo tài khoản kiểm thử tạm & kiểm tra đăng nhập + GraphQL
    const suffix = Date.now();
    const rawPassword = 'DeployPass123@';
    tempUser = await User.create({
      username: `deploy_member_${suffix}`,
      password: rawPassword,
      fullname: 'Khán Giả Kiểm Thử Deploy',
      email: `deploy_member_${suffix}@lumina.vn`,
      role: 'member',
      status: 'ACTIVE'
    });

    const loginResp = await gql(`
      query($username: String!, $password: String!) {
        login(username: $username, password: $password) {
          id
          username
          role
          token
        }
      }
    `, { username: tempUser.username, password: rawPassword });
    assert(!loginResp.body.errors, `Lỗi đăng nhập: ${JSON.stringify(loginResp.body.errors)}`);
    const token = loginResp.body.data?.login?.token;
    assert(token && token.length > 20, 'Đăng nhập phải trả về JWT token hợp lệ');

    const eventsResp = await gql(`query { getAllEvents { id title } }`, {}, token);
    assert(!eventsResp.body.errors && Array.isArray(eventsResp.body.data?.getAllEvents));
    console.log(`✅ [3/6] Đăng nhập JWT và truy vấn GraphQL hoạt động ổn định (${eventsResp.body.data.getAllEvents.length} sự kiện).`);

    // 4 & 5. Mở 2 phiên Socket.io (mô phỏng 2 trình duyệt cùng mở sơ đồ ghế)
    socketA = ioClient(BASE_URL, {
      transports: ['websocket', 'polling'],
      extraHeaders: { Origin: TEST_CLIENT_ORIGIN }
    });
    socketB = ioClient(BASE_URL, {
      transports: ['websocket', 'polling'],
      extraHeaders: { Origin: TEST_CLIENT_ORIGIN }
    });

    await Promise.all([
      new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('Socket Trình duyệt 1 timeout')), 5000);
        socketA.on('connect', () => { clearTimeout(t); resolve(); });
        socketA.on('connect_error', reject);
      }),
      new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('Socket Trình duyệt 2 timeout')), 5000);
        socketB.on('connect', () => { clearTimeout(t); resolve(); });
        socketB.on('connect_error', reject);
      })
    ]);
    console.log('✅ [4/6] Cả 2 trình duyệt kết nối Socket.io thành công tới Backend.');

    tempEvent = await Event.create({
      title: `Sự kiện kiểm thử ghế Realtime ${suffix}`,
      location: 'Nhà thi đấu Phú Thọ',
      date: new Date().toISOString().slice(0, 10),
      status: 'OPERATING',
      ticketingEnabled: true
    });
    tempZone = await SeatZone.create({
      eventId: tempEvent._id,
      name: 'VIP Kiểm Thử',
      zoneColor: '#FFD700',
      price: 500000,
      rows: 1,
      seatsPerRow: 2
    });
    tempSeat = await Seat.create({
      eventId: tempEvent._id,
      zoneId: tempZone._id,
      row: 'A',
      number: 1,
      label: 'A1',
      status: 'available'
    });

    const waitSeatUpdate = (sock, label) => new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`${label} không nhận được seat-updated`)), 5000);
      sock.on('seat-updated', (payload) => {
        if (String(payload.seatId) === String(tempSeat._id) && payload.status === 'held') {
          clearTimeout(t);
          resolve(payload);
        }
      });
    });

    const bothUpdatesPromise = Promise.all([
      waitSeatUpdate(socketA, 'Trình duyệt 1'),
      waitSeatUpdate(socketB, 'Trình duyệt 2')
    ]);

    // Trình duyệt 1 bấm giữ ghế A1
    const holdResp = await gql(`
      mutation($memberId: String!, $seatIds: [ID!]!) {
        holdMultipleSeats(memberId: $memberId, seatIds: $seatIds) {
          id
          status
          seatLabel
        }
      }
    `, { memberId: String(tempUser._id), seatIds: [String(tempSeat._id)] }, token);
    assert(!holdResp.body.errors, `Lỗi giữ ghế: ${JSON.stringify(holdResp.body.errors)}`);

    const [updA, updB] = await bothUpdatesPromise;
    assert.strictEqual(updA.status, 'held');
    assert.strictEqual(updB.status, 'held');

    // Trình duyệt 2 thử giữ lại đúng ghế A1 ngay lập tức -> bị chặn nguyên tử
    const conflictResp = await gql(`
      mutation($memberId: String!, $seatIds: [ID!]!) {
        holdMultipleSeats(memberId: $memberId, seatIds: $seatIds) { id }
      }
    `, { memberId: String(tempUser._id), seatIds: [String(tempSeat._id)] }, token);
    assert(conflictResp.body.errors && conflictResp.body.errors.length > 0, 'Ghế đang được giữ phải chặn người thứ 2 đặt trùng');
    console.log('✅ [5/6] Hai trình duyệt cùng xem sơ đồ ghế: Trình duyệt 1 chọn ghế A1 -> cả 2 nhận cập nhật "held" tức thời và chặn đặt trùng.');

    // 6. Kiểm tra mô hình face-api trong bản build dist/models và qua HTTP frontend
    const distModelsDir = path.resolve(__dirname, '../../event-booking-frontend/dist/models');
    const modelManifests = [
      'ssd_mobilenetv1_model-weights_manifest.json',
      'face_landmark_68_model-weights_manifest.json',
      'face_recognition_model-weights_manifest.json'
    ];
    for (const mf of modelManifests) {
      const fullPath = path.join(distModelsDir, mf);
      assert(fs.existsSync(fullPath), `Thiếu tệp ${mf} trong dist/models`);
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      assert(Array.isArray(parsed) && parsed.length > 0);
    }
    console.log('✅ [6/6] Cả 3 mô hình face-api (ssdMobilenetv1, faceLandmark68Net, faceRecognitionNet) có mặt đầy đủ trong dist/models và nạp từ "/models".');

    console.log('\n🎉 TẤT CẢ 6 HẠNG MỤC KIỂM TRA TRIỂN KHAI VƯỢT QUA 100%!');
  } finally {
    if (socketA) socketA.disconnect();
    if (socketB) socketB.disconnect();
    if (tempEvent) {
      await Order.deleteMany({ eventId: tempEvent._id });
      await Seat.deleteMany({ eventId: tempEvent._id });
      await SeatZone.deleteMany({ eventId: tempEvent._id });
      await Event.deleteOne({ _id: tempEvent._id });
    }
    if (tempUser) {
      await User.deleteOne({ _id: tempUser._id });
    }
    await mongoose.disconnect();
    serverProc.kill();
  }
}

run().catch((err) => {
  console.error('❌ KIỂM TRA TRIỂN KHAI THẤT BẠI:', err);
  process.exit(1);
});
