const express = require('express');
const faqController = require('../controllers/faqController');
const { validateFaqPayload } = require('../middleware/validators');

const router = express.Router();

router.get('/', faqController.getFaqs);
router.post('/', validateFaqPayload, faqController.createFaq);
router.post('/reindex', faqController.reindexFaqs);
router.put('/:id', validateFaqPayload, faqController.updateFaq);
router.delete('/:id', faqController.deleteFaq);

module.exports = router;
