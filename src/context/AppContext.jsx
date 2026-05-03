import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI, STATUS_ENUM, getContract } from '../utils/contract';

const AppContext = createContext();

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [history, setHistory] = useState([]);
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [isWalletConnecting, setIsWalletConnecting] = useState(false);
  
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [inventory, setInventory] = useState({});
  const [distributorInventory, setDistributorInventory] = useState({});
  const [products, setProducts] = useState([]);

  const API_BASE = "http://localhost:5000/api";

  const fetchData = useCallback(async () => {
    try {
      const [usersRes, invRes, distInvRes, prodRes] = await Promise.all([
        fetch(`${API_BASE}/users`),
        fetch(`${API_BASE}/inventory`),
        fetch(`${API_BASE}/distributor-inventory`),
        fetch(`${API_BASE}/products`)
      ]);
      
      const latestUsers = await usersRes.json();
      const latestInventory = await invRes.json();
      const latestDistInventory = await distInvRes.json();
      const latestProducts = await prodRes.json();

      if (Array.isArray(latestUsers)) setRegisteredUsers(latestUsers);
      if (latestInventory && !latestInventory.error) setInventory(latestInventory);
      if (latestDistInventory && !latestDistInventory.error) setDistributorInventory(latestDistInventory);
      if (Array.isArray(latestProducts)) setProducts(latestProducts);

      // Concurrent Sync: Update logged-in user if their details changed in DB
      setUser(prevUser => {
        if (!prevUser || !Array.isArray(latestUsers)) return prevUser;
        const freshProfile = latestUsers.find(u => u.id && u.id.toLowerCase() === prevUser.id.toLowerCase());
        if (freshProfile) {
            // Check if any visible field changed (name, role, address, phone)
            const hasChanged = freshProfile.name !== prevUser.name || 
                               freshProfile.role !== prevUser.role ||
                               freshProfile.address !== prevUser.address ||
                               freshProfile.phone !== prevUser.phone;
            
            if (hasChanged) {
                const { pass, ...userWithoutPass } = freshProfile;
                return userWithoutPass;
            }
        }
        return prevUser;
      });
    } catch (err) {
      console.error("Polling Error:", err);
    }
  }, [API_BASE]);

  // Initial load and Polling every 3 seconds
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Connect Wallet
  const connectWallet = async () => {
    if (typeof window.ethereum === 'undefined') {
      alert("Please install MetaMask to use this feature!");
      return;
    }

    try {
      setIsWalletConnecting(true);
      
      // Request account access
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const walletAddress = accounts[0];

      // --- Network Enforcement: Sepolia (11155111 / 0xaa36a7) ---
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      const SEPOLIA_CHAIN_ID = '0xaa36a7'; 

      if (chainId !== SEPOLIA_CHAIN_ID) {
          try {
              await window.ethereum.request({
                  method: 'wallet_switchEthereumChain',
                  params: [{ chainId: SEPOLIA_CHAIN_ID }],
              });
          } catch (switchError) {
              // This error code indicates that the chain has not been added to MetaMask.
              if (switchError.code === 4902) {
                  try {
                      await window.ethereum.request({
                          method: 'wallet_addEthereumChain',
                          params: [{
                              chainId: SEPOLIA_CHAIN_ID,
                              chainName: 'Sepolia Test Network',
                              nativeCurrency: { name: 'SepoliaETH', symbol: 'SepoliaETH', decimals: 18 },
                              rpcUrls: ['https://rpc.sepolia.org'],
                              blockExplorerUrls: ['https://sepolia.etherscan.io'],
                          }],
                      });
                  } catch (addError) {
                      throw new Error("Could not add Sepolia network to MetaMask");
                  }
              } else {
                  throw new Error("Please switch your network to Sepolia in MetaMask");
              }
          }
      }

      setAccount(walletAddress);
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      setContract(contractInstance);
      
      console.log("Connected to Sepolia with wallet:", walletAddress);

      // --- Automatically link wallet address to logged-in user ---
      if (user && (!user.wallet_address || user.wallet_address.toLowerCase() !== walletAddress.toLowerCase())) {
          console.log(`Linking wallet ${walletAddress} to user ${user.id}...`);
          try {
              const res = await fetch(`${API_BASE}/users/${user.id}/wallet`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ wallet_address: walletAddress })
              });
              const data = await res.json();
              if (data.success) {
                  setUser(prev => ({ ...prev, wallet_address: walletAddress }));
                  console.log("Wallet address linked successfully in database.");
              }
          } catch (err) {
              console.error("Failed to link wallet address to database profile:", err);
          }
      }
    } catch (error) {
      console.error("Error connecting wallet:", error);
    } finally {
      setIsWalletConnecting(false);
    }
  };

  // Sync data from Blockchain
  const syncBlockchainData = useCallback(async () => {
    if (!contract) return;

    try {
      const orderIds = await contract.getAllOrderIds();
      const fetchedOrders = [];
      const fetchedHistory = [];

      for (const id of orderIds) {
        const orderData = await contract.orders(id);
        const orderHistory = await contract.getOrderHistory(id);

        fetchedOrders.push({
          id: orderData.id,
          product: orderData.product,
          quantity: Number(orderData.quantity),
          unitPrice: Number(orderData.unitPrice),
          totalPrice: Number(orderData.totalPrice),
          retailerId: orderData.retailer,
          distributorId: orderData.distributor,
          managerId: orderData.manager,
          warehouseId: orderData.warehouse,
          manufacturerId: orderData.manufacturer,
          supplierId: orderData.supplier,
          status: STATUS_ENUM[Number(orderData.status)],
          timestamp: Number(orderData.timestamp),
          requestedAt: new Date(Number(orderData.timestamp) * 1000).toLocaleString(),
          steps: orderHistory.map(h => STATUS_ENUM[Number(h.status)])
        });

        orderHistory.forEach(h => {
          fetchedHistory.push({
            id: `HIST-${id}-${h.timestamp}`,
            orderId: id,
            action: STATUS_ENUM[Number(h.status)],
            role: h.role,
            actor: h.actor,
            timestamp_raw: Number(h.timestamp),
            timestamp: new Date(Number(h.timestamp) * 1000).toLocaleString()
          });
        });
      }

      // Sort Descending: Most recent first
      setOrders(fetchedOrders.sort((a, b) => b.timestamp - a.timestamp));
      setHistory(fetchedHistory.sort((a, b) => b.timestamp_raw - a.timestamp_raw));
    } catch (error) {
      console.error("Error syncing blockchain data:", error);
    }
  }, [contract]);

  useEffect(() => {
    if (contract) {
      syncBlockchainData();
    }
  }, [contract, syncBlockchainData]);

  const login = async (id, pass) => {
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, pass })
      });
      const data = await response.json();
      if (data.success) {
        setUser(data.user);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Login error:", err);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setAccount(null);
    setContract(null);
  };

  const registerUser = async (newUser) => {
    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser)
      });
      const data = await response.json();
      if (data.success) {
        setRegisteredUsers(prev => [...prev, data.user]);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Registration error:", err);
      return false;
    }
  };

  const addProduct = async (productData) => {
    try {
      const response = await fetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });
      const data = await response.json();
      if (data.success) {
        setProducts(prev => [...prev, data.product]);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error adding product:", err);
      return false;
    }
  };

  const deleteProduct = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/products/${id}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setProducts(prev => prev.filter(p => p.id !== id));
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error deleting product:", err.message);
      alert(`Delete Failed: ${err.message}`);
      return false;
    }
  };

  const updateProduct = async (id, productData) => {
    try {
      const response = await fetch(`${API_BASE}/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Server error: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setProducts(prev => prev.map(p => p.id === id ? data.product : p));
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error updating product:", err.message);
      alert(`Update Failed: ${err.message}`);
      return false;
    }
  };

  const createOrder = async (productName, retailerId, quantity) => {
    if (!contract) {
      alert("Please connect your wallet first!");
      return;
    }

    try {
      const product = products.find(p => p.name === productName);
      const qty = parseInt(quantity) || 1;
      const unitPrice = product ? product.price : 0;
      const orderId = `ORD-${Math.random().toString(36).toUpperCase().substr(2, 6)}`;

      const tx = await contract.createOrder(orderId, productName, qty, unitPrice);
      console.log("Transaction sent:", tx.hash);

      await tx.wait();
      console.log("Status updated on blockchain!");

      // Small delay then refetch to show updated MySQL inventory
      setTimeout(fetchData, 2000);

      await syncBlockchainData();
    } catch (error) {
      console.error("Error creating order on blockchain:", error);
      alert("Failed to create order on blockchain.");
    }
  };

  const requestRestock = async (productName, quantity) => {
    if (!contract) {
      alert("Please connect your wallet first!");
      return;
    }

    try {
      const product = products.find(p => p.name === productName);
      const qty = Number(quantity);
      const unitPrice = product ? product.price : 0;
      const orderId = `RS-${Date.now()}`; // Simplified ID

      console.log(`[Restock] Calling contract.requestRestock("${orderId}", "${productName}", ${qty}, ${unitPrice})`);

      const tx = await contract.requestRestock(orderId, productName, qty, unitPrice);
      
      console.log("Restock transaction sent:", tx.hash);
      await tx.wait();

      console.log("Restock confirmed!");
      alert("Success! Restock request sent to Manager.");
      
      await syncBlockchainData();
      return true;
    } catch (error) {
      console.error("Restock Error Details:", error);
      
      // Attempt to extract revert reason
      let errorMsg = error.message;
      if (error.data && error.data.message) errorMsg = error.data.message;
      if (error.reason) errorMsg = error.reason;

      alert(`Blockchain Transaction Failed: ${errorMsg}`);
      return false;
    }
  };

  const managerRestock = async (productName, quantity) => {
    if (!contract) {
      alert("Please connect your wallet first!");
      return;
    }

    try {
      const product = products.find(p => p.name === productName);
      const qty = Number(quantity);
      const unitPrice = product ? product.price : 0;
      const orderId = `MGR-RS-${Date.now()}`;

      console.log(`[Manager Restock] Calling contract.managerRestock("${orderId}", "${productName}", ${qty}, ${unitPrice})`);

      const tx = await contract.managerRestock(orderId, productName, qty, unitPrice);
      console.log("Manager Restock transaction sent:", tx.hash);
      
      await tx.wait();
      console.log("Manager Restock confirmed!");
      
      await syncBlockchainData();
      return true;
    } catch (error) {
      console.error("Manager Restock Error:", error);
      alert(`Transaction Failed: ${error.reason || error.message}`);
      return false;
    }
  };

  const updateOrderStatus = async (orderId, statusName, role) => {
    if (!contract) {
      alert("Please connect your wallet first!");
      return;
    }

    try {
      const statusIndex = STATUS_ENUM.indexOf(statusName);
      if (statusIndex === -1) throw new Error("Invalid status name");

      const tx = await contract.updateStatus(orderId, statusIndex, role);
      console.log("Updating status transaction sent:", tx.hash);
      await tx.wait();
      console.log("Status updated on blockchain!");

      // --- Optimistic UI Updates (Immediate Feedback) ---
      const order = orders.find(o => o.id === orderId);
      if (order) {
        // 1. Manufacturer Dispatch -> Update Warehouse Audit Immediately
        if (statusName === 'Sent to Warehouse') {
          setInventory(prev => ({
            ...prev,
            [order.product]: (prev[order.product] || 0) + order.quantity
          }));
        }

        // 2. Warehouse Dispatch -> Decrease Warehouse & Increase Shop Stock Immediately
        if (statusName === 'Sent to Distributor') {
          // Decrease Warehouse
          setInventory(prev => ({
            ...prev,
            [order.product]: Math.max(0, (prev[order.product] || 0) - order.quantity)
          }));
          // Increase Distributor
          setDistributorInventory(prev => ({
            ...prev,
            [order.product]: (prev[order.product] || 0) + order.quantity
          }));
        }

        // 3. Distributor Dispatch (Allocation for Customer)
        if (statusName === 'Item available and ready to ship') {
          setDistributorInventory(prev => ({
            ...prev,
            [order.product]: Math.max(0, (prev[order.product] || 0) - order.quantity)
          }));
        }
      }

      // Force a fetch after a small delay to sync with Watcher's MySQL update
      setTimeout(fetchData, 3000);
      await syncBlockchainData();
    } catch (error) {
      console.error("Error updating status on blockchain:", error);
      alert("Failed to update status on blockchain.");
    }
  };

  const bom = products.map(p => ({
    id: p.id,
    product: p.name,
    materials: p.bom.map(m => ({ name: m.material, qty: m.qty }))
  }));

  return (
    <AppContext.Provider value={{
      user, login, logout, registerUser,
      orders, createOrder, updateOrderStatus, requestRestock, managerRestock,
      history, products, setProducts, addProduct, deleteProduct, updateProduct,
      registeredUsers, inventory, setInventory, distributorInventory,
      bom,
      account, connectWallet, isWalletConnecting,
      syncBlockchainData
    }}>
      {children}
    </AppContext.Provider>
  );
};
