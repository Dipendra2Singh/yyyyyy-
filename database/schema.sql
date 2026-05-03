-- Create Database
CREATE DATABASE IF NOT EXISTS major_pro_db;
USE major_pro_db;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role ENUM('Admin', 'Supplier', 'Manufacturer', 'Distributor', 'Retailer', 'Manager', 'Warehouse') NOT NULL,
    pass VARCHAR(255) NOT NULL, -- In production, use hashed passwords
    address TEXT,
    phone VARCHAR(20),
    wallet_address VARCHAR(60),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Inventory Table
CREATE TABLE IF NOT EXISTS inventory (
    product_name VARCHAR(100) PRIMARY KEY,
    quantity INT DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Distributor Shop Inventory Table
CREATE TABLE IF NOT EXISTS distributor_inventory (
    product_name VARCHAR(100) PRIMARY KEY,
    quantity INT DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Products & BoM Table (Off-chain metadata)
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price INT NOT NULL,
    bom JSON -- Store Bill of Materials as JSON array
);

-- Seed Initial Users
INSERT IGNORE INTO users (id, name, role, pass, address, phone) VALUES
('admin', 'System Admin', 'Admin', 'admin123', 'Main Office', '000-000'),
('supplier', 'Global Materials Co', 'Supplier', 'supply123', 'Industrial Zone', '111-222'),
('manufacturer', 'Mega Factory', 'Manufacturer', 'manu123', 'Assembly Line A', '333-444'),
('distributor', 'Quick Ship Ltd', 'Distributor', 'dist123', 'Warehouse 5', '555-666'),
('retailer', 'Corner Store', 'Retailer', 'retail123', 'Market St 12', '777-888'),
('manager', 'Global Manager', 'Manager', 'manage123', 'HQ', '999-999'),
('warehouse', 'Central Warehouse', 'Warehouse', 'ware123', 'Logistics Hub', '888-888');

-- Seed Initial Inventory
INSERT IGNORE INTO inventory (product_name, quantity) VALUES
('Packet of Biscuits', 45);

-- Seed Initial Products
INSERT IGNORE INTO products (id, name, price, bom) VALUES
('p2', 'Packet of Biscuits', 20, '[{"material": "Sugar", "qty": "5g"}, {"material": "Besan", "qty": "10g"}, {"material": "Water", "qty": "10ml"}]');

