import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const Tour = sequelize.define("Tour", {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(30), unique: true, allowNull: false },
    duration_minutes: { type: DataTypes.INTEGER, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: "tours", timestamps: false });

export default Tour;
