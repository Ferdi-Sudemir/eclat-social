import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api/API";
import { useAuth } from "../context/AuthContext";
import PostCard from "../components/PostCard";



// TABS — Liste des onglets du profil. Utilisé pour naviguer entre Posts, Likes, Médias, etc.
const TABS = [
  { key: "posts", label: "Posts" },
  { key: "replies", label: "Réponses" },
  { key: "photos", label: "Photos" },
  { key: "videos", label: "Vidéos" },
  { key: "likes", label: "J’aime" },
  { key: "bookmarks", label: "Signets" },
];

export default function Profile() {
  const { id } = useParams(); // Identifiant du profil dans l’URL
  const navigate = useNavigate();
  const { user: currentUser } = useAuth(); // Utilisateur connecté

  const [user, setUser] = useState(null); // Profil affiché
  const [content, setContent] = useState([]); // Contenu (posts, likes, etc)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [isFollowing, setIsFollowing] = useState(false); // Suivis ou pas
  const [activeTab, setActiveTab] = useState("posts"); // Onglet actif

  const [editing, setEditing] = useState(false); // Mode édition actif ?
  const [uploading, setUploading] = useState(false); // Upload image en cours ?


  // Rempli automatiquement avec les données de l'utilisateur
  const [form, setForm] = useState({
    fullName: "",
    username: "",
    bio: "",
    profileImg: "",
    coverImg: "",
    link: "",
  });

  const isOwnProfile = currentUser?._id === user?._id; // Vérifie si c’est notre profil

  //  FETCH USER — Récupère les infos du profil
  const fetchUser = useCallback(async () => {
    try {
      // Si l'ID contient un ".", c'est un username (@exemple)
      const endpoint = id.includes(".")
        ? `/users/username/${id}`
        : `/users/${id}`;

      const { data } = await API.get(endpoint);

      setUser(data);
      setIsFollowing(data.followers?.includes(currentUser?._id));

      // Pré-remplissage du formulaire
      setForm({
        fullName: data.fullName || "",
        username: data.username || "",
        bio: data.bio || "",
        profileImg: data.profileImg || "",
        coverImg: data.coverImg || "",
        link: data.link || "",
      });

      setError(null);
    } catch (err) {
      setError(
        err.response?.status === 404
          ? "Utilisateur introuvable."
          : "Erreur serveur."
      );
    }
  }, [id, currentUser]);

  //  FETCH CONTENT — Récupère les posts / likes / médias...
  const fetchContent = useCallback(async () => {
    if (!user) return;

    // Les signets sont privés : on ne les affiche pas pour un autre utilisateur
    if (activeTab === "bookmarks" && !isOwnProfile) {
      setContent([]);
      return;
    }

    setLoading(true);
    try {
      // Points d’accès API pour chaque onglet
      const endpoints = {
        posts: `/users/${id}/posts`,
        replies: `/users/${id}/replies`,
        photos: `/users/${id}/media?type=image`,
        videos: `/users/${id}/media?type=video`,
        likes: `/users/${id}/likes`,
        bookmarks: `/users/${id}/bookmarks`,
      };

      let { data } = await API.get(endpoints[activeTab]);

      // Supprime les doublons (dans certains cas)
      if (activeTab === "posts") {
        data = [...new Map(data.map((p) => [p._id, p])).values()];
      }

      setContent(data);
    } catch {
      setContent([]); // En cas d’erreur, on ne casse pas l’UI
    } finally {
      setLoading(false);
    }
  }, [id, user, activeTab, isOwnProfile]);

  // Auto-fetch quand l'utilisateur change
  useEffect(() => { fetchUser(); }, [fetchUser]);
  // Auto-fetch quand l'onglet change
  useEffect(() => { fetchContent(); }, [fetchContent]);

  //  FOLLOW — Suivre / se désabonner
  const handleFollow = async () => {
    try {
      await API.put(`/users/${id}/follow`);
      setIsFollowing((prev) => !prev);
      fetchUser(); // Met à jour le compteur
    } catch (err) {
      console.error("Erreur follow :", err);
    }
  };

  //  UPDATE PROFILE — Sauvegarde du profil modifié
  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      // Nettoyage des champs vides
      const cleaned = Object.fromEntries(
        Object.entries(form).filter(([_, v]) => v?.trim())
      );

      await API.put(`/users/${id}`, cleaned);
      setEditing(false);
      fetchUser();
    } catch (err) {
      console.error("Erreur mise à jour :", err);
    }
  };

  //  UPLOAD — Upload d'image profil / couverture
const handleFileUpload = async (e, field) => {
  const file = e.target.files[0];
  if (!file) return;

  setUploading(true);

  const formData = new FormData();
  formData.append("file", file);

  try {
    const endpoint =
      field === "profileImg"
        ? "/upload/profile"
        : "/upload/cover";

    const res = await API.post(endpoint, formData);

    setForm((prev) => ({
      ...prev,
      [field]: res.data.url
    }));
  } catch (err) {
    alert("Erreur téléchargement image");
  } finally {
    setUploading(false);
  }
};

  //  MESSAGE — Crée une conversation privée
  const handleMessage = async () => {
    if (!currentUser || !user) return;

    const res = await API.post("/conversations/new", {
      participants: [currentUser._id, user._id],
    });

    navigate(`/messages/${res.data._id}`);
  };

  //  RENDER — Affichage du profil
  if (error)
    return (
      <div className="text-center mt-20 text-red-400">
        <p>{error}</p>
        <button
          onClick={fetchUser}
          className="mt-4 px-4 py-2 bg-blue-500 rounded-full text-white"
        >
          Réessayer
        </button>
      </div>
    );

  if (!user)
    return <div className="text-center mt-20 text-gray-400">Chargement...</div>;

  return (
    <div className="bg-black text-white min-h-screen border-x border-gray-800 max-w-3xl mx-auto">

      {/* COUVERTURE — Image en haut du profil */}
      <div className="relative w-full h-48 bg-gray-900 border-b border-gray-800">
        {user.coverImg ? (
          <img src={user.coverImg} className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-600 text-sm">
            Aucune couverture
          </div>
        )}
      </div>

      {/* AVATAR — Photo de profil + positionnement */}
      <div className="px-4 -mt-16 relative z-10">
        <div className="w-32 h-32 rounded-full border-4 border-black bg-gray-800 overflow-hidden">
          {user.profileImg ? (
            <img src={user.profileImg} className="w-full h-full object-cover" />
          ) : (
            <div className="flex items-center justify-center h-full text-3xl">👤</div>
          )}
        </div>

        {/* INFORMATIONS — Nom, username, boutons follow/edit */}
        <div className="mt-3">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold">{user.fullName}</h1>
              <p className="text-gray-500">@{user.username}</p>
            </div>

            {isOwnProfile ? (
              <button
                onClick={() => setEditing(!editing)}
                className="px-4 py-2 border border-gray-700 rounded-full hover:bg-gray-900"
              >
                {editing ? "Annuler" : "Modifier"}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleMessage}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-full"
                >
                  Message
                </button>
                <button
                  onClick={handleFollow}
                  className={`px-4 py-2 rounded-full ${
                    isFollowing ? "border border-gray-700" : "bg-blue-500"
                  }`}
                >
                  {isFollowing ? "Abonné" : "Suivre"}
                </button>
              </div>
            )}
          </div>

          {/* Bio / Lien */}
          {user.bio && <p className="mt-2 text-gray-300">{user.bio}</p>}
          {user.link && (
            <a
              href={user.link}
              target="_blank"
              className="text-blue-400 hover:underline block mt-1"
            >
              🔗 {user.link}
            </a>
          )}

          {/* Statistiques */}
          <div className="flex gap-4 mt-3 text-sm text-gray-500">
            <span>
              <strong className="text-white">{user.following?.length || 0}</strong>{" "}
              abonnements
            </span>
            <span>
              <strong className="text-white">{user.followers?.length || 0}</strong>{" "}
              abonnés
            </span>
          </div>

          {/* Date d'inscription */}
          <p className="text-gray-400 text-sm mt-2">
            🗓️ Membre depuis{" "}
            {new Date(user.createdAt).toLocaleDateString("fr-FR", {
              year: "numeric",
              month: "short",
            })}
          </p>
        </div>
      </div>

      {/* FORMULAIRE ÉDITION — Visible uniquement pour soi */}
      {editing && isOwnProfile && (
        <div className="mx-4 my-4 p-4 bg-gray-950 border-y border-gray-800 rounded-xl">
          <form onSubmit={handleUpdate} className="space-y-4">
            <input
              placeholder="Nom"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full bg-gray-800 p-3 rounded-lg border border-gray-700"
            />

            <textarea
              placeholder="Bio"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full bg-gray-800 p-3 rounded-lg border border-gray-700"
            />

            <input
              placeholder="Lien"
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              className="w-full bg-gray-800 p-3 rounded-lg border border-gray-700"
            />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-300">Photo profil</label>
                <input
                  type="file"
                  onChange={(e) => handleFileUpload(e, "profileImg")}
                  className="w-full bg-gray-800 p-2 rounded-lg"
                />
              </div>
              <div>
                <label className="text-sm text-gray-300">Photo couverture</label>
                <input
                  type="file"
                  onChange={(e) => handleFileUpload(e, "coverImg")}
                  className="w-full bg-gray-800 p-2 rounded-lg"
                />
              </div>
            </div>

            {uploading && (
              <p className="text-blue-400 text-sm">Téléchargement…</p>
            )}

            <button className="bg-blue-500 px-6 py-2 rounded-full w-full">
              Sauvegarder
            </button>
          </form>
        </div>
      )}

      {/* ONGLET — Navigation */}
      <div className="border-b border-gray-800 sticky top-0 bg-black z-20">
        <nav className="flex overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-3 border-b-2 font-semibold ${
                activeTab === tab.key
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-gray-500"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* CONTENU (Posts, Likes, Photos, etc.) */}
      <div className="p-4 space-y-4">
        {loading ? (
          <div className="text-center text-gray-500 py-8">Chargement…</div>
        ) : content.length ? (
          content.map((item) => (
            <PostCard
              key={item._id}
              post={item}
              refresh={fetchContent}
              isReply={activeTab === "replies"}
            />
          ))
        ) : (
          <div className="text-center text-gray-500 py-8 border border-dashed border-gray-700 rounded-lg">
            Aucun contenu.
          </div>
        )}
      </div>
    </div>
  );
}
