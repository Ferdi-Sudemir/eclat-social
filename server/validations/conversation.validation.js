import joi from "joi";

export default function conversationValidation(body) {
  const conversationCreate = joi.object({
    participants: joi.array().items(joi.string().hex().length(24)).min(2).required(),
    messages: joi.array().items(joi.string().hex().length(24)),
  });

  const conversationUpdate = joi.object({
    participants: joi.array().items(joi.string().hex().length(24)),
    messages: joi.array().items(joi.string().hex().length(24)),
  });

  return {
    conversationCreate: conversationCreate.validate(body),
    conversationUpdate: conversationUpdate.validate(body),
  };
}
