import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";

// SERVEUR SOCKET COMPLET — FRONT (Messages.jsx / ChatRoom.jsx) 
export default function socket(io) {
  io.on("connection", async (socket) => {
    const userId = socket.handshake.query.userId;

    if (!userId) {
      console.warn("Socket connecté mais userId non fourni.");
      return;
    }

    console.log(`Socket connecté -> user: ${userId} | socket: ${socket.id}`);

    // L'utilisateur rejoint sa propre salle
    socket.join(userId);

    // Livrer automatiquement les messages "sent" lors de la connexion
    try {
      const pending = await Message.find({
        receiver: userId,
        status: "sent",
      })
        .populate("sender", "username fullName profileImg")
        .populate("conversation");

      if (pending.length) {
        for (const msg of pending) {
          socket.emit("newMessage", msg);

          io.to(msg.sender._id.toString()).emit("messageStatusUpdate", {
            messageId: msg._id,
            status: "delivered",
          });
        }

        await Message.updateMany(
          { receiver: userId, status: "sent" },
          { $set: { status: "delivered" } }
        );

        console.log(`${pending.length} messages livrés.`);
      }
    } catch (err) {
      console.error("Erreur de livraison en attente:", err);
    }

    // Rejoindre la salle de conversation quand ChatRoom s'ouvre
    socket.on("joinConversation", ({ conversationId }) => {
      if (!conversationId) return;

      socket.join(`conversation:${conversationId}`);
      console.log(`User ${userId} -> joined conversation ${conversationId}`);
    });

    socket.on("leaveConversation", ({ conversationId }) => {
      if (!conversationId) return;
      socket.leave(`conversation:${conversationId}`);
    });

    // Écrit / arrête d'écrire
    socket.on("typing", ({ conversationId }) => {
      socket
        .to(`conversation:${conversationId}`)
        .emit("typing", { conversationId, userId });
    });

    socket.on("stopTyping", ({ conversationId }) => {
      socket
        .to(`conversation:${conversationId}`)
        .emit("stopTyping", { conversationId, userId });
    });

    // Messages lus -> réinitialiser unreadCount
    socket.on("conversationRead", async ({ conversationId, readerId }) => {
      try {
        const unread = await Message.find({
          conversation: conversationId,
          receiver: readerId,
          read: false,
        });

        if (!unread.length) return;

        await Message.updateMany(
          { _id: { $in: unread.map((m) => m._id) } },
          { read: true, status: "read" }
        );

        // Informer les expéditeurs
        for (const msg of unread) {
          io.to(msg.sender.toString()).emit("messageStatusUpdate", {
            messageId: msg._id,
            status: "read",
          });
        }

        // ChatRoom: information de lecture
        io.to(`conversation:${conversationId}`).emit("conversationReadAck", {
          conversationId,
          readerId,
        });

        console.log(`${unread.length} messages lus.`);
      } catch (err) {
        console.error("Erreur conversationRead:", err);
      }
    });

    // Suppression de message → informer l'autre partie
    socket.on("deleteMessage", ({ messageId, conversationId }) => {
      io.to(`conversation:${conversationId}`).emit("messageDeleted", {
        messageId,
      });
    });

    // Déconnexion
    socket.on("disconnect", () => {
      console.log(`User déconnecté: ${userId}`);
    });
  });
}