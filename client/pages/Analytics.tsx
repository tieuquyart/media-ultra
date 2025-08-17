import React from 'react';
import { BarChart3, TrendingUp, Eye, Activity, Calendar, Download, Users, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function Analytics() {
  const viewerData = [
    { time: '00:00', viewers: 120 },
    { time: '04:00', viewers: 89 },
    { time: '08:00', viewers: 250 },
    { time: '12:00', viewers: 450 },
    { time: '16:00', viewers: 680 },
    { time: '20:00', viewers: 820 },
    { time: '24:00', viewers: 590 }
  ];

  const streamPerformance = [
    { name: 'Luồng chính - Studio A', viewers: 1247, uptime: 99.8, avgBitrate: '4.5 Mbps', errors: 2 },
    { name: 'Camera an ninh - Cổng chính', viewers: 45, uptime: 100, avgBitrate: '2.1 Mbps', errors: 0 },
    { name: 'Sự kiện trực tiếp', viewers: 0, uptime: 95.2, avgBitrate: '0 Mbps', errors: 5 },
    { name: 'Test Stream', viewers: 0, uptime: 78.5, avgBitrate: '0 Mbps', errors: 12 }
  ];

  const getUptimeColor = (uptime: number) => {
    if (uptime >= 99) return 'text-green-600';
    if (uptime >= 95) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <BarChart3 className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-2xl font-bold text-gray-900">StreamManager Pro</h1>
            </div>
            <nav className="flex items-center space-x-6">
              <a href="/" className="text-gray-500 hover:text-gray-700">Dashboard</a>
              <a href="/streams" className="text-gray-500 hover:text-gray-700">Quản lý luồng</a>
              <a href="/users" className="text-gray-500 hover:text-gray-700">Người dùng</a>
              <span className="text-blue-600 font-semibold">Báo cáo</span>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Báo cáo và phân tích</h2>
            <p className="text-gray-600 mt-2">Theo dõi hiệu suất và phân tích dữ liệu streaming</p>
          </div>
          <div className="flex items-center gap-4">
            <Select defaultValue="7d">
              <SelectTrigger className="w-40">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1d">24 giờ qua</SelectItem>
                <SelectItem value="7d">7 ngày qua</SelectItem>
                <SelectItem value="30d">30 ngày qua</SelectItem>
                <SelectItem value="90d">3 tháng qua</SelectItem>
              </SelectContent>
            </Select>
            <Button className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Xuất báo cáo
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tổng lượt xem</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">48,329</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">+12.5%</span> từ tuần trước
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Thời gian xem TB</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">24m 31s</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600">+2.1%</span> từ tuần trước
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tỷ lệ uptime</CardTitle>
              <Activity className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">99.2%</div>
              <Progress value={99.2} className="mt-2" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Băng thông TB</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">145.6 GB</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-red-600">+8.2%</span> từ tuần trước
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Viewer Analytics Chart */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Lượt xem theo thời gian</CardTitle>
            <CardDescription>Số người xem trung bình trong 24 giờ qua</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80 flex items-end space-x-2">
              {viewerData.map((data, index) => (
                <div key={index} className="flex flex-col items-center flex-1">
                  <div 
                    className="bg-blue-500 w-full rounded-t-sm transition-all hover:bg-blue-600"
                    style={{ height: `${(data.viewers / 820) * 300}px` }}
                    title={`${data.time}: ${data.viewers} người xem`}
                  ></div>
                  <div className="text-xs text-gray-500 mt-2">{data.time}</div>
                  <div className="text-xs font-medium">{data.viewers}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Top Performing Streams */}
          <Card>
            <CardHeader>
              <CardTitle>Hiệu suất luồng</CardTitle>
              <CardDescription>Thống kê chi tiết các luồng streaming</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {streamPerformance.map((stream, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-sm">{stream.name}</h4>
                      <Badge variant={stream.errors > 5 ? 'destructive' : stream.errors > 0 ? 'outline' : 'default'}>
                        {stream.errors} lỗi
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-gray-500">Người xem</div>
                        <div className="font-medium flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {stream.viewers}
                        </div>
                      </div>
                      <div>
                        <div className="text-gray-500">Uptime</div>
                        <div className={`font-medium ${getUptimeColor(stream.uptime)}`}>
                          {stream.uptime}%
                        </div>
                      </div>
                      <div>
                        <div className="text-gray-500">Bitrate TB</div>
                        <div className="font-medium">{stream.avgBitrate}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Geographic Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Phân bố địa lý</CardTitle>
              <CardDescription>Người xem theo khu vực</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                    <span>Việt Nam</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={65} className="w-20" />
                    <span className="text-sm font-medium">65%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-green-500"></div>
                    <span>Singapore</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={20} className="w-20" />
                    <span className="text-sm font-medium">20%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                    <span>Malaysia</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={10} className="w-20" />
                    <span className="text-sm font-medium">10%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-purple-500"></div>
                    <span>Khác</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={5} className="w-20" />
                    <span className="text-sm font-medium">5%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Device & Browser Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle>Thiết bị người dùng</CardTitle>
              <CardDescription>Phân bố theo loại thiết bị</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Desktop</span>
                  <div className="flex items-center gap-2">
                    <Progress value={45} className="w-24" />
                    <span className="text-sm font-medium">45%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Mobile</span>
                  <div className="flex items-center gap-2">
                    <Progress value={35} className="w-24" />
                    <span className="text-sm font-medium">35%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Tablet</span>
                  <div className="flex items-center gap-2">
                    <Progress value={15} className="w-24" />
                    <span className="text-sm font-medium">15%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>Smart TV</span>
                  <div className="flex items-center gap-2">
                    <Progress value={5} className="w-24" />
                    <span className="text-sm font-medium">5%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Chất lượng streaming</CardTitle>
              <CardDescription>Phân bố độ phân giải được chọn</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>1080p (Full HD)</span>
                  <div className="flex items-center gap-2">
                    <Progress value={50} className="w-24" />
                    <span className="text-sm font-medium">50%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>720p (HD)</span>
                  <div className="flex items-center gap-2">
                    <Progress value={30} className="w-24" />
                    <span className="text-sm font-medium">30%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>480p (SD)</span>
                  <div className="flex items-center gap-2">
                    <Progress value={15} className="w-24" />
                    <span className="text-sm font-medium">15%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span>360p (Low)</span>
                  <div className="flex items-center gap-2">
                    <Progress value={5} className="w-24" />
                    <span className="text-sm font-medium">5%</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
