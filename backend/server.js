import dotenv from "dotenv";

const envFile = process.env.NODE_ENV === "production" ? ".env.production" : ".env.development";

dotenv.config({ path: envFile });

const {default: app} = await import("./src/index.js");
const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`User service running on port ${PORT}`);
});