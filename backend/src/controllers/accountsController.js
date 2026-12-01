import accountsService from '../services/accountsService.js';

const safeAccount = (account) => {
  if (!account) return account;
  const { password_hash, ...safe } = account.toJSON ? account.toJSON() : account;
  return safe;
};

const createAccount = async (req, res) => {
  try {
    const accountData = req.body;
    const newAccount = await accountsService.createAccount(accountData);
    res.status(201).json(safeAccount(newAccount));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const getAccountByEmail = async (req, res) => {
  try {
    const email = req.params.email;
    const account = await accountsService.getAccountByEmail(email);
    res.json(safeAccount(account));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const getAllAccounts = async (req, res) => {
  try {
    const accounts = await accountsService.getAllAccounts();
    res.json(accounts.map(safeAccount));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const getAccountById = async (req, res) => {
  try {
    const id = req.params.id;
    const account = await accountsService.getAccountById(id);
    res.json(safeAccount(account));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const updateAccount = async (req, res) => {
  try {
    const id = req.params.id;
    const updatedData = req.body;
    const updatedAccount = await accountsService.updateAccount(id, updatedData);
    res.json(safeAccount(updatedAccount));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const deleteAccount = async (req, res) => {
  try {
    const id = req.params.id;
    const deletedAccount = await accountsService.deleteAccount(id);
    res.json(safeAccount(deletedAccount));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

export default { createAccount, getAccountByEmail, getAllAccounts, getAccountById, updateAccount, deleteAccount };
