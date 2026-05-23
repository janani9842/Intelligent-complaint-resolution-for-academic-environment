const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  senderName: { type: String, default: 'Anonymous' },
  senderRole: { type: String, default: 'student' },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const complaintSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  department: { type: String },
  location: { type: String, required: true },
  status: {
    type: String,
    enum: ['Submitted', 'In Progress', 'Under Review', 'Resolved', 'Escalated (HOD)', 'Escalated (Principal)', 'Closed'],
    default: 'Submitted'
  },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedDept: { type: String },
  autoReply: { type: String },
  proofUrl: { type: String },
  imagePath: { type: String },
  rating: { type: Number, min: 1, max: 5 },
  feedback: { type: String },
  isFake: { type: Boolean, default: false },
  isAnonymous: { type: Boolean, default: false },
  slaDeadline: { type: Date },
  escalationLevel: { type: Number, default: 0 },
  trendingScore: { type: Number, default: 1 },
  isDuplicate: { type: Boolean, default: false },
  messages: [messageSchema]
}, { timestamps: true });

module.exports = mongoose.model('Complaint', complaintSchema);
