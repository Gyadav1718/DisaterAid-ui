// =================== distribution.js ===================
const router = require('express').Router();
const db     = require('../db');

router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT d.*, r.resource_name, r.category,
                   s.shelter_name, rt.team_name
            FROM Distribution d
            JOIN Resources r   ON d.resource_id = r.resource_id
            JOIN Shelters s    ON d.shelter_id  = s.shelter_id
            JOIN RescueTeams rt ON d.team_id    = rt.team_id
            ORDER BY d.distributed_at DESC`);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
    const { resource_id, shelter_id, team_id, quantity_sent, notes } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO Distribution(resource_id,shelter_id,team_id,quantity_sent,notes) VALUES(?,?,?,?,?)',
            [resource_id, shelter_id, team_id, quantity_sent, notes || null]
        );
        res.json({ message: 'Distribution logged', id: result.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
