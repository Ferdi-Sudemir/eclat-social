import React from "react";
import { Heart, Repeat, MessageCircle, Bookmark, Share2, MoreHorizontal, Trash2, Edit3, Pin, BarChart3, Flag, Link2, Bell } from "lucide-react";

import { usePostActions } from "./usePostActions";
import Comments from "./Comment";
import ContentRenderer from "./ContentRenderer.jsx";
import { formatDate } from "../utils/helpers.js";
import { MenuItem, ActionButton, Modal } from "./UiComponents";

export default function PostCard({ post, refresh, onBookmarkChange, isReply = false }) {

  const { author, user, likes, liked, retweets, retweeted, bookmarked, followed, openMenu, setOpenMenu, retweetMenuOpen, setRetweetMenuOpen, showComments, setShowComments, showQuoteModal, setShowQuoteModal, quoteText, setQuoteText, showEditModal, setShowEditModal, editText, setEditText, showStatsModal, setShowStatsModal, showReportModal, setShowReportModal, reportReason, setReportReason, showPostDetail, setShowPostDetail, menuRef, retweetRef, toggleLike, doSimpleRetweet, doQuoteRetweet, toggleBookmark, handleDelete, handleEditPost, doReport, handleFollowAuthor, handleShare } = usePostActions(post, refresh, onBookmarkChange, isReply);

  const mainText = post.text;
  const quoted = post.quotedPost;

  // Copier le lien et montrer une alerte
  const copyLink = (e) => {
    e.stopPropagation();
    const link = `${window.location.origin}/post/${post._id}`;
    navigator.clipboard.writeText(link);
    alert(`Lien copié : ${link}`);
  };

  // Ouvrir les commentaires
  const openComments = (e) => {
    e.stopPropagation();
    setShowPostDetail(true);
    setShowComments(true);
  };

  // Menu pour le propriétaire du post
  const ownerMenu = [
    { icon: <Pin />, label: "Épingler sur votre profil", onClick: () => alert("Fonctionnalité d'épinglage (à implémenter côté backend).") },
    { icon: <Edit3 />, label: "Modifier le post", onClick: () => setShowEditModal(true) },
    { icon: <Trash2 />, label: "Supprimer le post", onClick: handleDelete, danger: true },
    { divider: true },
    { icon: <BarChart3 />, label: "Voir les statistiques", onClick: () => setShowStatsModal(true) },
    { icon: <Link2 />, label: "Copier le lien du post", onClick: copyLink },
  ];

  // Menu pour le visiteur
  const visitorMenu = [
    { icon: <Bell />, label: followed ? `Ne plus suivre ${author?.username}` : `Suivre ${author?.username}`, onClick: handleFollowAuthor },
    { icon: <Bookmark />, label: bookmarked ? "Retirer des signets" : "Ajouter aux signets", onClick: toggleBookmark },
    { icon: <BarChart3 />, label: "Voir les statistiques", onClick: () => setShowStatsModal(true) },
    { icon: <Link2 />, label: "Copier le lien du post", onClick: copyLink },
    { icon: <Flag />, label: "Signaler le post", onClick: () => setShowReportModal(true), danger: true },
  ];

  const menuItems = user?._id === author?._id.toString() ? ownerMenu : visitorMenu;

  return (
    <>
      <div
        className="border-b border-gray-800 px-4 py-3 hover:bg-gray-900/40 hover:border-gray-700 transition-all duration-200 relative group cursor-pointer rounded-xl"
        onClick={() => setShowPostDetail(true)}
      >
        <div className="flex items-start gap-3">
          <img
            src={author?.profileImg && author.profileImg.trim() !== "" ? author.profileImg : "/default-avatar.png"}
            alt="avatar"
            onClick={(e) => { e.stopPropagation(); window.location.href = `/profile/${author?._id}`; }}
            className="w-11 h-11 rounded-full object-cover flex-shrink-0 cursor-pointer hover:opacity-80 transition"
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span
                  className="font-semibold text-white hover:underline cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); window.location.href = `/profile/${author?._id}`; }}
                >
                  {author?.fullName || author?.username || "Anonyme"}
                </span>
                <span className="text-gray-400 text-sm">@{author?.username?.toLowerCase() || "anon"}</span>
                <span className="text-gray-400">·</span>
                <span className="text-gray-400 text-sm">{formatDate(post.createdAt)}</span>
              </div>

              <div ref={menuRef} className="relative">
                <MoreHorizontal
                  className="w-4 h-4 text-gray-400 cursor-pointer hover:text-gray-200 transition"
                  onClick={(e) => { e.stopPropagation(); setOpenMenu((p) => !p); }}
                />
                {openMenu && (
                  <div className="absolute right-0 top-6 bg-black border border-gray-800 rounded-2xl shadow-xl w-60 py-2 z-50 animate-fadeIn" onClick={(e) => e.stopPropagation()}>
                    {menuItems.map((it, idx) => {
                      if (it.divider) return <hr key={idx} className="border-gray-800 my-1" />;
                      return (
                        <MenuItem
                          key={idx}
                          icon={it.icon}
                          label={it.label}
                          onClick={(e) => { e.stopPropagation(); setOpenMenu(false);  it.onClick(e); }}
                          danger={it.danger}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {mainText && <ContentRenderer text={mainText} />}

            {post.img && (
              <div className="mb-3 rounded-2xl overflow-hidden border border-gray-800/50">
                <img src={post.img} alt="média du post" className="w-full max-h-[500px] object-cover" />
              </div>
            )}
            {post.video && (
              <div className="mb-3 rounded-2xl overflow-hidden border border-gray-800/50 bg-black">
                <video src={post.video} controls className="w-full max-h-[500px] object-contain" />
              </div>
            )}

            {quoted && (
              <div
                className="mt-3 p-3 border border-gray-700 rounded-xl bg-gray-900/50 cursor-pointer hover:bg-gray-900/70 transition-all duration-200 ml-4 border-l-4 border-gray-600 shadow-sm"
                onClick={(e) => { e.stopPropagation(); window.location.href = `${window.location.origin}/post/${quoted._id}`; }}
              >
                <div className="flex items-start gap-3">
                  <img
                    src={quoted.author?.profileImg && quoted.author.profileImg.trim() !== "" ? quoted.author.profileImg : "/default-avatar.png"}
                    alt="avatar"
                    className="w-9 h-9 rounded-full object-cover flex-shrink-0 mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-white text-sm">{quoted.author?.fullName || quoted.author?.username}</span>
                      <span className="text-gray-500 text-sm">@{quoted.author?.username?.toLowerCase()}</span>
                      <span className="text-gray-500">·</span>
                      <span className="text-gray-500 text-sm">{formatDate(quoted.createdAt)}</span>
                    </div>
                    {quoted.text && <ContentRenderer text={quoted.text} isQuoted={true} />}
                    {quoted.img && (
                      <div className="rounded-2xl border border-gray-700 mt-2 overflow-hidden">
                        <img src={quoted.img} alt="média cité" className="w-full max-h-[300px] object-cover" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-3 text-gray-400 text-sm items-center">
              <ActionButton
                icon={<MessageCircle />}
                activeColor="text-sky-400"
                count={post.comments?.length || 0}
                onClick={openComments}
              />

              <div className="relative" ref={retweetRef}>
                <button
                  onClick={(e) => { e.stopPropagation(); setRetweetMenuOpen((p) => !p); }}
                  className={`flex items-center gap-2 p-2 rounded-full hover:bg-gray-800/50 transition-all duration-200 group ${retweeted ? "text-green-400" : "text-gray-500 hover:text-green-400"}`}
                >
                  <Repeat />
                  <span className="text-sm font-bold">{retweets}</span>
                </button>

                {retweetMenuOpen && (
                  <div className="absolute left-0 top-10 z-50 bg-black border border-gray-800 rounded-lg shadow-lg py-1 w-44">
                    <button className="block w-full text-left px-3 py-2 hover:bg-gray-800/60" onClick={(e) => { e.stopPropagation(); doSimpleRetweet(); }}>Retweet</button>
                    <button className="block w-full text-left px-3 py-2 hover:bg-gray-800/60" onClick={(e) => { e.stopPropagation(); setRetweetMenuOpen(false); setShowQuoteModal(true); }}>Quote post</button>
                  </div>
                )}
              </div>

              <ActionButton icon={<Heart />} active={liked} activeColor="text-red-400" count={likes} onClick={(e) => { e.stopPropagation(); toggleLike(); }} />

              <ActionButton icon={<Bookmark />} onClick={(e) => { e.stopPropagation(); toggleBookmark(); }} active={bookmarked} activeColor="text-yellow-400" />

              <ActionButton icon={<BarChart3 />} onClick={(e) => { e.stopPropagation(); setShowStatsModal(true); }} activeColor="text-sky-500" />

              <ActionButton icon={<Share2 />} onClick={(e) => { e.stopPropagation(); handleShare(); }} activeColor="text-sky-500" />
            </div>

            {showComments && (
              <div className="bg-gray-900/30 border-t border-gray-700/50 mt-2 pt-2 px-0 ml-12 rounded-xl">
                <Comments postId={post._id} onClose={() => setShowComments(false)} refresh={refresh} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}

      {showQuoteModal && (
        <Modal title="Quote post" onClose={() => setShowQuoteModal(false)}>
          <textarea
            value={quoteText}
            onChange={(e) => setQuoteText(e.target.value)}
            placeholder="Ajoutez un commentaire... (max 280 caractères)"
            className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-gray-200 resize-none focus:outline-none focus:border-sky-500 mb-3"
            rows={3}
            maxLength={280}
          />
          <div className="text-right text-xs text-gray-500 mb-3">{quoteText.length}/280</div>

          <div className="p-3 border border-gray-800 rounded-xl bg-gray-950 mb-4">
            <div className="flex items-start gap-3">
              <img
                src={author?.profileImg && author.profileImg.trim() !== "" ? author.profileImg : "/default-avatar.png"}
                alt="avatar"
                className="w-9 h-9 rounded-full object-cover flex-shrink-0 mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-white text-sm">{author?.fullName || author?.username}</span>
                  <span className="text-gray-400 text-sm">@{author?.username?.toLowerCase() || "anon"}</span>
                  <span className="text-gray-500 text-sm">·</span>
                  <span className="text-gray-500 text-sm">{formatDate(post.createdAt)}</span>
                </div>
                <ContentRenderer text={post.text} isQuoted={true} />
                {post.img && (
                  <div className="rounded-2xl border border-gray-700 mt-2 overflow-hidden">
                    <img src={post.img} alt="média preview" className="w-full max-h-[200px] object-cover" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={doQuoteRetweet}
              disabled={!quoteText.trim()}
              className="bg-sky-500 hover:bg-sky-600 disabled:bg-gray-600 text-white font-semibold px-4 py-2 rounded-full transition disabled:cursor-not-allowed"
            >
              Publier
            </button>
          </div>
        </Modal>
      )}

      {showEditModal && (
        <Modal title="Modifier le post" onClose={() => setShowEditModal(false)}>
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            placeholder="Modifiez votre post..."
            className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-gray-200 resize-none focus:outline-none focus:border-sky-500 mb-3"
            rows={4}
            maxLength={280}
          />
          <div className="text-right text-xs text-gray-500 mb-3">{editText.length}/280</div>
          <div className="flex justify-end">
            <button
              onClick={handleEditPost}
              disabled={!editText.trim()}
              className="bg-sky-500 hover:bg-sky-600 disabled:bg-gray-600 text-white font-semibold px-4 py-2 rounded-full transition disabled:cursor-not-allowed"
            >
              Enregistrer
            </button>
          </div>
        </Modal>
      )}

      {showStatsModal && (
        <Modal title="Statistiques" onClose={() => setShowStatsModal(false)} className="max-w-sm">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-gray-400">Vues</span><span className="text-white font-semibold">{post.viewCount || 0}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Likes</span><span className="text-white font-semibold">{likes}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Retweets</span><span className="text-white font-semibold">{retweets}</span></div>
            <div className="flex justify-between"><span className="text-gray-400">Commentaires</span><span className="text-white font-semibold">{post.comments?.length || 0}</span></div>
          </div>
        </Modal>
      )}

      {showReportModal && (
        <Modal title="Signaler le post" onClose={() => setShowReportModal(false)}>
          <textarea
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Expliquez la raison du signalement..."
            className="w-full bg-transparent border border-gray-700 rounded-xl p-3 text-gray-200 resize-none focus:outline-none focus:border-red-500 mb-3"
            rows={3}
          />
          <div className="flex justify-end">
            <button
              onClick={doReport}
              disabled={!reportReason.trim()}
              className="bg-red-500 hover:bg-red-600 disabled:bg-gray-600 text-white font-semibold px-4 py-2 rounded-full transition disabled:cursor-not-allowed"
            >
              Signaler
            </button>
          </div>
        </Modal>
      )}

      {showPostDetail && (
        <Modal onClose={() => setShowPostDetail(false)} className="max-w-2xl">
          <div className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <img
                src={author?.profileImg && author.profileImg.trim() !== "" ? author.profileImg : "/default-avatar.png"}
                alt="avatar"
                className="w-11 h-11 rounded-full object-cover flex-shrink-0 cursor-pointer hover:opacity-80 transition"
                onClick={(e) => { e.stopPropagation(); window.location.href = `/profile/${author?._id}`; }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-white">{author?.fullName || author?.username}</span>
                  <span className="text-gray-500 text-sm">@{author?.username?.toLowerCase() || "anon"}</span>
                  <span className="text-gray-500 text-sm">·</span>
                  <span className="text-gray-500 text-sm">{formatDate(post.createdAt)}</span>
                </div>
              </div>
            </div>

            {mainText && <ContentRenderer text={mainText} />}
            {post.img && (
              <div className="mb-3 rounded-2xl overflow-hidden border border-gray-800/50">
                <img src={post.img} alt="média du post" className="w-full max-h-[500px] object-cover" />
              </div>
            )}
            {post.video && (
              <div className="mb-3 rounded-2xl overflow-hidden border border-gray-800/50 bg-black">
                <video src={post.video} controls className="w-full max-h-[500px] object-contain" />
              </div>
            )}

            {quoted && (
              <div className="mt-3 p-3 border border-gray-700 rounded-xl bg-gray-900/50 ml-4 border-l-4 border-gray-600 shadow-sm">
                <div className="flex items-start gap-3">
                  <img
                    src={quoted.author?.profileImg && quoted.author.profileImg.trim() !== "" ? quoted.author.profileImg : "/default-avatar.png"}
                    alt="avatar"
                    className="w-9 h-9 rounded-full object-cover flex-shrink-0 mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-white text-sm">{quoted.author?.fullName || quoted.author?.username}</span>
                      <span className="text-gray-500 text-sm">@{quoted.author?.username?.toLowerCase()}</span>
                      <span className="text-gray-500">·</span>
                      <span className="text-gray-500 text-sm">{formatDate(quoted.createdAt)}</span>
                    </div>
                    {quoted.text && <ContentRenderer text={quoted.text} isQuoted={true} />}
                    {quoted.img && (
                      <div className="rounded-2xl border border-gray-700 mt-2 overflow-hidden">
                        <img src={quoted.img} alt="média cité" className="w-full max-h-[300px] object-cover" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between mt-3 text-gray-400 text-sm items-center">
              <ActionButton icon={<MessageCircle />} activeColor="text-sky-400" count={post.comments?.length || 0} onClick={() => setShowComments(true)} />

              <ActionButton
                icon={<Repeat />}
                activeColor="text-green-400"
                count={retweets}
                onClick={() => doSimpleRetweet()}
              />

              <ActionButton icon={<Heart />} active={liked} activeColor="text-red-400" count={likes} onClick={() => toggleLike()} />

              <ActionButton icon={<Bookmark />} onClick={() => toggleBookmark()} active={bookmarked} activeColor="text-yellow-400" />

              <ActionButton icon={<BarChart3 />} onClick={() => setShowStatsModal(true)} activeColor="text-sky-500" />

              <ActionButton icon={<Share2 />} onClick={() => handleShare()} activeColor="text-sky-500" />
            </div>

            {showComments && (
              <div className="bg-gray-900/30 border-t border-gray-700/50 mt-2 pt-2 px-0 ml-12 rounded-xl">
                <Comments postId={post._id} onClose={() => setShowComments(false)} refresh={refresh} />
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
