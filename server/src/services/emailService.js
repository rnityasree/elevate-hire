const axios = require("axios");
const transporter = require("../config/mailConfig");
const { isDemoEmail } = require("../utils/demoAccounts");

// Brevo sends over normal HTTPS, which works on Render's free plan (Gmail SMTP is blocked there)
const sendWithBrevo = async ({ from, to, subject, html, text }) => {
    const sender = process.env.EMAIL_FROM || process.env.EMAIL_USER;
    if (!sender) throw new Error("Set EMAIL_FROM to the sender address you verified in Brevo");

    try {
        const { data } = await axios.post(
            process.env.BREVO_API_URL || "https://api.brevo.com/v3/smtp/email",
            {
                sender: { name: from, email: sender },
                to: [{ email: to }],
                subject,
                // Brevo accepts one body type per request
                ...(html ? { htmlContent: html } : { textContent: text }),
            },
            { headers: { "api-key": process.env.BREVO_API_KEY, accept: "application/json" }, timeout: 15000 }
        );
        return { messageId: data.messageId };
    } catch (error) {
        const reason = error.response?.data?.message;
        const err = new Error(reason ? `Brevo: ${reason}` : error.message);
        err.status = error.response?.status;
        throw err;
    }
};

const sendEmail = async ({
    to,
    subject,
    html,
    text = "",
    from = "ElevateHire"
}) => {
    // Demo accounts use made-up addresses, so there is nobody to deliver to
    if (isDemoEmail(to)) {
        console.log(`Email not sent (demo account): ${subject}`);
        return { messageId: "demo" };
    }

    try {

        const info = process.env.BREVO_API_KEY
            ? await sendWithBrevo({ from, to, subject, html, text })
            : await transporter.sendMail({
                from: `"${from}" <${process.env.EMAIL_USER}>`,
                to,
                subject,
                html,
                text
            });

        console.log("✅ Email Sent:", info.messageId);

        return info;

    } catch (error) {

        console.error("❌ Email Error:", error.message);

        throw error;
    }
};

module.exports = {
    sendEmail
};
