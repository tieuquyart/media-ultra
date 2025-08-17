import React, { useState } from 'react';
import { Plus, Search, Filter, Edit, Trash2, Play, Pause, Settings, Monitor, Eye, Signal } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface Stream {
  id: number;
  name: string;
  source: string;
  protocol: string;
  status: 'live' | 'offline' | 'error' | 'processing';
  resolution: string;
  viewers: number;
  bitrate: string;
  createdAt: string;
  lastActivity: string;
}

const AddStreamDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => {
  const [formData, setFormData] = useState({
    name: '',
    source: '',
    protocol: 'rtsp',
    resolution: '1920x1080',
    bitrate: '4000',
    description: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement stream creation
    console.log('Creating stream:', formData);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Thêm luồng mới</DialogTitle>
          <DialogDescription>
            Tạo một luồng streaming mới từ nguồn RTSP, RTMP hoặc HLS
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Tên luồng</Label>
              <Input
                id="name"
                placeholder="Ví dụ: Camera chính"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="protocol">Giao thức</Label>
              <Select value={formData.protocol} onValueChange={(value) => setFormData({ ...formData, protocol: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rtsp">RTSP</SelectItem>
                  <SelectItem value="rtmp">RTMP</SelectItem>
                  <SelectItem value="hls">HLS</SelectItem>
                  <SelectItem value="webrtc">WebRTC</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="source">URL nguồn</Label>
            <Input
              id="source"
              placeholder="rtsp://192.168.1.100:554/stream"
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="resolution">Độ phân giải</Label>
              <Select value={formData.resolution} onValueChange={(value) => setFormData({ ...formData, resolution: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1920x1080">1920x1080 (Full HD)</SelectItem>
                  <SelectItem value="1280x720">1280x720 (HD)</SelectItem>
                  <SelectItem value="854x480">854x480 (SD)</SelectItem>
                  <SelectItem value="640x360">640x360 (Low)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bitrate">Bitrate (kbps)</Label>
              <Input
                id="bitrate"
                type="number"
                placeholder="4000"
                value={formData.bitrate}
                onChange={(e) => setFormData({ ...formData, bitrate: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Mô tả (tùy chọn)</Label>
            <Textarea
              id="description"
              placeholder="Mô tả chi tiết về luồng này..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="submit">Tạo luồng</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default function Streams() {
  const [streams, setStreams] = useState<Stream[]>([
    {
      id: 1,
      name: 'Luồng chính - Studio A',
      source: 'rtsp://192.168.1.100:554/main',
      protocol: 'RTSP',
      status: 'live',
      resolution: '1920x1080',
      viewers: 1247,
      bitrate: '4.5 Mbps',
      createdAt: '2024-01-15',
      lastActivity: '2024-01-20 14:30'
    },
    {
      id: 2,
      name: 'Camera an ninh - Cổng chính',
      source: 'rtmp://stream.company.com/live',
      protocol: 'RTMP',
      status: 'live',
      resolution: '1280x720',
      viewers: 45,
      bitrate: '2.1 Mbps',
      createdAt: '2024-01-10',
      lastActivity: '2024-01-20 14:28'
    },
    {
      id: 3,
      name: 'Sự kiện trực tiếp',
      source: 'rtsp://event.stream.com:8554/live',
      protocol: 'RTSP',
      status: 'offline',
      resolution: '1920x1080',
      viewers: 0,
      bitrate: '0 Mbps',
      createdAt: '2024-01-18',
      lastActivity: '2024-01-19 22:15'
    },
    {
      id: 4,
      name: 'Test Stream',
      source: 'rtmp://test.local:1935/live',
      protocol: 'RTMP',
      status: 'error',
      resolution: 'N/A',
      viewers: 0,
      bitrate: '0 Mbps',
      createdAt: '2024-01-20',
      lastActivity: '2024-01-20 10:45'
    }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddDialog, setShowAddDialog] = useState(false);

  const filteredStreams = streams.filter(stream => {
    const matchesSearch = stream.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         stream.source.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || stream.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return 'bg-green-500';
      case 'offline': return 'bg-gray-500';
      case 'error': return 'bg-red-500';
      case 'processing': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live': return 'Trực tiếp';
      case 'offline': return 'Ngoại tuyến';
      case 'error': return 'Lỗi';
      case 'processing': return 'Đang xử lý';
      default: return 'Không xác định';
    }
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'live': return 'default';
      case 'offline': return 'secondary';
      case 'error': return 'destructive';
      case 'processing': return 'outline';
      default: return 'secondary';
    }
  };

  const handleToggleStream = (streamId: number) => {
    setStreams(streams.map(stream => {
      if (stream.id === streamId) {
        const newStatus = stream.status === 'live' ? 'offline' : 'live';
        return { ...stream, status: newStatus };
      }
      return stream;
    }));
  };

  const handleDeleteStream = (streamId: number) => {
    setStreams(streams.filter(stream => stream.id !== streamId));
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
              <a href="/" className="text-gray-500 hover:text-gray-700">Dashboard</a>
              <span className="text-blue-600 font-semibold">Quản lý luồng</span>
              <a href="/users" className="text-gray-500 hover:text-gray-700">Người dùng</a>
              <a href="/analytics" className="text-gray-500 hover:text-gray-700">Báo cáo</a>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Quản lý luồng streaming</h2>
            <p className="text-gray-600 mt-2">Tạo, chỉnh sửa và giám sát tất cả luồng video của bạn</p>
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Thêm luồng mới
          </Button>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Tìm kiếm theo tên hoặc URL..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="live">Trực tiếp</SelectItem>
                  <SelectItem value="offline">Ngoại tuyến</SelectItem>
                  <SelectItem value="error">Lỗi</SelectItem>
                  <SelectItem value="processing">Đang xử lý</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Streams Table */}
        <Card>
          <CardHeader>
            <CardTitle>Danh sách luồng ({filteredStreams.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên luồng</TableHead>
                  <TableHead>Nguồn</TableHead>
                  <TableHead>Giao thức</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Độ phân giải</TableHead>
                  <TableHead>Người xem</TableHead>
                  <TableHead>Bitrate</TableHead>
                  <TableHead>Hoạt động cuối</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStreams.map((stream) => (
                  <TableRow key={stream.id}>
                    <TableCell className="font-medium">{stream.name}</TableCell>
                    <TableCell className="font-mono text-sm text-gray-600 max-w-xs truncate">
                      {stream.source}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{stream.protocol}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(stream.status)}`}></div>
                        <Badge variant={getStatusVariant(stream.status)}>
                          {getStatusText(stream.status)}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>{stream.resolution}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Eye className="w-4 h-4 text-gray-400" />
                        {stream.viewers.toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell>{stream.bitrate}</TableCell>
                    <TableCell className="text-sm text-gray-600">{stream.lastActivity}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center gap-2 justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleStream(stream.id)}
                        >
                          {stream.status === 'live' ? 
                            <Pause className="w-4 h-4" /> : 
                            <Play className="w-4 h-4" />
                          }
                        </Button>
                        <Button variant="outline" size="sm">
                          <Settings className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Xác nhận xóa luồng</AlertDialogTitle>
                              <AlertDialogDescription>
                                Bạn có chắc chắn muốn xóa luồng "{stream.name}"? Hành động này không thể hoàn tác.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Hủy</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleDeleteStream(stream.id)}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Xóa luồng
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>

      <AddStreamDialog open={showAddDialog} onOpenChange={setShowAddDialog} />
    </div>
  );
}
