import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const PoiListen = sequelize.define("PoiListen", {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    poi_id: { type: DataTypes.BIGINT, allowNull: false },
    language_code: { type: DataTypes.STRING(5), allowNull: false },
    device_id: { type: DataTypes.STRING(64) },
    source: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "manual" },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: "poi_listens", timestamps: false });

export default PoiListen;
