import crypto from 'crypto';

// No ambiguous characters (0/O, 1/I/L)
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const generateCode = (length = 6) => {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
};

export const generateUniqueCode = (existingCodes, length = 6) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const code = generateCode(length);
    if (!existingCodes.has(code)) return code;
  }
  throw new Error('Could not generate unique code');
};

export default { generateCode, generateUniqueCode };
