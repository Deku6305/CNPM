import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const Language = sequelize.define("Language", {
    code: { type: DataTypes.STRING(5), primaryKey: true },
    name: { type: DataTypes.STRING(50), allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: "languages", timestamps: false });

export default Language;
