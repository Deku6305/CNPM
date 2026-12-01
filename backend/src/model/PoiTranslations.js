import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const PoiTranslation = sequelize.define("PoiTranslation", {
    poi_id: { type: DataTypes.BIGINT, primaryKey: true },
    language_code: { type: DataTypes.STRING(5), primaryKey: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    short_description: { type: DataTypes.TEXT },
    narration_text: { type: DataTypes.TEXT, allowNull: false },
    audio_url: { type: DataTypes.TEXT },
    is_auto_translated: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
}, { tableName: "poi_translations", timestamps: false });

export default PoiTranslation;
