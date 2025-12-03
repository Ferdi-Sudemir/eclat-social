import React from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { Shield, Users, BarChart2, Filter, LogOut, Home } from "lucide-react";

export default function AdminLayout() {
  const location = useLocation();

  const links = [
    { path: "/admin", label: "Tableau de bord", icon: <BarChart2 size={18} /> },
    {
      path: "/admin/utilisateurs",
      label: "Utilisateurs",
      icon: <Users size={18} />,
    },
    {
      path: "/admin/signalements",
      label: "Signalements",
      icon: <Shield size={18} />,
    },
    {
      path: "/admin/filtres",
      label: "Mots interdits",
      icon: <Filter size={18} />,
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white flex">
      {/* 🔹 Sidebar Admin */}
      <aside className="w-[250px] border-r border-gray-800 p-5 flex flex-col justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-8 text-blue-400 tracking-wide">
            Admin Panel
          </h2>

          <nav className="flex flex-col space-y-2">
            {links.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition 
                  ${
                    location.pathname === link.path
                      ? "bg-blue-600 text-white"
                      : "hover:bg-gray-800 text-gray-300"
                  }`}
              >
                {link.icon}
                <span>{link.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* 🔸 Retour & Déconnexion */}
        <div className="border-t border-gray-800 pt-4 mt-4 flex flex-col space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-800 text-gray-300"
          >
            <Home size={18} />
            <span>Retour au site</span>
          </Link>
          <button
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-800 text-red-400"
            onClick={() => {
              localStorage.removeItem("token");
              window.location.href = "/login";
            }}
          >
            <LogOut size={18} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* 🔸 Contenu principal */}
      <main className="flex-1 p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
