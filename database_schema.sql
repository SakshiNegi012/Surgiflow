-- SurgiFlow Database Schema
-- PostgreSQL Database: surgeries
-- Run this file to create all required tables

-- ============================================
-- 1. SURGEONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS surgeons (
    id SERIAL PRIMARY KEY,
    surgeon_code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    specialization VARCHAR(255),
    contact VARCHAR(50)
);

-- ============================================
-- 2. THEATRES (OPERATION THEATRES) TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS theatres (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    department VARCHAR(255),
    available BOOLEAN DEFAULT TRUE,
    default_surgeon_id INT REFERENCES surgeons(id) ON DELETE SET NULL
);

-- ============================================
-- 3. EQUIPMENT TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS equipment (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'Available',
    notes TEXT
);

-- ============================================
-- 4. HOSPITAL SCHEDULE (SURGERIES) TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS hospital_schedule (
    id SERIAL PRIMARY KEY,
    surgeon_name TEXT NOT NULL,
    surgery_type TEXT NOT NULL,
    operation_theatre_id TEXT NOT NULL,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    priority TEXT CHECK (priority IN ('Emergency', 'Urgent', 'Elective'))
);

-- ============================================
-- 5. SURGERY-EQUIPMENT LINK TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS surgery_equipment (
    id SERIAL PRIMARY KEY,
    surgery_id INT NOT NULL REFERENCES hospital_schedule(id) ON DELETE CASCADE,
    equipment_id INT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
    UNIQUE(surgery_id, equipment_id)
);

-- ============================================
-- 6. OPD SCHEDULE (OUTPATIENT APPOINTMENTS) TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS opd_schedule (
    id SERIAL PRIMARY KEY,
    patient_name VARCHAR(255) NOT NULL,
    doctor_name VARCHAR(255) NOT NULL,
    department VARCHAR(255),
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    priority VARCHAR(50)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX IF NOT EXISTS idx_hospital_schedule_date ON hospital_schedule(date);
CREATE INDEX IF NOT EXISTS idx_hospital_schedule_theatre ON hospital_schedule(operation_theatre_id);
CREATE INDEX IF NOT EXISTS idx_opd_schedule_date ON opd_schedule(appointment_date);
CREATE INDEX IF NOT EXISTS idx_surgery_equipment_surgery ON surgery_equipment(surgery_id);
CREATE INDEX IF NOT EXISTS idx_surgery_equipment_equipment ON surgery_equipment(equipment_id);

-- ============================================
-- SAMPLE DATA (OPTIONAL)
-- ============================================

-- Sample Surgeons
INSERT INTO surgeons (surgeon_code, name, specialization, contact) VALUES
    ('SRG001', 'Dr. Rajesh Kumar', 'Cardiology', '+91-9876543210'),
    ('SRG002', 'Dr. Priya Sharma', 'Neurosurgery', '+91-9876543211'),
    ('SRG003', 'Dr. Amit Patel', 'Orthopedics', '+91-9876543212'),
    ('SRG004', 'Dr. Sneha Reddy', 'General Surgery', '+91-9876543213')
ON CONFLICT (surgeon_code) DO NOTHING;

-- Sample Theatres
INSERT INTO theatres (code, name, department, available, default_surgeon_id) VALUES
    ('OT-1', 'Operation Theatre 1', 'Cardiology', TRUE, 1),
    ('OT-2', 'Operation Theatre 2', 'Neurosurgery', TRUE, 2),
    ('OT-3', 'Operation Theatre 3', 'Orthopedics', TRUE, 3),
    ('OT-4', 'Operation Theatre 4', 'General Surgery', TRUE, 4)
ON CONFLICT (code) DO NOTHING;

-- Sample Equipment
INSERT INTO equipment (name, status, notes) VALUES
    ('Ventilator', 'Available', 'Model: VT-2000'),
    ('Anesthesia Machine', 'Available', 'Model: AM-500'),
    ('ECG Monitor', 'Available', 'Model: ECG-300'),
    ('Defibrillator', 'Available', 'Model: DF-400'),
    ('Surgical Lights', 'Available', 'LED Type'),
    ('Operating Table', 'Available', 'Hydraulic'),
    ('Suction Machine', 'Available', 'Model: SM-100'),
    ('Electrocautery Unit', 'Available', 'Model: EC-200')
ON CONFLICT DO NOTHING;

-- ============================================
-- NOTES
-- ============================================
-- 1. Run this file using: psql -U postgres -d surgeries -f database_schema.sql
-- 2. Make sure PostgreSQL is running and database 'surgeries' exists
-- 3. Update db_connection.py with correct credentials
-- 4. All tables use IF NOT EXISTS to avoid errors on re-run
