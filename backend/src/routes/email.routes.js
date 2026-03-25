const express = require('express');
const router = express.Router();
const {
  getEmails,
  getEmailById,
  sendEmailRoute,
  createManualEmail,
  markRead,
  updateTags,
  deleteEmail,
  getAttachment,
} = require('../controllers/email.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validation.middleware');
const { sendEmailSchema, manualEmailSchema, tagsSchema } = require('../utils/validators');

router.use(authenticate);

router.get('/', getEmails);
router.get('/:id', getEmailById);
router.post('/send', validate(sendEmailSchema), sendEmailRoute);
router.post('/manual', validate(manualEmailSchema), createManualEmail);
router.put('/:id/read', markRead);
router.put('/:id/tags', validate(tagsSchema), updateTags);
router.delete('/:id', deleteEmail);
router.get('/:id/attachments/:attachmentIndex', getAttachment);

module.exports = router;
