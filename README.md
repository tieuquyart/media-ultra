# StreamManager Pro

Hệ thống quản lý streaming video chuyên nghiệp với kiến trúc microservices, hỗ trợ đa giao thức (RTSP, RTMP, HLS, WebRTC) và giám sát real-time.

## 🚀 Tính năng chính

### 📺 **Quản lý Streaming**
- Thu nhận luồng từ nhiều nguồn (RTSP, RTMP, HLS, WebRTC)
- Chuyển đổi định dạng real-time với FFmpeg
- Phân phối luồng HLS/DASH
- Giám sát trạng thái luồng real-time
- Điều khiển luồng từ xa (bật/tắt/khởi động lại)

### 👥 **Quản lý Người dùng**
- Hệ thống xác thực và phân quyền
- Vai trò: Admin, Moderator, Viewer
- Theo dõi hoạt động người dùng
- Quản lý phiên đăng nhập

### 📊 **Analytics & Monitoring**
- Thống kê real-time
- Phân tích lượt xem và hiệu suất
- Cảnh báo hệ thống tự động
- Báo cáo chi tiết

### 🔧 **Kiến trúc Microservices**
- **Management Service**: API quản lý streams/users
- **Ingest Service**: Thu nhận và xử lý luồng
- **Processing Service**: Chuyển đổi video với FFmpeg
- **Distribution Service**: Phân phối luồng
- **WebSocket Service**: Real-time notifications

## 🛠️ Tech Stack

### Backend
- **Node.js** + **Express.js** + **TypeScript**
- **PostgreSQL** (Neon Database)
- **Socket.IO** cho WebSocket
- **FFmpeg** cho xử lý video
- **JWT** authentication
- **Zod** validation

### Frontend
- **React 18** + **TypeScript**
- **Vite** build tool
- **TailwindCSS** + **Radix UI**
- **React Router 6**
- **Socket.IO Client**

### Database Schema
```sql
- users (authentication & authorization)
- streams (stream management)
- stream_configs (transcoding settings)
- stream_analytics (performance metrics)
- viewer_sessions (user tracking)
- system_alerts (monitoring)
- activity_logs (audit trail)
```

## 📋 Yêu cầu hệ thống

### Phần mềm cần thiết
- **Node.js** >= 18.0
- **pnpm** >= 8.0
- **FFmpeg** >= 4.0
- **PostgreSQL** >= 14.0

### Cài đặt FFmpeg
```bash
# Ubuntu/Debian
sudo apt update && sudo apt install ffmpeg

# macOS
brew install ffmpeg

# Windows (với Chocolatey)
choco install ffmpeg
```

## 🚀 Cài đặt và Chạy

### 1. Clone repository
```bash
git clone <repository-url>
cd streammanager-pro
```

### 2. Cài đặt dependencies
```bash
pnpm install
```

### 3. Cấu hình database
- Kết nối với Neon Database hoặc PostgreSQL local
- Copy `.env.example` thành `.env`
- Cập nhật `DATABASE_URL` trong file `.env`

### 4. Khởi chạy development server
```bash
pnpm dev
```

Ứng dụng sẽ chạy tại:
- **Frontend**: http://localhost:8080
- **API**: http://localhost:8080/api
- **WebSocket**: ws://localhost:8080

## 📡 API Endpoints

### Authentication
```
POST /api/auth/login       # Đăng nhập
POST /api/auth/verify      # Xác thực token
```

### User Management
```
GET    /api/users          # Danh sách người dùng
POST   /api/users          # Tạo người dùng
PUT    /api/users/:id      # Cập nhật người dùng
DELETE /api/users/:id      # Xóa người dùng
GET    /api/users/stats    # Thống kê người dùng
```

### Stream Management
```
GET    /api/streams        # Danh sách luồng
POST   /api/streams        # Tạo luồng
PUT    /api/streams/:id    # Cập nhật luồng
DELETE /api/streams/:id    # Xóa luồng
POST   /api/streams/:id/toggle  # Bật/tắt luồng
GET    /api/streams/stats  # Thống kê luồng
```

### Ingest Service
```
POST /api/ingest/start     # Bắt đầu thu nhận luồng
POST /api/ingest/stop      # Dừng thu nhận luồng
POST /api/ingest/restart   # Khởi động lại luồng
GET  /api/ingest/status    # Trạng thái service
GET  /api/ingest/health    # Health check
```

## 🔌 WebSocket Events

### Client Events (gửi đến server)
```javascript
// Xác thực
socket.emit('authenticate', { token });

// Điều khiển luồng
socket.emit('control_stream', { streamId, action: 'start|stop|restart' });

// Đăng ký theo dõi luồng
socket.emit('subscribe_stream', { streamId });

// Yêu cầu analytics
socket.emit('request_analytics', { streamId, timeRange });
```

### Server Events (nhận từ server)
```javascript
// Trạng thái xác thực
socket.on('authenticated', (data) => {});
socket.on('auth_error', (data) => {});

// Cập nhật luồng
socket.on('stream_update', (data) => {});
socket.on('stream_status_change', (data) => {});
socket.on('stream_metrics', (data) => {});

// Cảnh báo hệ thống
socket.on('system_alert', (data) => {});
socket.on('system_health_update', (data) => {});

// Thống kê
socket.on('stream_stats_update', (data) => {});
socket.on('viewer_count_update', (data) => {});
```

## 📊 Monitoring & Analytics

### Health Check
```bash
curl http://localhost:8080/api/health
```

### Stream Metrics
```bash
curl http://localhost:8080/api/ingest/metrics/{streamId}
```

### System Status
```bash
curl http://localhost:8080/api/ingest/status
```

## 🔐 Bảo mật

### Authentication Flow
1. Login với email/password → Nhận JWT token
2. Include token trong Authorization header: `Bearer {token}`
3. Token có hiệu lực 24h
4. WebSocket authentication với cùng token

### Phân quyền
- **Admin**: Toàn quyền quản lý
- **Moderator**: Quản lý luồng, xem analytics
- **Viewer**: Chỉ xem luồng

## 📁 Cấu trúc Project

```
├── client/                 # React frontend
│   ├── components/ui/      # UI components
│   ├── pages/             # Route components
│   ├── lib/               # Utilities (API, WebSocket)
│   └── App.tsx            # Main app component
├── server/                # Node.js backend
│   ├── services/          # Business logic
│   ├── routes/            # API endpoints
│   ├── db.ts              # Database connection
│   └── index.ts           # Server entry point
├── shared/                # Shared types
│   └── api.ts             # Type definitions
└── public/streams/        # Generated stream files
```

## 🚀 Production Deployment

### Build for production
```bash
pnpm build
```

### Start production server
```bash
pnpm start
```

### Environment Variables (Production)
```bash
NODE_ENV=production
DATABASE_URL=your-production-db-url
JWT_SECRET=your-super-secure-secret
PORT=8080
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 8080
CMD ["npm", "start"]
```

## 🔧 Configuration

### Stream Settings
```javascript
// Default stream configuration
{
  resolution: "1920x1080",
  bitrate: 4000,
  format: "hls",
  segmentDuration: 6,
  playlistSize: 10
}
```

### FFmpeg Options
```javascript
// Transcoding settings
{
  codec: "libx264",
  preset: "veryfast",
  tune: "zerolatency",
  audioCodec: "aac"
}
```

## 📈 Performance

### Recommended Server Specs
- **CPU**: 4+ cores (Intel i5 hoặc tương đương)
- **RAM**: 8GB+ (2GB per concurrent stream)
- **Storage**: SSD 100GB+
- **Network**: 1Gbps+ bandwidth

### Scalability
- Horizontal scaling với load balancer
- Database replication/clustering
- CDN integration cho streaming
- Container orchestration (Kubernetes)

## 🐛 Troubleshooting

### Common Issues

#### FFmpeg not found
```bash
# Kiểm tra FFmpeg installation
ffmpeg -version
ffprobe -version

# Cập nhật PATH nếu cần
export PATH="/usr/local/bin:$PATH"
```

#### Database connection failed
```bash
# Kiểm tra connection string
psql "postgresql://user:pass@host:port/db"

# Kiểm tra firewall/network
telnet hostname port
```

#### WebSocket connection issues
```javascript
// Enable debug mode
localStorage.debug = 'socket.io-client:socket';
```

## 📞 Support

### Logs Location
- Application logs: `./logs/streammanager.log`
- FFmpeg logs: Console output
- Database logs: PostgreSQL logs

### Debug Mode
```bash
NODE_ENV=development pnpm dev
```

## 🤝 Contributing

1. Fork repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- **FFmpeg** team for video processing
- **Neon** for serverless PostgreSQL
- **Socket.IO** for real-time communication
- **Radix UI** for accessible components
- **Vite** for fast development experience
"# media-ultra" 
"# media-ultra" 
"# media-ultra" 
"# media-ultra" 
"# media-ultra" 
