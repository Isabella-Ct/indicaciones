// 404: JSON para la API, página del frontend para el resto.
const path = require('node:path');
const { cuerpoError } = require('../utils/respuesta');

const CARPETA_FRONTEND = path.join(__dirname, '..', '..', '..', 'frontend');

function noEncontrado(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res
      .status(404)
      .json(cuerpoError('RUTA_NO_ENCONTRADA', 'La ruta solicitada no existe.'));
  }
  return res.status(404).sendFile(path.join(CARPETA_FRONTEND, '404.html'));
}

module.exports = { noEncontrado };
