const bcrypt = require('bcrypt');
const { customAlphabet } = require('nanoid');
const User = require('../models/user.model');

const SALT_ROUNDS = 10;
const codeGen = customAlphabet('0123456789', 6);

/**
 * POST /auth/register
 * DTO: { email, password }
 */
async function register(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  // 1. Verificar que el email no exista
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  // 2. Encriptar contrasena
  const hashed = await bcrypt.hash(password, SALT_ROUNDS);

  // 3. Generar codigo de verificacion (en produccion se enviaria por email)
  const verificationCode = codeGen();

  const user = await User.create({
    email: email.toLowerCase(),
    password: hashed,
    isVerified: false, // 4. siempre false al registrarse
    verificationCode
  });

  return res.status(201).json({
    id: user._id,
    email: user.email,
    isVerified: user.isVerified,
    // Lo regreso aqui solo para poder probar el endpoint /auth/verify
    // En produccion NO se devuelve, se enviaria por correo.
    verificationCode
  });
}

/**
 * POST /auth/login
 * DTO: { email, password }
 */
async function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  // Mismo mensaje para usuario inexistente o contrasena mala (evita enumeracion)
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // 1. Verificar que la contrasena coincida
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // 2. Verificar que ya este verificado
  if (!user.isVerified) {
    return res.status(403).json({ message: 'User is not verified' });
  }

  // 3. Retorna que el usuario es valido (sin generar nada)
  return res.json({ valid: true, email: user.email });
}

/**
 * POST /auth/verify
 * DTO: { email, code }
 */
async function verify(req, res) {
  const { email, code } = req.body;

  if (!email || !code) {
    return res.status(400).json({ message: 'email and code are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  if (user.isVerified) {
    return res.status(409).json({ message: 'User is already verified' });
  }

  if (user.verificationCode !== code) {
    return res.status(400).json({ message: 'Invalid verification code' });
  }

  user.isVerified = true;
  user.verificationCode = undefined; // ya no se necesita
  await user.save();

  return res.json({ verified: true, email: user.email });
}

module.exports = { register, login, verify };
