// Tokens de recuperación de contraseña (RN-08). Único lugar con SQL de esta entidad.
const { TOKEN_RECUPERACION_MIN } = require('../utils/constantes');

/** Entidad TokenRecuperacion (tabla token_recuperacion): campos en camelCase (API) ↔ columnas snake_case (BD). */
class TokenRecuperacion {
  constructor({ idToken, idUsuario, tokenHash, expiraEn, usado, createdAt, updatedAt }) {
    Object.assign(this, { idToken, idUsuario, tokenHash, expiraEn, usado, createdAt, updatedAt });
  }

  static fromRow(fila) {
    return new TokenRecuperacion({ idToken: fila.id_token, idUsuario: fila.id_usuario, tokenHash: fila.token_hash, expiraEn: fila.expira_en, usado: fila.usado, createdAt: fila.created_at, updatedAt: fila.updated_at });
  }

  toRow() {
    return { id_token: this.idToken, id_usuario: this.idUsuario, token_hash: this.tokenHash, expira_en: this.expiraEn, usado: this.usado, created_at: this.createdAt, updated_at: this.updatedAt };
  }

  toJSON() {
    const { tokenHash: _tokenHash, ...publico } = this;
    return publico;
  }
}

// ---------------------------------------------------------------- recuperación (RN-08)
/** Solo vale el último enlace: invalida los anteriores sin usar. */
async function invalidarTokens(idUsuario, { conexion }) {
  await conexion.query('UPDATE token_recuperacion SET usado = TRUE WHERE id_usuario = ? AND usado = FALSE', [idUsuario]);
}

async function crearToken(idUsuario, tokenHash, { conexion }) {
  await conexion.query(
    `INSERT INTO token_recuperacion (id_usuario, token_hash, expira_en, usado)
     VALUES (?, ?, NOW() + INTERVAL ? MINUTE, FALSE)`,
    [idUsuario, tokenHash, TOKEN_RECUPERACION_MIN]
  );
}

/** Token vigente (no usado ni vencido) de un usuario activo, bloqueado para la transacción. */
async function tokenVigente(tokenHash, { conexion }) {
  const [filas] = await conexion.query(
    `SELECT t.id_token, t.id_usuario
       FROM token_recuperacion t
       JOIN usuario u ON u.id_usuario = t.id_usuario
      WHERE t.token_hash = ? AND t.usado = FALSE AND t.expira_en > NOW() AND u.estado = 'activo'
      FOR UPDATE`,
    [tokenHash]
  );
  return filas[0] ?? null;
}

async function marcarTokenUsado(idToken, { conexion }) {
  await conexion.query('UPDATE token_recuperacion SET usado = TRUE WHERE id_token = ?', [idToken]);
}

module.exports = { TokenRecuperacion, invalidarTokens, crearToken, tokenVigente, marcarTokenUsado };
