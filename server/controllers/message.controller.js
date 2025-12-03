import Message from "../models/message.model.js";
import Conversation from "../models/conversation.model.js";
import messageValidation from "../validations/message.validation.js";
import NotificationService from "../services/notification.service.js";
import mongoose from "mongoose";



const createMessage = async (req, res) => {
  try {
    // Vérification du corps de la requête
    const { body } = req;
    if (!body) return res.status(400).json({ message: "Aucune donnée reçue" });

    const { error } = messageValidation(body).messageCreate;
    if (error) return res.status(400).json({ message: error.details[0].message });

    const senderId = body.sender || req.user?._id;
    if (!mongoose.Types.ObjectId.isValid(senderId))
      return res.status(400).json({ message: "ID d'expéditeur invalide" });

    // Fichier uploadé → URL Cloudinary
    let attachmentUrl = null;
    if (req.file) {
      attachmentUrl = req.file.path.replace("http://", "https://");
    }

    // Création du message
    const message = new Message({
      conversation: body.conversation,
      sender: senderId,
      receiver: body.receiver,
      text: body.text || "",
      attachment: attachmentUrl,
      status: "sent",
      read: false,
    });

    const newMessage = await message.save();

    // Mise à jour de la conversation
    if (body.conversation && mongoose.Types.ObjectId.isValid(body.conversation)) {
      await Conversation.findByIdAndUpdate(
        body.conversation,
        {
          $push: { messages: newMessage._id },
          lastMessage: body.text || (req.file ? "Pièce jointe" : ""),
          lastMessageAt: new Date(),
        },
        { new: true }
      );
    }

    // Récupération du message complet
    const populated = await Message.findById(newMessage._id)
      .populate("sender", "username fullName profileImg")
      .populate("receiver", "username fullName profileImg")
      .populate("conversation", "_id participants");

    res.status(201).json(populated);

    // Traitement Socket.IO (inchangé)
    const io = req.app.get("io");

    setImmediate(async () => {
      try {
        if (!io) return;

        const receiverId = populated.receiver._id.toString();
        const senderIdStr = populated.sender._id.toString();
        const conversationId = populated.conversation?._id?.toString();

        // Notification instantanée du destinataire
        io.to(receiverId).emit("newMessage", populated);

        // Émettre dans la room de la conversation
        if (conversationId) {
          io.to(`conversation:${conversationId}`).emit("conversationMessage", populated);
        }

        // Détection de connexion du destinataire
        const socketRecepteur = [...io.sockets.sockets.values()].find(
          (s) => s.handshake.query.userId === receiverId
        );

        const nouveauStatut = socketRecepteur ? "delivered" : "sent";

        await Message.findByIdAndUpdate(populated._id, { status: nouveauStatut });

        // Retour du statut à l'envoyeur
        io.to(senderIdStr).emit("messageStatusUpdate", {
          messageId: populated._id,
          status: nouveauStatut,
        });

        // Notification push si destinataire offline
        if (!socketRecepteur) {
          try {
            await NotificationService.add(
              receiverId,
              {
                type: "message",
                from: senderIdStr,
                meta: { conversationId: conversationId || null, messageId: populated._id },
              },
              io
            );
          } catch (notifErr) {
            console.warn("Échec NotificationService :", notifErr?.message || notifErr);
          }
        }
      } catch (socketErr) {
        console.error("Erreur socket message :", socketErr);
      }
    });
  } catch (error) {
    console.error("Erreur createMessage :", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};




const getAllMessages = async (req, res) => {
  try {
    const messages = await Message.find()
      .populate("sender", "username fullName profileImg")
      .populate("receiver", "username fullName profileImg")
      .populate("conversation", "_id participants")
      .sort({ createdAt: -1 });

    return res.status(200).json(messages);
  } catch (error) {
    console.error("Erreur getAllMessages:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

const getMessageById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "ID invalide" });

    const message = await Message.findById(req.params.id)
      .populate("sender", "username fullName profileImg")
      .populate("receiver", "username fullName profileImg")
      .populate("conversation", "_id participants");

    if (!message) return res.status(404).json({ message: "Message introuvable" });

    return res.status(200).json(message);
  } catch (error) {
    console.error("Erreur getMessageById:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

const getMessagesByConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    if (!conversationId) return res.status(400).json({ message: "conversationId manquant" });
    if (!mongoose.Types.ObjectId.isValid(conversationId)) return res.status(400).json({ message: "ID invalide" });

    const messages = await Message.find({ conversation: conversationId })
      .populate("sender", "username fullName profileImg")
      .populate("receiver", "username fullName profileImg")
      .sort({ createdAt: 1 });

    return res.status(200).json(messages);
  } catch (error) {
    console.error("Erreur getMessagesByConversation:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

const updateMessage = async (req, res) => {
  try {
    const { body } = req;
    if (!body) return res.status(400).json({ message: "Aucune donnée reçue" });

    const { error } = messageValidation(body).messageUpdate;
    if (error) return res.status(400).json({ message: error.details[0].message });

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "ID invalide" });

    const updatedMessage = await Message.findByIdAndUpdate(
      req.params.id,
      {
        text: body.text,
        attachment: body.attachment,
        read: body.read,
        status: body.status,
      },
      { new: true }
    )
      .populate("sender", "username fullName profileImg")
      .populate("receiver", "username fullName profileImg");

    if (!updatedMessage) return res.status(404).json({ message: "Message introuvable" });

    // Emit via socket pour notifier le receiver
    const io = req.app.get("io");
    if (io && updatedMessage.receiver) {
      io.to(updatedMessage.receiver.toString()).emit("messageUpdated", updatedMessage);
    }

    return res.status(200).json(updatedMessage);
  } catch (error) {
    console.error("Erreur updateMessage:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

const deleteMessage = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "ID invalide" });

    const message = await Message.findByIdAndDelete(req.params.id);
    if (!message) return res.status(404).json({ message: "Message introuvable" });

    if (message.conversation) {
      await Conversation.findByIdAndUpdate(message.conversation, {
        $pull: { messages: message._id },
      });
      // Emit conversation update
      const io = req.app.get("io");
      if (io) io.to(`conversation:${message.conversation.toString()}`).emit("conversationMessageDeleted", { messageId: message._id });
    }

    return res.status(200).json({ message: "Message supprimé avec succès" });
  } catch (error) {
    console.error("Erreur deleteMessage:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?._id;

    if (!conversationId) return res.status(400).json({ message: "conversationId manquant" });
    if (!mongoose.Types.ObjectId.isValid(conversationId)) return res.status(400).json({ message: "ID invalide" });

    const io = req.app.get("io");

    const unreadMessages = await Message.find({
      conversation: conversationId,
      receiver: userId,
      read: false,
    });

    if (!unreadMessages.length) return res.status(200).json({ message: "Aucun message à marquer" });

    await Message.updateMany(
      { _id: { $in: unreadMessages.map((m) => m._id) } },
      { $set: { read: true, status: "read" } }
    );

    // Notifier les expéditeurs via socket
    for (const msg of unreadMessages) {
      if (io && msg.sender) {
        io.to(msg.sender.toString()).emit("messageStatusUpdate", {
          messageId: msg._id,
          status: "read",
        });
      }
    }

    // Emit conversation-level ack
    if (io) io.to(`conversation:${conversationId}`).emit("conversationReadAck", { conversationId, readerId: userId, count: unreadMessages.length });

    res.status(200).json({ message: "Messages marqués comme lus" });
  } catch (error) {
    console.error("Erreur markAsRead:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

export {
  createMessage,
  getAllMessages,
  getMessageById,
  getMessagesByConversation,
  updateMessage,
  deleteMessage,
  markAsRead
};
