const router = require('express').Router();
const db     = require('../db');

router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM Resources ORDER BY category, resource_name');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/low-stock', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM LowStockView');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', async (req, res) => {
    const { resource_name, category, quantity, unit, low_stock_threshold } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO Resources(resource_name,category,quantity,unit,low_stock_threshold) VALUES(?,?,?,?,?)',
            [resource_name, category, quantity, unit, low_stock_threshold || 10]
        );
        res.json({ message: 'Resource added', id: result.insertId });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', async (req, res) => {
    const { resource_name, category, quantity, unit, low_stock_threshold } = req.body;
    try {
        await db.query(
            'UPDATE Resources SET resource_name=?,category=?,quantity=?,unit=?,low_stock_threshold=? WHERE resource_id=?',
            [resource_name, category, quantity, unit, low_stock_threshold, req.params.id]
        );
        res.json({ message: 'Resource updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM Resources WHERE resource_id=?', [req.params.id]);
        res.json({ message: 'Resource deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
