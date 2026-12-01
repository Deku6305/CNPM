import dotenv from "dotenv";
import { Pool, types } from "pg";
import { Sequelize } from "sequelize";

dotenv.config({
    path: process.env.NODE_ENV === "production"
        ? ".env.production"
        : ".env.development",
});
dotenv.config();

const sequelize = new Sequelize(
    process.env.POSTGRES_DB,
    process.env.POSTGRES_USER,
    process.env.POSTGRES_PASSWORD,
    {
        host: process.env.POSTGRES_HOST,
        port: process.env.DB_PORT,
        dialect: "postgres",
        logging: false,
    },
);

types.setTypeParser(20, Number);
types.setTypeParser(1700, Number);

export const db = new Pool({
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
});

export default sequelize;