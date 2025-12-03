import joi from "joi";

// Fonction de validation pour les données utilisateur
export default function userValidation(body) {

  // Schéma pour la création d'un utilisateur
  const userCreate = joi.object({
    email: joi.string().email().required(),
    password: joi.string().min(6).required(),
    username: joi.string()
      .pattern(/^[a-zA-Z0-9.]+$/)
      .min(3)
      .max(30)
      .required()
      .messages({
        "string.pattern.base": `"username" ne peut contenir que des lettres, chiffres et des points (.)`
      }),
    fullName: joi.string().required(),
    role: joi.string().valid("user", "admin").default("user"),
    isBanned: joi.boolean(),
    isSuspended: joi.boolean(),
    profileImg: joi.string(),
    coverImg: joi.string(),
    bio: joi.string().max(500),
    link: joi.string().uri().allow(""),
  });

  // Schéma pour la mise à jour d'un utilisateur
  const userUpdate = joi.object({
    email: joi.string().email(),
    password: joi.string().min(6),
    username: joi.string()
      .pattern(/^[a-zA-Z0-9.]+$/)
      .min(3)
      .max(30)
      .messages({
        "string.pattern.base": `"username" ne peut contenir que des lettres, chiffres et des points (.)`
      }),
    fullName: joi.string(),
    role: joi.string().valid("user", "admin"),
    isBanned: joi.boolean(),
    isSuspended: joi.boolean(),
    suspendUntil: joi.date(),
    profileImg: joi.string(),
    coverImg: joi.string(),
    bio: joi.string().max(500),
    link: joi.string().uri().allow(""),
  });

  // Schéma pour la connexion d'un utilisateur
  const userLogin = joi.object({
    email: joi.string().email().required(),
    password: joi.string().required(),
  });

  // Retourne les résultats de validation pour chaque cas
  return {
    userCreate: userCreate.validate(body),
    userUpdate: userUpdate.validate(body),
    userLogin: userLogin.validate(body),
  };
}
