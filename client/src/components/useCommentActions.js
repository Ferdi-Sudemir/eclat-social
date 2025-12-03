import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import API from "../api/API";

export default function useCommentActions({ comment, currentUser, refresh, replyTarget, setReplyTarget, replyText, setReplyText, postId }) 
{
  // Références pour détecter clics hors menus (Réfs pour les menus d'action et retweet)
  const actionMenuRef = useRef(null);
  const retweetMenuRef = useRef(null);

  // ID utilisateur courant et ID commentaire
  const uid = currentUser?._id;
  const cid = comment._id;

  // États locaux pour les menus, modaux, status (liked, bookmarked, etc.), comptages, inputs et upload
  const [menus, setMenus] = useState({ action: false, retweet: false });
  const [activeModal, setActiveModal] = useState(null);
  const [status, setStatus] = useState(() => ({
    liked: comment.likes?.includes(uid),
    bookmarked: comment.bookmarks?.includes(uid),
    reposted: comment.simpleRetweeters?.includes(uid),
    followed: comment.user?.followers?.includes(uid),
  }));
  const [repostsCount, setRepostsCount] = useState(
    comment.shares || comment.simpleRetweeters?.length || 0
  );
  const [inputs, setInputs] = useState({
    edit: comment.text || "",
    quote: "",
    report: "",
  });
  const [quoteAttachment, setQuoteAttachment] = useState(null);
  const [quoteUploading, setQuoteUploading] = useState(false);

  // Synchroniser le texte de l'édition si le commentaire change
  useEffect(() => {
    setInputs((p) => ({ ...p, edit: comment.text || "" }));
  }, [comment.text]);

  // Fermer les menus si clic en dehors (générique pour action et retweet)
  useEffect(() => {
    const close = (e) => {
      ["action", "retweet"].forEach((name) => {
        const ref = name === "action" ? actionMenuRef : retweetMenuRef;
        if (menus[name] && ref.current && !ref.current.contains(e.target)) {
          setMenus((m) => ({ ...m, [name]: false }));
        }
      });
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menus]);

  // Mise à jour générique de l'état status (liked, bookmarked, etc.)
  const updateStatus = useCallback(
    (key, value) => setStatus((prev) => ({ ...prev, [key]: value })),
    []
  );

  // Mise à jour des inputs (edit, quote, report)
  const updateInput = useCallback(
    (field, val) => setInputs((p) => ({ ...p, [field]: val })),
    []
  );

  // Générer un lien direct vers ce commentaire
  const link = useMemo(
    () => `${window.location.origin}/post/${postId}#comment-${cid}`,
    [cid, postId]
  );

  // Fonction API simplifiée avec gestion des erreurs et callbacks
  async function apiCall(fn, onSuccess, onError) {
    try {
      const res = await fn();
      onSuccess?.(res);
    } catch (err) {
      if (onError) onError(err);
      else alert("Erreur réseau.");
    }
  }

  // Basculer le like du commentaire
  const toggleLike = useCallback(() => {
    updateStatus("liked", (prev) => !prev);
    apiCall(
      () => API.put(`/comments/${cid}/like`),
      (res) => {
        updateStatus("liked", res.data?.likes?.includes(uid));
        refresh?.();
      },
      () => updateStatus("liked", (prev) => !prev)
    );
  }, [cid, uid, refresh, updateStatus]);

  // Basculer le bookmark du commentaire
  const toggleBookmark = useCallback(() => {
    if (!uid) return;
    updateStatus("bookmarked", (prev) => !prev);
    apiCall(
      () => API.put(`/comments/${cid}/bookmark`),
      (res) => {
        updateStatus("bookmarked", res.data?.bookmarks?.includes(uid));
        refresh?.();
      },
      () => updateStatus("bookmarked", (prev) => !prev)
    );
  }, [cid, uid, refresh, updateStatus]);

  // Suivre / ne plus suivre l'auteur du commentaire
  const handleFollow = useCallback(() => {
    apiCall(
      () => API.put(`/users/${comment.user?._id}/${status.followed ? "unfollow" : "follow"}`),
      () => updateStatus("followed", !status.followed),
      () => alert("Erreur suivi.")
    );
  }, [comment.user?._id, status.followed, updateStatus]);

  // Supprimer le commentaire avec confirmation
  const handleDelete = useCallback(() => {
    if (!window.confirm("Supprimer ?")) return;
    apiCall(
      () => API.delete(`/comments/${cid}`),
      () => refresh?.(),
      () => alert("Erreur suppression.")
    );
  }, [cid, refresh]);

  // Repost simple (sans texte) du commentaire
  const doSimpleRepost = useCallback(() => {
    apiCall(
      () => API.put(`/comments/${cid}/repost`),
      (res) => {
        const payload = res.data?.comment || res.data || {};
        updateStatus("reposted", payload.simpleRetweeters?.includes(uid) || false);
        setRepostsCount(payload.shares ?? payload.simpleRetweeters?.length ?? 0);
        setMenus((m) => ({ ...m, retweet: false }));
        refresh?.();
      },
      () => alert("Erreur repost.")
    );
  }, [cid, uid, refresh, updateStatus]);

  // Modifier le commentaire
  const handleEdit = useCallback(() => {
    if (!inputs.edit.trim()) return;
    apiCall(
      () => API.put(`/comments/${cid}`, { text: inputs.edit, postId }),
      () => {
        setActiveModal(null);
        refresh?.();
      },
      (err) => alert(err.response?.data?.message || "Erreur édition.")
    );
  }, [cid, inputs.edit, postId, refresh]);

  // Signaler le commentaire
  const handleReport = useCallback(() => {
    if (!inputs.report.trim()) return;
    apiCall(
      () => API.post(`/comments/${cid}/report`, { reason: inputs.report, postId }),
      () => {
        setActiveModal(null);
        updateInput("report", "");
        alert("Signalement envoyé !");
      },
      () => alert("Erreur signalement.")
    );
  }, [cid, inputs.report, postId, updateInput]);

  // Partager le commentaire (copie du lien ou partage natif)
  const handleActionShare = useCallback(
    async (mode = "share") => {
      try {
        if (mode === "copy" || !navigator.share) {
          await navigator.clipboard.writeText(link);
          alert("Lien copié !");
        } else {
          await navigator.share({
            title: `Commentaire de ${comment.user?.username}`,
            text: comment.text?.slice(0, 100),
            url: link,
          });
        }
      } catch (err) {
        console.error(err);
      }
    },
    [link, comment.text, comment.user?.username]
  );

  // Upload image pour citation
  const handleQuoteUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return alert("Fichier trop lourd (max 10 Mo)");

    setQuoteUploading(true);
    const fd = new FormData();
    fd.append("file", file);

    try {
      const res = await API.post("/upload/single", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setQuoteAttachment(res.data?.secure_url || res.data?.url || "");
    } catch {
      alert("Erreur upload.");
    } finally {
      setQuoteUploading(false);
    }
  }, []);

  // Repost avec citation (texte ou image)
  const doQuoteRepost = useCallback(() => {
    if (!inputs.quote.trim() && !quoteAttachment) return alert("Texte ou image requis.");
    apiCall(
      () => API.post(`/comments/${cid}/quote-reply`, {
        text: inputs.quote,
        attachment: quoteAttachment,
        postId,
      }),
      () => {
        setActiveModal(null);
        updateInput("quote", "");
        setQuoteAttachment(null);
        refresh?.();
      },
      (err) => alert(err.response?.data?.message || "Erreur quote.")
    );
  }, [cid, inputs.quote, quoteAttachment, postId, refresh, updateInput]);

  // Répondre au commentaire
  const handleReplySubmit = useCallback(() => {
    if (!replyText?.trim()) return;
    apiCall(
      () => API.post(`/comments/${cid}/reply`, { text: replyText, postId }),
      () => {
        setReplyText("");
        setReplyTarget(null);
        refresh?.();
      },
      () => alert("Erreur réponse.")
    );
  }, [cid, replyText, setReplyTarget, setReplyText, refresh, postId]);

  // Fermer le modal actif
  const closeModal = useCallback(() => setActiveModal(null), []);

 return { actionMenuRef, retweetMenuRef, menus, setMenus, activeModal, setActiveModal, status, repostsCount, inputs, quoteAttachment, quoteUploading, toggleLike, toggleBookmark, handleFollow, handleDelete, doSimpleRepost, handleEdit, handleReport, handleActionShare, handleQuoteUpload, doQuoteRepost, handleReplySubmit, closeModal, updateInput, getLink: () => link };

}
