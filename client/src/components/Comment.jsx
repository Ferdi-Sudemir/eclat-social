import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import API from "../api/API";
import CommentComposer from "./CommentComposer";
import CommentCard from "./CommentCard";

export default function Comment({ postId, onClose, refresh: parentRefresh }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(false);
  const [composer, setComposer] = useState({ text: "", attachment: "", uploading: false });

  // Récupère les commentaires du post
  const fetchComments = useCallback(async () => {
    if (!postId) return;
    try {
      setLoading(true);
      const res = await API.get(`/comments/post/${postId}`);
      const unique = (res.data || []).filter((c, i, arr) => arr.findIndex(t => t._id === c._id) === i && c.user);
      setComments(unique);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  // Charge les commentaires à chaque changement de postId
  useEffect(() => { fetchComments(); }, [postId, fetchComments]);

  // Gère la soumission d'un nouveau commentaire
  const handleSubmit = useCallback(async (e) => {
    e?.preventDefault();
    if (!composer.text.trim() && !composer.attachment) return;
    setLoading(true);
    try {
      const res = await API.post("/comments/new", { text: composer.text, post: postId, attachment: composer.attachment });
      setComments(prev => [res.data, ...prev]);
      setComposer({ text: "", attachment: "", uploading: false });
      parentRefresh?.();
    } catch (err) {
      alert("Erreur envoi.");
    } finally {
      setLoading(false);
    }
  }, [composer, postId, parentRefresh]);

  return (
    <div className="border-t border-gray-800 bg-black text-white mt-3 max-h-[70vh] overflow-y-auto">
      <CommentComposer
        postId={postId}
        composer={composer}
        setComposer={setComposer}
        handleSubmit={handleSubmit}
        loading={loading}
        onClose={onClose}
        parentRefresh={parentRefresh}
      />

      <div className="relative border-l border-gray-700 ml-4">
        {comments.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">Aucun commentaire pour l'instant.</p>
        ) : (
          comments.map(c => (
            <CommentCard
              key={c._id}
              comment={c}
              currentUser={user}
              refresh={fetchComments}
              replyTarget={replyTarget}
              setReplyTarget={setReplyTarget}
              replyText={replyText}
              setReplyText={setReplyText}
              postId={postId}
            />
          ))
        )}
      </div>
    </div>
  );
}
