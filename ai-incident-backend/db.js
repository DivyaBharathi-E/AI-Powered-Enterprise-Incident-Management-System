const { Pool } = require("pg");

const pool = new Pool({
  host: "localhost",
  user: "postgres",
  password: "Divya*2005",
  database: "incident_db",
  port: 5432,
});

module.exports = pool;
