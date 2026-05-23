const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');

// ── GET /api/admin/complaints — All complaints ────────────────
router.get('/complaints', protect, admin, async (req, res) => {
  try {
    const { status, dept, priority } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (dept) filter.assignedDept = dept;
    if (priority) filter.priority = priority;
    const complaints = await Complaint.find(filter)
      .populate('submittedBy', 'name email trustScore')
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PATCH /api/admin/complaints/:id/status — Update status ───
router.patch('/complaints/:id/status', protect, admin, async (req, res) => {
  try {
    const { status } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: 'Not found' });

    complaint.status = status;

    // If resolved, add system message & boost trust score
    if (status === 'Resolved') {
      complaint.messages.push({
        senderName: 'System',
        senderRole: 'admin',
        text: `✅ This complaint has been marked as Resolved by the administration. Please provide your feedback.`,
        createdAt: new Date()
      });

      const user = await User.findById(complaint.submittedBy);
      if (user) {
        user.trustScore = Math.min(100, (user.trustScore || 100) + 5);
        await user.save();
      }
    }

    await complaint.save();
    const updated = await Complaint.findById(req.params.id).populate('submittedBy', 'name email trustScore');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/admin/complaints/:id/fake — Flag as fake ────────
router.put('/complaints/:id/fake', protect, admin, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: 'Not found' });
    if (complaint.isFake) return res.status(400).json({ message: 'Already flagged' });

    complaint.isFake = true;
    complaint.status = 'Closed';
    complaint.messages.push({
      senderName: 'System',
      senderRole: 'admin',
      text: `⛔ This complaint has been reviewed and marked as fraudulent. Trust score adjusted.`,
      createdAt: new Date()
    });
    await complaint.save();

    // Penalize trust score
    const user = await User.findById(complaint.submittedBy);
    if (user) {
      user.trustScore = Math.max(0, (user.trustScore || 100) - 15);
      await user.save();
    }

    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/analytics/overview — Summary stats ────────
router.get('/analytics/overview', protect, admin, async (req, res) => {
  try {
    const [total, pending, resolved, escalated, critical] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: { $in: ['Submitted', 'In Progress', 'Under Review'] } }),
      Complaint.countDocuments({ status: 'Resolved' }),
      Complaint.countDocuments({ status: { $regex: /Escalated/ } }),
      Complaint.countDocuments({ priority: 'Critical' })
    ]);
    res.json({ total, pending, resolved, escalated, critical });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/analytics/departments — Per-dept stats ─────
router.get('/analytics/departments', protect, admin, async (req, res) => {
  try {
    const data = await Complaint.aggregate([
      { $group: {
          _id: '$assignedDept',
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $in: ['$status', ['Submitted', 'In Progress', 'Under Review']] }, 1, 0] } },
          avgRating: { $avg: '$rating' }
      }},
      { $sort: { total: -1 } }
    ]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/analytics/heatmap — Issue hotspots ────────
router.get('/analytics/heatmap', protect, admin, async (req, res) => {
  try {
    const data = await Complaint.aggregate([
      { $group: { _id: '$location', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/analytics/priority — Priority breakdown ───
router.get('/analytics/priority', protect, admin, async (req, res) => {
  try {
    const data = await Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/analytics/trending — Top trending ─────────
router.get('/analytics/trending', protect, admin, async (req, res) => {
  try {
    const data = await Complaint.find({ trendingScore: { $gte: 1 } })
      .sort({ trendingScore: -1 })
      .limit(10)
      .select('title category location trendingScore status priority createdAt');
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/admin/users — All users ─────────────────────────
router.get('/users', protect, admin, async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ trustScore: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
