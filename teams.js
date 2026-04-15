const router = require('express').Router();
const db     = require('../db');

router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM RescueTeams ORDER BY team_id');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
    const { team_name, specialization, contact } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO RescueTeams(team_name,specialization,contact) VALUES(?,?,?)',
            [team_name, specialization, contact]
        );
        res.json({ message: 'Team added', id: result.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
    const { team_name, specialization, contact, status } = req.body;
    try {
        await db.query(
            'UPDATE RescueTeams SET team_name=?,specialization=?,contact=?,status=? WHERE team_id=?',
            [team_name, specialization, contact, status, req.params.id]
        );
        res.json({ message: 'Team updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM RescueTeams WHERE team_id=?', [req.params.id]);
        res.json({ message: 'Team deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
