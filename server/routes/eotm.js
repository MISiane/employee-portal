const express = require('express');
const router = express.Router();
const eotm = require('../controllers/eotmController');

// Everyone signed in: see the ballot, vote, see the winner.
router.get('/current', eotm.getCurrent);
router.post('/vote', eotm.castVote);
router.get('/winner', eotm.getWinner);
router.get('/winners', eotm.listWinners);

// HR (admin): set up rounds and nominees, open and close voting, announce.
router.get('/rounds', eotm.isAdmin, eotm.listRounds);
router.post('/rounds', eotm.isAdmin, eotm.createRound);
router.get('/rounds/:id', eotm.isAdmin, eotm.getRound);
router.put('/rounds/:id', eotm.isAdmin, eotm.updateRound);
router.delete('/rounds/:id', eotm.isAdmin, eotm.deleteRound);
router.post('/rounds/:id/nominees', eotm.isAdmin, eotm.addNominee);
router.put('/rounds/:id/nominees/:nid', eotm.isAdmin, eotm.updateNominee);
router.delete('/rounds/:id/nominees/:nid', eotm.isAdmin, eotm.removeNominee);
router.post('/rounds/:id/open', eotm.isAdmin, eotm.openRound);
router.post('/rounds/:id/close', eotm.isAdmin, eotm.closeRound);
router.post('/rounds/:id/reopen', eotm.isAdmin, eotm.reopenRound);
router.post('/rounds/:id/announce', eotm.isAdmin, eotm.announceRound);

module.exports = router;
