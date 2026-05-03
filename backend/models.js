const { Sequelize, DataTypes } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS, {
    host: process.env.DB_HOST,
    dialect: 'mysql',
    logging: false
});

const User = sequelize.define('User', {
    id: { type: DataTypes.STRING, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM('Admin', 'Supplier', 'Manufacturer', 'Distributor', 'Retailer', 'Manager', 'Warehouse'), allowNull: false },
    pass: { type: DataTypes.STRING, allowNull: false },
    address: { type: DataTypes.TEXT },
    phone: { type: DataTypes.STRING },
    wallet_address: { type: DataTypes.STRING }
}, { timestamps: false, tableName: 'users' });

const Inventory = sequelize.define('Inventory', {
    product_name: { type: DataTypes.STRING, primaryKey: true },
    quantity: { type: DataTypes.INTEGER, defaultValue: 0 }
}, { timestamps: false, tableName: 'inventory' });

const DistributorInventory = sequelize.define('DistributorInventory', {
    product_name: { type: DataTypes.STRING, primaryKey: true },
    quantity: { type: DataTypes.INTEGER, defaultValue: 0 }
}, { timestamps: false, tableName: 'distributor_inventory' });

const Product = sequelize.define('Product', {
    id: { type: DataTypes.STRING, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    price: { type: DataTypes.INTEGER, allowNull: false },
    bom: { type: DataTypes.JSON }
}, { timestamps: false, tableName: 'products' });

module.exports = { sequelize, User, Inventory, DistributorInventory, Product };
