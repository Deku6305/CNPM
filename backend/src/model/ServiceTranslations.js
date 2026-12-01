import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const ServiceTranslation = sequelize.define("ServiceTranslation", {
    service_id: { type: DataTypes.BIGINT, primaryKey: true },
    language_code: { type: DataTypes.STRING(5), primaryKey: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    description: { type: DataTypes.TEXT },
    unit: { type: DataTypes.STRING(50) },
}, { tableName: "service_translations", timestamps: false });

export default ServiceTranslation;
