import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "@/pages/Index";
import Streams from "@/pages/Streams";
import Users from "@/pages/Users";
import Analytics from "@/pages/Analytics";
import Test from "@/pages/Test";
import NotFound from "@/pages/NotFound";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/test" element={<Test />} />
        <Route path="/streams" element={<Streams />} />
        <Route path="/users" element={<Users />} />
        <Route path="/analytics" element={<Analytics />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
