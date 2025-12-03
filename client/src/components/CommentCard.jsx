import { Heart, Repeat, MessageCircle, Bookmark, Share2, MoreHorizontal, Trash2, Edit3, Bell, Loader2, Image, Flag } from "lucide-react";
import ContentRenderer from "./ContentRenderer.jsx";
import { formatDate } from "../utils/helpers.js";
import { MenuItem, ActionButton, Modal } from "./UiComponents";
import useCommentActions from "./useCommentActions";

// Composant CommentCard : affiche un commentaire individuel avec toutes ses interactions
export default function CommentCard({ comment, currentUser, refresh, replyTarget, setReplyTarget, replyText, setReplyText, level = 0, postId }) {
  // Hook useCommentActions : gère toutes les actions et états liés au commentaire
  const {
    actionMenuRef, retweetMenuRef, menus, setMenus, activeModal, setActiveModal,
    status, repostsCount, inputs, quoteAttachment, quoteUploading,
    toggleLike, toggleBookmark, handleFollow, handleDelete, doSimpleRepost,
    handleEdit, handleReport, handleActionShare, handleQuoteUpload, doQuoteRepost,
    handleReplySubmit, closeModal, updateInput
  } = useCommentActions({ comment, currentUser, refresh, replyTarget, setReplyTarget, replyText, setReplyText, postId });

  return (
    <>
      {/* Conteneur principal du commentaire : avatar, contenu et boutons */}
      <div className="flex items-start gap-3 p-4 hover:bg-gray-900/40 border-b border-gray-800 transition-all" style={{ marginLeft: level * 16 }}>
        {/* Avatar utilisateur, redirige vers le profil au clic */}
        <img src={comment.user?.profileImg} alt="avatar" className="w-9 h-9 rounded-full object-cover flex-shrink-0 cursor-pointer hover:opacity-80" onClick={(e) => { e.stopPropagation(); window.location.href = `/profile/${comment.user?._id}`; }} />
        
        <div className="flex-1 min-w-0">
          {/* Nom d'utilisateur, pseudo et date */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-white hover:underline cursor-pointer truncate" onClick={(e) => { e.stopPropagation(); window.location.href = `/profile/${comment.user?._id}`; }}>
                {comment.user?.fullName || comment.user?.username || "Anonyme"}
              </span>
              <span className="text-gray-400 text-sm truncate">@{comment.user?.username?.toLowerCase() || "anon"}</span>
              <span className="text-gray-500">·</span>
              <span className="text-gray-500 text-sm">{formatDate(comment.createdAt)}</span>
            </div>
            {/* Bouton menu et menu déroulant */}
            <div ref={actionMenuRef} className="relative">
              <MoreHorizontal className="w-4 h-4 text-gray-500 cursor-pointer hover:text-gray-300" onClick={(e) => { e.stopPropagation(); setMenus({ action: !menus.action, retweet: false }); }} />
              {menus.action && (
                <div className="absolute right-0 top-6 bg-black border border-gray-800 rounded-2xl shadow-xl w-60 py-2 z-50">
                  {/* Si c'est le propriétaire du commentaire, options modifier et supprimer */}
                  {currentUser?._id === comment.user?._id ? (
                    <>
                      <MenuItem icon={<Edit3 />} label="Modifier" onClick={() => setActiveModal('edit')} />
                      <MenuItem icon={<Trash2 />} label="Supprimer" onClick={handleDelete} danger />
                    </>
                  ) : (
                    // Pour les autres utilisateurs : options suivre et signet
                    <>
                      <MenuItem icon={<Bell />} label={status.followed ? "Ne plus suivre" : "Suivre"} onClick={handleFollow} />
                      <MenuItem icon={<Bookmark />} label={status.bookmarked ? "Retirer" : "Ajouter aux signets"} onClick={toggleBookmark} />
                    </>
                  )}
                  <hr className="border-gray-800 my-1" />
                  {/* Options partage et signalement */}
                  <MenuItem icon={<Share2 />} label="Partager" onClick={() => handleActionShare('share')} />
                  <MenuItem icon={<Share2 />} label="Copier le lien" onClick={() => handleActionShare('copy')} />
                  <MenuItem icon={<Flag />} label="Signaler" onClick={() => setActiveModal('report')} danger />
                </div>
              )}
            </div>
          </div>

          {/* Texte du commentaire */}
          {comment.text && <ContentRenderer text={comment.text} isQuoted={!!comment.quotedComment} />}
          
          {/* Médias attachés au commentaire */}
          {comment.attachment && (
            <div className="mt-2 rounded-2xl overflow-hidden border border-gray-800/50">
              {/\.(mp4|webm|ogg)$/i.test(comment.attachment) ?
                <video src={comment.attachment} controls className="w-full rounded-2xl max-h-[500px] object-cover" /> :
                <img src={comment.attachment} alt="media" className="w-full rounded-2xl max-h-[500px] object-cover" />
              }
            </div>
          )}

          {/* Section des boutons d'interactions : répondre, repost, like, signet, partage */}
          <div className="flex justify-between mt-3 text-gray-500 text-sm items-center">
            <ActionButton icon={<MessageCircle />} count={comment.replies?.length || 0} onClick={(e) => { e.stopPropagation(); setReplyTarget(replyTarget === comment._id ? null : comment._id); }} activeColor="text-sky-400" />
            
            {/* Bouton et menu pour repost */}
            <div ref={retweetMenuRef} className="relative">
              <button onClick={(e) => { e.stopPropagation(); setMenus({ retweet: !menus.retweet, action: false }); }} className={`flex items-center gap-2 p-2 rounded-full hover:bg-gray-800/50 transition ${status.reposted ? "text-green-400" : "text-gray-500 hover:text-green-400"}`}>
                <Repeat /><span className="text-sm font-bold">{repostsCount}</span>
              </button>
              {menus.retweet && (
                <div className="absolute top-10 left-0 bg-black border border-gray-800 rounded-xl w-48 shadow-lg z-50">
                  <button onClick={(e) => { e.stopPropagation(); doSimpleRepost(); }} className="w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-gray-800/60 flex gap-2"><Repeat className="w-4 h-4 text-green-400" /> Repost</button>
                  <button onClick={(e) => { e.stopPropagation(); setActiveModal('quote'); setMenus(m => ({ ...m, retweet: false })); }} className="w-full text-left px-4 py-2 text-sm text-gray-200 hover:bg-gray-800/60">Quote post</button>
                </div>
              )}
            </div>

            {/* Boutons like, signet et partage */}
            <ActionButton icon={<Heart />} count={comment.likes?.length || 0} onClick={(e) => { e.stopPropagation(); toggleLike(); }} active={status.liked} activeColor="text-red-400" />
            <ActionButton icon={<Bookmark />} onClick={(e) => { e.stopPropagation(); toggleBookmark(); }} active={status.bookmarked} activeColor="text-yellow-400" />
            <ActionButton icon={<Share2 />} onClick={(e) => { e.stopPropagation(); handleActionShare('share'); }} activeColor="text-sky-500" />
          </div>
        </div>
      </div>

      {/* Affichage des réponses si elles existent */}
      {comment.replies?.length > 0 && (
        <div className="ml-8 border-l border-gray-700 pl-3 space-y-2">
          {comment.replies.map(r => (
            <CommentCard key={r._id} comment={r} currentUser={currentUser} refresh={refresh} replyTarget={replyTarget} setReplyTarget={setReplyTarget} replyText={replyText} setReplyText={setReplyText} level={level + 1} postId={postId} />
          ))}
        </div>
      )}

      {/* Zone de réponse active si la cible est ce commentaire */}
      {replyTarget === comment._id && (
        <div className="ml-8 mt-3 p-3 bg-gray-900/30 rounded-xl border border-gray-700">
          <textarea placeholder="Répondre..." value={replyText} onChange={(e) => setReplyText(e.target.value)} className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-gray-200 resize-none focus:border-sky-500 mb-3" rows={2} maxLength={280} />
          <div className="flex justify-end gap-2">
            <button onClick={handleReplySubmit} className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-full text-sm" disabled={!replyText.trim()}>Répondre</button>
          </div>
        </div>
      )}

      {/* Modal pour édition du commentaire */}
      {activeModal === 'edit' && (
        <Modal title="Modifier" onClose={closeModal}>
          <textarea value={inputs.edit} onChange={(e) => updateInput('edit', e.target.value)} className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-gray-200" rows={4} maxLength={280} />
          <div className="text-right text-xs text-gray-500 mt-1">{inputs.edit.length}/280</div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={closeModal} className="px-4 py-2 border border-gray-700 rounded-full text-gray-400 hover:bg-gray-800">Annuler</button>
            <button onClick={handleEdit} disabled={!inputs.edit.trim()} className="bg-sky-500 hover:bg-sky-600 text-white px-5 py-2 rounded-full">Enregistrer</button>
          </div>
        </Modal>
      )}

      {/* Modal pour citer un commentaire (quote) */}
      {activeModal === 'quote' && (
        <Modal title="Quote" onClose={closeModal}>
          <textarea value={inputs.quote} onChange={(e) => updateInput('quote', e.target.value)} className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-gray-200" rows={4} placeholder="Ajoutez un commentaire..." maxLength={280} />
          <div className="flex items-center gap-3 my-3">
            <label className="cursor-pointer text-sky-500 flex items-center gap-2">
              <Image className="w-5 h-5" /><span className="text-xs">Media</span>
              <input type="file" accept="image/*,video/*" className="hidden" onChange={handleQuoteUpload} disabled={quoteUploading} />
            </label>
            {quoteUploading && <Loader2 className="animate-spin w-4 h-4 text-sky-500" />}
            {quoteAttachment && (
              <div className="relative">
                <img src={quoteAttachment} alt="preview" className="w-32 h-32 object-cover rounded-lg" />
                <button onClick={() => setQuoteAttachment(null)} className="absolute top-1 right-1 bg-black/70 text-white rounded-full w-6 h-6 text-xs">×</button>
              </div>
            )}
          </div>
          <div className="p-3 border border-gray-800 rounded-xl bg-gray-950 my-3">
            <ContentRenderer text={comment.text} isQuoted={true} />
            {comment.attachment && <img src={comment.attachment} alt="quoted" className="mt-2 rounded-lg max-h-48" />}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-gray-800">
            <button onClick={() => { closeModal(); doSimpleRepost(); }} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-full text-sm">Repost simple</button>
            <button onClick={doQuoteRepost} disabled={!inputs.quote.trim() && !quoteAttachment} className="px-6 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-full">Publier</button>
          </div>
        </Modal>
      )}

      {/* Modal pour signaler un commentaire */}
      {activeModal === 'report' && (
        <Modal title="Signaler ce commentaire" onClose={closeModal}>
          <textarea value={inputs.report} onChange={(e) => updateInput('report', e.target.value)} className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-gray-200" rows={4} placeholder="Expliquez pourquoi vous signalez ce commentaire..." />
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={closeModal} className="px-4 py-2 border border-gray-700 rounded-full text-gray-400 hover:bg-gray-800">Annuler</button>
            <button onClick={handleReport} disabled={!inputs.report.trim()} className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-full">Signaler</button>
          </div>
        </Modal>
      )}
    </>
  );
}
