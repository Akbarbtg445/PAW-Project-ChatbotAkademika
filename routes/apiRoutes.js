const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');
const { validateFaqId, validateFaqBody } = require('../middlewares/validateFaqInput');

router.get('/status', apiController.getStatus);
router.get('/faq', apiController.getAllFaq);
router.get('/faq/:id', validateFaqId, apiController.getFaqById);
router.post('/faq', validateFaqBody, apiController.createFaq);
router.put('/faq/:id', validateFaqId, validateFaqBody, apiController.updateFaq);
router.delete('/faq/:id', validateFaqId, apiController.deleteFaq);

module.exports = router;