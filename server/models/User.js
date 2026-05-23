const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  trustScore: { type: Number, default: 100 },
  complaintCount: { type: Number, default: 0 },
  department: { type: String } // For Admins
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
