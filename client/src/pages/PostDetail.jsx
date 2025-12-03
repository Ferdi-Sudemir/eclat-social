import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import API from "../api/API";
import Comments from "../components/Comment";
import PostCard from "../components/PostCard"; 

export default function PostDetail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const commentId = searchParams.get("comment");

  useEffect(() => {
    fetchPost();
  }, [id]);

  // 📦 Charger le post
  const fetchPost = async () => {
    try {
      setError(null);
      setLoading(true);
      const res = await API.get(`/posts/${id}`);
      setPost(res.data);
    } catch (err) {
      console.error("❌ Erreur chargement post :", err);

      if (err.response?.status === 404) {
        setError("Ce post est introuvable ou a été supprimé.");
      } else {
        setError("Erreur serveur : le post n’a pas pu être chargé.");
      }
    } finally {
      setLoading(false);
    }
  };

  // 💡 Mise en avant du commentaire (signalement → si un commentId est présent)
  useEffect(() => {
    if (commentId && post) {
      const timer = setTimeout(() => {
        const element = document.getElementById(`comment-${commentId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          element.classList.add("bg-yellow-300");

          setTimeout(() => {
            element.classList.remove("bg-yellow-300");
          }, 2000);
        }
      }, 800);

      return () => clearTimeout(timer);
    }
  }, [commentId, post]);

  // ⏳ Chargement
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400 p-10">
        Chargement...
      </div>
    );
  }

  // ❌ Si erreur ou post inexistant
  if (error || !post) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-red-400 p-10">
        <p>{error || "Erreur inconnue."}</p>
        <button
          onClick={fetchPost}
          className="mt-4 px-4 py-2 bg-blue-600 rounded-full text-white hover:bg-blue-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col border-x border-gray-800 min-h-screen bg-black text-white">

      {/* ⭐ Affichage d’un seul post avec la même mise en page que le fil principal */}
      <PostCard post={post} isDetail={true} />

      {/* 💬 Commentaires */}
      <div className="mt-2">
        <Comments postId={id} />
      </div>
    </div>
  );
}
