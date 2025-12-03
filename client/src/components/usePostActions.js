import { useState, useRef, useEffect } from "react";
import API from "../api/API";
import { useAuth } from "../context/AuthContext";
import { notify } from "../utils/helpers";

export function usePostActions(post, refresh, onBookmarkChange, isReply = false) {
  const { user } = useAuth();
  const author = isReply ? post.user : post.author;

  // États locaux pour suivre les différents états du post
  const [likes, setLikes] = useState(post.likes?.length || 0); // Nombre de likes
  const [liked, setLiked] = useState(post.likes?.includes(user?._id) || false); // Si l'utilisateur a liké
  const [retweets, setRetweets] = useState(post.simpleRetweeters?.length || 0); // Nombre de retweets
  const [retweeted, setRetweeted] = useState(post.simpleRetweeters?.includes(user?._id) || false); // Si retweeté par l'utilisateur
  const [bookmarked, setBookmarked] = useState(user?.bookmarks?.includes(post._id) || false); // Si post en favori
  const [followed, setFollowed] = useState(author?.followers?.includes(user?._id) || false); // Si l'auteur est suivi

  // États pour gérer l'ouverture des menus et modals
  const [openMenu, setOpenMenu] = useState(false); // Menu principal
  const [retweetMenuOpen, setRetweetMenuOpen] = useState(false); // Menu retweet
  const [showComments, setShowComments] = useState(false); // Affichage des commentaires
  const [showQuoteModal, setShowQuoteModal] = useState(false); // Modal citation de post
  const [quoteText, setQuoteText] = useState(""); // Texte de la citation
  const [showEditModal, setShowEditModal] = useState(false); // Modal édition
  const [editText, setEditText] = useState(post.text || ""); // Texte édité
  const [showStatsModal, setShowStatsModal] = useState(false); // Modal statistiques
  const [showReportModal, setShowReportModal] = useState(false); // Modal signalement
  const [reportReason, setReportReason] = useState(""); // Raison du signalement
  const [showPostDetail, setShowPostDetail] = useState(false); // Détail du post

  // Références pour détecter les clics en dehors des menus
  const menuRef = useRef(null);
  const retweetRef = useRef(null);

  useEffect(() => {
    // Fermer les menus si clic en dehors
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpenMenu(false);
      if (retweetRef.current && !retweetRef.current.contains(e.target)) setRetweetMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fonction pour liker ou retirer le like
  const toggleLike = async () => {
    try {
      const res = await API.put(`/posts/${post._id}/like`);
      if (res.data?.post) {
        const updated = res.data.post;
        setLikes(updated.likes?.length || 0);
        setLiked(updated.likes?.includes(user?._id) || false);
      } else {
        setLiked((p) => !p);
        setLikes((p) => (liked ? p - 1 : p + 1));
      }
    } catch (err) {
      console.error("Erreur lors du like :", err);
    }
  };

  // Fonction pour faire un retweet simple
  const doSimpleRetweet = async () => {
    try {
      const res = await API.put(`/posts/${post._id}/retweet`);
      if (res.data?.post) {
        const updated = res.data.post;
        setRetweets(updated.simpleRetweeters?.length || 0);
        setRetweeted(updated.simpleRetweeters?.includes(user?._id) || false);
      } else {
        setRetweeted(true);
        setRetweets((p) => p + 1);
      }
      setRetweetMenuOpen(false);
    } catch (err) {
      console.error("Erreur lors du retweet :", err);
      setRetweetMenuOpen(false);
    }
  };

  // Fonction pour faire un retweet avec citation
  const doQuoteRetweet = async () => {
    try {
      if (!quoteText.trim()) return;
      await API.post(`/posts/${post._id}/quote-retweet`, { text: quoteText });
      setShowQuoteModal(false);
      setQuoteText("");
      refresh?.();
      alert("Quote post publié avec succès.");
    } catch (err) {
      console.error("Erreur lors du quote post :", err);
      alert(err.response?.data?.message || "Erreur lors du quote post.");
      setShowQuoteModal(false);
    }
  };

  // Fonction pour ajouter ou retirer des favoris
  const toggleBookmark = async () => {
    try {
      const res = await API.put(`/posts/${post._id}/bookmark`);
      const isNowBookmarked = res.data?.bookmarks?.includes(post._id) ?? !bookmarked;
      setBookmarked(isNowBookmarked);
      onBookmarkChange?.(isNowBookmarked);
    } catch (err) {
      console.error("Erreur lors du bookmark :", err);
    }
  };

  // Fonction pour supprimer un post ou un commentaire
  const handleDelete = async () => {
    const postAuthor = isReply ? post.user : post.author;
    if (!postAuthor?._id || user?._id !== postAuthor._id.toString()) {
      notify("Vous ne pouvez pas supprimer ce post. Vous n'êtes pas l'auteur.", "error");
      return;
    }
    if (!window.confirm("Voulez-vous vraiment supprimer ce post ?")) return;
    try {
      if (isReply) await API.delete(`/comments/${post._id}`);
      else await API.delete(`/posts/${post._id}`);
      refresh?.();
      notify("Suppression effectuée !", "success");
    } catch (err) {
      console.error("Erreur :", err);
      if (err.response?.status === 404) {
        notify("Cette ressource n'existe plus.", "info");
        refresh?.();
      } else if (err.response) {
        notify(err.response.data?.message || "Erreur lors de la suppression.", "error");
      } else {
        notify("Erreur lors de la suppression.", "error");
      }
    }
  };

  // Fonction pour modifier un post
  const handleEditPost = async () => {
    try {
      if (!editText.trim()) return;
      await API.put(`/posts/${post._id}`, { text: editText });
      setShowEditModal(false);
      refresh?.();
      alert("Post modifié avec succès !");
    } catch (err) {
      console.error("Erreur lors de la modification :", err);
      alert(err.response?.data?.message || "Erreur lors de la modification.");
    }
  };

  // Fonction pour signaler un post
  const doReport = async () => {
    try {
      await API.post(`/posts/${post._id}/report`, { reason: reportReason });
      setShowReportModal(false);
      setReportReason("");
      alert("Post signalé avec succès !");
    } catch (err) {
      console.error("Erreur lors du signalement :", err);
      alert("Erreur lors du signalement.");
    }
  };

  // Fonction pour suivre ou ne plus suivre l'auteur
  const handleFollowAuthor = async () => {
    try {
      const authorId = author?._id;
      const endpoint = followed ? "unfollow" : "follow";
      const res = await API.put(`/users/${authorId}/${endpoint}`);
      const newFollowed = res.data?.followers?.includes(user?._id) || !followed;
      setFollowed(newFollowed);
      refresh?.();
    } catch (err) {
      console.error("Erreur lors du follow/unfollow :", err);
      alert("Erreur lors du suivi.");
    }
  };

  // Fonction pour partager le post (via API Web Share ou copier le lien)
  const handleShare = async () => {
    try {
      const link = `${window.location.origin}/post/${post._id}`;
      if (navigator.share) {
        await navigator.share({
          title: `Post de ${author?.username || "Anonyme"}`,
          text: post.text?.substring(0, 120) || "Regardez ce post !",
          url: link,
        });
      } else {
        await navigator.clipboard.writeText(link);
        alert(`Lien copié : ${link}`);
      }
      refresh?.();
    } catch (err) {
      console.error("Erreur lors du partage :", err);
      alert("Erreur lors du partage.");
    }
  };

  return { author, user, likes, liked, retweets, retweeted, bookmarked, followed, openMenu, setOpenMenu, retweetMenuOpen, setRetweetMenuOpen, showComments, setShowComments, showQuoteModal, setShowQuoteModal, quoteText, setQuoteText, showEditModal, setShowEditModal, editText, setEditText, showStatsModal, setShowStatsModal, showReportModal, setShowReportModal, reportReason, setReportReason, showPostDetail, setShowPostDetail, menuRef, retweetRef, toggleLike, doSimpleRetweet, doQuoteRetweet, toggleBookmark, handleDelete, handleEditPost, doReport, handleFollowAuthor, handleShare };

}
