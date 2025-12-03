import React, { useState } from "react";
import {
  Image,
  Video,
  Smile,
  BarChart3,
  Gift,
  Globe2,
  Loader2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import API from "../api/API";

export default function PostComposer({ onPostCreated }) {
  const { user, loading: authLoading } = useAuth();

  // États locaux (état du formulaire)
  const [text, setText] = useState("");           
  const [image, setImage] = useState("");        
  const [video, setVideo] = useState("");         
  const [loading, setLoading] = useState(false); 
  const [uploading, setUploading] = useState(false); 
  const [visibility, setVisibility] = useState("public"); 

  const maxChars = 280;            
  const charsCount = text.length;  
  const overLimit = charsCount > maxChars; 

  // Réinitialiser le formulaire après publication
  const resetComposer = () => {
    setText("");
    setImage("");
    setVideo("");
    setVisibility("public");
  };

  // Fonction générique upload image ou vidéo
  const uploadMedia = async (file, type) => {
    if (!file) return null;
    const limitMb = type === "image" ? 5 : 30; 
    if (file.size > limitMb * 1024 * 1024) {
      alert(
        `${type === "image" ? "L'image" : "La vidéo"} doit être inférieure à ${limitMb} Mo.`
      );
      return null;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      // API call upload fichier
      const res = await API.post("/upload/post", formData, {
    headers: { "Content-Type": "multipart/form-data" },
});
      // retourne URL uploadée
      return res?.data?.secure_url || res?.data?.url || res?.data?.path || null;
    } catch (err) {
      console.error(`Erreur d'upload ${type} :`, err);
      alert(
        `Erreur lors du téléchargement de la ${type === "image" ? "l'image" : "vidéo"}.`
      );
      return null;
    } finally {
      setUploading(false);
    }
  };

  // Gestion upload image
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadMedia(file, "image");
    if (url) {
      setImage(url);
      setVideo(""); 
    }
    // reset input pour re-upload même fichier
    e.currentTarget.value = "";
  };

  // Gestion upload vidéo
  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadMedia(file, "video");
    if (url) {
      setVideo(url);
      setImage(""); 
    }
    e.currentTarget.value = "";
  };

  // Soumission du post
  const handleSubmit = async (e) => {
    e?.preventDefault();

    // Validation: texte ou média obligatoire
    if (!text.trim() && !image && !video) {
      alert("Veuillez écrire un texte ou ajouter un média avant de publier !");
      return;
    }

    // Validation: limite caractères
    if (overLimit) {
      alert(`Le message dépasse la limite de ${maxChars} caractères.`);
      return;
    }

    // Validation: utilisateur connecté
    if (!user) {
      alert("Veuillez vous connecter pour publier !");
      return;
    }

    setLoading(true);
    try {
      // Préparation données post
      const payload = {
        text: text.trim(),
        img: image || null,
        video: video || null,
        visibility,
      };

      // Envoi post à l’API
      const res = await API.post("/posts/new", payload);
      resetComposer(); // reset formulaire
      if (typeof onPostCreated === "function") onPostCreated(res.data);
    } catch (err) {
      console.error("Erreur lors de la publication :", err);
      if (err?.response?.status === 401) {
        alert("Session expirée. Veuillez vous reconnecter.");
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        const msg =
          err?.response?.data?.message ||
          "Erreur lors de la publication. Réessayez plus tard.";
        alert(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // Raccourci clavier Ctrl+Enter pour publier
  const handleKeyDown = (e) => {
    if (e.ctrlKey && e.key === "Enter") handleSubmit(e);
  };

  // Auto redimensionnement textarea selon contenu
  const handleResize = (e) => {
    e.target.style.height = "auto";
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  // Affichage loader si authentification en cours ou pas connecté
  if (authLoading || !user) {
    return (
      <div className="border-b border-gray-800 p-4 bg-black text-white text-center">
        <Loader2 className="animate-spin w-5 h-5 mx-auto text-gray-500" />
        <p className="text-gray-500 mt-2">Chargement...</p>
      </div>
    );
  }

  // Affichage du formulaire complet
  return (
    <div className="border-b border-gray-800 p-4 bg-black text-white hover:bg-gray-900/50 transition-colors">
      <form onSubmit={handleSubmit} className="flex gap-3">

        {/* Avatar utilisateur */}
        <img
          src={
            user?.profileImg?.trim() ? user.profileImg : "/default-avatar.png"
          }
          alt="avatar"
          className="w-11 h-11 rounded-full object-cover flex-shrink-0"
        />

        <div className="flex-1 min-w-0">

          {/* Zone de texte du post */}
          <textarea
            placeholder="Quoi de neuf ?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onInput={handleResize}
            rows={3}
            maxLength={maxChars}
            className={`w-full bg-transparent resize-none outline-none text-lg placeholder-gray-500 focus:ring-0 border-none pr-12 ${overLimit ? "text-red-400" : "text-gray-100"}`}
            disabled={loading}
            aria-label="Écrire un nouveau post"
          />

          {/* Compteur caractères */}
          <div
            className={`text-sm mt-1 transition-colors ${overLimit ? "text-red-400" : "text-gray-500"}`}
          >
            {charsCount}/{maxChars}
          </div>

          {/* Affichage image uploadée */}
          {image && (
            <div className="relative mt-3 rounded-2xl overflow-hidden border border-gray-800/50">
              <img
                src={image}
                alt="aperçu"
                onError={() => setImage("")}
                className="w-full max-h-[400px] object-cover"
              />
              <button
                type="button"
                onClick={() => setImage("")}
                className="absolute top-2 right-2 bg-black/70 hover:bg-black text-white rounded-full p-1.5 transition-colors"
                aria-label="Supprimer l'image"
              >
                ✕
              </button>
            </div>
          )}

          {/* Affichage vidéo uploadée */}
          {video && (
            <div className="relative mt-3 rounded-2xl overflow-hidden border border-gray-800/50">
              <video
                src={video}
                controls
                onError={() => setVideo("")}
                className="w-full max-h-[400px] object-cover"
              />
              <button
                type="button"
                onClick={() => setVideo("")}
                className="absolute top-2 right-2 bg-black/70 hover:bg-black text-white rounded-full p-1.5 transition-colors"
                aria-label="Supprimer la vidéo"
              >
                ✕
              </button>
            </div>
          )}

          {/* Choix visibilité post */}
          <div className="flex items-center text-sky-500 text-sm mt-2 cursor-pointer hover:underline group">
            <Globe2 className="w-4 h-4 mr-1 group-hover:text-sky-400 transition-colors" />
            <span className="group-hover:text-sky-400 transition-colors">
              Tout le monde peut répondre
            </span>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="ml-2 bg-transparent border-none text-sky-500 text-sm cursor-pointer focus:outline-none"
              aria-label="Visibilité du post"
            >
              <option value="public">Tout le monde</option>
              <option value="followers">Abonnés</option>
              <option value="private">Privé</option>
            </select>
          </div>

          {/* Boutons actions upload + publication */}
          <div className="flex justify-between items-center mt-3 border-t border-gray-800 pt-3">
            <div className="flex items-center gap-2 text-sky-500">

              {/* Bouton upload image */}
              <label
                className="cursor-pointer hover:text-sky-400 transition-colors group"
                aria-label="Uploader une image"
              >
                <Image className="w-5 h-5 group-hover:fill-sky-400" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                  disabled={loading || uploading}
                  aria-hidden
                />
              </label>

              {/* Bouton upload vidéo */}
              <label
                className="cursor-pointer hover:text-sky-400 transition-colors group"
                aria-label="Uploader une vidéo"
              >
                <Video className="w-5 h-5 group-hover:fill-sky-400" />
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={handleVideoUpload}
                  disabled={loading || uploading}
                  aria-hidden
                />
              </label>

              {/* Loader upload */}
              {uploading && (
                <Loader2 className="animate-spin w-4 h-4 text-sky-400" />
              )}

              {/* Icônes non-fonctionnels (cadeau, stats, emoji) */}
              <Gift className="w-5 h-5 cursor-pointer hover:text-sky-400 transition-colors" />
              <BarChart3 className="w-5 h-5 cursor-pointer hover:text-sky-400 transition-colors" />
              <Smile className="w-5 h-5 cursor-pointer hover:text-sky-400 transition-colors" />
            </div>

            {/* Bouton publier */}
            <button
              type="submit"
              disabled={
                loading ||
                uploading ||
                (!text.trim() && !image && !video) ||
                overLimit
              }
              className={`px-6 py-2 font-semibold rounded-full text-white transition-all duration-200 ${loading || uploading || (!text.trim() && !image && !video) || overLimit ? "bg-gray-600 cursor-not-allowed opacity-50" : "bg-sky-500 hover:bg-sky-600 shadow-md hover:shadow-lg"}`}
              aria-label="Publier"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="animate-spin w-4 h-4" />
                  Publication...
                </div>
              ) : (
                "Publier"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
