# Hướng Dẫn Triển Khai Lumina EMS (Miễn Phí: MongoDB Atlas M0 + Render + Vercel)

Tài liệu hướng dẫn triển khai dự án **Lumina EMS** lên hạ tầng đám mây miễn phí gồm:
- **Cơ sở dữ liệu**: MongoDB Atlas (Gói **M0 Free**)
- **Backend (API, GraphQL, Socket.io)**: Render (**Web Service – Free**)
- **Frontend (React + Vite + Face-API)**: Vercel (**Hobby – Free**)

---

## 1. Bảng Biến Môi Trường Cần Thiết Lập

### A. Backend trên Render (`event-booking-backend`)

| Tên biến | Bắt buộc | Ý nghĩa | Ví dụ minh họa (Không dùng giá trị thật vào Git) |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | Có | Chế độ vận hành chính thức | `production` |
| `MONGODB_URI` | Có | Chuỗi kết nối tới cụm MongoDB Atlas M0 | `mongodb+srv://lumina_user:<mat_khau>@cluster0.abcde.mongodb.net/eventbooking?retryWrites=true&w=majority` |
| `JWT_SECRET` | Có | Khóa bí mật ký và kiểm tra mã phiên đăng nhập JWT (tối thiểu 32 ký tự ngẫu nhiên) | `chuoi_bi_mat_ngau_nhien_32_ky_tu_tro_len` |
| `CLIENT_URL` | Có | Danh sách miền Frontend được phép gọi CORS & Socket.io (ngăn cách bằng dấu phẩy, không có dấu `/` cuối) | `https://lumina-ems.vercel.app,https://lumina-ems.id.vn` |
| `GEMINI_API_KEY` | Khuyến nghị | Khóa API Google Gemini cho trợ lý AI | `AIzaSy...` |
| `GMAIL_USER` | Tùy chọn | Địa chỉ Gmail gửi thông báo vé / tài khoản | `thongbao@tenmien.vn` |
| `GMAIL_APP_PASSWORD` | Tùy chọn | Mật khẩu ứng dụng 16 ký tự của Gmail | `abcd efgh ijkl mnop` |
| `PAYMENT_PUBLIC_BASE_URL` | Tùy chọn | Địa chỉ công khai nhận webhook thanh toán SePay | `https://lumina-ems-backend.onrender.com` |
| `PORT` | Tự động | Cổng lắng nghe (Render tự cấp, không cần tự điền; chạy cục bộ mặc định `4000`) | `10000` |

### B. Frontend trên Vercel (`event-booking-frontend`)

| Tên biến | Bắt buộc | Ý nghĩa | Ví dụ minh họa |
| :--- | :---: | :--- | :--- |
| `VITE_GRAPHQL_URL` | Có | Điểm cuối GraphQL của dịch vụ Backend trên Render | `https://lumina-ems-backend.onrender.com/graphql` |
| `VITE_SOCKET_URL` | Có | Địa chỉ gốc Backend Render cho kết nối thời gian thực Socket.io và `/health` | `https://lumina-ems-backend.onrender.com` |

---

## 2. Cấu Hình Lệnh Build & Start

### Trên Render (Web Service)
- **Root Directory**: `event-booking-backend`
- **Runtime**: `Node` (phiên bản Node `>= 20`)
- **Build Command**: `npm install`
- **Start Command**: `npm start` *(tương đương `node server.js`, không dùng `nodemon`)*
- **Health Check Path**: `/health`

### Trên Vercel (Project Settings)
- **Framework Preset**: `Vite`
- **Root Directory**: `event-booking-frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- *(Tệp `vercel.json` đã cấu hình sẵn rewrite SPA về `/index.html` và thư mục `public/models` tự động phục vụ tại `/models`.)*

---

## 3. Thứ Tự Thao Tác Triển Khai

1. **Bước 1 – Khởi tạo MongoDB Atlas M0**:
   - Tạo Cluster **M0 Free**, tạo tài khoản Database User và lấy chuỗi kết nối `mongodb+srv://...`.
   - Trong mục **Network Access**, thêm `0.0.0.0/0` để cho phép máy chủ Render (IP động ở gói Free) kết nối vào Atlas.
2. **Bước 2 – Nạp dữ liệu mẫu lần đầu lên Atlas (Chạy 1 lần từ máy cá nhân)**:
   - Tại thư mục `event-booking-backend`, chạy lệnh có kèm biến xác nhận `CONFIRM_SEED=yes`:
     ```powershell
     $env:NODE_ENV="production"
     $env:CONFIRM_SEED="yes"
     $env:MONGODB_URI="mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/eventbooking?retryWrites=true&w=majority"
     npm run seed
     ```
   - *(Lưu ý: Script `src/seeds/seedAll.js` sẽ xóa dữ liệu mẫu cũ trước khi tạo mới, chỉ chạy lần đầu khi khởi tạo hệ thống.)*
3. **Bước 3 – Triển khai Backend lên Render**:
   - Tạo **New Web Service** trỏ vào kho mã nguồn GitHub, đặt **Root Directory** là `event-booking-backend`.
   - Khai báo các biến môi trường ở Mục 1A (tạm đặt `CLIENT_URL=https://ten-du-kien.vercel.app`), cấu hình `/health` và bấm **Deploy**.
   - Sao chép URL dịch vụ Render sau khi lên xanh (ví dụ: `https://lumina-ems-backend.onrender.com`).
4. **Bước 4 – Triển khai Frontend lên Vercel**:
   - Tạo **New Project** trên Vercel, chọn **Root Directory** là `event-booking-frontend`.
   - Khai báo `VITE_GRAPHQL_URL` và `VITE_SOCKET_URL` trỏ vào URL Render vừa lấy ở Bước 3, sau đó bấm **Deploy**.
5. **Bước 5 – Cập nhật chính xác `CLIENT_URL` trên Render**:
   - Lấy tên miền chính thức Vercel vừa cấp (và tên miền riêng nếu có), cập nhật lại biến `CLIENT_URL` trên Render (không có dấu `/` ở cuối) để mở quyền CORS cho cả Express và Socket.io.

---

## 4. Cách Kiểm Tra Sau Khi Triển Khai

1. **Kiểm tra sức khỏe Backend**: Mở `https://<ten-backend>.onrender.com/health` trên trình duyệt → nhận phản hồi JSON `{"status":"ok","service":"lumina-ems-backend",...}`.
2. **Kiểm tra màn hình đánh thức máy chủ**: Khi Render ngủ sau 15 phút không có truy cập, mở lại trang Vercel sẽ thấy thông báo *"Đang đánh thức máy chủ, vui lòng chờ khoảng 1 phút…"* và tự vào ứng dụng ngay khi `/health` phản hồi `ok`.
3. **Kiểm tra đăng nhập & GraphQL**: Đăng nhập thử tài khoản mẫu, xác nhận danh sách sự kiện tải bình thường và không có lỗi CORS trong tab Console / Network.
4. **Kiểm tra giữ ghế thời gian thực (Socket.io)**: Mở cùng một sự kiện trên 2 trình duyệt khác nhau; khi trình duyệt 1 bấm giữ ghế, sơ đồ ghế trên trình duyệt 2 chuyển trạng thái ngay lập tức qua sự kiện `seat-updated`.
5. **Kiểm tra mô hình nhận diện khuôn mặt**: Mở chức năng **Chấm công khuôn mặt** trên tên miền HTTPS của Vercel → tab Network tải thành công các tệp manifest & shard từ `/models/*` (mã `200`).

> **Lưu ý gói Render Free**: Thư mục tệp tải lên cục bộ (`/uploads`) trên Render Free là bộ nhớ tạm thời (ephemeral disk) và sẽ đặt lại khi dịch vụ khởi động lại. Các tính năng cốt lõi (CSDL MongoDB Atlas, vector khuôn mặt 128 chiều lưu trong MongoDB, vé QR, bảng công, thanh toán) đều lưu bền vững trên MongoDB Atlas.
