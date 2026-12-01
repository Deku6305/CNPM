import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const Poi = sequelize.define("Poi", {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(40), unique: true, allowNull: false },
    category: { type: DataTypes.ENUM("gate", "statue", "hall", "garden", "viewpoint", "other"), allowNull: false, defaultValue: "other" },
    latitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
    longitude: { type: DataTypes.DECIMAL(9, 6), allowNull: false },
    trigger_radius_m: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
    image_url: { type: DataTypes.TEXT },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: "pois", createdAt: "created_at", updatedAt: false });

export default Poi;
