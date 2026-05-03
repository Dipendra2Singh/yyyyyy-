const express = require('express');
const cors = require('cors');
const { sequelize, User, Inventory, DistributorInventory, Product } = require('./models');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// --- Auth Routes ---
app.post('/api/auth/login', async (req, res) => {
    const { id, pass } = req.body;
    try {
        const user = await User.findByPk(id);
        if (user && user.pass === pass) { // In production, use bcrypt.compare
            const { pass, ...userWithoutPass } = user.toJSON();
            res.json({ success: true, user: userWithoutPass });
        } else {
            res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const user = await User.create(req.body);
        res.json({ success: true, user });
    } catch (err) {
        res.status(400).json({ success: false, error: err.message });
    }
});

// --- Inventory Routes ---
app.get('/api/inventory', async (req, res) => {
    try {
        const items = await Inventory.findAll();
        const inventoryMap = {};
        items.forEach(item => inventoryMap[item.product_name] = item.quantity);
        res.json(inventoryMap);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/distributor-inventory', async (req, res) => {
    try {
        const items = await DistributorInventory.findAll();
        const inventoryMap = {};
        items.forEach(item => inventoryMap[item.product_name] = item.quantity);
        res.json(inventoryMap);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/inventory/update', async (req, res) => {
    const { product_name, quantity } = req.body;
    try {
        await Inventory.upsert({ product_name, quantity });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- User Routes ---
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.findAll();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/users/:id/wallet', async (req, res) => {
    const { id } = req.params;
    const { wallet_address } = req.body;
    try {
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        
        await user.update({ wallet_address });
        res.json({ success: true, user });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// --- Product Routes ---
app.get('/api/products', async (req, res) => {
    try {
        const products = await Product.findAll();
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products', async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const product = await Product.create(req.body, { transaction: t });
        
        // Initialize inventory entries for new product
        await Inventory.create({ product_name: product.name, quantity: 0 }, { transaction: t });
        await DistributorInventory.create({ product_name: product.name, quantity: 0 }, { transaction: t });

        await t.commit();
        res.json({ success: true, product });
    } catch (err) {
        if (t) await t.rollback();
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    const { name, price, bom } = req.body;
    const t = await sequelize.transaction();

    try {
        const product = await Product.findByPk(id);
        if (!product) {
            await t.rollback();
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        const oldName = product.name;

        // Update product
        await product.update({ name, price, bom }, { transaction: t });

        // If name changed, update related inventory tables
        if (oldName !== name) {
            await Inventory.update({ product_name: name }, { where: { product_name: oldName }, transaction: t });
            await DistributorInventory.update({ product_name: name }, { where: { product_name: oldName }, transaction: t });
        }

        await t.commit();
        res.json({ success: true, product });
    } catch (err) {
        if (t) await t.rollback();
        res.status(500).json({ success: false, error: err.message });
    }
});

app.delete('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    const t = await sequelize.transaction();
    try {
        const product = await Product.findByPk(id);
        if (!product) {
            await t.rollback();
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        const productName = product.name;

        // Delete from all tables
        await Inventory.destroy({ where: { product_name: productName }, transaction: t });
        await DistributorInventory.destroy({ where: { product_name: productName }, transaction: t });
        await product.destroy({ transaction: t });

        await t.commit();
        res.json({ success: true });
    } catch (err) {
        if (t) await t.rollback();
        res.status(500).json({ success: false, error: err.message });
    }
});

const PORT = process.env.PORT || 5000;
sequelize.authenticate()
    .then(() => {
        console.log('Connected to MySQL via Sequelize');
        app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    })
    .catch(err => console.error('Unable to connect to database:', err));
