import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidEmail, isValidPassword, isValidUsername } from '../utils/validation.ts';

test('username validation trims input and enforces the length limit', () => {
  assert.equal(isValidUsername('  bookstore-user  '), true);
  assert.equal(isValidUsername('a'.repeat(50)), true);
  assert.equal(isValidUsername('a'.repeat(51)), false);
  assert.equal(isValidUsername('   '), false);
  assert.equal(isValidUsername(123), false);
});

test('email validation trims input and applies the configured length limit', () => {
  assert.equal(isValidEmail(' reader@example.com '), true);
  assert.equal(isValidEmail('reader@example.com', 10), false);
  assert.equal(isValidEmail('a@b.co', 10), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail(null), false);
});

test('password validation enforces minimum characters and maximum UTF-8 bytes', () => {
  assert.equal(isValidPassword('12345'), false);
  assert.equal(isValidPassword('123456'), true);
  assert.equal(isValidPassword('a'.repeat(72)), true);
  assert.equal(isValidPassword('a'.repeat(73)), false);
  assert.equal(isValidPassword('é'.repeat(36)), true);
  assert.equal(isValidPassword('é'.repeat(37)), false);
  assert.equal(isValidPassword(undefined), false);
});
