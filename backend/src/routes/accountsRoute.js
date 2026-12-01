import express from 'express';

const router = express.Router();
import controller from '../controllers/accountsController.js';
import { requireRole } from '../auth.js';

router.use(requireRole('admin'));
router.post('/', controller.createAccount);
router.get('/', controller.getAllAccounts);
router.get('/email/:email', controller.getAccountByEmail);
router.get('/:id', controller.getAccountById);
router.put('/:id', controller.updateAccount);
router.delete('/:id', controller.deleteAccount);

export default router;
