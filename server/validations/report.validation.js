import joi from "joi";

export default function reportValidation(body){
  const reportCreate = joi.object({
    reason: joi.string().required(),
    status: joi.string().valid('pending', 'reviewed', 'dismissed').default('pending'),
    targetType: joi.string().valid('post', 'comment').required(),
    reporter: joi.string().hex().length(24).required(),
    targetId: joi.string().hex().length(24).required()
  });

  const reportUpdate = joi.object({
    reason: joi.string(),
    status: joi.string().valid('pending', 'reviewed', 'dismissed'),
    targetType: joi.string().valid('post', 'comment'),
    reporter: joi.string().hex().length(24),
    targetId: joi.string().hex().length(24)
  });

  return {
    reportCreate: reportCreate.validate(body),
    reportUpdate: reportUpdate.validate(body),
  };
}
