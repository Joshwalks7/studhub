import db from '../db.js';

const emailExists = async (email) => {
    const query = `
    SELECT EXISTS(SELECT 1 FROM users WHERE email = $1) as exists
    `;
    const result = await db.query(query, [email]);
    return result.rows[0].exists;
};

const saveUser = async (name, email, hashedPassword) => {
    const query = `
    INSERT INTO users
        (name, email, password_hash)
    VALUES
        ($1, $2, $3)
    RETURNING
        id,
        name,
        email,
        role_id
    `;
    const result = await db.query(query, [name, email, hashedPassword]);
    return result.rows[0];
};

export { emailExists, saveUser };
