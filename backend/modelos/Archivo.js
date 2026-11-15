import { DataTypes } from "sequelize";
import { sequelize } from "../db.js";

export const Archivo = sequelize.define(
  "Archivo",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    titulo: { type: DataTypes.STRING, allowNull: false },
    url: { type: DataTypes.TEXT, allowNull: false },
    publicId: { type: DataTypes.STRING, allowNull: false },
    tipoArchivo: {
      type: DataTypes.ENUM("imagen", "video", "pdf"),
      allowNull: false,
    },
    mimeType: { type: DataTypes.STRING, allowNull: false },
    tamanoBytes: { type: DataTypes.INTEGER, allowNull: false },
    subidoPor: { type: DataTypes.STRING, defaultValue: "anonimo" },
  },
  {
    tableName: "archivos",
    createdAt: "fechaSubida",
    updatedAt: false,
  }
);