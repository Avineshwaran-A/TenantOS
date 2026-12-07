'use strict';
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true, collection: 'users', strict: 'throw', versionKey: false }
);
// Unique per tenant: the index lives inside each tenant's own database.
userSchema.index({ email: 1 }, { unique: true });

userSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

/**
 * Returns the User model bound to a tenant connection.
 * There is deliberately no default/global User model, so user queries cannot
 * accidentally run against the master DB.
 */
function getUserModel(conn) {
  if (!conn || typeof conn.model !== 'function') throw new Error('A tenant connection is required');
  return conn.models.User || conn.model('User', userSchema);
}

module.exports = { getUserModel };
