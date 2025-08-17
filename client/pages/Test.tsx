import React from 'react';

export default function Test() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          🎉 StreamManager Pro Test Page
        </h1>
        <p className="text-gray-600 mb-4">
          Nếu bạn thấy trang này, frontend đã hoạt động!
        </p>
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>Frontend: ✅ Hoạt động</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>Vite: ✅ Hoạt động</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>React: ✅ Hoạt động</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>TailwindCSS: ✅ Hoạt động</span>
          </div>
        </div>
        
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">Test API:</h3>
          <button 
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            onClick={async () => {
              try {
                const response = await fetch('/api/health');
                const data = await response.json();
                alert(`API Health Check: ${data.status} ✅`);
              } catch (error) {
                alert(`API Error: ${error} ❌`);
              }
            }}
          >
            Test API Health
          </button>
        </div>
      </div>
    </div>
  );
}
