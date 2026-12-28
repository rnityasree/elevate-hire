const nodemailer = require("nodemailer");

// Gmail (SMTP). Used when BREVO_API_KEY is not set, for example on your own computer.
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
});

if (process.env.BREVO_API_KEY) {
    console.log("✅ Email: sending through the Brevo API");
} else {
    if (process.env.RENDER) {
        console.log("⚠️ Email: free Render services block Gmail SMTP. Add BREVO_API_KEY to send emails.");
    }
    transporter.verify((error) => {
        if (error) {
            console.log("❌ Mail Error:", error.message);
        } else {
            console.log("✅ Mail Server Ready");
        }
    });
}

module.exports = transporter;
