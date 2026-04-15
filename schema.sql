-- ============================================================
--  DISASTER RELIEF RESOURCE ALLOCATION SYSTEM
--  MySQL Schema | DBMS Mini Project | Group 17
-- ============================================================

CREATE DATABASE IF NOT EXISTS disaster_relief;
USE disaster_relief;

CREATE TABLE RescueTeams (
    team_id     INT AUTO_INCREMENT PRIMARY KEY,
    team_name   VARCHAR(100) NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    contact     VARCHAR(15),
    status      ENUM('Active','Inactive') DEFAULT 'Active'
);

CREATE TABLE Shelters (
    shelter_id      INT AUTO_INCREMENT PRIMARY KEY,
    shelter_name    VARCHAR(100) NOT NULL,
    location        VARCHAR(150) NOT NULL,
    total_capacity  INT NOT NULL CHECK (total_capacity > 0),
    current_occupancy INT DEFAULT 0 CHECK (current_occupancy >= 0),
    team_id         INT,
    status          ENUM('Open','Full','Closed') DEFAULT 'Open',
    FOREIGN KEY (team_id) REFERENCES RescueTeams(team_id)
        ON DELETE SET NULL
);

CREATE TABLE Victims (
    victim_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name       VARCHAR(100) NOT NULL,
    age             INT CHECK (age > 0 AND age < 150),
    gender          ENUM('Male','Female','Other'),
    health_status   ENUM('Critical','Stable','Recovered') DEFAULT 'Stable',
    contact         VARCHAR(15),
    shelter_id      INT,
    registered_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shelter_id) REFERENCES Shelters(shelter_id)
        ON DELETE SET NULL
);

CREATE TABLE Resources (
    resource_id     INT AUTO_INCREMENT PRIMARY KEY,
    resource_name   VARCHAR(100) NOT NULL,
    category        ENUM('Food','Water','Medicine','Equipment','Other') NOT NULL,
    quantity        INT DEFAULT 0 CHECK (quantity >= 0),
    unit            VARCHAR(30) NOT NULL,
    low_stock_threshold INT DEFAULT 10
);

CREATE TABLE Distribution (
    dist_id         INT AUTO_INCREMENT PRIMARY KEY,
    resource_id     INT NOT NULL,
    shelter_id      INT NOT NULL,
    team_id         INT NOT NULL,
    quantity_sent   INT NOT NULL CHECK (quantity_sent > 0),
    distributed_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes           VARCHAR(255),
    FOREIGN KEY (resource_id) REFERENCES Resources(resource_id),
    FOREIGN KEY (shelter_id)  REFERENCES Shelters(shelter_id),
    FOREIGN KEY (team_id)     REFERENCES RescueTeams(team_id)
);

-- Audit log table (populated by trigger)
CREATE TABLE VictimAuditLog (
    log_id      INT AUTO_INCREMENT PRIMARY KEY,
    victim_id   INT,
    full_name   VARCHAR(100),
    action      VARCHAR(20),
    action_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    action_by   VARCHAR(100) DEFAULT 'system'
);

-- Shelter Occupancy Summary (populated by cursor procedure)
CREATE TABLE ShelterOccupancySummary (
    shelter_id      INT PRIMARY KEY,
    shelter_name    VARCHAR(100),
    occupancy_pct   DECIMAL(5,2),
    status_label    VARCHAR(20),
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


CREATE INDEX idx_victim_name     ON Victims(full_name);
CREATE INDEX idx_victim_shelter  ON Victims(shelter_id);
CREATE INDEX idx_shelter_status  ON Shelters(status);
CREATE INDEX idx_dist_shelter    ON Distribution(shelter_id);
CREATE INDEX idx_dist_resource   ON Distribution(resource_id);


-- Full victim info with shelter and team
CREATE VIEW VictimFullView AS
SELECT
    v.victim_id,
    v.full_name,
    v.age,
    v.gender,
    v.health_status,
    v.registered_at,
    s.shelter_name,
    s.location AS shelter_location,
    rt.team_name AS managing_team
FROM Victims v
LEFT JOIN Shelters s  ON v.shelter_id = s.shelter_id
LEFT JOIN RescueTeams rt ON s.team_id = rt.team_id;

-- Relief summary: total resources distributed per shelter
CREATE VIEW ReliefSummaryView AS
SELECT
    s.shelter_name,
    r.resource_name,
    r.category,
    SUM(d.quantity_sent) AS total_distributed,
    COUNT(d.dist_id)     AS distribution_count
FROM Distribution d
JOIN Shelters  s ON d.shelter_id  = s.shelter_id
JOIN Resources r ON d.resource_id = r.resource_id
GROUP BY s.shelter_name, r.resource_name, r.category;

-- Low stock resources view
CREATE VIEW LowStockView AS
SELECT
    resource_id,
    resource_name,
    category,
    quantity,
    unit,
    low_stock_threshold
FROM Resources
WHERE quantity <= low_stock_threshold;



DELIMITER $$

-- 1. Audit trigger: log every DELETE on Victims
CREATE TRIGGER trg_victim_delete_audit
BEFORE DELETE ON Victims
FOR EACH ROW
BEGIN
    INSERT INTO VictimAuditLog(victim_id, full_name, action)
    VALUES (OLD.victim_id, OLD.full_name, 'DELETED');
END$$

-- 2. Sync trigger: increment shelter occupancy on victim INSERT
CREATE TRIGGER trg_victim_insert_occupancy
AFTER INSERT ON Victims
FOR EACH ROW
BEGIN
    IF NEW.shelter_id IS NOT NULL THEN
        UPDATE Shelters
        SET current_occupancy = current_occupancy + 1,
            status = CASE
                WHEN (current_occupancy + 1) >= total_capacity THEN 'Full'
                ELSE 'Open'
            END
        WHERE shelter_id = NEW.shelter_id;
    END IF;
END$$

-- 3. Sync trigger: decrement shelter occupancy on victim DELETE
CREATE TRIGGER trg_victim_delete_occupancy
AFTER DELETE ON Victims
FOR EACH ROW
BEGIN
    IF OLD.shelter_id IS NOT NULL THEN
        UPDATE Shelters
        SET current_occupancy = GREATEST(current_occupancy - 1, 0),
            status = CASE
                WHEN (current_occupancy - 1) < total_capacity THEN 'Open'
                ELSE 'Full'
            END
        WHERE shelter_id = OLD.shelter_id;
    END IF;
END$$

-- 4. Validation trigger: prevent capacity overflow
CREATE TRIGGER trg_prevent_overflow
BEFORE INSERT ON Victims
FOR EACH ROW
BEGIN
    DECLARE cap INT;
    DECLARE occ INT;
    IF NEW.shelter_id IS NOT NULL THEN
        SELECT total_capacity, current_occupancy
        INTO cap, occ
        FROM Shelters WHERE shelter_id = NEW.shelter_id;
        IF occ >= cap THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Shelter is full. Cannot add more victims.';
        END IF;
    END IF;
END$$

-- 5. Sync trigger: reduce resource quantity on distribution
CREATE TRIGGER trg_distribution_reduce_stock
AFTER INSERT ON Distribution
FOR EACH ROW
BEGIN
    UPDATE Resources
    SET quantity = GREATEST(quantity - NEW.quantity_sent, 0)
    WHERE resource_id = NEW.resource_id;
END$$

DELIMITER ;



DELIMITER $$

-- 1. Get all victims in a shelter by shelter ID
CREATE PROCEDURE GetVictimsByShelter(IN p_shelter_id INT)
BEGIN
    SELECT v.victim_id, v.full_name, v.age, v.health_status, v.registered_at
    FROM Victims v
    WHERE v.shelter_id = p_shelter_id
    ORDER BY v.registered_at DESC;
END$$

-- 2. Calculate total resources distributed to a shelter
CREATE PROCEDURE GetTotalResourcesByShelter(
    IN  p_shelter_id INT,
    OUT p_total      INT
)
BEGIN
    SELECT COALESCE(SUM(quantity_sent), 0)
    INTO p_total
    FROM Distribution
    WHERE shelter_id = p_shelter_id;
END$$

-- 3. Register a new victim with auto-assignment to a shelter with space
CREATE PROCEDURE RegisterVictimAutoAssign(
    IN p_name         VARCHAR(100),
    IN p_age          INT,
    IN p_gender       ENUM('Male','Female','Other'),
    IN p_health       ENUM('Critical','Stable','Recovered'),
    IN p_contact      VARCHAR(15)
)
BEGIN
    DECLARE v_shelter INT;

    SELECT shelter_id INTO v_shelter
    FROM Shelters
    WHERE status = 'Open'
      AND current_occupancy < total_capacity
    ORDER BY (total_capacity - current_occupancy) DESC
    LIMIT 1;

    INSERT INTO Victims(full_name, age, gender, health_status, contact, shelter_id)
    VALUES (p_name, p_age, p_gender, p_health, p_contact, v_shelter);

    SELECT LAST_INSERT_ID() AS new_victim_id, v_shelter AS assigned_shelter_id;
END$$

-- 4. Classify shelters by occupancy level (conditional logic)
CREATE PROCEDURE ClassifyShelters()
BEGIN
    SELECT
        shelter_id,
        shelter_name,
        current_occupancy,
        total_capacity,
        ROUND((current_occupancy / total_capacity) * 100, 1) AS occupancy_pct,
        CASE
            WHEN (current_occupancy / total_capacity) >= 0.9 THEN 'Critical'
            WHEN (current_occupancy / total_capacity) >= 0.7 THEN 'High'
            WHEN (current_occupancy / total_capacity) >= 0.4 THEN 'Moderate'
            ELSE 'Low'
        END AS load_level
    FROM Shelters
    ORDER BY occupancy_pct DESC;
END$$

DELIMITER ;


DELIMITER $$

-- Iterate all shelters, compute occupancy %, update summary table
CREATE PROCEDURE UpdateOccupancySummary()
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_id   INT;
    DECLARE v_name VARCHAR(100);
    DECLARE v_occ  INT;
    DECLARE v_cap  INT;
    DECLARE v_pct  DECIMAL(5,2);
    DECLARE v_label VARCHAR(20);

    DECLARE shelter_cursor CURSOR FOR
        SELECT shelter_id, shelter_name, current_occupancy, total_capacity
        FROM Shelters;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN shelter_cursor;

    read_loop: LOOP
        FETCH shelter_cursor INTO v_id, v_name, v_occ, v_cap;
        IF done THEN LEAVE read_loop; END IF;

        SET v_pct = ROUND((v_occ / v_cap) * 100, 2);
        SET v_label = CASE
            WHEN v_pct >= 90 THEN 'Critical'
            WHEN v_pct >= 70 THEN 'High'
            WHEN v_pct >= 40 THEN 'Moderate'
            ELSE 'Low'
        END;

        INSERT INTO ShelterOccupancySummary(shelter_id, shelter_name, occupancy_pct, status_label)
        VALUES (v_id, v_name, v_pct, v_label)
        ON DUPLICATE KEY UPDATE
            occupancy_pct = v_pct,
            status_label  = v_label,
            updated_at    = CURRENT_TIMESTAMP;

    END LOOP;

    CLOSE shelter_cursor;
END$$

DELIMITER ;


INSERT INTO RescueTeams(team_name, specialization, contact) VALUES
('Alpha Force',    'Search & Rescue',  '9800000001'),
('MedCare Unit',   'Medical Aid',      '9800000002'),
('FoodLine Team',  'Food Distribution','9800000003'),
('SafeHaven Ops',  'Shelter Mgmt',     '9800000004');

INSERT INTO Shelters(shelter_name, location, total_capacity, team_id) VALUES
('Camp Indira',   'Pune North',     100, 1),
('Camp Savitri',  'Pune South',     80,  4),
('Camp Bharat',   'Nashik Central', 120, 2),
('Camp Relief A', 'Kolhapur East',  60,  3);

INSERT INTO Resources(resource_name, category, quantity, unit, low_stock_threshold) VALUES
('Rice Bags',       'Food',      200, 'kg',     20),
('Drinking Water',  'Water',     500, 'liters', 50),
('Paracetamol',     'Medicine',  150, 'strips', 15),
('Blankets',        'Equipment', 80,  'pcs',    10),
('ORS Packets',     'Medicine',  300, 'pcs',    30),
('Bread Packets',   'Food',      8,   'packs',  10);

INSERT INTO Victims(full_name, age, gender, health_status, contact, shelter_id) VALUES
('Ravi Kumar',    34, 'Male',   'Stable',    '9011111111', 1),
('Priya Sharma',  28, 'Female', 'Critical',  '9022222222', 1),
('Amit Joshi',    45, 'Male',   'Recovered', '9033333333', 2),
('Sunita Patil',  60, 'Female', 'Stable',    '9044444444', 3),
('Arjun Mehta',   19, 'Male',   'Stable',    '9055555555', 2);

INSERT INTO Distribution(resource_id, shelter_id, team_id, quantity_sent, notes) VALUES
(1, 1, 3, 50, 'Initial supply'),
(2, 1, 3, 100,'Water supply day 1'),
(3, 2, 2, 30, 'Medical round 1'),
(1, 3, 3, 40, 'Food delivery'),
(4, 4, 1, 20, 'Blanket distribution'),
(2, 2, 3, 80, 'Water refill');
