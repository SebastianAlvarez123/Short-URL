const express = require('express');
const {
  create,
  redirect,
  deactivate,
  activate
} = require('../controllers/url.controller');

const router = express.Router();

// Registro de URL
router.post('/urls', create);

// Consulta de URL (GET con redireccion, en /url/:shortUrl)
router.get('/url/:shortUrl', redirect);

// Desactivar / Activar
router.patch('/urls/:id/deactivate', deactivate);
router.patch('/urls/:id/activate', activate);

module.exports = router;
