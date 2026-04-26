const express = require('express');
const router = express.Router();

router.get('/info', (req, res) => {
  res.json({
    message: 'For adding product images, please use Image URLs.',
    suggestion: 'You can use free image hosting sites like:',
    sites: [
      'https://unsplash.com (free stock photos)',
      'https://imgur.com (upload and get URL)',
      'https://postimages.org (free image hosting)',
      'https://imgbb.com (free image hosting)'
    ]
  });
});

module.exports = router;