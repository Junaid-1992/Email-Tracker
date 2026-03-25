const express = require('express');
const router = express.Router();
const {
  createAccount,
  getAccounts,
  updateAccount,
  deleteAccount,
  triggerSync,
} = require('../controllers/imap.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validation.middleware');
const { imapAccountSchema } = require('../utils/validators');

router.use(authenticate);

router.post('/', validate(imapAccountSchema), createAccount);
router.get('/', getAccounts);
router.put('/:id', updateAccount);
router.delete('/:id', deleteAccount);
router.post('/:id/sync', triggerSync);

module.exports = router;
