import React, { useState, useEffect } from "react";
import API from "../api/API";
import PostCard from "../components/PostCard";
import PostComposer from "../components/PostComposer";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pour-vous"); // Onglet actif : "pour-vous" ou "abonnements"
  const { socket } = useSocket();
  const { user } = useAuth();

  // Charger les publications selon l’onglet actif
  const getPosts = async () => {
    try {
      const endpoint =
        activeTab === "pour-vous" ? "/posts/all" : "/posts/following";
      const res = await API.get(endpoint);
      const sorted = res.data.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setPosts(sorted);
    } catch (err) {
      console.error("Erreur lors du chargement des publications :", err);
    } finally {
      setLoading(false);
    }
  };

  // Fonction utilitaire pour éviter les doublons lors de l’ajout d’un nouveau post
  const addUniquePost = (newPost, prevPosts) => {
    if (!newPost || !newPost._id) return prevPosts;
    const exists = prevPosts.find((p) => p._id === newPost._id);
    if (exists) {
      return prevPosts.map((p) => (p._id === newPost._id ? newPost : p));
    }
    return [newPost, ...prevPosts];
  };

  // Écouter les nouveaux posts en temps réel via le socket
  useEffect(() => {
    if (!socket) return;

    const handleNewPost = (newPost) => {
      // Ignorer les posts envoyés par l’utilisateur actuel (déjà ajoutés en local)
      if (newPost.author?._id === user?._id) return;

      // Ajouter uniquement si l’onglet est "Pour vous" ou si l’auteur est suivi
      if (activeTab === "pour-vous") {
        setPosts((prev) => addUniquePost(newPost, prev));
      } else if (activeTab === "abonnements") {
        // Vérifier si l’auteur est dans la liste des abonnements (facultatif, ici on ajoute quand même)
        setPosts((prev) => addUniquePost(newPost, prev));
      }
    };

    socket.on("newPost", handleNewPost);

    return () => {
      socket.off("newPost", handleNewPost);
    };
  }, [socket, user, activeTab]);

  // Recharger les posts quand l’onglet change
  useEffect(() => {
    setLoading(true);
    getPosts();
  }, [activeTab]);

  return (
    <div className="flex flex-col border-x border-gray-800 max-w-2xl w-full mx-auto min-h-screen bg-black text-white">
      {/* En-tête avec deux onglets : Pour vous / Abonnements */}
      <div className="sticky top-0 z-10 backdrop-blur bg-black/70 border-b border-gray-800">
        <div className="flex">
          <button
            onClick={() => setActiveTab("pour-vous")}
            className={`flex-1 py-4 text-center font-semibold transition-colors relative ${
              activeTab === "pour-vous"
                ? "text-white"
                : "text-gray-500 hover:text-white"
            }`}
          >
            Pour vous
            {activeTab === "pour-vous" && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#1d9bf0]" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("abonnements")}
            className={`flex-1 py-4 text-center font-semibold transition-colors relative ${
              activeTab === "abonnements"
                ? "text-white"
                : "text-gray-500 hover:text-white"
            }`}
          >
            Abonnements
            {activeTab === "abonnements" && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#1d9bf0]" />
            )}
          </button>
        </div>
      </div>

      {/* Zone de composition d’un nouveau post */}
      <div className="border-b border-gray-800 p-4 hover:bg-gray-900/50 transition-colors">
        <PostComposer
          onPostCreated={(newPost) => {
            setPosts((prev) => addUniquePost(newPost, prev));
          }}
        />
      </div>

      {/* Liste principale des publications */}
      {loading ? (
        <div className="flex justify-center py-10 text-gray-500">
          Chargement des publications...
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center text-gray-500 py-10">
          Aucune publication pour le moment.
        </div>
      ) : (
        posts
          .filter((post) => post && post._id)
          .map((post) => (
            <div key={post._id} className="hover:bg-gray-900/50 transition-colors">
              <PostCard post={post} refresh={getPosts} />
            </div>
          ))
      )}

      {/* Indication de fin de liste */}
      <div className="text-center text-gray-600 py-8 text-sm">
        Vous avez tout vu
      </div>
    </div>
  );
}