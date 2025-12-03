import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import API from "../api/API";

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user, logout } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // Connexion socket
  useEffect(() => {
    if (!user?._id) return;

    const socketURL = import.meta.env.VITE_SOCKET_URL || "http://localhost:3000";

    const newSocket = io(socketURL, {
      query: { userId: user._id },
      transports: ["websocket"],
      withCredentials: true,
    });

    // Debug
    newSocket.onAny((event, data) => {
      console.log("[Socket Event]", event, data);
    });

    // Événements de connexion socket
    newSocket.on("connect", () => {
      console.log("Socket connecté:", newSocket.id);
    });

    newSocket.on("disconnect", (reason) => {
      console.warn("Socket déconnecté:", reason);
    });

    newSocket.on("connect_error", (err) => {
      console.error("Erreur socket:", err.message);
    });

 
    // Notification normale
    newSocket.on("notification", (notif) => {
      setNotifications((prev) => [{ ...notif, read: false }, ...prev]);
    });

    // Notification message
    newSocket.on("newMessage", (msg) => {
      const notif = {
        _id: msg._id,
        type: "message",
        from: msg.sender,
        meta: {
          messageId: msg._id,
          conversationId: msg.conversation?._id,
        },
        createdAt: msg.createdAt || new Date(),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev]);
    });

    // Suivi
    newSocket.on("followNotification", (notif) => {
      setNotifications((prev) => [{ ...notif, read: false }, ...prev]);
    });

    // Marque-page
    newSocket.on("bookmarkNotification", (notif) => {
      setNotifications((prev) => [{ ...notif, read: false }, ...prev]);
    });

    // Bannissement (admin)
    // Ajoute à la fois au popup et à la liste de notifications
    newSocket.on("banned", (data) => {
      // Ajouter à la notification
      setNotifications((prev) => [
        {
          _id: Date.now().toString(),
          type: "banned",
          message: data?.message || "Votre compte a été banni.",
          from: { username: "Administration" },
          createdAt: new Date(),
          read: false,
        },
        ...prev,
      ]);

      alert(data?.message || "Votre compte a été banni.");
      logout();
      window.location.href = "/login";
    });

    // Suspension (admin)
    // Popup + enregistrement notification + déconnexion
    newSocket.on("suspended", (data) => {
      // Ajouter à la notification
      setNotifications((prev) => [
        {
          _id: Date.now().toString(),
          type: "suspended",
          message: data?.message || "Votre compte a été suspendu.",
          suspendUntil: data?.suspendUntil,
          from: { username: "Administration" },
          createdAt: new Date(),
          read: false,
        },
        ...prev,
      ]);

      const msg =
        (data?.message || "Votre compte a été suspendu.") +
        (data?.suspendUntil
          ? "\nJusqu'au : " + new Date(data.suspendUntil).toLocaleString()
          : "");

      alert(msg);
     
      window.location.href = "/profile";
    });

    // Enregistrer le socket et charger les notifications
    setSocket(newSocket);
    fetchNotifications();

    return () => {
      newSocket.removeAllListeners();
      newSocket.disconnect();
      setSocket(null);
    };
  }, [user?._id]);

  // Charger les anciennes notifications
  const fetchNotifications = async () => {
    try {
      const { data } = await API.get("/users/notify");
      setNotifications(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Erreur lors du chargement des notifications:", err);
    }
  };

  const clearNotifications = () => setNotifications([]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        setNotifications,
        clearNotifications,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);