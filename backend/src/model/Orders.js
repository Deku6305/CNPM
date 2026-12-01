import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const Order = sequelize.define("Order", {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    order_code: { type: DataTypes.STRING(20), unique: true, allowNull: false },
    qr_token: { type: DataTypes.STRING(40), unique: true, allowNull: false },
    device_id: { type: DataTypes.STRING(64) },
    service_id: { type: DataTypes.BIGINT, allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    unit_price: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
    total_amount: { type: DataTypes.DECIMAL(12, 0), allowNull: false },
    customer_name: { type: DataTypes.STRING(100), allowNull: false },
    customer_phone: { type: DataTypes.STRING(20), allowNull: false },
    visit_date: { type: DataTypes.DATEONLY, allowNull: false },
    note: { type: DataTypes.TEXT },
    status: { type: DataTypes.ENUM("pending", "paid", "used", "cancelled"), allowNull: false, defaultValue: "pending" },
    payment_method: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "bank_transfer" },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    paid_at: { type: DataTypes.DATE },
    confirmed_by: { type: DataTypes.BIGINT },
    used_at: { type: DataTypes.DATE },
    checked_by: { type: DataTypes.BIGINT },
}, { tableName: "orders", timestamps: false });

export default Order;
