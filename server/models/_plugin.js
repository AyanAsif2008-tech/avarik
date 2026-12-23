// Every API response uses a string `id` (and no __v), so the front end never sees raw ObjectIds or Mongo internals.
module.exports = function idPlugin(schema) {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) { ret.id = String(ret._id); delete ret._id; return ret; },
  });
};
