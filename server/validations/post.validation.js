import Joi from "joi";

// Validation pour les posts
export default function postValidation(body) {
  const schema = Joi.object({
    text: Joi.string().allow(null, "").max(1000),
    img: Joi.string().uri().allow(null, ""),
    video: Joi.string().allow(null, "").optional(),
    embedUrl: Joi.string().uri().allow(null, ""),
    visibility: Joi.string().valid("public", "followers", "private").default("public"),
    viewCount: Joi.number().default(0),

    author: Joi.string().hex().length(24).required(),

    comments: Joi.array().items(Joi.string().hex().length(24)),
    reports: Joi.array().items(Joi.string().hex().length(24)),
    likes: Joi.array().items(Joi.string().hex().length(24)),
    hashtags: Joi.array().items(Joi.string()),
    mentions: Joi.array().items(Joi.string().hex().length(24)),

    simpleRetweeters: Joi.array().items(Joi.string().hex().length(24)),

    quotedPost: Joi.string().hex().length(24).allow(null),
  }).custom((value, helpers) => {
    if (!value.text && !value.img && !value.video && !value.embedUrl) {
      return helpers.message("Au moins un contenu (texte, image, vidéo ou lien) est requis.");
    }
    return value;
  });

  return schema.validate(body);
}