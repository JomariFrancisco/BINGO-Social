import "./App.css";
import { Navigate, Route, Routes } from "react-router-dom";
import UserPage from "./pages/UserPage/UserPage.jsx";
import AdminPage from "./pages/AdminPage/AdminPage.jsx";

function App() {
  return (
    <Routes>
      <Route path="/" element={<UserPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
