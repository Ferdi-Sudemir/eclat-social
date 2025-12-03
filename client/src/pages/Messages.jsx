import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/API";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { Trash2 } from "lucide-react";

export default function Messages() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Charger toutes les conversations de l'utilisateur
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await API.get("/conversations/all");

        if (Array.isArray(res.data)) {
          const userConvos = res.data.filter((conv) =>
            conv.participants.some((p) => p._id === user._id)
          );
          setConversations(userConvos);
        }
      } catch (err) {
        console.error("Erreur lors du chargement des conversations :", err);
      } finally {
        setLoading(false);
      }
    };

    if (user?._id) fetchConversations();
  }, [user?._id]);

  // Écouter les nouveaux messages via socket
  useEffect(() => {
    if (!socket) return;

    socket.on("newMessage", (msg) => {
      const convId = msg.conversation?._id || msg.conversation;

      setConversations((prev) =>
        prev.map((c) => {
          if (c._id !== convId) return c;

          const isMine = msg.sender === user._id;

          return {
            ...c,
            lastMessage: msg.text,
            lastMessageAt: msg.createdAt,
            unreadCount: isMine ? c.unreadCount : (c.unreadCount || 0) + 1,
          };
        })
      );
    });

    return () => socket.off("newMessage");
  }, [socket, user._id]);

  // Mettre à jour le compteur de messages non lus quand une conversation est marquée comme lue
  useEffect(() => {
    if (!socket) return;

    socket.on("conversationReadUpdate", ({ conversationId }) => {
      setConversations((prev) =>
        prev.map((c) =>
          c._id === conversationId ? { ...c, unreadCount: 0 } : c
        )
      );
    });

    return () => socket.off("conversationReadUpdate");
  }, [socket]);

  // Supprimer une conversation
  const handleDeleteConversation = async (convId, e) => {
    e.stopPropagation();
    if (!window.confirm("Supprimer cette conversation ?")) return;

    try {
      await API.delete(`/conversations/${convId}`);
      setConversations((prev) => prev.filter((c) => c._id !== convId));
    } catch (err) {
      console.error("Erreur lors de la suppression :", err);
    }
  };

  // État de chargement
  if (loading)
    return (
      <div className="flex justify-center items-center h-[80vh] text-gray-400 text-lg">
        Chargement...
      </div>
    );

  // Aucune conversation
  if (!conversations.length)
    return (
      <div className="flex flex-col justify-center items-center h-[80vh] text-gray-500">
        <p>Aucune conversation pour le moment.</p>
      </div>
    );

  // Affichage de la liste des conversations
  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-80px)] flex flex-col bg-white dark:bg-[#0f1419] rounded-2xl shadow-lg border border-gray-200 dark:border-[#2f3336] overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-[#2f3336] bg-gray-50 dark:bg-[#16181c] flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Messages
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-[#2f3336]">
        {conversations.map((conv) => {
          const other = conv.participants.find((p) => p._id !== user._id);

          const lastMsg =
            conv.lastMessage ||
            conv.messages?.[conv.messages.length - 1]?.text ||
            "Aucun message pour le moment.";

          const unreadCount =
            conv.unreadCount ||
            conv.messages?.filter(
              (m) => !m.read && m.receiver === user._id
            ).length ||
            0;

          const hasUnread = unreadCount > 0;

          return (
            <div
              key={conv._id}
              onClick={() => navigate(`/messages/${conv._id}`)}
              className={`group flex items-center gap-4 px-5 py-4 border-b border-gray-100 dark:border-[#2f3336] cursor-pointer transition-all duration-150 ${
                hasUnread
                  ? "bg-blue-50 dark:bg-[#1e2633]"
                  : "hover:bg-gray-100 dark:hover:bg-[#16181c]"
              }`}
            >
              <div className="relative">
                <img
                  src={other?.profileImg || "/default-avatar.png"}
                  alt={other?.username}
                  className="w-12 h-12 rounded-full object-cover border border-gray-200 dark:border-[#2f3336]"
                />
                {hasUnread && (
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h2
                  className={`truncate ${
                    hasUnread
                      ? "font-bold text-gray-900 dark:text-white"
                      : "font-medium text-gray-800 dark:text-gray-300"
                  }`}
                >
                  {other?.fullName || other?.username}
                </h2>
                <p
                  className={`text-sm truncate ${
                    hasUnread
                      ? "text-gray-800 dark:text-gray-200"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {lastMsg}
                </p>
              </div>

              {hasUnread && (
                <span className="text-xs bg-red-500 text-white rounded-full px-2 py-0.5 font-semibold">
                  {unreadCount}
                </span>
              )}

              <button
                onClick={(e) => handleDeleteConversation(conv._id, e)}
                className="opacity-0 group-hover:opacity-100 transition text-gray-400 hover:text-red-500"
                title="Supprimer la conversation"
              >
                <Trash2 size={18} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}