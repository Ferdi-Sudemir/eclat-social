import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../api/API";
import { Search, Hash, User as UserIcon, Clock, Flame } from "lucide-react";

export default function Explore() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // 🔍 Valeur initiale de la requête extraite de l'URL (?q=)
  const [query, setQuery] = useState(searchParams.get("q") || "");

  // ⚙️ État de l’onglet actif (publications, utilisateurs, tendances)
  const [activeTab, setActiveTab] = useState("posts");

  // 🔥 Mode d’affichage pour les publications (récentes / populaires)
  const [mode, setMode] = useState("latest");

  // 📦 Stockage des résultats renvoyés par l’API
  const [results, setResults] = useState({ posts: [], users: [], trends: [] });

  // ⏳ État de chargement
  const [loading, setLoading] = useState(false);

  // 🔄 Met à jour 'query' quand l’URL change (utile quand on clique une tendance)
  useEffect(() => {
    const q = searchParams.get("q") || "";
    setQuery(q);
  }, [searchParams]);

  // 🔄 Charge les résultats à chaque modification de query / onglet / mode
  useEffect(() => {
    if (query) {
      fetchSearch(query, activeTab, mode);
    } else {
      fetchExploreDefaults();
    }
  }, [query, activeTab, mode]);

  // 🌐 API — Recherche globale
  const fetchSearch = async (q, tab, m) => {
    try {
      setLoading(true);

      // Paramètres passés en GET (type : posts/users/trends, mode : latest/popular)
      const params = new URLSearchParams({ type: tab, mode: m, limit: 20 });

      const res = await API.get(`/users/global/${q}?${params.toString()}`);

      setResults(res.data);
    } catch (err) {
      console.error("Erreur de recherche :", err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  // 🌐 API — Valeurs par défaut (si aucune recherche)
  const fetchExploreDefaults = async () => {
    try {
      setLoading(true);

      // Exemple de tendances par défaut (placeholder)
      setResults({
        posts: [],
        trends: ["#IA — 25K", "#Paris — 12K", "#React — 9K", "#Climat — 7K"],
      });
    } catch (err) {
      console.error("Erreur :", err);
    } finally {
      setLoading(false);
    }
  };

  // ⌨️ Lancer la recherche avec la touche "Entrée"
  const handleSearch = (e) => {
    if (e.key === "Enter" && e.target.value.trim()) {
      // Suppression du @ si on tape "@username"
      const newQuery = e.target.value.trim().replace(/^@/, "");

      setQuery(newQuery);
      setSearchParams({ q: newQuery }); // met à jour l'URL
    }
  };

  // 🧭 Liste des onglets de navigation
  const tabs = [
    { id: "posts", label: "Publications", icon: <Search className="w-4 h-4" /> },
    { id: "users", label: "Utilisateurs", icon: <UserIcon className="w-4 h-4" /> },
    { id: "trends", label: "Tendances", icon: <Hash className="w-4 h-4" /> }
  ];

  // 🧭 Modes pour les publications
  const modes = [
    { id: "latest", label: "Les plus récents", icon: <Clock className="w-4 h-4" /> },
    { id: "popular", label: "Les plus populaires", icon: <Flame className="w-4 h-4" /> }
  ];

  // 📝 Fonction qui affiche une publication
  const renderPost = (post, index) => (
    <div
      key={post._id || `post-${index}`}
      className="bg-[#16181c] rounded-2xl p-4 border border-[#2f3336] hover:bg-white/5 transition"
    >
      <div className="flex items-start gap-3">
        <img
          src={post.author?.profileImg || "https://i.pravatar.cc/40"}
          className="w-10 h-10 rounded-full"
          alt={post.author?.username}
        />

        <div className="flex-1">
          {/* Informations de l’auteur + date */}
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold">
              {post.author?.fullName || post.author?.username || "Inconnu"}
            </span>
            <span className="text-gray-400">@{post.author?.username}</span>
            <span className="text-gray-400 text-sm">
              · {new Date(post.createdAt).toLocaleDateString()}
            </span>
          </div>

          {/* Contenu du post */}
          <p className="text-white mb-2">{post.text}</p>

          {/* Statistiques */}
          <div className="flex gap-4 text-gray-400 text-sm">
            <span>{post.likes?.length || 0} j’aime</span>
            <span>{post.comments?.length || 0} commentaires</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">

      {/* 🔍 BARRE DE RECHERCHE */}
      <div className="relative flex items-center gap-2 bg-[#202327] rounded-full px-4 py-2 text-gray-400 focus-within:ring-2 focus-within:ring-[#1d9bf0]">
        <Search className="w-5 h-5" />

        <input
          placeholder="Rechercher des publications, des utilisateurs ou des tendances..."
          className="bg-transparent outline-none w-full text-white placeholder-gray-400"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleSearch}
        />
      </div>

      {/* Si une recherche est active */}
      {query ? (
        <>
          {/* 🔽 ONGLET + MODE */}
          <div className="flex justify-between items-center border-b border-gray-700 pb-2">

            {/* Onglets */}
            <div className="flex">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 flex items-center gap-1 text-sm transition ${
                    activeTab === tab.id
                      ? "border-b-2 border-[#1d9bf0] text-[#1d9bf0]"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Modes uniquement pour les posts */}
            {activeTab === "posts" && (
              <div className="flex bg-[#16181c] rounded-full p-1">
                {modes.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`px-3 py-1 rounded-full text-xs flex items-center gap-1 transition ${
                      mode === m.id ? "bg-[#1d9bf0] text-white" : "text-gray-400 hover:text-white"
                    }`}
                  >
                    {m.icon}
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 📄 AFFICHAGE DES RÉSULTATS */}
          {loading ? (
            <div className="text-center py-8 text-gray-400">Chargement...</div>
          ) : (
            <div className="space-y-4">

              {/* Publications */}
              {activeTab === "posts" ? (
                results.posts.length > 0 ? (
                  results.posts.map((post, index) => renderPost(post, index))
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    Aucune publication trouvée pour "{query}".
                  </div>
                )
              ) : activeTab === "users" ? (
                /* Utilisateurs */
                results.users.length > 0 ? (
                  results.users.map((u, index) => (
                    <div
                      key={u._id || `user-${index}`}
                      className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg cursor-pointer transition"
                      onClick={() => navigate(`/profile/${u._id}`)}
                    >
                      <img
                        src={u.profileImg || "https://i.pravatar.cc/40"}
                        className="w-10 h-10 rounded-full object-cover"
                        alt={u.username}
                      />
                      <div>
                        <div className="font-semibold text-white">
                          {u.fullName || u.username}
                        </div>
                        <div className="text-gray-400 text-sm">@{u.username}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    Aucun utilisateur trouvé pour "{query}".
                  </div>
                )
              ) : (
                /* Tendances */
                results.trends.length > 0 ? (
                  results.trends.map((trend, i) => (
                    <div
                      key={i}
                      className="p-3 hover:bg-white/5 rounded-lg cursor-pointer transition"
                      onClick={() =>
                        setQuery(trend.split(" — ")[0].substring(1))
                      }
                    >
                      <div className="text-white">{trend}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-400">
                    Aucune tendance trouvée pour "{query}".
                  </div>
                )
              )}
            </div>
          )}
        </>
      ) : (
        // 🟦 État initial (aucune recherche)
        <div className="text-center py-8 text-gray-400">
          <Search className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Recherchez des publications, des utilisateurs ou des tendances</p>
        </div>
      )}
    </div>
  );
}
