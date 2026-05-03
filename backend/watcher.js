const { ethers } = require('ethers');
const { Inventory, DistributorInventory, sequelize } = require('./models');
require('dotenv').config();

// Use the full ABI for consistent indexing and named properties
const ABI = [
    {
        "anonymous": false,
        "inputs": [
            { "indexed": false, "internalType": "string", "name": "orderId", "type": "string" },
            { "indexed": false, "internalType": "enum SupplyChain.Status", "name": "status", "type": "uint8" },
            { "indexed": false, "internalType": "address", "name": "actor", "type": "address" },
            { "indexed": false, "internalType": "string", "name": "role", "type": "string" },
            { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" }
        ],
        "name": "StatusUpdated",
        "type": "event"
    },
    {
        "inputs": [
            { "internalType": "string", "name": "", "type": "string" }
        ],
        "name": "orders",
        "outputs": [
            { "internalType": "string", "name": "id", "type": "string" },
            { "internalType": "string", "name": "product", "type": "string" },
            { "internalType": "uint256", "name": "quantity", "type": "uint256" },
            { "internalType": "uint256", "name": "unitPrice", "type": "uint256" },
            { "internalType": "uint256", "name": "totalPrice", "type": "uint256" },
            { "internalType": "address", "name": "retailer", "type": "address" },
            { "internalType": "address", "name": "distributor", "type": "address" },
            { "internalType": "address", "name": "manager", "type": "address" },
            { "internalType": "address", "name": "warehouse", "type": "address" },
            { "internalType": "address", "name": "manufacturer", "type": "address" },
            { "internalType": "address", "name": "supplier", "type": "address" },
            { "internalType": "uint8", "name": "status", "type": "uint8" },
            { "internalType": "uint256", "name": "timestamp", "type": "uint256" },
            { "internalType": "bool", "name": "exists", "type": "bool" }
        ],
        "stateMutability": "view",
        "type": "function"
    }
];

const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
const contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, ABI, provider);

async function watchEvents() {
    console.log("Blockchain Watcher started and listening for events...");
    console.log(`Watching Contract: ${process.env.CONTRACT_ADDRESS}`);

    contract.on("StatusUpdated", async (orderId, statusRaw, actor, role) => {
        const status = Number(statusRaw);
        console.log(`\n[Watcher] Event Received: StatusUpdated | Order: ${orderId} | Status: ${status} | Role: ${role}`);

        try {
            // Retrieve order details using named properties from the Result object
            const orderData = await contract.orders(orderId);
            
            const product_name = (orderData.product || "").trim();
            const quantity = Number(orderData.quantity);
            const retailerAddress = orderData.retailer;

            if (!product_name) {
                console.error(` - [Error] Could not retrieve product name for order ${orderId}`);
                return;
            }

            const isRestock = !retailerAddress || retailerAddress === '0x0000000000000000000000000000000000000000';
            console.log(` - Order Info: "${product_name}" | Qty: ${quantity} | IsRestock: ${isRestock}`);

            // --- WAREHOUSE STOCK LOGIC ---

            // Status 6: Sent to Warehouse (Manufacturer Dispatch)
            // This is when the Warehouse Inventory should first reflect the new items
            if (status === 6) {
                const [item, created] = await Inventory.findOrCreate({
                    where: { product_name: product_name },
                    defaults: { quantity: 0 }
                });
                const newQty = item.quantity + quantity;
                await item.update({ quantity: newQty });
                console.log(` - [MySQL] SUCCESS: Increased Warehouse stock for ${product_name} on Manufacturer Dispatch (${item.quantity} -> ${newQty})`);
            }

            // Status 8: Sent to Distributor (Warehouse Dispatch)
            // Decrease Warehouse stock and Increase Distributor stock simultaneously
            if (status === 8) {
                // 1. Decrease Warehouse Inventory
                const item = await Inventory.findOne({ where: { product_name: product_name } });
                if (item) {
                    const newQty = Math.max(0, item.quantity - quantity);
                    await item.update({ quantity: newQty });
                    console.log(` - [MySQL] SUCCESS: Decreased Warehouse stock for ${product_name} (${item.quantity} -> ${newQty})`);
                }

                // 2. Increase Distributor Inventory (Shop Stock)
                const [dItem, created] = await DistributorInventory.findOrCreate({
                    where: { product_name: product_name },
                    defaults: { quantity: 0 }
                });
                const newDQty = dItem.quantity + quantity;
                await dItem.update({ quantity: newDQty });
                console.log(` - [MySQL] SUCCESS: Increased Distributor stock for ${product_name} on Warehouse Dispatch (${dItem.quantity} -> ${newDQty})`);
            }

            // --- DEPRECATED/IDEMPOTENT RECEIPT LOGIC ---
            // Inventory is now primarily updated on Dispatch (6/8) to satisfy user audit expectations.

            // --- DISTRIBUTOR STOCK CONSUMPTION ---

            // Status 12: Item Available (Allocation from Distributor Shop stock for Customer Order)
            if (status === 12 && !isRestock) {
                const dItem = await DistributorInventory.findOne({ where: { product_name: product_name } });
                if (dItem) {
                    const newDQty = Math.max(0, dItem.quantity - quantity);
                    await dItem.update({ quantity: newDQty });
                    console.log(` - [MySQL] SUCCESS: Deducted Distributor stock for Customer Order ${product_name} (${dItem.quantity} -> ${newDQty})`);
                }
            }
            
        } catch (err) {
            console.error(` - [Error] Processing failed:`, err.message);
        }
    });
}

sequelize.authenticate()
    .then(() => {
        console.log("Database connected. Starting watcher...");
        watchEvents().catch(err => console.error("Watcher Startup Error:", err));
    })
    .catch(err => console.error("Database Connection Error:", err));
