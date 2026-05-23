const Complaint = require('../models/Complaint');

const runEscalationCheck = async () => {
    try {
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

        // Escalation Level 1: > 24 hours (To HOD)
        const lvl1Complaints = await Complaint.find({
            createdAt: { $lt: twentyFourHoursAgo, $gte: fortyEightHoursAgo },
            status: { $nin: ['Resolved', 'Closed'] },
            escalationLevel: 0
        });

        for (const c of lvl1Complaints) {
            c.escalationLevel = 1;
            c.status = 'Escalated (HOD)';
            await c.save();
        }

        // Escalation Level 2: > 48 hours (To Principal)
        const lvl2Complaints = await Complaint.find({
            createdAt: { $lt: fortyEightHoursAgo },
            status: { $nin: ['Resolved', 'Closed'] },
            escalationLevel: { $lt: 2 }
        });

        for (const c of lvl2Complaints) {
            c.escalationLevel = 2;
            c.status = 'Escalated (Principal)';
            await c.save();
        }

        if (lvl1Complaints.length > 0 || lvl2Complaints.length > 0) {
            console.log(`[ESCALATION] Auto-escalated ${lvl1Complaints.length} to HOD, ${lvl2Complaints.length} to Principal.`);
        }
    } catch (err) {
        console.error('[ESCALATION ERROR]', err);
    }
};

const initCron = () => {
    setInterval(runEscalationCheck, 1000 * 60 * 60); // Run every hour
    runEscalationCheck(); // Run once immediately
};

module.exports = { initCron };
