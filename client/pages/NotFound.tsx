import React from 'react';
import { Monitor, Home, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export default function NotFound() {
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
              <Link to="/" className="text-gray-500 hover:text-gray-700">Dashboard</Link>
              <Link to="/streams" className="text-gray-500 hover:text-gray-700">Quản lý luồng</Link>
              <Link to="/users" className="text-gray-500 hover:text-gray-700">Người dùng</Link>
              <Link to="/analytics" className="text-gray-500 hover:text-gray-700">Báo cáo</Link>
            </nav>
          </div>
        </div>
      </header>

      {/* 404 Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="mb-8">
            <div className="text-8xl font-bold text-blue-600 mb-4">404</div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Trang không tồn tại</h2>
            <p className="text-gray-600 text-lg max-w-md">
              Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển. 
              Vui lòng kiểm tra lại URL hoặc quay về trang chính.
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <Link to="/">
              <Button className="flex items-center gap-2">
                <Home className="w-4 h-4" />
                Về trang chủ
              </Button>
            </Link>
            <Button variant="outline" onClick={() => window.history.back()} className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Quay lại
            </Button>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl">
            <Link to="/streams" className="p-6 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border">
              <Monitor className="w-8 h-8 text-blue-600 mb-3" />
              <h3 className="font-semibold mb-2">Quản lý luồng</h3>
              <p className="text-sm text-gray-600">Tạo và quản lý các luồng streaming</p>
            </Link>
            
            <Link to="/users" className="p-6 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                <span className="text-blue-600 font-bold">👥</span>
              </div>
              <h3 className="font-semibold mb-2">Người dùng</h3>
              <p className="text-sm text-gray-600">Quản lý tài khoản và phân quyền</p>
            </Link>
            
            <Link to="/analytics" className="p-6 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                <span className="text-blue-600 font-bold">📊</span>
              </div>
              <h3 className="font-semibold mb-2">Báo cáo</h3>
              <p className="text-sm text-gray-600">Phân tích và thống kê chi tiết</p>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
