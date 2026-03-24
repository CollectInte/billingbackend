
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: "45.194.2.221",
  user: "remoteuser",
  password: "Ridgeveda@123",
  database: "billingmodule",
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = pool;