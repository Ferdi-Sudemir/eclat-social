import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import {
  Bell,
  Heart,
  MessageSquare,
  Repeat,
  AtSign,
  Bookmark,
  UserPlus,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../api/API";

// Dictionnaire des types de notifications
const typeLabels = {
  like: {
    label: "a aimé votre publication",
    icon: <Heart className="text-pink-500 w-5 h-5" />,
  },
  comment: {
    label: "a commenté votre publication",
    icon: <MessageSquare className="text-blue-500 w-5 h-5" />,
  },
  reply: {
    label: "a répondu à votre commentaire",
    icon: <Repeat className="text-green-500 w-5 h-5" />,
  },
  retweet: {
    label: "a retweeté votre publication",
    icon: <Repeat className="text-emerald-500 w-5 h-5" />,
  },
  quote_retweet: {
    label: "a cité votre publication",
    icon: <Repeat className="text-yellow-500 w-5 h-5" />,
  },
  mention: {
    label: "vous a mentionné",
    icon: <AtSign className="text-indigo-500 w-5 h-5" />,
  },
  bookmark: {
    label: "a ajouté votre post aux favoris",
    icon: <Bookmark className="text-yellow-500 w-5 h-5" />,
  },
  message: {
    label: "vous a envoyé un message",
    icon: <MessageSquare className="text-purple-500 w-5 h-5" />,
  },
  follow: {
    label: "a commencé à vous suivre",
    icon: <UserPlus className="text-orange-500 w-5 h-5" />,
  },
  default: {
    label: "a interagi avec vous",
    icon: <Bell className="text-gray-400 w-5 h-5" />,
  },
  report: {
    label: "a signalé votre publication 🚨",
    icon: <AlertTriangle className="text-red-500" />,
  },
    banned: {
    label: "Votre compte a été banni 🚫",
    icon: <AlertTriangle className="text-red-600 w-5 h-5" />,
  },
  suspended: {
    label: "Votre compte a été suspendu ⏳",
    icon: <AlertTriangle className="text-yellow-500 w-5 h-5" />,
  },
};

export default function Notification() {
  const { user } = useAuth();
  const { notifications, setNotifications } = useSocket();
  const navigate = useNavigate();

  // Marquer une seule notification comme lue
  const markAsRead = async (notifId) => {
    try {
      await API.put(`/users/${user._id}/notify/read`, { notifId });
      setNotifications((prev) =>
        prev.map((n) => (n._id === notifId ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error("Erreur lors du marquage :", err);
    }
  };

  // Marquer toutes les notifications comme lues
  const markAllAsRead = async () => {
    try {
      await API.put(`/users/${user._id}/notify/read`, { markAll: true });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error("Erreur lors du marquage global :", err);
    }
  };

  // Navigation vers la ressource liée
  const handleNotificationClick = (notif) => {
    markAsRead(notif._id);

    if (notif.type === "retweet" && notif.meta?.postId) {
      navigate(`/post/${notif.meta.postId}`);
    } else if (notif.type === "quote_retweet" && notif.meta?.quoteId) {
      navigate(`/post/${notif.meta.quoteId}`);
    } else if (notif.meta?.postId) {
      navigate(`/post/${notif.meta.postId}`);
    } else if (notif.meta?.messageId) {
      navigate(`/chat/${notif.meta.messageId}`);
    } else if (notif.from?._id) {
      navigate(`/profile/${notif.from._id}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-10 p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl shadow-lg transition-all duration-300">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
          🔔 Notifications
          {notifications.some((n) => !n.read) && (
            <AlertTriangle
              className="text-yellow-400 animate-pulse"
              size={22}
            />
          )}
        </h1>

        {notifications.some((n) => !n.read) && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-2 text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg shadow-sm transition-all"
          >
            <CheckCircle size={16} /> Tout marquer comme lu
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="text-center text-gray-500 dark:text-gray-400">
          Aucune notification pour le moment.
        </p>
      ) : (
        <ul className="space-y-4">
          {notifications.map((notif) => {
            const { label, icon } =
              typeLabels[notif.type] || typeLabels.default;

            const createdAt = notif.createdAt
              ? new Date(notif.createdAt).toLocaleString("fr-FR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })
              : "—";

            return (
              <li
                key={notif._id}
                onClick={() => handleNotificationClick(notif)}
                className={`p-5 rounded-xl border transition-all duration-300 cursor-pointer hover:shadow-md ${
                  notif.read
                    ? "bg-gray-200 dark:bg-gray-800 border-gray-400 dark:border-gray-700 text-gray-600 dark:text-gray-300"
                    : "bg-white dark:bg-gray-700 border-yellow-400 text-gray-900 dark:text-white shadow-md"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="relative mt-1">
                    {icon}
                    {!notif.read && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></span>
                    )}
                  </div>

                  <div className="flex-1">
                    <p className="text-sm sm:text-base leading-snug">
                      <span className="font-semibold">
                        {notif.from?.username || "Utilisateur inconnu"}
                      </span>{" "}
                      {label}
                    </p>

                    <p className="text-xs mt-1 text-gray-500 dark:text-gray-400">
                      🕒 {createdAt}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
