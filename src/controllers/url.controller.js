const mongoose = require('mongoose');
const User = require('../models/user.model');
const Url = require('../models/url.model');
const { generateUniqueShortId } = require('../utils/shortid');

/**
 * POST /urls
 * DTO: { email, originalUrl }
 */
async function create(req, res) {
  const { email, originalUrl } = req.body;

  if (!email || !originalUrl) {
    return res.status(400).json({ message: 'email and originalUrl are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  if (!user.isVerified) {
    return res.status(403).json({ message: 'User is not verified' });
  }

  // 1. Generar hash unico (verifica colision contra la DB)
  let shortUrl;
  try {
    shortUrl = await generateUniqueShortId();
  } catch (e) {
    return res.status(500).json({ message: 'Could not generate short id' });
  }

  // 2. Guardar; el indice "unique" del schema atrapa la race condition
  let url;
  try {
    url = await Url.create({
      originalUrl,
      shortUrl,
      owner: user._id,
      isActive: true
    });
  } catch (err) {
    if (err.code === 11000) {
      // Hash collision real (extremadamente raro)
      return res.status(409).json({ message: 'Hash collision, please retry' });
    }
    throw err;
  }

  const host = `${req.protocol}://${req.get('host')}`;
  return res.status(201).json({
    id: url._id,
    originalUrl: url.originalUrl,
    shortUrl: `${host}/url/${url.shortUrl}`,
    isActive: url.isActive
  });
}

/**
 * GET /url/:shortUrl
 * Redirecciona al URL original si esta activa.
 */
async function redirect(req, res) {
  const { shortUrl } = req.params;

  if (!shortUrl) {
    return res.status(400).json({ message: 'shortUrl is required' });
  }

  // Consulta exacta sobre campo con indice unico:
  // por definicion devuelve a lo mas 1 documento, no hay colision posible.
  const url = await Url.findOne({ shortUrl });
  if (!url) {
    return res.status(404).json({ message: 'Short URL not found' });
  }

  if (!url.isActive) {
    return res.status(410).json({ message: 'Short URL is inactive' });
  }

  return res.redirect(302, url.originalUrl);
}

/**
 * PATCH /urls/:id/deactivate
 */
async function deactivate(req, res) {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid URL id' });
  }

  const url = await Url.findByIdAndUpdate(
    id,
    { isActive: false },
    { new: true }
  );
  if (!url) {
    return res.status(404).json({ message: 'URL not found' });
  }

  return res.json({ id: url._id, shortUrl: url.shortUrl, isActive: url.isActive });
}

/**
 * PATCH /urls/:id/activate
 */
async function activate(req, res) {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid URL id' });
  }

  const url = await Url.findByIdAndUpdate(
    id,
    { isActive: true },
    { new: true }
  );
  if (!url) {
    return res.status(404).json({ message: 'URL not found' });
  }

  return res.json({ id: url._id, shortUrl: url.shortUrl, isActive: url.isActive });
}

module.exports = { create, redirect, deactivate, activate };
