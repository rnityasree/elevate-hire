const Job = require("../models/Job");
const { openJobs } = require("../utils/jobStatus");
const { norm, getStudentSkills } = require("../utils/skillMatch");

/**
 * @desc    Get recommended jobs for the logged-in student based on resume skills
 * @route   GET /api/jobs
 * @access  Private (Student)
 */
const getRecommendedJobs = async (req, res) => {
    try {
        // Same matching as the Copilot: resume + profile + verified skills,
        // with "NodeJS" = "Node.js" and "HTML5" = "HTML"
        const { allSet: userSkills } = await getStudentSkills(req.user.id);

        const jobs = await Job.find(openJobs());

        const recommendations = jobs.map(job => {

            const matchedSkills = job.skills.filter(skill =>
                userSkills.has(norm(skill))
            );

            const missingSkills = job.skills.filter(skill =>
                !userSkills.has(norm(skill))
            );
            
            const matchPercentage =
                job.skills.length === 0
                    ? 0
                    : Math.round(
                          (matchedSkills.length / job.skills.length) * 100
                      );

            return {
                _id: job._id,
                title: job.title,
                company: job.company,
                location: job.location,
                employmentType: job.employmentType,
                salary: job.salary,
                experienceLevel: job.experienceLevel,
                applyLink: job.applyLink,
                description: job.description,
                source: job.source,
                requiredSkills: job.skills,
                matchedSkills,
                missingSkills,
                matchPercentage
            };
        });

        recommendations.sort(
            (a, b) => b.matchPercentage - a.matchPercentage
        );

        res.json(recommendations);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

module.exports = {
    getRecommendedJobs
};
