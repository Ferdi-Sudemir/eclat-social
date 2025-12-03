import Report from "../models/report.model.js";
import Post from "../models/post.model.js";  
import Comment from "../models/comment.model.js";  
import reportValidation from "../validations/report.validation.js";
import NotificationService from "../services/notification.service.js";
import mongoose from "mongoose";  

// Création d’un rapport
const createReport = async (req, res) => {
  try {
    const { body } = req;
    if (!body) return res.status(400).json({ message: "Aucune donnée reçue" });

    const { error } = reportValidation(body).reportCreate;
    if (error) return res.status(401).json({ message: error.details[0].message });

    const existingReport = await Report.findOne({
      reporter: body.reporter,
      targetId: body.targetId,
      targetType: body.targetType,
    });
    if (existingReport) {
      return res.status(400).json({ message: "Vous avez déjà signalé ce contenu." });
    }

    const newReport = await Report.create(body);

    if (body.targetType === "post") {
      const post = await Post.findByIdAndUpdate(body.targetId, { $push: { reports: newReport._id } });

      // Envoi d'une notification à l'auteur du post
      if (post?.author && post.author.toString() !== body.reporter.toString()) {
        await NotificationService.add(
          post.author,
          {
            type: "report",
            from: body.reporter,
            meta: { postId: post._id, reportId: newReport._id, reason: body.reason },
          },
          req.app.get("io")
        );
      }
    } else if (body.targetType === "comment") {
      await Comment.findByIdAndUpdate(body.targetId, { $push: { reports: newReport._id } });
    }

    return res.status(201).json({ message: "Contenu signalé avec succès.", report: newReport });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Liste de tous les rapports (admin) – Güncellenmiş: Formatted ve populate
const getAllReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("reporter", "username")
      .sort({ createdAt: -1 });

    const formatted = await Promise.all(
      reports.map(async (r) => {
        let targetContent = null;
        let targetUser = null;
        let postParentId = null; // EKLENDİ

        if (r.targetType === "post") {
          const post = await mongoose.model("Post")
            .findById(r.targetId)
            .populate("author", "username");

          targetContent = post?.text || "Post supprimé";
          targetUser = post?.author || null;

          // Post zaten kendisi postParentId olur
          postParentId = post?._id?.toString() || null;

        } else if (r.targetType === "comment") {
          const comment = await mongoose.model("Comment")
            .findById(r.targetId)
            .populate("user", "username");

          targetContent = comment?.text || "Commentaire supprimé";
          targetUser = comment?.user || null;

          // En önemli ekleme → yorumun bağlı olduğu post
          postParentId = comment?.post ? comment.post.toString() : null;
        }

        return {
          _id: r._id,
          reportedBy: r.reporter,
          targetUser,
          targetType: r.targetType,
          targetContent,
          reason: r.reason,
          createdAt: r.createdAt,
          status: r.status === "resolved" ? "résolu" : "en attente",
          targetId: r.targetId,
          postParentId, // EKLENDİ
        };
      })
    );

    res.json(formatted);
  } catch (err) {
    console.error("ERREUR /admin/reports:", err);
    res.status(500).json({
      message: "Erreur récupération signalements",
      error: err.message,
      stack: err.stack,
    });
  }
};


// Détails d’un rapport
const getReportById = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate("reporter", "username fullName profileImg");
    if (!report) return res.status(404).json({ message: "Rapport introuvable" });
    return res.status(200).json(report);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Mise à jour d’un rapport – Yeni: Resolve için özel (PUT /resolve)
const resolveReport = async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Signalement introuvable" });

    report.status = "resolved";
    await report.save();

    res.json({
      message: "Signalement résolu avec succès",
      report: { ...report.toObject(), status: "résolu" },
    });
  } catch (error) {
    res.status(500).json({ message: "Erreur résolution signalement", error });
  }
};

// Mise à jour d’un rapport (genel updateReport – mevcut)
const updateReport = async (req, res) => {
  try {
    const { body } = req;
    const { error } = reportValidation(body).reportUpdate;
    if (error) return res.status(401).json({ message: error.details[0].message });

    const updatedReport = await Report.findByIdAndUpdate(req.params.id, body, { new: true });
    if (!updatedReport) return res.status(404).json({ message: "Rapport introuvable" });

    return res.status(200).json({ message: "Rapport mis à jour.", updatedReport });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Suppression d’un rapport
const deleteReport = async (req, res) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) return res.status(404).json({ message: "Rapport introuvable" });

    return res.status(200).json({ message: "Rapport supprimé avec succès" });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error });
  }
};

// Export des contrôleurs de gestion des rapports
export { createReport, getAllReports, getReportById, updateReport, deleteReport, resolveReport };