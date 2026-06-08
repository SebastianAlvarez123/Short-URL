const express = require('express');
const authRoutes = require('./routes/auth.routes');
const urlRoutes = require('./routes/url.routes');

const app = express();

app.use(express.json());

// Rutas
app.use('/auth', authRoutes);
app.use('/', urlRoutes); // expone /url/:shortUrl y /urls/...

// 404
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Manejador global de errores
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error'
  });
});

module.exports = app;
