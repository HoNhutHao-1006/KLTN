require('dotenv').config();
const { loadAndValidateEnv } = require('./src/config/env.js');
const envConfig = loadAndValidateEnv();

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const cors = require('cors');
const morgan = require('morgan');
const client = require('prom-client');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const connectDB = require('./src/config/db.js');
const { typeDefs, resolvers, setIo, seedMockSystemLogsAndSnapshots } = require('./src/schema.js');
const { reconcileBackgroundTasks } = require('./src/services/backgroundReconciler.service.js');

const app = express();
app.set('trust proxy', 1);
const httpServer = createServer(app);

// Cấu hình CORS đọc từ biến CLIENT_URL (nhiều địa chỉ cách nhau bằng dấu phẩy + localhost:5173 khi khác production)
const corsOriginCheck = (origin, callback) => {
  if (!origin) return callback(null, true);
  const normalized = origin.trim().replace(/\/+$/, '');
  if (envConfig.allowedOrigins.includes('*') || envConfig.allowedOrigins.includes(normalized)) {
    return callback(null, true);
  }
  return callback(new Error(`Không cho phép truy cập CORS từ nguồn: ${origin}`));
};

const corsOptions = {
  origin: corsOriginCheck,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-user-id',
    'x-user-role',
    'x-user-username',
    'x-user-fullname'
  ]
};

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
const avatarDir = path.join(uploadsDir, 'avatars');
if (!fs.existsSync(avatarDir)) fs.mkdirSync(avatarDir, { recursive: true });
const contractDir = path.join(uploadsDir, 'contracts');
if (!fs.existsSync(contractDir)) fs.mkdirSync(contractDir, { recursive: true });

// Multer config
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarDir),
  filename: (req, file, cb) => cb(null, `avatar_${Date.now()}${path.extname(file.originalname)}`)
});
const contractStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, contractDir),
  filename: (req, file, cb) => cb(null, `contract_${Date.now()}${path.extname(file.originalname)}`)
});
const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Chỉ chấp nhận tệp hình ảnh'));
  }
});
const uploadContract = multer({ storage: contractStorage, limits: { fileSize: 20 * 1024 * 1024 } });

// Middlewares cho SePay Webhook (đặt trước CORS CLIENT_URL để máy chủ SePay / my.sepay.vn không bị chặn bởi Origin)
const sepayWebhookRoutes = require('./src/routes/sepayWebhook.routes.js');
const { syncDefaultSepayAccountOnBoot } = require('./src/services/sepayPayment.service.js');
app.use(
  ['/payments/sepay', '/api/webhooks/sepay', '/webhooks/sepay'],
  cors({ origin: true, methods: ['GET', 'POST', 'OPTIONS'] }),
  morgan(envConfig.isProduction ? 'combined' : 'dev'),
  express.json({ limit: '2mb' }),
  express.urlencoded({ extended: true }),
  sepayWebhookRoutes
);

// Middlewares chung
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(morgan(envConfig.isProduction ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));

// Đường kiểm tra sức khỏe nhẹ (không truy vấn CSDL nặng) cho Render và Frontend đánh thức máy chủ
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'lumina-ems-backend',
    env: envConfig.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// DevOps: Prometheus Metrics
const register = new client.Registry();
client.collectDefaultMetrics({ register });

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// Realtime: Socket.io (đồng bộ CORS với Express + cho phép cả websocket và polling)
const io = new Server(httpServer, {
  cors: {
    origin: corsOriginCheck,
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

io.on('connection', (socket) => {
  console.log('[Socket] Kết nối mới:', socket.id);
});
setIo(io);
app.set('io', io);

// Serve uploaded files
app.use('/uploads', express.static(uploadsDir));

// File upload endpoints
const handleAvatarUploadRoute = (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Chưa có tệp tải lên' });
  const fileUrl = `/uploads/avatars/${req.file.filename}`;
  res.json({ success: true, fileUrl });
};
app.post('/upload-avatar', uploadAvatar.single('avatar'), handleAvatarUploadRoute);
app.post('/api/upload-avatar', uploadAvatar.single('avatar'), handleAvatarUploadRoute);

app.post('/upload-image', (req, res) => {
  uploadAvatar.single('image')(req, res, () => {
    if (!req.file) {
      return uploadAvatar.single('file')(req, res, (err2) => {
        if (err2 || !req.file) {
          return uploadAvatar.single('avatar')(req, res, (err3) => {
            if (err3 || !req.file) return res.status(400).json({ error: 'Chưa có hình ảnh tải lên' });
            const fileUrl = `/uploads/avatars/${req.file.filename}`;
            return res.json({ success: true, fileUrl, fileName: req.file.originalname });
          });
        }
        const fileUrl = `/uploads/avatars/${req.file.filename}`;
        return res.json({ success: true, fileUrl, fileName: req.file.originalname });
      });
    }
    const fileUrl = `/uploads/avatars/${req.file.filename}`;
    return res.json({ success: true, fileUrl, fileName: req.file.originalname });
  });
});

app.post('/upload-contract', uploadContract.single('contract'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Chưa có tệp hợp đồng tải lên' });
  const fileUrl = `/uploads/contracts/${req.file.filename}`;
  res.json({ success: true, fileUrl, fileName: req.file.originalname });
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Dịch vụ API Lumina EMS đang hoạt động' });
});

const startServer = async () => {
  await connectDB();

  // Tự động đồng bộ & gỡ bỏ tài khoản mẫu giả 9974174376 sang tài khoản SePay thật khi khởi động trên Render
  await syncDefaultSepayAccountOnBoot(io);

  // Chạy đối soát tác vụ nền ngay khi thức dậy (an toàn khi Render ngủ & khởi động lại) và lặp lại mỗi 60s
  await reconcileBackgroundTasks(io);
  setInterval(() => {
    reconcileBackgroundTasks(io);
  }, 60000);

  try {
    const supplierWorkflowService = require('./src/services/supplierWorkflow.service');
    if (supplierWorkflowService.seedInitialCatalogIfNeeded) {
      await supplierWorkflowService.seedInitialCatalogIfNeeded();
    }
  } catch (e) {
    console.warn('Seed supplier catalog warning:', e.message);
  }
  if (seedMockSystemLogsAndSnapshots) {
    await seedMockSystemLogsAndSnapshots();
  }

  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    formatError: (formattedError) => {
      console.error('[GraphQL Error]:', formattedError.message, formattedError.extensions?.code, formattedError.locations);
      return formattedError;
    }
  });
  await apolloServer.start();

  app.use('/graphql', expressMiddleware(apolloServer, {
    context: async ({ req }) => {
      const authHeader = req.headers.authorization || '';
      let user = null;
      if (authHeader.startsWith('Bearer ')) {
        const token = authHeader.replace('Bearer ', '');
        try {
          const decoded = jwt.verify(token, envConfig.jwtSecret);
          if (decoded) {
            const User = require('./src/models/User');
            const dbUser = await User.findById(decoded.id || decoded._id || decoded.userId);
            if (dbUser) {
              user = dbUser;
            } else {
              user = { id: decoded.id || decoded.userId, _id: decoded.id || decoded.userId, role: decoded.role };
            }
          }
        } catch (_) {}
      }
      // Hỗ trợ header xác thực dự phòng ở môi trường phát triển cục bộ
      if (!user && !envConfig.isProduction && req.headers['x-user-id']) {
        try {
          const User = require('./src/models/User');
          const dbUser = await User.findById(req.headers['x-user-id']);
          if (dbUser) {
            user = dbUser;
          } else {
            user = {
              id: req.headers['x-user-id'],
              _id: req.headers['x-user-id'],
              username: req.headers['x-user-username'] || 'user',
              role: req.headers['x-user-role'] || 'member',
              fullname: req.headers['x-user-fullname'] ? decodeURIComponent(req.headers['x-user-fullname']) : 'Người dùng thử nghiệm'
            };
          }
        } catch (_) {}
      }
      return { req, io, user, userId: user ? (user._id || user.id) : null, ip: req.ip };
    }
  }));

  httpServer.listen(envConfig.port, '0.0.0.0', () => {
    console.log(`🚀 Máy chủ Lumina EMS đang lắng nghe tại http://0.0.0.0:${envConfig.port}`);
    console.log(`🚀 GraphQL sẵn sàng tại http://0.0.0.0:${envConfig.port}/graphql`);
    console.log(`🔒 CORS cho phép: ${envConfig.allowedOrigins.join(', ')}`);
  });
};

startServer();
