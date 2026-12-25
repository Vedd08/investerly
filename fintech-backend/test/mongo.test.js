const test = require('node:test');
const assert = require('node:assert');
const { mongoArgs } = require('../config/mongo');

test('login inside MONGO_URI is used as it is', () => {
  assert.deepStrictEqual(mongoArgs({ MONGO_URI: 'mongodb://a:b@host/db' }), ['mongodb://a:b@host/db']);
});

test('separate login is passed unencoded and trimmed', () => {
  assert.deepStrictEqual(
    mongoArgs({ MONGO_URI: 'mongodb://host/db', MONGO_USER: 'app', MONGO_PASSWORD: ' p@:/ss\n' }),
    ['mongodb://host/db', { user: 'app', pass: 'p@:/ss' }]
  );
});
