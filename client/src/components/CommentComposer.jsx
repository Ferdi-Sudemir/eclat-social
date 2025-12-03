import { useCallback } from "react";
import { Image, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import API from "../api/API";

export default function CommentComposer({ postId, composer, setComposer, handleSubmit, loading, onClose, parentRefresh }) {
  const { user } = useAuth();

  // Gestion du téléchargement de fichiers (images/vidéos)
  const handleUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 10 * 1024 * 1024) return alert("Max 10 Mo");
    setComposer(p => ({ ...p, uploading: true }));
    const fd = new FormData(); fd.append("file", file);
    try {
      const res = await API.post("/upload/comment", fd, { headers: { "Content-Type": "multipart/form-data" } });

      setComposer(p => ({ ...p, attachment: res.data?.secure_url || res.data?.url || "" }));
    } catch (err) {
      alert("Erreur upload.");
    } finally {
      setComposer(p => ({ ...p, uploading: false }));
    }
  }, [setComposer]);

  if (!user) return <div className="p-4 text-gray-500">Connectez-vous pour commenter.</div>;

  // Formulaire de saisie pour composer un commentaire
  return (
    <form onSubmit={handleSubmit} className="flex items-start gap-3 p-4 border-b border-gray-800">
      <img src={user.profileImg} alt="avatar" className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
      <div className="flex-1">
        <textarea
          placeholder="Répondre..."
          value={composer.text}
          onChange={(e) => setComposer(p => ({ ...p, text: e.target.value }))}
          rows="2"
          className="w-full bg-transparent border-none resize-none outline-none text-gray-100 placeholder-gray-500"
        />
        {composer.attachment && (
          <div className="relative mt-2 rounded-2xl overflow-hidden border border-gray-800/50 inline-block">
            <img src={composer.attachment} alt="preview" className="max-h-64 rounded-2xl" />
            <button type="button" onClick={() => setComposer(p => ({ ...p, attachment: "" }))} className="absolute top-2 right-2 bg-black/70 text-white rounded-full p-1.5 text-xs">×</button>
          </div>
        )}
        <div className="flex justify-between items-center mt-3 border-t border-gray-800 pt-3">
          <div className="flex items-center gap-3 text-sky-500">
            <label className="cursor-pointer hover:text-sky-400">
              <Image className="w-5 h-5" />
              <input type="file" accept="image/*,video/*" className="hidden" onChange={handleUpload} disabled={loading || composer.uploading} />
            </label>
            {composer.uploading && <Loader2 className="animate-spin w-4 h-4 text-sky-500" />}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1 text-sm rounded-full border border-gray-700 hover:bg-gray-800">Fermer</button>
            <button
              type="submit"
              disabled={loading || composer.uploading || (!composer.text.trim() && !composer.attachment)}
              className="px-5 py-1.5 font-semibold rounded-full text-white bg-sky-500 hover:bg-sky-600 disabled:opacity-50"
            >
              {loading ? "..." : "Répondre"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
