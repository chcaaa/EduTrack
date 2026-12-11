
const db = require('./db');

async function testConnection() {
    try {
        const connection = await db.getConnection();

        console.log('Successfully connected to EduTrack database!');

        const [rows] = await connection.query(
            'SELECT DATABASE() AS database_name'
        );

        console.log('Database:', rows[0].database_name);

        connection.release();
        await db.end();
    } catch (error) {
        console.error('Database connection failed:', error.message);
        await db.end();
    }
}

testConnection();
