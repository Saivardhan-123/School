require('dotenv').config();

// Check if database credentials are provided or if we should attempt connection
if (!process.env.DB_HOST && !process.env.DATABASE_URL) {
  console.log("⚠️ No database host configured, using in-memory storage");
  module.exports = null;
} else {
  // MySQL connection
  const mysql = require("mysql2");
  
  const db = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "schoolDB",
    port: process.env.DB_PORT || 3306
  });

  db.connect(err => {
    if (err) {
      console.error("❌ MySQL connection failed:", err.message);
      console.log("⚠️ Falling back to in-memory storage");
    } else {
      console.log("✅ Connected to MySQL Database");
    }
  });

  module.exports = db;
}
