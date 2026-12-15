//Creating a connection pool to the MySQL database using mysql2/promise library. 
// The connection details are read from environment variables defined in the .env file. 
// The pool allows for multiple connections to be managed efficiently, with a limit of 10 concurrent connections and no queue limit for waiting connections.
const mysql = require("mysql2/promise");
require("dotenv").config();

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    allowPublicKeyRetrieval: true,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = db;
