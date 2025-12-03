// App.jsx — Routes principales de l’application
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { useAuth } from "./context/AuthContext";

import Layout from "./layouts/Layout";
import AdminLayout from "./layouts/AdminLayout";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Explore from "./pages/Explore";
import Messages from "./pages/Messages";
import ChatRoom from "./pages/ChatRoom";
import PostDetail from "./pages/PostDetail";
import Notification from "./pages/Notification";
import SettingsAccount from "./pages/SettingsAccount";

import AdminDashboard from "./pages/AdminDashboard";
import AdminGestionUtilisateurs from "./pages/AdminGestionUtilisateurs";
import AdminGestionSignalements from "./pages/AdminGestionSignalements";
import AdminGestionMotsFiltres from "./pages/AdminGestionMotsFiltres";

// Route privée — accès seulement aux utilisateurs connectés
function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="text-center mt-20">Chargement...</div>;
  return user ? children : <Navigate to="/login" />;
}

// Route publique — interdit l’accès aux utilisateurs déjà connectés
function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="text-center mt-20">Chargement...</div>;
  return !user ? children : <Navigate to="/" />;
}

// Route d’administration — réservé aux admins
function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="text-center mt-20">Chargement...</div>;
  if (!user) return <Navigate to="/login" />;
  return user.role === "admin" ? children : <Navigate to="/" />;
}

// Composant principal de l’application — définition des routes
export default function App() {
  return (
    <BrowserRouter>
      <ToastContainer position="top-center" autoClose={2500} theme="dark" />

      <Routes>

        {/* Routes publiques sans connexion */}
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

        {/* Routes privées (utilisateur connecté) */}
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Home />} />
          <Route path="explore" element={<Explore />} />
          <Route path="profile/:id" element={<Profile />} />
          <Route path="notification" element={<Notification />} />
          <Route path="post/:id" element={<PostDetail />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:id" element={<ChatRoom />} />
          <Route path="settings/account" element={<SettingsAccount />} />
        </Route>

        {/* Routes administration réservées aux admins */}
        <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
  <Route index element={<AdminDashboard />} /> 
  <Route path="utilisateurs" element={<AdminGestionUtilisateurs />} />
  <Route path="signalements" element={<AdminGestionSignalements />} />
  <Route path="filtres" element={<AdminGestionMotsFiltres />} />
</Route>

        {/* Redirection automatique si la route n’existe pas */}
        <Route path="*" element={<Navigate to="/" />} />

      </Routes>
    </BrowserRouter>
  );
}
