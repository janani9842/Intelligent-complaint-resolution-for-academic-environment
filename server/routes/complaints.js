const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s/g, '_'))
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// ── AI Priority Scoring ──────────────────────────────────────
const scorePriority = (description, trustScore, similarCount) => {
  const text = description.toLowerCase();
  let score = 0;
  if (/urgent|dangerous|emergency|fire|flood|injury|broken|hazard|severe/.test(text)) score += 40;
  if (/not working|failed|damage|problem|issue/.test(text)) score += 20;
  score += Math.min(similarCount * 10, 30);
  score += Math.max(0, (100 - trustScore) / 10);
  if (score >= 70) return 'Critical';
  if (score >= 45) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
};

// ── Auto Department Routing ──────────────────────────────────
const classifyDepartment = (text, category) => {
  const t = (text + ' ' + category).toLowerCase();
  if (/hostel|food|mess|warden|room|canteen|dining/.test(t)) return 'Hostel Warden';
  if (/lab|computer|equipment|chemical|server|printer|projector/.test(t)) return 'Lab Assistant';
  if (/bus|transport|driver|route|vehicle|pick.?up/.test(t)) return 'Transport Office';
  if (/faculty|lecture|class|exam|syllabus|marks|grade|teacher|professor/.test(t)) return 'Academics';
  if (/library|book|journal|wifi|internet|network/.test(t)) return 'IT & Library';
  if (/fee|scholarship|finance|payment|account/.test(t)) return 'Finance Office';
  return 'General Admin';
};

// ── Auto Reply Generator ──────────────────────────────────────
const generateAutoReply = (dept, title, priority) => {
  const eta = { 'Critical': '6 hours', 'High': '24 hours', 'Medium': '2 days', 'Low': '5 days' };
  const replies = {
    'Hostel Warden': `Your complaint regarding "${title}" has been forwarded to the Hostel Warden. Expected resolution: ${eta[priority]}.`,
    'Lab Assistant': `Your lab-related complaint "${title}" has been sent to the Lab Assistant team. Expected resolution: ${eta[priority]}.`,
    'Transport Office': `Your transport complaint "${title}" has been routed to the Transport Office. Expected resolution: ${eta[priority]}.`,
    'Academics': `Your academic complaint "${title}" has been escalated to the Faculty Coordinator. Expected resolution: ${eta[priority]}.`,
    'IT & Library': `Your IT/Library complaint "${title}" has been forwarded to the respective team. Expected resolution: ${eta[priority]}.`,
    'Finance Office': `Your finance-related complaint "${title}" has been sent to the Accounts Office. Expected resolution: ${eta[priority]}.`,
    'General Admin': `Your complaint "${title}" has been registered and forwarded to General Administration. Expected resolution: ${eta[priority]}.`
  };
  return replies[dept] || replies['General Admin'];
};

// ── POST /api/complaints — Create complaint ───────────────────
router.post('/', protect, upload.single('image'), async (req, res) => {
  try {
    const { title, description, category, location, isAnonymous } = req.body;
    const user = await User.findById(req.user._id);

    // 1. Duplicate / Trending check
    const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
    const similar = await Complaint.find({
      location,
      category,
      status: { $nin: ['Resolved', 'Closed'] }
    });
    const recentDuplicate = similar.find(c => c.createdAt >= twelveHoursAgo);

    if (recentDuplicate) {
      // Increase trending score of existing complaint
      recentDuplicate.trendingScore = (recentDuplicate.trendingScore || 1) + 1;
      await recentDuplicate.save();
      return res.status(409).json({
        message: 'A similar complaint was recently filed in this location.',
        existingId: recentDuplicate._id,
        trendingScore: recentDuplicate.trendingScore
      });
    }

    // 2. AI routing & priority
    const assignedDept = classifyDepartment(description, category);
    const priority = scorePriority(description, user.trustScore || 100, similar.length);
    const autoReply = generateAutoReply(assignedDept, title, priority);

    // 3. SLA deadline based on priority
    const slaHours = { 'Critical': 6, 'High': 24, 'Medium': 48, 'Low': 120 };
    const slaDeadline = new Date(Date.now() + (slaHours[priority] || 24) * 60 * 60 * 1000);

    const complaint = await Complaint.create({
      title,
      description,
      category,
      location,
      submittedBy: req.user._id,
      assignedDept,
      priority,
      autoReply,
      slaDeadline,
      isAnonymous: isAnonymous === 'true' || isAnonymous === true,
      imagePath: req.file ? `/uploads/${req.file.filename}` : undefined,
      trendingScore: 1
    });

    // 4. Increase user complaint count & trust score for genuine submission
    user.complaintCount = (user.complaintCount || 0) + 1;
    user.trustScore = Math.min(100, (user.trustScore || 100) + 2);
    await user.save();

    res.status(201).json({ complaint, autoReply });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/complaints/my — User's own complaints ────────────
router.get('/my', protect, async (req, res) => {
  try {
    const complaints = await Complaint.find({ submittedBy: req.user._id }).sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/complaints/trending — Trending issues ───────────
router.get('/trending', protect, async (req, res) => {
  try {
    const trending = await Complaint.aggregate([
      { $group: { _id: { category: '$category', location: '$location' }, count: { $sum: 1 }, avgScore: { $avg: '$trendingScore' }, latestTitle: { $last: '$title' } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);
    res.json(trending);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/complaints/:id — Single complaint ────────────────
router.get('/:id', protect, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id).populate('submittedBy', 'name email');
    if (!complaint) return res.status(404).json({ message: 'Not found' });
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/complaints/:id/message — Add chat message ──────
router.post('/:id/message', protect, async (req, res) => {
  try {
    const { text } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: 'Not found' });

    // Only complaint owner or admin can message
    const isOwner = complaint.submittedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) return res.status(403).json({ message: 'Unauthorized' });

    const message = {
      sender: req.user._id,
      senderName: isAdmin ? 'Admin' : (complaint.isAnonymous ? 'Student (Anonymous)' : req.user.name),
      senderRole: req.user.role,
      text,
      createdAt: new Date()
    };

    complaint.messages.push(message);
    await complaint.save();
    res.json(complaint.messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/complaints/:id/feedback — Rate resolved complaint ─
router.put('/:id/feedback', protect, async (req, res) => {
  try {
    const { rating, feedback } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: 'Not found' });
    if (complaint.submittedBy.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Unauthorized' });
    if (complaint.status !== 'Resolved')
      return res.status(400).json({ message: 'Only resolved complaints can be rated' });

    complaint.rating = rating;
    complaint.feedback = feedback;
    await complaint.save();

    // Increase user trust score for positive feedback
    if (rating >= 4) {
      const user = await User.findById(req.user._id);
      user.trustScore = Math.min(100, (user.trustScore || 100) + 3);
      await user.save();
    }

    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
