import bcrypt from 'bcrypt';
import db from '../db.js';

const findUserByEmail = async (email) => {
    const query = `
        SELECT
            id,
            name,
            email,
            password_hash,
            role_id
        FROM users AS u
        WHERE email = $1
            AND u.is_active = TRUE
    `;
    const result = await db.query(query, [email]);
    return result.rows[0] || null;
};

const verifyPassword = async (plainPassword, hashedPassword) => {
    const passwordsMatch = await bcrypt.compare(plainPassword, hashedPassword);
    return passwordsMatch;
};

export { findUserByEmail, verifyPassword };
