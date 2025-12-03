import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import API from "../api/API";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { ArrowLeft, Send, Trash2, Check, CheckCheck, Paperclip, X } from "lucide-react";

export default function ChatRoom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);   
  const [previewUrl, setPreviewUrl] = useState(null);       
  const [loading, setLoading] = useState(true);

  const fileInputRef = useRef(null); 
  const messagesEndRef = useRef(null);

  // Chargement de la conversation et des messages
  useEffect(() => {
    const fetchConversation = async () => {
      try {
        const convRes = await API.get(`/conversations/${id}`);
        setConversation(convRes.data);

        const msgRes = await API.get(`/messages/conversation/${id}`);
        setMessages(msgRes.data || []);

        socket?.emit("joinConversation", {
          conversationId: id,
          userId: user._id,
        });
      } catch (err) {
        console.error("Erreur lors du chargement de la conversation :", err);
      } finally {
        setLoading(false);
      }
    };

    fetchConversation();
  }, [id, socket, user._id]);

  // Gestion des événements Socket (réception, mise à jour, statut…)
  useEffect(() => {
    if (!socket) return;

    socket.on("newMessage", (msg) => {
      if (msg.conversation === id || msg.conversation?._id === id) {
        setMessages((prev) => [...prev, msg]);

        if (msg.receiver === user._id) {
          socket.emit("conversationRead", {
            conversationId: id,
            readerId: user._id,
          });
        }
      }
    });

    socket.on("messageStatusUpdate", ({ messageId, status }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === messageId ? { ...m, status, read: status === "read" } : m
        )
      );
    });

    socket.on("messageUpdated", (updated) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === updated._id ? updated : m))
      );
    });

    socket.on("conversationUpdated", (updatedConv) => {
      if (updatedConv._id === id) setConversation(updatedConv);
    });

    return () => {
      socket.off("newMessage");
      socket.off("messageStatusUpdate");
      socket.off("messageUpdated");
      socket.off("conversationUpdated");
    };
  }, [socket, id]);

  // Marquer les messages comme lus
  useEffect(() => {
    const unread = messages.filter(
      (m) => m.receiver?._id === user._id && !m.read
    );
    if (unread.length === 0) return;

    socket?.emit("conversationRead", {
      conversationId: id,
      readerId: user._id,
    });
  }, [messages]);

  // Auto-scroll vers le bas
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Sélection d’un fichier
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setSelectedFile(file);

    // Générer un aperçu rapide
    const reader = new FileReader();
    reader.onloadend = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  };

  // Supprimer le fichier sélectionné
  const removeAttachment = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Envoi d’un message (texte + fichier)
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() && !selectedFile) return;

    const receiver = conversation.participants.find(
      (p) => p._id !== user._id
    )._id;

    // Tester si le message est uniquement un lien YouTube
    const youtubeRegex =
      /(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/)?([a-zA-Z0-9_-]{11})/i;

    const hasYoutubeLink = youtubeRegex.test(newMessage.trim());
    const trimmed = newMessage.trim();

    if (hasYoutubeLink && !selectedFile && trimmed.match(youtubeRegex)?.[0] === trimmed) {
      try {
        const res = await API.post("/messages/new", {
          conversation: id,
          sender: user._id,
          receiver,
          text: trimmed,
        });

        setMessages((prev) => [...prev, res.data]);
        setNewMessage("");
        return;
      } catch (err) {
        console.error("Échec d’envoi du lien YouTube :", err);
        return;
      }
    }

    // Envoi classique (texte + éventuel fichier)
    const formData = new FormData();
    formData.append("conversation", id);
    formData.append("sender", user._id);
    formData.append("receiver", receiver);
    formData.append("text", trimmed || "");

    if (selectedFile) {
      formData.append("attachment", selectedFile);
    }

    try {
      const res = await API.post("/messages/new", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setMessages((prev) => [...prev, res.data]);
      socket?.emit("sendMessage", res.data);

      setNewMessage("");
      removeAttachment();
    } catch (err) {
      console.error("Erreur d’envoi :", err.response?.data || err);
    }
  };

  // Suppression d’un message
  const handleDeleteMessage = async (msgId) => {
    if (!window.confirm("Voulez-vous vraiment supprimer ce message ?")) return;

    try {
      await API.delete(`/messages/${msgId}`);
      setMessages((prev) => prev.filter((m) => m._id !== msgId));
    } catch (err) {
      console.error("Erreur lors de la suppression :", err);
    }
  };

  if (loading)
    return (
      <div className="p-6 text-center text-gray-400">
        Chargement de la conversation...
      </div>
    );

  const other = conversation?.participants?.find((p) => p._id !== user._id);

  return (
    <div className="w-full overflow-x-hidden flex flex-col h-[calc(100vh-80px)] max-w-4xl mx-auto bg-white dark:bg-[#0f1419] rounded-2xl border border-gray-200 dark:border-[#2f3336] shadow-lg">

      {/* HEADER */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-200 dark:border-[#2f3336] bg-gray-50 dark:bg-[#16181c]">
        <button
          onClick={() => navigate("/messages")}
          className="text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white transition"
        >
          <ArrowLeft size={22} />
        </button>

        <img
          src={other?.profileImg || "/default-avatar.png"}
          className="w-10 h-10 rounded-full object-cover border border-gray-300 dark:border-[#2f3336]"
        />

        <h2 className="font-semibold text-gray-800 dark:text-white text-lg">
          {other?.fullName || other?.username}
        </h2>
      </div>

      {/* MESSAGES */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50 dark:bg-[#0f1419] scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-[#2f3336]">

        {messages.map((msg) => {
          const isMine = msg.sender?._id === user._id;

          return (
            <div key={msg._id} className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
              {!isMine && (
                <img
                  src={msg.sender?.profileImg || "/default-avatar.png"}
                  className="w-8 h-8 rounded-full"
                />
              )}

              <div className="flex items-center gap-2 max-w-[75%]">

                <div
                  className={`px-4 py-2 rounded-2xl text-sm shadow-sm break-words flex flex-col gap-2 ${
                    isMine
                      ? msg.attachment
                        ? "bg-purple-600 text-white rounded-br-none"
                        : "bg-[#1d9bf0] text-white rounded-br-none"
                      : msg.attachment
                      ? "bg-purple-100 dark:bg-purple-900 text-purple-900 dark:text-purple-100 rounded-bl-none"
                      : "bg-[#e5e7eb] dark:bg-[#2f3336] text-gray-800 dark:text-gray-200 rounded-bl-none"
                  }`}
                >
                  {/* Texte + détection de lien YouTube */}
                  {msg.text && (
                    <p className="break-words">
                      {msg.text.split(/(\s+)/).map((part, i) => {
                        const youtubeMatch = part.match(
                          /(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/)?([a-zA-Z0-9_-]{11})/i
                        );

                        if (youtubeMatch) {
                          const videoId =
                            youtubeMatch[5] ||
                            youtubeMatch[0].split("v=")[1]?.split("&")[0];

                          const url = `https://www.youtube.com/watch?v=${videoId}`;

                          return (
                            <a
                              key={i}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={
                                isMine
                                  ? "text-white underline font-medium"
                                  : "text-blue-500 underline font-medium"
                              }
                            >
                              {part}
                            </a>
                          );
                        }

                        return <span key={i}>{part}</span>;
                      })}
                    </p>
                  )}

                  {/* Fichier joint */}
                  {msg.attachment && (
                    <div className="mt-2">
                      {msg.attachment.includes("image") ? (
                        <img src={msg.attachment} className="max-w-full rounded-lg" />
                      ) : msg.attachment.includes("video") ? (
                        <video src={msg.attachment} controls className="max-w-full rounded-lg" />
                      ) : (
                        <a
                          href={msg.attachment}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs underline break-all hover:opacity-80 font-medium"
                          style={isMine ? { color: "white" } : { color: "#9333ea" }}
                        >
                          Fichier joint (télécharger)
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Supprimer mon message */}
                {isMine && (
                  <button
                    onClick={() => handleDeleteMessage(msg._id)}
                    className="text-gray-400 hover:text-red-500 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                )}

                {/* Statut du message */}
                {isMine && (
                  <div className="flex items-center">
                    {msg.status === "read" ? (
                      <CheckCheck size={16} className="text-blue-500" />
                    ) : msg.status === "delivered" ? (
                      <CheckCheck size={16} className="text-gray-400 opacity-80" />
                    ) : (
                      <Check size={16} className="text-gray-400 opacity-70" />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      {/* Aperçu du fichier */}
      {previewUrl && (
        <div className="px-4 py-2 bg-gray-100 dark:bg-[#1a1d21] flex items-center gap-3">
          <div className="flex-1 flex items-center gap-3">
            {selectedFile?.type.startsWith("image/") ? (
              <img src={previewUrl} className="h-16 w-16 object-cover rounded" />
            ) : selectedFile?.type.startsWith("video/") ? (
              <video src={previewUrl} className="h-16 w-16 object-cover rounded" />
            ) : (
              <div className="bg-gray-300 dark:bg-gray-700 h-16 w-16 rounded flex items-center justify-center">
                <Paperclip size={24} />
              </div>
            )}

            <span className="text-sm text-gray-600 dark:text-gray-400 truncate max-w-xs">
              {selectedFile?.name}
            </span>
          </div>

          <button onClick={removeAttachment} className="text-red-500">
            <X size={20} />
          </button>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSendMessage}
        className="p-4 border-t border-gray-200 dark:border-[#2f3336] bg-gray-50 dark:bg-[#16181c] flex items-center gap-3"
      >
        {/* Bouton fichier */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="text-gray-500 hover:text-[#1d9bf0] transition"
        >
          <Paperclip size={22} />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="*/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Écrire un message..."
          className="flex-1 bg-transparent text-gray-800 dark:text-white placeholder-gray-500 px-4 py-2 border border-gray-300 dark:border-[#2f3336] rounded-full focus:ring-2 focus:ring-[#1d9bf0]"
        />

        <button
          type="submit"
          disabled={!newMessage.trim() && !selectedFile}
          className="bg-[#1d9bf0] hover:bg-[#1a8cd8] disabled:opacity-50 transition text-white p-2 rounded-full"
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
}
