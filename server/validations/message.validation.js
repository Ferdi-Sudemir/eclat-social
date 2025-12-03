import joi from "joi";

export default function messageValidation(body) {
  const messageCreate = joi.object({
    text: joi.string().allow("").optional(),
    attachment: joi.string().allow(null, ""),
    read: joi.boolean(),
    sender: joi.string().hex().length(24).required(),
    receiver: joi.string().hex().length(24).required(),
    conversation: joi.string().hex().length(24).allow(null),
  });

  const messageUpdate = joi.object({
    text: joi.string(),
    attachment: joi.string().allow(null, ""),
    read: joi.boolean(),
  });

  return {
    messageCreate: messageCreate.validate(body),
    messageUpdate: messageUpdate.validate(body),
  };
}
