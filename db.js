const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host:     'localhost',
    user:     'root',
    password: '@ABD17vk18',   // <-- change this
    database: 'disaster_relief',
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = pool;
