import sequelize from '../configs/database.js';

export const authenticate = async (email, password) => {
  const [rows] = await sequelize.query(
    `SELECT id, email, full_name, role, is_active, created_at
       FROM accounts
      WHERE email = :email
        AND is_active = TRUE
        AND password_hash = crypt(:password, password_hash)`,
    { replacements: { email, password } },
  );
  return rows[0] || null;
};

export default { authenticate };
