import { DataTypes } from "sequelize";
import sequelize from "../configs/database.js";

const TourPoi = sequelize.define("TourPoi", {
    tour_id: { type: DataTypes.BIGINT, primaryKey: true },
    poi_id: { type: DataTypes.BIGINT, primaryKey: true },
    stop_order: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: "tour_pois", timestamps: false });

export default TourPoi;
