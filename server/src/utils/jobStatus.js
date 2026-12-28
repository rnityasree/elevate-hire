// One place that decides whether students can see and apply to a job.

// A deadline is stored as midnight UTC; the job stays open until that day ends in India (18:30 UTC)
const DAY_END_MS = 18.5 * 60 * 60 * 1000;

// Mongo filter: not draft, not closed, deadline not passed
const openJobs = () => ({
    isActive: { $ne: false },
    status: { $nin: ["Draft", "Closed"] },
    $or: [
        { applicationDeadline: null },
        { applicationDeadline: { $gte: new Date(Date.now() - DAY_END_MS) } },
    ],
});

const isExpired = (job) =>
    Boolean(job.applicationDeadline) && new Date(job.applicationDeadline).getTime() + DAY_END_MS < Date.now();

const isJobOpen = (job) => job.isActive !== false && !["Draft", "Closed"].includes(job.status) && !isExpired(job);

module.exports = { openJobs, isJobOpen, isExpired };
