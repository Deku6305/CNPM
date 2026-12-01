import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const Service = sequelize.define("Service", {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    code: { type: DataTypes.STRING(30), unique: true, allowNull: false },
    unit_price: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: "services", timestamps: false });

export default Service;
