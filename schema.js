const joi=require("joi");


module.exports.listingSchema= joi.object({
       listing:joi.object({
              Title: joi.string().required(),
              Description: joi.string().required(),
              Price: joi.number().required().min(0),
              Location: joi.string().required(),
              Country: joi.string().required(),
              Image: joi.string().allow("", null),
              Categories: joi.alternatives().try(
                            joi.array().items(joi.string()),
                            joi.string())
       }).required() 
});


module.exports.reviewSchema=joi.object({
       review: joi.object({
              Rating: joi.number().required().min(1).max(5),
              Comment: joi.string().required()
       }).required()
})