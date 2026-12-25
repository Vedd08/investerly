// The database login can be part of MONGO_URI, or be given separately in
// MONGO_USER and MONGO_PASSWORD. Separate values need no URL encoding, so any
// character works in the password.
const mongoArgs = (env = process.env) => {
  const uri = (env.MONGO_URI || '').trim();
  const user = (env.MONGO_USER || '').trim();
  const pass = (env.MONGO_PASSWORD || '').trim();
  const options = { serverSelectionTimeoutMS: 8000 };
  return [uri, user && pass ? { ...options, user, pass } : options];
};

module.exports = { mongoArgs };
