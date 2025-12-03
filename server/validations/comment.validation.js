import joi from "joi";

export default function commentValidation(body) {
  const commentCreate = joi
    .object({
      text: joi.string().allow("", null).max(280).messages({
        "string.max": "Le texte ne peut pas dépasser 280 caractères.",
      }),
      post: joi.string().hex().length(24).required().messages({
        "string.hex": "ID du post invalide.",
      }),
      replyTo: joi.string().hex().length(24).allow(null, "").optional(),
      quotedComment: joi.string().hex().length(24).allow(null, "").optional(),
      mentions: joi.array().items(joi.string().hex().length(24)).optional(),
      attachment: joi.string().uri().allow("", null).optional(),
    })
    .custom((value, helpers) => {
      if (!value.text && !value.attachment) {
        return helpers.error(
          "any.invalid",
          "Le commentaire doit contenir du texte ou une pièce jointe."
        );
      }
      return value;
    });

  const commentUpdate = joi.object({
    text: joi.string().max(280).optional().messages({
      "string.max": "Le texte ne peut pas dépasser 280 caractères.",
    }),
    mentions: joi.array().items(joi.string().hex().length(24)).optional(),
    attachment: joi.string().uri().allow(null, "").optional(),
    likes: joi.array().items(joi.string().hex().length(24)).optional(),
    simpleRetweeters: joi.array().items(joi.string().hex().length(24)).optional(),
    bookmarks: joi.array().items(joi.string().hex().length(24)).optional(),
    reports: joi.array().items(joi.string().hex().length(24)).optional(),
  });

  const reportSchema = joi.object({
    reason: joi.string().required().min(10).max(500).messages({
      "string.empty": "La raison du signalement est requise.",
      "string.min": "La raison doit faire au moins 10 caractères.",
      "string.max": "La raison ne peut pas dépasser 500 caractères.",
    }),
  });

  return {
    commentCreate: commentCreate.validate(body),
    commentUpdate: commentUpdate.validate(body),
    report: reportSchema.validate(body),
  };
}