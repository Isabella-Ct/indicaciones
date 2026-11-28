-- Migración 003 · esquema 2.2.0 → 2.3.0 (spec 016-festivos-pico-placa, research R-03; ver CAMBIOS.md).
-- Para una BD existente: mysql parqueaderodb < migrations/003_festivos.sql
-- Después, POST /api/v1/festivos/sincronizacion { anio } (o reiniciar el servidor) trae los festivos de Nager.Date.
USE parqueaderodb;
SET time_zone = '-05:00';

-- [Propuesta] spec 016 (research R-03; TBD-03): días sin pico y placa. Los nacionales vienen de la API externa
-- Nager.Date (fuente 'nager'); el Administrador agrega días locales ('manual') y activa o desactiva cualquiera.
CREATE TABLE festivo (
  id_festivo INT UNSIGNED NOT NULL AUTO_INCREMENT,
  fecha      DATE         NOT NULL,
  nombre     VARCHAR(80)  NOT NULL,
  fuente     ENUM('nager','manual') NOT NULL,
  estado     ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_festivo),
  UNIQUE KEY uq_festivo_fecha (fecha)
) ENGINE=InnoDB;
