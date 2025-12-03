import Comment from "../models/comment.model.js";
import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import NotificationService from "../services/notification.service.js";
import BannedWordsService from "../services/bannedWords.service.js";
import Report from "../models/report.model.js";
import commentValidation from "../validations/comment.validation.js";

// Fonction pour extraire les mentions
const extractMentions = async (text) => {
  const regex = /@([a-zA-Z0-9._]+)/g;
  const usernames = [];
  let match;
  while ((match = regex.exec(text)) !== null) usernames.push(match[1]);
  const mentionedUsers = await User.find({ username: { $in: usernames } }).select("_id");
  return mentionedUsers.map((u) => u._id);
};

// Créer un nouveau commentaire
const createComment = async (req, res) => {
  try {
    const { error } = commentValidation(req.body).commentCreate;
    if (error) return res.status(400).json({ message: error.details[0].message });

    if (req.body.text && BannedWordsService.hasBannedWord(req.body.text)) {
      return res.status(400).json({ message: "Votre publication contient un mot interdit." });
    }

    const mentions = req.body.text ? await extractMentions(req.body.text) : [];

    const newComment = await Comment.create({
      ...req.body,
      user: req.user.id,
      mentions,
    });

    await User.findByIdAndUpdate(req.user.id, { $push: { comments: newComment._id } });
    await Post.findByIdAndUpdate(req.body.post, { $push: { comments: newComment._id } });

    const populated = await Comment.findById(newComment._id)
      .populate("user", "username fullName profileImg")
      .populate("likes simpleRetweeters bookmarks", "username");

    const post = await Post.findById(req.body.post);
    if (post && post.author && post.author.toString() !== req.user.id) {
      await NotificationService.add(
        post.author,
        {
          type: "comment",
          from: req.user.id,
          meta: { postId: post._id, commentId: newComment._id },
        }
      );
    }

    for (const mentionedUserId of mentions) {
      if (mentionedUserId.toString() !== req.user.id) {
        await NotificationService.add(
          mentionedUserId,
          {
            type: "mention",
            from: req.user.id,
            meta: { commentId: newComment._id, postId: req.body.post },
          }
        );
      }
    }

    res.status(201).json(populated);
  } catch (err) {
    console.error("Erreur createComment:", err);
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Obtenir tous les commentaires d’un post
const getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;

    const comments = await Comment.find({ post: postId })
      .populate("user", "username fullName profileImg")
      .populate({
        path: "post",
        select: "text img video embedUrl author createdAt",
        populate: {
          path: "author",
          select: "fullName username profileImg"
        }
      })
      .populate({
        path: "replies",
        populate: { path: "user", select: "username fullName profileImg" },
      })
      .populate({
        path: "quotedComment",
        populate: { path: "user", select: "username fullName profileImg" },
      })
      .sort({ createdAt: -1 });

    res.status(200).json(comments);
  } catch (err) {
    console.error("Erreur getCommentsByPost:", err);
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};


// Aimer / Ne plus aimer un commentaire
const toggleLike = async (req, res) => {
  try {
    const userId = req.user.id;
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: "Commentaire introuvable." });

    const liked = comment.likes.includes(userId);
    liked ? comment.likes.pull(userId) : comment.likes.push(userId);
    await comment.save();

    if (!liked && comment.user.toString() !== userId) {
      await NotificationService.add(
        comment.user,
        {
          type: "like",
          from: userId,
          meta: { commentId },
        }
      );
    }

    res.status(200).json(comment);
  } catch (err) {
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Reposter / Annuler repost
const toggleRepost = async (req, res) => {
  try {
    const userId = req.user.id;
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId).populate("user", "username fullName profileImg");
    if (!comment) return res.status(404).json({ message: "Commentaire introuvable." });

    const hasReposted = comment.simpleRetweeters.includes(userId);

    if (hasReposted) {
      comment.simpleRetweeters.pull(userId);
      comment.shares = Math.max(0, comment.shares - 1);
    } else {
      comment.simpleRetweeters.push(userId);
      comment.shares += 1;

      if (comment.user._id.toString() !== userId) {
        await NotificationService.add(
          comment.user._id,
          {
            type: "retweet",
            from: userId,
            meta: { commentId },
          }
        );
      }
    }

    await comment.save();

    const populated = await Comment.findById(comment._id).populate("user", "username fullName profileImg");

    res.status(200).json({
      comment: populated,
      reposts: populated.simpleRetweeters,
      shares: populated.shares,
      message: hasReposted ? "Repost supprimé" : "Repost ajouté",
    });
  } catch (err) {
    console.error("Erreur toggleRepost:", err);
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Créer une réponse avec citation (quote)
const quoteReplyComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { text, attachment } = req.body;

    if (text && BannedWordsService.hasBannedWord(text)) {
      return res.status(400).json({ message: "Votre publication contient un mot interdit." });
    }

    const parent = await Comment.findById(commentId);
    if (!parent) return res.status(404).json({ message: "Commentaire introuvable." });

    const mentions = text ? await extractMentions(text) : [];

    const quote = await Comment.create({
      text: text || "",
      attachment: attachment || null,
      user: req.user.id,
      post: parent.post,
      quotedComment: parent._id,
      mentions,
    });

    await User.findByIdAndUpdate(req.user.id, { $push: { comments: quote._id } });
    await Post.findByIdAndUpdate(parent.post, { $push: { comments: quote._id } });

    const populated = await Comment.findById(quote._id)
      .populate("user", "username fullName profileImg")
      .populate({
        path: "quotedComment",
        populate: { path: "user", select: "username fullName profileImg" },
      });

    if (parent.user.toString() !== req.user.id) {
      await NotificationService.add(
        parent.user,
        {
          type: "quote_comment",
          from: req.user.id,
          meta: { parentCommentId: parent._id, quoteCommentId: quote._id },
        }
      );
    }

    for (const mentionedUserId of mentions) {
      if (mentionedUserId.toString() !== req.user.id) {
        await NotificationService.add(
          mentionedUserId,
          {
            type: "mention",
            from: req.user.id,
            meta: { commentId: quote._id, postId: parent.post },
          }
        );
      }
    }

    res.status(201).json({
      comment: populated,
      post: parent.post,
      message: "Commentaire cité créé avec succès",
    });
  } catch (err) {
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Répondre à un commentaire
const replyToComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const parent = await Comment.findById(commentId);
    if (!parent) return res.status(404).json({ message: "Commentaire introuvable." });

    if (req.body.text && BannedWordsService.hasBannedWord(req.body.text)) {
      return res.status(400).json({ message: "Votre publication contient un mot interdit." });
    }

    const mentions = req.body.text ? await extractMentions(req.body.text) : [];
    const reply = await Comment.create({
      text: req.body.text,
      user: req.user.id,
      post: parent.post,
      replyTo: parent._id,
      mentions,
    });

    parent.replies.push(reply._id);
    await parent.save();

    await User.findByIdAndUpdate(req.user.id, { $push: { comments: reply._id } });
    await Post.findByIdAndUpdate(parent.post, { $push: { comments: reply._id } });

    const populated = await reply.populate("user", "username fullName profileImg");

    if (parent.user.toString() !== req.user.id) {
      await NotificationService.add(
        parent.user,
        {
          type: "reply",
          from: req.user.id,
          meta: { parentCommentId: parent._id, replyCommentId: reply._id },
        }
      );
    }

    for (const mentionedUserId of mentions) {
      if (mentionedUserId.toString() !== req.user.id) {
        await NotificationService.add(
          mentionedUserId,
          {
            type: "mention",
            from: req.user.id,
            meta: { commentId: reply._id, postId: parent.post },
          }
        );
      }
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Ajouter / retirer un signet
const toggleBookmark = async (req, res) => {
  try {
    const userId = req.user.id;
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: "Commentaire introuvable." });

    const bookmarked = comment.bookmarks.includes(userId);
    bookmarked ? comment.bookmarks.pull(userId) : comment.bookmarks.push(userId);
    await comment.save();

    const user = await User.findById(userId);
    bookmarked ? user.bookmarks.pull(comment._id) : user.bookmarks.push(comment._id);
    await user.save();

    res.status(200).json(comment);
  } catch (err) {
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Signaler un commentaire
const reportComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { reason } = req.body;

    const comment = await Comment.findById(commentId).populate("reports");
    if (!comment) return res.status(404).json({ message: "Commentaire introuvable." });

    const alreadyReported = comment.reports.some(
      (r) => r?.reporter && r.reporter.toString() === req.user.id
    );
    if (alreadyReported) return res.status(400).json({ message: "Déjà signalé !" });

    const report = await Report.create({
      reporter: req.user.id,
      targetType: "comment",
      targetId: commentId,
      reason: reason || "Aucune raison spécifiée",
    });

    comment.reports.push(report._id);
    await comment.save();

    res.status(201).json({ message: "Signalement reçu !" });
  } catch (err) {
    console.error("ERREUR DE SIGNAL:", err);
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Modifier un commentaire
const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const comment = await Comment.findOne({ _id: commentId, user: req.user.id });
    if (!comment) return res.status(404).json({ message: "Non autorisé ou introuvable." });

    if (req.body.text && BannedWordsService.hasBannedWord(req.body.text)) {
      return res.status(400).json({ message: "Votre publication contient un mot interdit." });
    }

    const mentions = req.body.text ? await extractMentions(req.body.text) : [];
    comment.text = req.body.text ?? comment.text;
    comment.mentions = mentions;
    comment.attachment = req.body.attachment ?? comment.attachment;
    await comment.save();

    const populated = await comment.populate("user", "username fullName profileImg");
    res.status(200).json(populated);
  } catch (err) {
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Supprimer un commentaire
const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    const comment = await Comment.findOne({ _id: commentId, user: req.user.id });
    if (!comment) return res.status(404).json({ message: "Non autorisé ou introuvable." });

    if (comment.replyTo)
      await Comment.findByIdAndUpdate(comment.replyTo, { $pull: { replies: comment._id } });

    await User.findByIdAndUpdate(req.user.id, { $pull: { comments: comment._id } });
    await Post.findByIdAndUpdate(comment.post, { $pull: { comments: comment._id } });
    await comment.deleteOne();

    res.status(200).json({ message: "Commentaire supprimé." });
  } catch (err) {
    res.status(500).json({ message: "Erreur du serveur", error: err.message });
  }
};

// Suppression d'un commentaire en tant qu'administrateur
const adminDeleteComment = async (req, res) => {
  try {
    const commentId = req.params.id; // l'id provient du paramètre :id de la route

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: "Commentaire introuvable." });
    }

    // Si ce commentaire est une réponse → le retirer du tableau replies du commentaire parent
    if (comment.replyTo) {
      await Comment.findByIdAndUpdate(comment.replyTo, {
        $pull: { replies: comment._id }
      });
    }

    // Retirer la référence du commentaire des tableaux des utilisateurs concernés
    await User.updateMany(
      { comments: comment._id },
      { $pull: { comments: comment._id } }
    );

    // Retirer la référence du commentaire des tableaux des publications concernées
    await Post.updateMany(
      { comments: comment._id },
      { $pull: { comments: comment._id } }
    );

    // Supprimer définitivement le commentaire
    await comment.deleteOne();

    return res.status(200).json({
      message: "Commentaire supprimé par l’administrateur.",
      deletedCommentId: comment._id
    });

  } catch (error) {
    console.error("Erreur adminDeleteComment:", error);
    return res.status(500).json({
      message: "Erreur du serveur",
      error: error.message
    });
  }
};

// Partager un commentaire comme un post
const shareComment = async (req, res) => {
  try {
    const userId = req.user.id;

    const comment = await Comment.findById(req.params.commentId).populate("user", "username fullName profileImg");
    if (!comment) return res.status(404).json({ message: "Commentaire introuvable." });

    const sharedPost = await new Post({
      author: userId,
      text: comment.text,
      img: comment.attachment || "",
      video: "",
      embedUrl: "",
      visibility: "public",
    }).save();

    const populatedShared = await sharedPost.populate("author", "username fullName profileImg");

    res.status(201).json({
      message: "Commentaire partagé avec succès.",
      sharedPost: populatedShared,
    });
  } catch (error) {
    console.error("Erreur shareComment:", error);
    res.status(500).json({ message: "Erreur du serveur", error: error.message });
  }
};

export {
  createComment,
  getCommentsByPost,
  toggleLike,
  toggleRepost,
  quoteReplyComment,
  replyToComment,
  toggleBookmark,
  reportComment,
  updateComment,
  deleteComment,
  shareComment,
  adminDeleteComment,
};