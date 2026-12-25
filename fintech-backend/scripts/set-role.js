// Grants or revokes a role on an existing account:
//   npm run set-role -- someone@example.com admin
//   npm run set-role -- someone@example.com user
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { mongoArgs } = require('../config/mongo');

const [email, role] = process.argv.slice(2);
const roles = User.schema.path('role').enumValues;

const run = async () => {
  if (!email || !roles.includes(role)) {
    throw new Error(`Usage: npm run set-role -- <email> <${roles.join('|')}>`);
  }
  await mongoose.connect(...mongoArgs());
  const user = await User.findOne({ email });
  if (!user) throw new Error(`No account found for ${email}. Register it on the website first.`);
  user.role = role;
  await user.save();
  console.log(`${email} now has the role "${role}"`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
