import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { getLinkPreview } from "link-preview-js";

import Post from "../models/post.model.js";
import User from "../models/user.model.js";
import Report from "../models/report.model.js";
import NotificationService from "../services/notification.service.js";
import BannedWordsService from "../services/bannedWords.service.js";  
import postValidation from "../validations/post.validation.js";

// Créer une nouvelle publication
const createPost = async (req, res) => {
  try {
    const { body } = req;
    if (!body) return res.status(400).json({ message: "Aucune donnée reçue" });

    body.author = req.user.id;

    const { error } = postValidation(body);
    if (error) return res.status(400).json({ message: error.details[0].message });

    // Banned words kontrolü
    if (BannedWordsService.hasBannedWord(body.text)) {
      return res.status(400).json({ message: "Votre publication contient un mot interdit." });
    }

    const post = new Post(body);

    if (body.img?.startsWith("https://res.cloudinary.com/")) post.img = body.img;
    if (body.video?.startsWith("https://res.cloudinary.com/")) post.video = body.video;
    if (body.embedUrl?.startsWith("http")) post.embedUrl = body.embedUrl;

    if (body.text) {
      const hashtags = body.text.match(/#\w+/g);
      const mentions = body.text.match(/@[A-Za-z0-9._-]+/g);

      if (hashtags) post.hashtags = hashtags.map(t => t.replace("#", ""));

      if (mentions) {
        const usernames = mentions.map(m => m.replace("@", "").toLowerCase());
        const mentionedUsers = await User.find({ username: { $in: usernames } }, "_id username");

        post.mentions = mentionedUsers.map(u => u._id);


        const sender = await User.findById(req.user.id, "username fullName profileImg");

        for (const user of mentionedUsers) {
          if (user._id.toString() !== req.user.id) {
            await NotificationService.add(
              user._id,
              {
                type: "mention",
                from: sender._id,
                meta: { postId: post._id },
              }
            );
          }
        }
      }
    }

    const newPost = await post.save();
    const populated = await newPost.populate("author", "username fullName profileImg");

    await User.findByIdAndUpdate(req.user.id, { $push: { posts: newPost._id } });

    return res.status(201).json(populated);
  } catch (error) {
    console.error("createPost error:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Obtenir toutes les publications
const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("author", "username fullName profileImg")
      .populate({
        path: "comments",
        populate: { path: "user", select: "username fullName profileImg" },
      })
      .populate({
        path: "quotedPost",
        populate: { path: "author", select: "username fullName profileImg" },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json(posts);
  } catch (error) {
    console.error("getAllPosts error:", error);
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Obtenir une publication par ID
const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("author", "username fullName profileImg")
      .populate({
        path: "comments",
        populate: { path: "user", select: "username fullName profileImg" },
      })
      .populate({
        path: "quotedPost",
        populate: { path: "author", select: "username fullName profileImg" },
      });

    if (!post) return res.status(404).json({ message: "Publication introuvable" });
    return res.status(200).json(post);
  } catch (error) {
    console.error("getPostById error:", error);
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Mettre à jour une publication
const updatePost = async (req, res) => {
  try {
    const { body } = req;
    if (!body) return res.status(400).json({ message: "Aucune donnée reçue" });

    // Banned words kontrolü (güncelleme için)
    if (BannedWordsService.hasBannedWord(body.text)) {
      return res.status(400).json({ message: "Votre publication contient un mot interdit." });
    }

    const updateData = { ...body };
    if (body.img?.startsWith("https://res.cloudinary.com/")) updateData.img = body.img;
    if (body.video?.startsWith("https://res.cloudinary.com/")) updateData.video = body.video;
    if (body.embedUrl?.startsWith("http")) updateData.embedUrl = body.embedUrl;

    const updatedPost = await Post.findByIdAndUpdate(req.params.id, updateData, { new: true })
      .populate("author", "username fullName profileImg");

    if (!updatedPost) return res.status(404).json({ message: "Publication introuvable" });

    return res.status(200).json(updatedPost);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Supprimer une publication
const deletePost = async (req, res) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ message: "Publication introuvable" });

    return res.status(200).json({ message: "Publication supprimée avec succès" });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Aimer ou retirer un like
const toggleLikePost = async (req, res) => {
  try {
    const userId = req.user.id;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Publication introuvable" });

    const liked = post.likes.includes(userId);
    liked ? post.likes.pull(userId) : post.likes.push(userId);
    await post.save();

    const populated = await post.populate("author", "username fullName profileImg");

    if (!liked && populated.author._id.toString() !== userId) {
      await NotificationService.add(populated.author._id, {
        type: "like",
        from: userId,
        meta: { postId: post._id }
      });
    }

    return res.status(200).json({
      message: liked ? "Like retiré" : "Publication aimée",
      likes: post.likes.length,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Ajouter ou retirer des favoris
const toggleBookmark = async (req, res) => {
  try {
    const userId = req.user.id;
    const postId = req.params.id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

    const bookmarked = user.bookmarks.includes(postId);
    bookmarked ? user.bookmarks.pull(postId) : user.bookmarks.push(postId);

    await user.save();
    return res.status(200).json({
      message: bookmarked ? "Retiré des favoris" : "Ajouté aux favoris",
      bookmarks: user.bookmarks,
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Partager une publication
const sharePost = async (req, res) => {
  try {
    const userId = req.user.id;
    const post = await Post.findById(req.params.id).populate("author", "username fullName profileImg");
    if (!post) return res.status(404).json({ message: "Publication introuvable" });

    const sharedPost = await new Post({
      author: userId,
      text: post.text,
      img: post.img,
      video: post.video,
      embedUrl: post.embedUrl,
      visibility: "public",
    }).save();

    const populatedShared = await sharedPost.populate("author", "username fullName profileImg");

    return res.status(201).json({ message: "Publication partagée", sharedPost: populatedShared });
  } catch (error) {
    console.error("sharePost error:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Incrémenter le nombre de vues
const incrementViewCount = async (req, res) => {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { viewCount: 1 } },
      { new: true }
    );
    if (!post) return res.status(404).json({ message: "Publication introuvable" });
    return res.status(200).json({ viewCount: post.viewCount });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Retweeter ou annuler un retweet simple
const toggleRetweet = async (req, res) => {
  try {
    const userId = req.user.id;
    const post = await Post.findById(req.params.id).populate("author", "username fullName profileImg");
    if (!post) return res.status(404).json({ message: "Publication introuvable" });

    const retweeted = post.simpleRetweeters.includes(userId);

    if (retweeted) {
      post.simpleRetweeters.pull(userId);
    } else {
      post.simpleRetweeters.push(userId);

      if (post.author._id.toString() !== userId) {
        await NotificationService.add(
          post.author._id,
          {
            type: "retweet",
            from: userId,
            meta: { postId: post._id },
          }
        );
      }
    }

    await post.save();

    const populated = await Post.findById(post._id).populate("author", "username fullName profileImg");

    return res.status(200).json({
      message: retweeted ? "Retweet retiré" : "Publication retweetée",
      simpleRetweeters: populated.simpleRetweeters,
      simpleRetweetersCount: populated.simpleRetweeters.length,
      post: populated,
    });
  } catch (error) {
    console.error("toggleRetweet error:", error);
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Créer un retweet avec citation
const createQuoteRetweet = async (req, res) => {
  try {
    const { text, img, video } = req.body;
    const userId = req.user.id;

    const parentPost = await Post.findById(req.params.id).populate("author", "username fullName profileImg");
    if (!parentPost) return res.status(404).json({ message: "Publication introuvable" });

    // Banned words kontrolü (alıntı retweet için)
    if (BannedWordsService.hasBannedWord(text)) {
      return res.status(400).json({ message: "Votre publication contient un mot interdit." });
    }

    const quote = new Post({
      author: userId,
      text,
      img,
      video,
      quotedPost: parentPost._id,
      visibility: "public",
    });

    await quote.save();

    const populatedQuote = await Post.findById(quote._id)
      .populate("author", "username fullName profileImg")
      .populate({
        path: "quotedPost",
        populate: { path: "author", select: "username fullName profileImg" },
      });

    if (parentPost.author._id.toString() !== userId) {
      await NotificationService.add(
        parentPost.author._id,
        {
          type: "quote_retweet",
          from: userId,
          meta: { postId: parentPost._id, quoteId: quote._id },
        }
      );
    }

    return res.status(201).json({
      message: "Citation publiée avec succès",
      quoteRetweet: populatedQuote,
    });
  } catch (error) {
    console.error("createQuoteRetweet error:", error);
    res.status(500).json({ message: "Erreur lors du quote-retweet", error: error.message });
  }
};

// Signaler une publication
const reportPost = async (req, res) => {
  try {
    const { reason } = req.body;
    const userId = req.user.id;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Publication introuvable." });

    const existing = await Report.findOne({
      reporter: userId,
      targetId: post._id,
      targetType: "post",
    });
    if (existing) return res.status(400).json({ message: "Déjà signalé." });

    const report = await Report.create({
      reporter: userId,
      targetId: post._id,
      targetType: "post",
      reason,
    });

    post.reports.push(report._id);
    await post.save();

    if (post.author && post.author.toString() !== userId) {
      await NotificationService.add(
        post.author,
        {
          type: "report",
          from: userId,
          meta: { postId: post._id, reportId: report._id, reason },
        }
      );
    }

    return res.status(200).json({ message: "Publication signalée avec succès.", report });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Obtenir les publications des comptes suivis
const getFollowingPosts = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate("following");

    if (!user) return res.status(404).json({ message: "Utilisateur non trouvé" });

    const followedIds = user.following.map(u => u._id);
    const posts = await Post.find({ author: { $in: followedIds } })
      .populate("author", "username fullName profileImg")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (err) {
    console.error("Erreur getFollowingPosts :", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};

// 🛑 Supprimer une publication en tant qu'admin
const adminDeletePost = async (req, res) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.postId);

    if (!post) return res.status(404).json({ message: "Publication introuvable" });

    return res.status(200).json({ message: "Publication supprimée par l’administrateur." });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};


export { 
  createPost, getAllPosts, getPostById, updatePost, deletePost,
  toggleLikePost, toggleBookmark, sharePost, incrementViewCount,
  toggleRetweet, createQuoteRetweet, reportPost, getFollowingPosts, adminDeletePost
};