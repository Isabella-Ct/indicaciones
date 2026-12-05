// Catálogo de permisos (tabla permiso). Único lugar con SQL de esta entidad. Sin SELECT *.
// Único lugar con SQL de roles y permisos. Acepta una conexión opcional para participar en la
// transacción del servicio. Mapea snake_case (BD) ↔ camelCase (API). Sin SELECT *.
const { pool } = require('../config/database');

/** Entidad Permiso: campos en camelCase (API) ↔ columnas snake_case (BD). */
class Permiso {
  constructor({ idPermiso, modulo, accion, codigo, descripcion }) {
    Object.assign(this, { idPermiso, modulo, accion, codigo, descripcion });
  }

  static fromRow(fila) {
    return aPermiso(fila);
  }

  /** Columnas simples de la entidad (los campos derivados, como conteos o textos compuestos, no se incluyen). */
  toRow() {
    return { id_permiso: this.idPermiso, modulo: this.modulo, accion: this.accion, codigo: this.codigo, descripcion: this.descripcion };
  }

  toJSON() {
    return { ...this };
  }
}

const aPermiso = (f) => new Permiso({
  idPermiso: f.id_permiso,
  modulo: f.modulo,
  accion: f.accion,
  codigo: f.codigo,
  descripcion: f.descripcion,
});

/** Permisos del catálogo cuyos ids existen (para validar la entrada). */
async function buscarPermisos(ids, { conexion = pool } = {}) {
  if (ids.length === 0) return [];
  const [filas] = await conexion.query(
    `SELECT id_permiso, modulo, accion, codigo, descripcion
       FROM permiso
      WHERE id_permiso IN (?)
      ORDER BY id_permiso`,
    [ids]
  );
  return filas.map(aPermiso);
}

/** RF-ROL-15: catálogo completo en el orden de la semilla. */
async function catalogo() {
  const [filas] = await pool.query(
    'SELECT id_permiso, modulo, accion, codigo, descripcion FROM permiso ORDER BY id_permiso'
  );
  return filas.map(aPermiso);
}

module.exports = { Permiso, buscarPermisos, catalogo };
