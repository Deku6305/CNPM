import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const Account = sequelize.define("Account", {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING, unique: true, allowNull: false },
    full_name: { type: DataTypes.STRING, allowNull: false },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.STRING, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, {
    tableName: "accounts",
    createdAt: "created_at",
    updatedAt: false,
});

export default Account;
