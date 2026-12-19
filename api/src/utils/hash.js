import bcrypt from 'bcryptjs';

const ROUNDS = Number(process.env.BCRYPT_ROUNDS || 10);

export function hashPassword(plain) {
  return bcrypt.hash(String(plain), ROUNDS);
}

export function comparePassword(plain, hash) {
  return bcrypt.compare(String(plain), String(hash || ''));
}

export default { hashPassword, comparePassword };