import Accounts from '../model/Accounts.js';
import sequelize from '../configs/database.js';

export const getAccountByEmail = async (email) => {
  const [rows] = await sequelize.query(
    `SELECT id, email, full_name, role, is_active, created_at
       FROM accounts
      WHERE email = :email
        AND is_active = TRUE`,
    { replacements: { email } },
  );
  return rows[0] || null;
};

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

export const createAccount = async (accountData) => {
  try {
    const newAccount = await Accounts.create(accountData);
    return newAccount;
  } catch (error) { throw error; }
};

export const getAllAccounts = async () => {
  try {
    const accounts = await Accounts.findAll();
    return accounts;
  } catch (error) { throw error; }
};

export const getAccountById = async (id) => {
  try {
    const account = await Accounts.findByPk(id);
    return account;
  } catch (error) { throw error; }
};

export const updateAccount = async (id, updatedData) => {
  try {
    const account = await Accounts.findByPk(id);
    if (!account) return null;
    await account.update(updatedData);
    return account;
  } catch (error) { throw error; }
};

export const deleteAccount = async (id) => {
  try {
    const account = await Accounts.findByPk(id);
    if (!account) return null;
    await account.destroy();
    return account;
  } catch (error) { throw error; }
};

export default {
  getAccountByEmail,
  authenticate,
  createAccount,
  getAllAccounts,
  getAccountById,
  updateAccount,
  deleteAccount,
};