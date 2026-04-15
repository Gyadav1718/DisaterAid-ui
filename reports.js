// =================== reports.js ===================
const router = require('express').Router();
const db     = require('../db');

// ── Relief summary view ──────────────────────────────────────────────────────
router.get('/relief-summary', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM ReliefSummaryView ORDER BY shelter_name');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Total resources by shelter (stored procedure OUT param) ──────────────────
router.get('/resources-by-shelter/:id', async (req, res) => {
    try {
        await db.query('CALL GetTotalResourcesByShelter(?, @total)', [req.params.id]);
        const [[{ total }]] = await db.query('SELECT @total AS total');
        res.json({ shelter_id: req.params.id, total_resources: total });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Victims in shelters managed by a specific team (nested subquery) ─────────
router.get('/victims-by-team/:team_id', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT v.full_name, v.health_status, s.shelter_name
            FROM Victims v
            JOIN Shelters s ON v.shelter_id = s.shelter_id
            WHERE s.shelter_id IN (
                SELECT shelter_id FROM Shelters WHERE team_id = ?
            )`, [req.params.team_id]);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Resources below average stock (correlated subquery) ──────────────────────
router.get('/below-avg-stock', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT resource_name, category, quantity, unit
            FROM Resources r1
            WHERE quantity < (
                SELECT AVG(quantity) FROM Resources r2 WHERE r2.category = r1.category
            )
            ORDER BY category, quantity`);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Dashboard stats ───────────────────────────────────────────────────────────
router.get('/dashboard', async (req, res) => {
    try {
        const [[victims]]   = await db.query('SELECT COUNT(*) AS total FROM Victims');
        const [[shelters]]  = await db.query('SELECT COUNT(*) AS total FROM Shelters');
        const [[teams]]     = await db.query('SELECT COUNT(*) AS total FROM RescueTeams');
        const [[resources]] = await db.query('SELECT COUNT(*) AS total FROM Resources');
        const [[critical]]  = await db.query("SELECT COUNT(*) AS total FROM Victims WHERE health_status='Critical'");
        const [[lowstock]]  = await db.query('SELECT COUNT(*) AS total FROM LowStockView');
        const [dist]        = await db.query('SELECT SUM(quantity_sent) AS total FROM Distribution');
        res.json({
            total_victims:     victims.total,
            total_shelters:    shelters.total,
            total_teams:       teams.total,
            total_resources:   resources.total,
            critical_victims:  critical.total,
            low_stock_items:   lowstock.total,
            total_distributed: dist[0].total || 0
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Shelter occupancy summary (cursor procedure) ─────────────────────────────
router.post('/update-occupancy-summary', async (req, res) => {
    try {
        await db.query('CALL UpdateOccupancySummary()');
        const [rows] = await db.query('SELECT * FROM ShelterOccupancySummary ORDER BY occupancy_pct DESC');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── DSV 1: Category-wise Resource Usage ──────────────────────────────────────
router.get('/resource-category-usage', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT category, SUM(quantity) AS total_quantity
            FROM Resources
            GROUP BY category
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── DSV 2: Low Stock Items ────────────────────────────────────────────────────
router.get('/low-stock-chart', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT resource_name, quantity
            FROM Resources
            WHERE quantity <= low_stock_threshold
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── EASY 1: All Victims ───────────────────────────────────────────────────────
// Simple SELECT * from Victims — shows full_name, age, health_status, shelter_id
router.get('/all-victims', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT victim_id, full_name, age, health_status, shelter_id FROM Victims ORDER BY full_name'
        );
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── EASY 2: All Shelters ──────────────────────────────────────────────────────
// Simple SELECT from Shelters with current occupancy count
router.get('/all-shelters', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.shelter_id, s.shelter_name, s.location, s.capacity,
                   COUNT(v.victim_id) AS current_occupancy
            FROM Shelters s
            LEFT JOIN Victims v ON v.shelter_id = s.shelter_id
            GROUP BY s.shelter_id
            ORDER BY s.shelter_name
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── EASY 3: All Rescue Teams ──────────────────────────────────────────────────
// Simple SELECT from RescueTeams
router.get('/all-teams', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT team_id, team_name, contact_number, area_assigned FROM RescueTeams ORDER BY team_name'
        );
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── EASY 4: All Resources ─────────────────────────────────────────────────────
// SELECT all resources with shelter name joined
router.get('/all-resources', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.resource_id, r.resource_name, r.category, r.quantity,
                   r.unit, s.shelter_name
            FROM Resources r
            LEFT JOIN Shelters s ON r.shelter_id = s.shelter_id
            ORDER BY r.category, r.resource_name
        `);
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
