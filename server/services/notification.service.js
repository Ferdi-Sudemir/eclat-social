import User from "../models/user.model.js";

// Compare les métadonnées
const metaEqual = (a = {}, b = {}) => {
  if ((!a || Object.keys(a).length === 0) && (!b || Object.keys(b).length === 0))
    return true;

  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)]));
  for (const key of keys) {
    const av = a[key] ? a[key].toString() : null;
    const bv = b[key] ? b[key].toString() : null;
    if (av !== bv) return false;
  }
  return true;
};

class NotificationService {
  // Créer une nouvelle notification
  static async add(targetUserId, notif, io) {
    try {
      const { type, from, meta = {} } = notif;
      if (!type || !targetUserId) return null;

      // Empêche les notifications à soi-même
      if (from && targetUserId === from.toString()) return null;

      const targetUser = await User.findById(targetUserId);
      if (!targetUser) return null;

      targetUser.notifications = targetUser.notifications || [];

      // Vérifie la duplication exacte
      const alreadyExists = targetUser.notifications.some((n) => {
        const sameType = n.type === type;
        const sameFrom =
          n.from && from
            ? n.from.toString() === from.toString()
            : !n.from && !from;
        const sameMeta = metaEqual(n.meta || {}, meta || {});
        return sameType && sameFrom && sameMeta;
      });

      if (alreadyExists) return null;

      // Nouvelle notification
      const newNotif = {
        type,
        from: from || null,
        meta,
        read: false,
        createdAt: new Date(),
      };

      targetUser.notifications.unshift(newNotif);

      // Limite à 200
      if (targetUser.notifications.length > 200)
        targetUser.notifications = targetUser.notifications.slice(0, 200);

      await targetUser.save();

      const populatedUser = await targetUser.populate({
        path: "notifications.from",
        select: "username fullName profileImg",
      });

      const savedNotif = populatedUser.notifications[0];

      // Émission socket — générique + spécifique
      if (io) {
        const room = targetUser._id.toString();

        // Toujours envoyer l'événement générique
        io.to(room).emit("notification", savedNotif);

        // Ensuite l'événement spécifique selon le type
        switch (type) {
          case "follow":
            io.to(room).emit("followNotification", savedNotif);
            break;

          case "bookmark":
            io.to(room).emit("bookmarkNotification", savedNotif);
            break;

          case "report":
          case "signaler":
            io.to(room).emit("reportNotification", savedNotif);
            break;

          case "message":
            io.to(room).emit("newMessage", savedNotif);
            break;

          default:
            break;
        }
      }

      return savedNotif;
    } catch (err) {
      console.error("NotificationService.add erreur :", err);
      return null;
    }
  }

  // Récupère les notifications
  static async get(targetUserId, { limit = 50, skip = 0 } = {}) {
    const user = await User.findById(targetUserId)
      .select("notifications")
      .populate({
        path: "notifications.from",
        select: "username fullName profileImg",
      });

    if (!user) return [];

    const notifications = (user.notifications || []).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    return notifications.slice(skip, skip + limit);
  }

  // Marquer comme lue
  static async markAsRead(targetUserId, { notifId, markAll = false }) {
    const user = await User.findById(targetUserId);
    if (!user) return null;

    if (markAll) {
      let changed = false;
      user.notifications.forEach((n) => {
        if (!n.read) {
          n.read = true;
          changed = true;
        }
      });
      if (changed) await user.save();
      return { message: "Toutes les notifications marquées comme lues." };
    }

    if (!notifId) return null;
    const notif = user.notifications.id(notifId);
    if (!notif) return null;

    if (!notif.read) {
      notif.read = true;
      await user.save();
    }

    return { message: "Notification marquée comme lue." };
  }

  // Supprimer une notification
  static async delete(targetUserId, notifId) {
    const user = await User.findById(targetUserId);
    if (!user) return null;

    const notif = user.notifications.id(notifId);
    if (!notif) return null;

    notif.deleteOne();
    await user.save();

    return user.notifications;
  }
}

export default NotificationService;