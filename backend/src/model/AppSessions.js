import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const AppSession = sequelize.define("AppSession", {
    device_id: { type: DataTypes.STRING(64), primaryKey: true },
    lang: { type: DataTypes.STRING(5) },
    platform: { type: DataTypes.STRING(20) },
    first_seen: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    last_seen: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: "app_sessions", timestamps: false });

export default AppSession;
