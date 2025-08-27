require('dotenv').config();
const mysql = require("mysql2");

// Only try to connect if database credentials are provided
if (!process.env.DB_PASSWORD && !process.env.DATABASE_URL) {
  console.log("⚠️ No database credentials found, will use in-memory storage");
  module.exports = null;
  return;
}

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "schoolDB",
  port: process.env.DB_PORT || 3306
});

db.connect(err => {
  if (err) {
    console.error("❌ Database connection failed:", err);
    console.log("⚠️ Falling back to in-memory storage");
  } else {
    console.log("✅ Connected to MySQL Database");
  }
});

module.exports = db;
