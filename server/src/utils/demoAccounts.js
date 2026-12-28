// Demo accounts (npm run demo) all use addresses like demo.name@example.com.
// example.com is reserved for examples, so it can never belong to a real person.
const isDemoEmail = (email) => /^demo\.[\w.-]+@example\.com$/i.test(String(email || ""));

module.exports = { isDemoEmail };
