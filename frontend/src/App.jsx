import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import AdminLayout from "./layouts/AdminLayout";
import IPRESS from "./pages/IPRESS";
import BibliotecaVideos from "./pages/BibliotecaVideos";
import ConsultoriosAdmin from "./pages/ConsultoriosAdmin";
import MonitoresAdmin from "./pages/MonitoresAdmin";
import Consultorio from "./pages/Consultorio";
import Monitor from "./pages/Monitor";
import MinsaSessionGuard from "./components/MinsaSessionGuard";


export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/+$/, "") || "/"}>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/ipress" replace />}
        />

        <Route element={<MinsaSessionGuard><AdminLayout /></MinsaSessionGuard>}>
          <Route
            path="/ipress"
            element={<IPRESS />}
          />

          <Route
            path="/ipress/:id/consultorios"
            element={<ConsultoriosAdmin />}
          />

          <Route path="/ipress/:id/monitores" element={<MonitoresAdmin />} />
          <Route path="/ipress/:id/videos" element={<BibliotecaVideos />} />
          
        </Route>
        

        {/* La activación se integrará en cada pantalla operativa. */}
        <Route
          path="/consultorio"
          element={<Consultorio />}
        />

        <Route
          path="/pantalla"
          element={<Monitor />}
        />

        <Route
          path="*"
          element={<Navigate to="/ipress" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}