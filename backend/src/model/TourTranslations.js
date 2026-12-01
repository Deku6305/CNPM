import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const TourTranslation = sequelize.define("TourTranslation", {
    tour_id: { type: DataTypes.BIGINT, primaryKey: true },
    language_code: { type: DataTypes.STRING(5), primaryKey: true },
    name: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT },
}, { tableName: "tour_translations", timestamps: false });

export default TourTranslation;
