const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function checkTrash() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_DATABASE,
    });

    try {
        console.log('--- 最近 20 条已删除画布 ---');
        const [rows] = await connection.execute(
            'SELECT id, canvasId, teamId, userId, deletedAt FROM canvas WHERE deletedAt IS NOT NULL ORDER BY deletedAt DESC LIMIT 20'
        );
        console.table(rows);

        console.log('\n--- 团队列表 ---');
        const [teams] = await connection.execute('SELECT id, name, ownerId FROM teams');
        console.table(teams);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await connection.end();
    }
}

checkTrash();
