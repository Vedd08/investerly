const test = require('node:test');
const assert = require('node:assert');
const { mongoArgs } = require('../config/mongo');

test('login inside MONGO_URI is used as it is', () => {
  const [uri, options] = mongoArgs({ MONGO_URI: 'mongodb://a:b@host/db' });
  assert.strictEqual(uri, 'mongodb://a:b@host/db');
  assert.ok(!('user' in options) && !('pass' in options));
});

test('separate login is passed unencoded and trimmed', () => {
  const [uri, options] = mongoArgs({ MONGO_URI: 'mongodb://host/db', MONGO_USER: 'app', MONGO_PASSWORD: ' p@:/ss\n' });
  assert.strictEqual(uri, 'mongodb://host/db');
  assert.strictEqual(options.user, 'app');
  assert.strictEqual(options.pass, 'p@:/ss');
});
