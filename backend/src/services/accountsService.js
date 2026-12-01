import accountsRepository from '../repositories/accountsRepository.js';

export const login = (email, password) => accountsRepository.authenticate(email, password);

export default { login };
