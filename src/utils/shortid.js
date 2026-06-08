const { customAlphabet } = require('nanoid');
const Url = require('../models/url.model');

// Alfabeto sin caracteres confusos (0/O, 1/l/I)
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const LENGTH = 8;

const nano = customAlphabet(ALPHABET, LENGTH);

/**
 * Genera un short id unico verificando explicitamente contra la DB.
 *
 * nanoid(8) con este alfabeto tiene probabilidad de colision casi nula,
 * pero igual lo verificamos antes de devolverlo. La unicidad final
 * la garantiza el indice "unique" del schema, que en la creacion atrapamos
 * via error 11000 por si hubo race condition.
 */
async function generateUniqueShortId(maxAttempts = 5) {
  for (let i = 0; i < maxAttempts; i++) {
    const id = nano();
    const exists = await Url.exists({ shortUrl: id });
    if (!exists) return id;
  }
  throw new Error('Could not generate a unique short id after several attempts');
}

module.exports = { generateUniqueShortId };
