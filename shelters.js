// ===================== shelters.js =====================
const router = require('express').Router();
const db     = require('../db');

router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.*, rt.team_name,
                   ROUND((s.current_occupancy/s.total_capacity)*100,1) AS occupancy_pct
            FROM Shelters s
            LEFT JOIN RescueTeams rt ON s.team_id = rt.team_id
            ORDER BY s.shelter_id`);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/classify', async (req, res) => {
    try {
        const [rows] = await db.query('CALL ClassifyShelters()');
        res.json(rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
    const { shelter_name, location, total_capacity, team_id } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO Shelters(shelter_name,location,total_capacity,team_id) VALUES(?,?,?,?)',
            [shelter_name, location, total_capacity, team_id || null]
        );
        res.json({ message: 'Shelter added', id: result.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
    const { shelter_name, location, total_capacity, team_id, status } = req.body;
    try {
        await db.query(
            'UPDATE Shelters SET shelter_name=?,location=?,total_capacity=?,team_id=?,status=? WHERE shelter_id=?',
            [shelter_name, location, total_capacity, team_id, status, req.params.id]
        );
        res.json({ message: 'Shelter updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM Shelters WHERE shelter_id=?', [req.params.id]);
        res.json({ message: 'Shelter deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
