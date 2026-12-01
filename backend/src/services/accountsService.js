import bcrypt from 'bcryptjs';
import accountsRepository from '../repositories/accountsRepository.js';

export const createAccount = async (accountData) => {
  return await accountsRepository.createAccount(accountData);
};

export const getAccountByEmail = async (email) => {
  return await accountsRepository.getAccountByEmail(email);
};

export const getAccountById = async (id) => {
  return await accountsRepository.getAccountById(id);
};

export const getAllAccounts = async () => {
  return await accountsRepository.getAllAccounts();
};

export const updateAccount = async (id, updatedData) => {
  return await accountsRepository.updateAccount(id, updatedData);
};

export const deleteAccount = async (id) => {
  return await accountsRepository.deleteAccount(id);
};

export const authenticate = async (email, password) => {
  const account = await accountsRepository.getAccountByEmail(email);
  if (!account || !account.is_active) return null;

  const ok = await bcrypt.compare(password, account.password_hash);
  if (!ok) return null;

  const { password_hash, ...safe } = account.toJSON();
  return safe;
};

export const login = (email, password) => accountsRepository.authenticate(email, password);

export default {
  createAccount, getAccountByEmail, getAccountById, getAllAccounts,
  updateAccount, deleteAccount, login, authenticate
};
