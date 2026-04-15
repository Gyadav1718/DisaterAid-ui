const router = require('express').Router();
const db     = require('../db');

// GET all victims (uses VictimFullView - JOIN view)
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM VictimFullView ORDER BY registered_at DESC');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET victims by shelter (stored procedure)
router.get('/by-shelter/:id', async (req, res) => {
    try {
        const [rows] = await db.query('CALL GetVictimsByShelter(?)', [req.params.id]);
        res.json(rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET search victims by name or health status
router.get('/search', async (req, res) => {
    const { q, health } = req.query;
    try {
        let sql = 'SELECT * FROM VictimFullView WHERE 1=1';
        const params = [];
        if (q)      { sql += ' AND full_name LIKE ?';    params.push(`%${q}%`); }
        if (health) { sql += ' AND health_status = ?';   params.push(health); }
        const [rows] = await db.query(sql, params);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST add victim manually
router.post('/', async (req, res) => {
    const { full_name, age, gender, health_status, contact, shelter_id } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO Victims(full_name,age,gender,health_status,contact,shelter_id) VALUES(?,?,?,?,?,?)',
            [full_name, age, gender, health_status, contact, shelter_id || null]
        );
        res.json({ message: 'Victim added', id: result.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST auto-assign victim (stored procedure)
router.post('/auto-assign', async (req, res) => {
    const { full_name, age, gender, health_status, contact } = req.body;
    try {
        const [rows] = await db.query(
            'CALL RegisterVictimAutoAssign(?,?,?,?,?)',
            [full_name, age, gender, health_status, contact]
        );
        res.json(rows[0][0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT update victim
router.put('/:id', async (req, res) => {
    const { full_name, age, gender, health_status, contact, shelter_id } = req.body;
    try {
        await db.query(
            'UPDATE Victims SET full_name=?,age=?,gender=?,health_status=?,contact=?,shelter_id=? WHERE victim_id=?',
            [full_name, age, gender, health_status, contact, shelter_id, req.params.id]
        );
        res.json({ message: 'Victim updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE victim (triggers audit log + occupancy decrement)
router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM Victims WHERE victim_id=?', [req.params.id]);
        res.json({ message: 'Victim deleted and audit logged' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
