import Conversation from "../models/conversation.model.js";
import conversationValidation from "../validations/conversation.validation.js";
import Message from "../models/message.model.js";

// Créer une nouvelle conversation
const createConversation = async (req, res) => {
  try {
    const { body } = req;
    if (!body) return res.status(400).json({ message: "Aucune donnée reçue" });

    const { error } = conversationValidation(body).conversationCreate;
    if (error) return res.status(401).json({ message: error.details[0].message });

    if (body.participants && Array.isArray(body.participants) && body.participants.length > 0) {
      const existing = await Conversation.findOne({
        participants: { $all: body.participants, $size: body.participants.length },
      })
        .populate("participants", "username fullName profileImg")
        .populate({
          path: "messages",
          options: { sort: { createdAt: -1 }, limit: 1 },
          populate: { path: "sender receiver", select: "username fullName profileImg" },
        });

      if (existing) return res.status(200).json(existing);
    }

    const conversation = new Conversation(body);
    const newConversation = await conversation.save();

    const populated = await Conversation.findById(newConversation._id)
      .populate("participants", "username fullName profileImg")
      .populate({
        path: "messages",
        populate: { path: "sender receiver", select: "username fullName profileImg" },
      });

    return res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Obtenir toutes les conversations de l’utilisateur
const getAllConversations = async (req, res) => {
  try {
    const userId = req.user.id;

    const conversations = await Conversation.find({
      participants: userId,
      deletedFor: { $ne: userId },
    })
      .populate("participants", "username fullName profileImg")
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Obtenir les conversations d’un utilisateur spécifique
const getUserConversations = async (req, res) => {
  try {
    const userId = req.params.userId;
    if (!userId) return res.status(400).json({ message: "Identifiant utilisateur manquant" });

    const conversations = await Conversation.find({ participants: userId })
      .populate("participants", "username fullName profileImg")
      .populate({
        path: "messages",
        options: { sort: { createdAt: -1 }, limit: 1 },
        populate: { path: "sender receiver", select: "username fullName profileImg" },
      })
      .sort({ lastMessageAt: -1, updatedAt: -1 });

    const withUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          receiver: userId,
          read: false,
        });
        return { ...conv.toObject(), unreadCount };
      })
    );

    return res.status(200).json(withUnread);
  } catch (error) {
    console.error("Erreur getUserConversations:", error);
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Obtenir une conversation par ID
const getConversationById = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate("participants", "username fullName profileImg")
      .populate({
        path: "messages",
        populate: { path: "sender receiver", select: "username fullName profileImg" },
      });

    if (!conversation)
      return res.status(404).json({ message: "Conversation introuvable" });

    return res.status(200).json(conversation);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Mettre à jour une conversation
const updateConversation = async (req, res) => {
  try {
    const { body } = req;
    if (!body) return res.status(400).json({ message: "Aucune donnée reçue" });

    const { error } = conversationValidation(body).conversationUpdate;
    if (error) return res.status(401).json({ message: error.details[0].message });

    const updatedConversation = await Conversation.findByIdAndUpdate(req.params.id, body, { new: true });
    if (!updatedConversation)
      return res.status(404).json({ message: "Conversation introuvable" });

    return res.status(200).json(updatedConversation);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Supprimer une conversation
const deleteConversation = async (req, res) => {
  try {
    const userId = req.user.id;
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (conversation.deletedFor.includes(userId)) {
      return res.status(400).json({ message: "Already deleted for this user" });
    }

    conversation.deletedFor.push(userId);
    await conversation.save();

    if (conversation.deletedFor.length === conversation.participants.length) {
      await conversation.deleteOne();
    }

    res.json({ message: "Conversation deleted for this user" });
  } catch (err) {
    console.error("Erreur deleteConversation:", err);
    res.status(500).json({ message: err.message });
  }
};

// Export des fonctions du contrôleur de conversations
export {
  createConversation,
  getAllConversations,
  getUserConversations,
  getConversationById,
  updateConversation,
  deleteConversation
};
