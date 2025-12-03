import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import API from "../api/API";
import {
  Home,
  Search,
  Bell,
  Mail,
  User,
  MoreHorizontal,
  LogOut,
  Shield,
} from "lucide-react";

// Composant Sidebar : barre latérale gauche ou droite selon la prop "side"
export default function Sidebar({ side = "left" }) {
  // Récupérer l'utilisateur courant et la fonction de déconnexion
  const { user, logout } = useAuth();
  // Récupérer les notifications depuis le contexte WebSocket
  const { notifications } = useSocket();
  // Hook pour naviguer entre les pages
  const navigate = useNavigate();
  // Hook pour connaître la route actuelle
  const location = useLocation();

  // État pour contrôler l'ouverture du menu "Plus"
  const [open, setOpen] = useState(false);
  // État pour la recherche dans la barre de droite
  const [search, setSearch] = useState("");
  // Suggestions d'utilisateurs à suivre (pour la barre droite)
  const [suggestions, setSuggestions] = useState([]);
  // État pour contrôler l'ouverture du menu profil en bas de la barre gauche
  const [menuOpen, setMenuOpen] = useState(false);

  // Charger les suggestions uniquement si la barre est à droite
  useEffect(() => {
    if (side === "right") chargerSuggestions();
  }, [side]);

  // Fonction pour charger les suggestions d'utilisateurs via API
  const chargerSuggestions = async () => {
    try {
      const res = await API.get("/users/suggestions");
      setSuggestions(res.data);
    } catch (err) {
      console.error("Erreur lors du chargement des suggestions :", err);
    }
  };

  // Fonction pour gérer le suivi / arrêt du suivi d'un utilisateur
  const gererSuivi = async (idCible) => {
    try {
      const res = await API.put(`/users/${idCible}/follow`);
      console.log("Suivi mis à jour :", res.data);
      // Actualiser la liste des suggestions après modification du suivi
      chargerSuggestions();
    } catch (err) {
      console.error("Erreur de suivi :", err);
    }
  };

  // Fonction pour gérer la recherche lors de l'appui sur "Entrée"
const gererRecherche = (e) => {
  if (e.key === "Enter" && search.trim()) {
    const query = search.trim().replace(/^@/, "");
    navigate(`/explore?q=${query}`);
  }
};

  // Nombre de notifications non lues
  const nbNonLues = notifications?.filter((n) => !n.read)?.length || 0;

  // ---- Sidebar droite ----
  if (side === "right") {
    return (
      <aside className="w-full flex flex-col justify-between text-white">
        {/* Barre de recherche */}
        <div className="flex items-center gap-2 bg-[#202327] rounded-full px-4 py-2 text-gray-400 mb-4 sticky top-2 focus-within:ring-2 focus-within:ring-[#1d9bf0] transition-all">
          <Search className="w-5 h-5" />
          <input
            placeholder="Rechercher..."
            className="bg-transparent outline-none w-full text-white placeholder-gray-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={gererRecherche} // déclencher la recherche à la touche entrée
          />
        </div>

        {/* Section Tendances */}
        <div className="bg-[#16181c] rounded-2xl p-4 mb-4 border border-[#2f3336]">
          <h3 className="text-lg font-semibold mb-2">Tendances pour vous</h3>
          {/* Liste statique des tendances */}
          {["#IA — 25K", "#Paris — 12K", "#React — 9K", "#Climat — 7K"].map(
            (t, i) => (
              <div
                key={i}
                className="border-b border-gray-800 py-2 text-sm text-gray-300 hover:bg-white/5 cursor-pointer rounded-md px-2 transition"
                onClick={() => setSearch(t.split(" — ")[0].substring(1))} // Mettre à jour la recherche quand on clique
              >
                {t}
              </div>
            )
          )}
        </div>

        {/* Suggestions d’utilisateurs à suivre */}
        <div className="bg-[#16181c] rounded-2xl p-4 border border-[#2f3336]">
          <h3 className="text-lg font-semibold mb-2">À suivre</h3>
          {suggestions.length === 0 ? (
            <div className="text-gray-400 text-sm">Aucune suggestion disponible</div>
          ) : (
            // Affichage de chaque suggestion avec bouton suivre / suivi
            suggestions.map((u, index) => (
              <div
                key={u._id || `sugg-${index}`}
                className="flex justify-between items-center py-2 border-b border-gray-800 last:border-none"
              >
                <div
                  onClick={() => navigate(`/profile/${u._id}`)}
                  className="flex items-center gap-2 cursor-pointer hover:bg-white/10 p-2 rounded-xl transition-all"
                >
                  <img
                    src={u.profileImg && u.profileImg.trim() !== "" ? u.profileImg : "/default-avatar.png"}
                    className="rounded-full w-10 h-10 object-cover ring-2 ring-transparent hover:ring-[#1d9bf0] transition-all"
                    alt={u.username}
                  />
                  <div>
                    <div className="font-semibold text-white">
                      {u.fullName || u.username}
                    </div>
                    <div className="text-gray-400 text-sm">@{u.username}</div>
                  </div>
                </div>

                {/* Bouton pour suivre ou ne plus suivre */}
                <button
                  onClick={() => gererSuivi(u._id)}
                  className={`px-3 py-1 rounded-full font-semibold transition-all duration-200 ${u.isFollowed
                      ? "bg-gray-700 text-white hover:bg-gray-600"
                      : "bg-white text-black hover:bg-[#1d9bf0] hover:text-white hover:shadow-lg"
                    }`}
                >
                  {u.isFollowed ? "Suivi" : "Suivre"}
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pied de page avec mentions légales */}
        <div className="text-gray-500 text-xs text-center mt-4">
          Conditions d’utilisation · Politique de confidentialité
          <br />© 2025 Éclat Social
        </div>
      </aside>
    );
  }

  // ---- Sidebar gauche ----
  return (
    <aside className="w-full flex flex-col justify-between text-white">
      <div>
        {/* Logo de l'application avec navigation vers la page d'accueil */}
        <div
          className="text-2xl mb-6 font-bold cursor-pointer hover:text-[#1d9bf0] transition-all flex items-center gap-2"
          onClick={() => navigate("/")}
        >
          <span className="tracking-tight">
            <span className="text-[#1d9bf0]">Éclat</span> Social
          </span>
        </div>

        {/* Liens principaux de navigation */}
        {[
          { label: "Flux", icon: <Home />, path: "/" },
          { label: "Explorer", icon: <Search />, path: "/explore" },
          {
            label: "Notifications",
            icon: (
              <div className="relative">
                <Bell
                  className={`transition-all duration-300 ${nbNonLues > 0
                      ? "text-red-500 animate-gentle-pulse"
                      : "text-white"
                    }`}
                />
                {/* Badge pour le nombre de notifications non lues */}
                {nbNonLues > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[8px] font-bold rounded-full min-w-[14px] h-[14px] flex items-center justify-center shadow-md">
                    {nbNonLues > 9 ? "9+" : nbNonLues}
                  </span>
                )}
              </div>
            ),
            path: "/notification",
          },
          { label: "Messages", icon: <Mail />, path: "/messages" },
          { label: "Profil", icon: <User />, path: `/profile/${user?._id}` },
        ].map((item, i) => {
          // Vérifier si le lien correspond à la page active
          const actif = location.pathname === item.path;
          return (
            <div
              key={i}
              onClick={() => item.path && navigate(item.path)}
              className={`flex items-center gap-4 text-lg px-4 py-2 rounded-full cursor-pointer transition ${actif ? "font-bold bg-white/10" : "hover:bg-white/10"
                }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </div>
          );
        })}

        {/* Bouton d’accès au panneau d’administration, visible uniquement pour les admins */}
        {user?.role === "admin" && (
          <div
            onClick={() => navigate("/admin")}
            className="flex items-center gap-4 text-lg px-4 py-2 rounded-full mt-1 cursor-pointer bg-yellow-400 text-black font-semibold hover:bg-yellow-500 transition"
          >
            <Shield className="w-5 h-5" />
            <span>Panneau d’administration</span>
          </div>
        )}

        {/* Menu déroulant “Plus” */}
        <div
          className="relative flex items-center gap-4 text-lg px-4 py-2 rounded-xl hover:bg-white/10 cursor-pointer transition mt-2"
          onClick={() => setOpen(!open)}
        >
          <MoreHorizontal /> Plus
          {open && (
            <div className="absolute top-full left-0 bg-[#16181c] border border-[#2f3336] rounded-xl w-56 mt-2 z-50 shadow-lg">
              {["Confidentialité", "Centre d’aide", "Paramètres"].map(
                (txt, i) => (
                  <div
                    key={i}
                    className="px-4 py-2 text-sm hover:bg-white/10 cursor-pointer"
                  >
                    {txt}
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Bouton pour publier un nouveau post */}
        <button className="w-11/12 bg-[#1d9bf0] text-white rounded-full py-2 mt-4 font-semibold hover:bg-[#1a8cd8] transition">
          Publier
        </button>
      </div>

      {/* Section profil en bas */}
      <div className="relative mt-4">
        {/* Bouton profil avec affichage du menu */}
        <div
          className="flex items-center justify-between hover:bg-white/10 rounded-full p-2 cursor-pointer transition"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <div className="flex items-center gap-3">
            {/* Image de profil de l’utilisateur */}
            <img
              src={user?.profileImg && user.profileImg.trim() !== "" ? user.profileImg : "/default-avatar.png"}
              alt="avatar"
              className="w-9 h-9 rounded-full ring-2 ring-transparent hover:ring-[#1d9bf0] transition-all"
            />
            <div className="flex flex-col">
              <span className="font-semibold">
                {user?.fullName || "Utilisateur"}
              </span>
              <span className="text-gray-400 text-sm">
                @{user?.username || "username"}
              </span>
            </div>
          </div>
          <MoreHorizontal size={18} />
        </div>

        {/* Menu profil déroulant */}
        {menuOpen && (
          <div className="absolute bottom-full left-0 mb-2 bg-[#16181c] border border-[#2f3336] rounded-xl w-56 z-50 shadow-lg">
            {/* Lien vers les paramètres du compte */}
            <div
              onClick={() => navigate("/settings/account")}
              className="px-4 py-2 text-sm hover:bg-white/10 cursor-pointer"
            >
              Mon compte
            </div>
            {/* Bouton déconnexion */}
            <div
              onClick={logout}
              className="px-4 py-2 text-sm text-red-400 hover:bg-white/10 cursor-pointer flex items-center gap-2"
            >
              <LogOut size={16} /> Déconnexion
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
