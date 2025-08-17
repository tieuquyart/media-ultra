import React, { useState } from 'react';
import { Activity, Users, Monitor, Settings, Plus, Play, Pause, AlertTriangle, CheckCircle2, Eye } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Link } from 'react-router-dom';

const StreamCard = ({ stream }: { stream: any }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return 'bg-green-500';
      case 'offline': return 'bg-gray-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-yellow-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live': return 'Trực tiếp';
      case 'offline': return 'Ngoại tuyến';
      case 'error': return 'Lỗi';
      default: return 'Đang xử lý';
    }
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{stream.name}</CardTitle>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${getStatusColor(stream.status)}`}></div>
            <Badge variant={stream.status === 'live' ? 'default' : 'secondary'}>
              {getStatusText(stream.status)}
            </Badge>
          </div>
        </div>
        <CardDescription>{stream.source}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Độ phân giải:</span>
            <span className="font-medium">{stream.resolution}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Người xem:</span>
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              <span className="font-medium">{stream.viewers}</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Bitrate:</span>
            <span className="font-medium">{stream.bitrate}</span>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" size="sm" className="flex-1">
              {stream.status === 'live' ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
              {stream.status === 'live' ? 'Dừng' : 'Bắt đầu'}
            </Button>
            <Button variant="outline" size="sm">
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default function Index() {
  const [streams] = useState([
    {
      id: 1,
      name: 'Luồng chính - Studio A',
      source: 'rtsp://192.168.1.100:554/main',
      status: 'live',
      resolution: '1920x1080',
      viewers: 1247,
      bitrate: '4.5 Mbps'
    },
    {
      id: 2,
      name: 'Camera an ninh - Cổng chính',
      source: 'rtmp://stream.company.com/live',
      status: 'live',
      resolution: '1280x720',
      viewers: 45,
      bitrate: '2.1 Mbps'
    },
    {
      id: 3,
      name: 'Sự kiện trực tiếp',
      source: 'rtsp://event.stream.com:8554/live',
      status: 'offline',
      resolution: '1920x1080',
      viewers: 0,
      bitrate: '0 Mbps'
    },
    {
      id: 4,
      name: 'Test Stream',
      source: 'rtmp://test.local:1935/live',
      status: 'error',
      resolution: 'N/A',
      viewers: 0,
      bitrate: '0 Mbps'
    }
  ]);

  const stats = {
    totalStreams: streams.length,
    liveStreams: streams.filter(s => s.status === 'live').length,
    totalViewers: streams.reduce((acc, s) => acc + s.viewers, 0),
    systemHealth: 98.5
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <Monitor className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">StreamManager Pro</h1>
            </div>
            <nav className="flex items-center space-x-6">
              <Link to="/" className="text-blue-600 font-semibold">Dashboard</Link>
              <Link to="/streams" className="text-gray-500 hover:text-gray-700">Quản lý luồng</Link>
              <Link to="/users" className="text-gray-500 hover:text-gray-700">Người dùng</Link>
              <Link to="/analytics" className="text-gray-500 hover:text-gray-700">Báo cáo</Link>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Thêm luồng
              </Button>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Chào mừng trở lại!</h2>
          <p className="text-gray-600">Quản lý và giám sát hệ thống streaming của bạn</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tổng luồng</CardTitle>
              <Monitor className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalStreams}</div>
              <p className="text-xs text-muted-foreground">
                +2 từ tuần trước
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Luồng trực tiếp</CardTitle>
              <Activity className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.liveStreams}</div>
              <p className="text-xs text-muted-foreground">
                Đang hoạt động
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tổng người xem</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalViewers.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                +15% từ hôm qua
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tình trạng hệ thống</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.systemHealth}%</div>
              <Progress value={stats.systemHealth} className="mt-2" />
            </CardContent>
          </Card>
        </div>

        {/* Live Streams Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900">Luồng đang hoạt động</h3>
            <Link to="/streams">
              <Button variant="outline">Xem tất cả</Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {streams.map((stream) => (
              <StreamCard key={stream.id} stream={stream} />
            ))}
          </div>
        </div>

        {/* System Alerts */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Cảnh báo hệ thống
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <div>
                  <p className="font-medium text-yellow-800">Luồng "Test Stream" đang gặp lỗi</p>
                  <p className="text-sm text-yellow-600">Không thể kết nối đến nguồn RTMP</p>
                </div>
                <Button variant="outline" size="sm">Khắc phục</Button>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div>
                  <p className="font-medium text-blue-800">Cập nhật hệ thống có sẵn</p>
                  <p className="text-sm text-blue-600">Phiên bản 2.1.4 đã được phát hành</p>
                </div>
                <Button variant="outline" size="sm">Cập nhật</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Thao tác nhanh</CardTitle>
            <CardDescription>Các chức năng thường dùng</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button className="h-20 flex flex-col gap-2">
                <Plus className="h-6 w-6" />
                Thêm luồng mới
              </Button>
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Activity className="h-6 w-6" />
                Giám sát real-time
              </Button>
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Settings className="h-6 w-6" />
                Cài đặt hệ thống
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
