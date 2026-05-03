import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  Truck, ArrowRight, FileText, CheckCircle2, Clock, MapPin, 
  History, LayoutDashboard, Search, Filter, ChevronDown, 
  Store, Factory, ShieldCheck, Plus, Package, CheckCircle, Printer, X, User, Send, Warehouse, ClipboardCheck, ShoppingCart, Box, Download
} from 'lucide-react';
import HistoryView from '../components/HistoryView';

// Sub-components defined outside for stability
const RestockForm = ({ products, onRestock }) => {
  const [pName, setPName] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!pName) return;
    setLoading(true);
    await onRestock(pName, qty);
    setLoading(false);
    setPName(''); setQty(1);
  };

  return (
    <div className="bg-white p-8 rounded-3xl border shadow-sm">
      <h3 className="text-xl font-bold mb-6">Request Restock from Manager</h3>
      <form onSubmit={onSubmit} className="flex flex-col md:flex-row gap-4">
        <select className="flex-1 p-3 border rounded-xl" value={pName} onChange={e => setPName(e.target.value)} required>
          <option value="">Select Product...</option>
          {(products || []).map(p => <option key={p.id || p.name} value={p.name}>{p.name}</option>)}
        </select>
        <input type="number" min="1" className="w-32 p-3 border rounded-xl" value={qty} onChange={e => setQty(Number(e.target.value))} required />
        <button type="submit" disabled={loading} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold">
          {loading ? 'Sending...' : 'Send Request'}
        </button>
      </form>
    </div>
  );
};

const InvoiceModal = ({ order, onClose, users, distributor, getRetailer }) => {
  if (!order) return null;
  
  // Use the robust helper to find the retailer profile
  const retailer = getRetailer(order.retailerId);
  
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[100] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl relative shadow-2xl rounded-2xl overflow-hidden no-print">
        
        {/* Visible Header Controls */}
        <div className="p-4 bg-slate-50 border-b flex justify-between items-center no-print">
            <h3 className="font-bold text-slate-700 flex items-center gap-2"><FileText className="w-5 h-5" /> Document Preview</h3>
            <div className="flex gap-2">
                <button onClick={() => window.print()} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-2 hover:bg-blue-700 shadow-md">
                    <Printer className="w-3.5 h-3.5" /> Print Bill
                </button>
                <button onClick={() => window.print()} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-2 hover:bg-emerald-700 shadow-md">
                    <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
                <button onClick={onClose} className="bg-white text-gray-700 px-4 py-2 rounded-lg font-bold text-xs flex items-center gap-2 hover:bg-gray-100 border shadow-sm">
                    <X className="w-3.5 h-3.5" /> Close
                </button>
            </div>
        </div>

        {/* --- ACTUAL BILL CONTENT START --- */}
        <div className="p-10 text-slate-900 font-mono print:p-0">
          
          <div className="space-y-6 mb-8">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <Box className="w-10 h-10 text-blue-600" />
                <div>
                    <span className="text-3xl font-black uppercase tracking-tighter block">SupplyChain</span>
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.3em]">Verified Ledger</span>
                </div>
              </div>
              <div className="text-right">
                <h1 className="text-2xl font-black uppercase tracking-widest text-slate-300">Invoice</h1>
                <p className="text-xs font-bold text-slate-500 mt-1">ORD: {order.id}</p>
              </div>
            </div>
            
            <div className="pt-6 border-t border-slate-100 grid grid-cols-2 gap-8">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">From (Distributor)</p>
                <h2 className="text-lg font-black uppercase">{distributor?.name || "Official Distributor"}</h2>
                <p className="text-sm font-bold opacity-70 leading-relaxed">{distributor?.address || "Network Node Hub"}</p>
                <p className="text-sm font-bold opacity-70 mt-1">{distributor?.phone || "Contact Verified"}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Bill To (Retailer)</p>
                <h2 className="text-lg font-black uppercase">{retailer?.name || "Registered Retailer"}</h2>
                <p className="text-sm font-bold opacity-70 leading-relaxed">{retailer?.address || order.retailerId}</p>
                <p className="text-sm font-bold opacity-70 mt-1">{retailer?.phone || "N/A"}</p>
                {!retailer && <p className="text-[8px] font-mono text-red-500 mt-2 uppercase font-black">! Profile details not linked to wallet</p>}
              </div>
            </div>
          </div>

          <div className="border-t-2 border-dashed border-slate-200 my-8"></div>

          <div className="mb-10">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b-2 border-slate-900">
                  <th className="py-4 font-black uppercase">Product Description</th>
                  <th className="py-4 text-center font-black uppercase">Unit Price</th>
                  <th className="py-4 text-center font-black uppercase">Qty</th>
                  <th className="py-4 text-right font-black uppercase">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-6 font-black text-lg uppercase">{order.product}</td>
                  <td className="py-6 text-center font-bold">₹{(order.unitPrice || 0).toLocaleString()}</td>
                  <td className="py-6 text-center font-bold">{order.quantity}</td>
                  <td className="py-6 text-right font-black text-lg">₹{(order.totalPrice || 0).toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-6 border-t-2 border-slate-900">
            <div className="text-right space-y-1">
              <p className="text-xs font-black text-slate-400 uppercase">Grand Total</p>
              <p className="text-4xl font-black text-slate-900 tracking-tighter">₹{(order.totalPrice || 0).toLocaleString()}</p>
            </div>
          </div>

          <div className="mt-20 pt-8 border-t border-slate-100 flex justify-between items-end">
            <div className="space-y-4">
                <div className="flex items-center gap-3">
                   <ShieldCheck className="w-6 h-6 text-blue-600" />
                   <div className="text-left">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-900">Blockchain Authenticated</p>
                      <p className="text-[8px] font-mono text-slate-400 break-all max-w-xs">{order.retailerId}</p>
                   </div>
                </div>
                <p className="text-[9px] font-bold text-slate-400">Generated on: {order.requestedAt}</p>
            </div>
            <div className="text-right">
                <div className="w-32 h-1 border-b-2 border-slate-900 mb-2 mx-auto"></div>
                <p className="text-[10px] font-black uppercase">Authorized Signature</p>
            </div>
          </div>

        </div>
        {/* --- ACTUAL BILL CONTENT END --- */}

      </div>
    </div>
  );
};

const DistributorDashboard = () => {
  const context = useAppContext();
  
  if (!context) return <div className="p-8 text-center font-bold">Error: App Context not found</div>;

  const { 
    user, orders = [], updateOrderStatus, history = [], requestRestock,
    registeredUsers = [], distributorInventory = {}, products = [] 
  } = context;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedBill, setSelectedBill] = useState(null);

  // Helper to identify if an order is an internal restock specifically for the Distributor
  const isRestockOrder = (o) => o && String(o.id).startsWith('RS-');

  // Filters
  const pendingRequests = orders.filter(o => o && o.status === 'Retailer Requested to Distributor' && !isRestockOrder(o));
  const inboundWarehouse = orders.filter(o => o && o.status === 'Sent to Distributor');
  
  const outboundProcess = orders.filter(o => o && !isRestockOrder(o) && [
    'Product Received by Distributor', 
    'Packaging is on progress', 
    'Packaging done and ready to shipped', 
    'Item available and ready to ship'
  ].includes(o.status));

  // Filter ONLY restocks for the new tab
  const restockOrders = orders.filter(o => o && isRestockOrder(o));

  // Filter ONLY customer orders (from retailers) for the new tab
  const customerOrders = orders.filter(o => o && !isRestockOrder(o));

  // Robust helper to identify retailer by ID or Wallet Address
  const getRetailer = (retailerId) => {
    if (!retailerId || retailerId === '0x0000000000000000000000000000000000000000') return null;
    return (registeredUsers || []).find(u => 
      (u?.id?.toLowerCase() === retailerId.toLowerCase()) ||
      (u?.wallet_address && u.wallet_address.toLowerCase() === retailerId.toLowerCase())
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex border-b gap-1 md:gap-4 overflow-hidden">
        {[
          { id: 'dashboard', label: 'Orders', icon: LayoutDashboard },
          { id: 'inventory', label: 'Shop Stock', icon: Warehouse },
          { id: 'restock', label: 'Restock', icon: Plus },
          { id: 'restock_details', label: 'Restock Logs', icon: History },
          { id: 'retailer_orders', label: 'Retailer Orders', icon: ShoppingCart },
          { id: 'history', label: 'System Logs', icon: History },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-1.5 py-4 px-3 md:px-6 font-bold border-b-2 shrink-0 transition-all text-xs md:text-sm ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-blue-500'}`}>
            <tab.icon className="w-3.5 h-3.5 md:w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'dashboard' && (
        <div className="space-y-12 animate-in fade-in duration-300">
          
          {/* Section 1: Inbound from Warehouse */}
          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <ClipboardCheck className="w-6 h-6 text-emerald-600" />
              <h3 className="text-xl font-bold text-gray-900">Incoming from Warehouse</h3>
              {inboundWarehouse.length > 0 && <span className="bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full animate-bounce">{inboundWarehouse.length}</span>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inboundWarehouse.map(o => (
                  <div key={o.id} className={`bg-white p-6 rounded-2xl border-2 shadow-sm flex justify-between items-center ${isRestockOrder(o) ? 'border-slate-200' : 'border-emerald-100'}`}>
                    <div>
                      <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded mb-1 inline-block ${isRestockOrder(o) ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {isRestockOrder(o) ? 'Restock Item' : 'Retailer Order'}
                      </span>
                      <h4 className="font-bold">{o.product} x{o.quantity}</h4>
                      <p className="text-xs text-gray-500">ID: {o.id}</p>
                    </div>
                    <button onClick={() => updateOrderStatus(o.id, 'Product Received by Distributor', 'Distributor')} className="bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold text-sm shadow-md hover:bg-emerald-700">Verify Receipt</button>
                  </div>
                ))}
                {inboundWarehouse.length === 0 && <p className="text-gray-400 italic bg-gray-50 p-6 rounded-2xl border border-dashed text-center w-full col-span-full">No incoming warehouse shipments.</p>}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Section 2: Retailer Requests */}
            <section className="space-y-4">
              <h3 className="text-xl font-bold flex items-center gap-2"><Clock className="w-5 h-5 text-orange-500" /> Retailer Requests</h3>
              <div className="space-y-4">
                {pendingRequests.map(o => {
                  const isAvailable = distributorInventory && (distributorInventory[o.product] || 0) >= o.quantity;
                  return (
                    <div key={o.id} className="bg-white p-6 rounded-2xl border shadow-sm flex justify-between items-center">
                      <div><p className="font-mono text-[10px] text-gray-400">{o.id}</p><h4 className="font-bold">{o.product} x{o.quantity}</h4></div>
                      <div className="flex gap-2">
                          <button onClick={() => {
                            if (isAvailable) {
                              updateOrderStatus(o.id, 'Item available and ready to ship', 'Distributor');
                            } else {
                              updateOrderStatus(o.id, 'Forwarded to Manager', 'Distributor');
                            }
                          }} className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold text-xs shadow-md hover:bg-blue-700">
                            {isAvailable ? "Available in stock and ready to pack" : "Process Request"}
                          </button>
                      </div>
                    </div>
                  );
                })}
                {pendingRequests.length === 0 && <p className="text-gray-400 italic text-center py-4">No new requests.</p>}
              </div>
            </section>

            {/* Section 3: Internal Processing & Shipping */}
            <section className="space-y-4">
              <h3 className="text-xl font-bold flex items-center gap-2"><Truck className="w-5 h-5 text-blue-500" /> Fulfillment & Packaging</h3>
              <div className="space-y-4">
                {outboundProcess.map(o => (
                  <div key={o.id} className="bg-white p-6 rounded-2xl border shadow-sm space-y-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded">{o.status}</span>
                            <h4 className="font-bold mt-2 text-lg">{o.product} x{o.quantity}</h4>
                        </div>
                        <button onClick={() => setSelectedBill(o)} className="text-blue-600 font-bold text-[10px] hover:underline">View Bill</button>
                    </div>
                    <div className="flex gap-2">
                        {o.status === 'Product Received by Distributor' && (
                            <button onClick={() => updateOrderStatus(o.id, 'Packaging is on progress', 'Distributor')} className="w-full bg-slate-900 text-white py-2 rounded-lg font-bold text-sm">Start Packaging</button>
                        )}
                        {o.status === 'Packaging is on progress' && (
                            <button onClick={() => updateOrderStatus(o.id, 'Packaging done and ready to shipped', 'Distributor')} className="w-full bg-slate-900 text-white py-2 rounded-lg font-bold text-sm">Finish Packaging</button>
                        )}
                        {(o.status === 'Packaging done and ready to shipped' || o.status === 'Item available and ready to ship') && (
                            <button onClick={() => updateOrderStatus(o.id, 'Shipped to Retailer', 'Distributor')} className="w-full bg-blue-600 text-white py-2 rounded-lg font-bold text-sm shadow-lg shadow-blue-100">Ship to Retailer</button>
                        )}
                    </div>
                  </div>
                ))}
                {outboundProcess.length === 0 && <p className="text-gray-400 italic text-center py-4">Nothing to process.</p>}
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === 'restock_details' && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="flex items-center gap-3">
            <History className="w-6 h-6 text-slate-600" />
            <h2 className="text-xl font-bold text-gray-800">Internal Restock Archive</h2>
          </div>
          <div className="bg-white p-6 rounded-3xl border shadow-sm">
            <div className="space-y-4">
              {restockOrders.map(o => (
                <div key={o.id} className="p-4 border rounded-2xl flex justify-between items-center bg-gray-50">
                   <div>
                      <p className="text-[10px] font-mono text-gray-400">{o.id}</p>
                      <h4 className="font-bold text-gray-900">{o.product} x{o.quantity}</h4>
                      <p className="text-xs text-gray-500 mt-1">Requested on: {o.requestedAt}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Current Status</p>
                      <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${o.status === 'Product Received by Distributor' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                        {o.status === 'Product Received by Distributor' ? 'Received and verified the slip' : o.status}
                      </span>
                   </div>
                </div>
              ))}
              {restockOrders.length === 0 && <p className="text-center text-gray-400 py-10 italic">No restock orders found.</p>}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'retailer_orders' && (
        <div className="bg-white rounded-3xl border shadow-sm overflow-hidden animate-in fade-in duration-500">
          <div className="p-8 border-b bg-slate-900 text-white flex justify-between items-center">
            <div>
                <h3 className="text-2xl font-black uppercase tracking-tighter">Retailer Order History</h3>
                <p className="text-slate-400 text-xs font-medium uppercase tracking-widest mt-1">Full Ledger of Customer Transactions</p>
            </div>
            <ShoppingCart className="w-8 h-8 opacity-20" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 border-b">
                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Retailer Name</th>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4 text-center">Qty</th>
                  <th className="px-6 py-4 text-right">Price/Item</th>
                  <th className="px-6 py-4 text-right">Total Price</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customerOrders.map(o => {
                  const r = getRetailer(o.retailerId);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono text-[10px] font-bold text-slate-500">
                        {o.id}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-gray-900">{r?.name || 'Unknown Retailer'}</p>
                        <p className="text-[10px] font-mono text-gray-400">{o.retailerId?.substring(0, 12)}...</p>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-700">{o.product}</td>
                      <td className="px-6 py-4 text-center font-bold text-blue-600">{o.quantity}</td>
                      <td className="px-6 py-4 text-right text-gray-500">₹{(o.unitPrice || 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-right font-black text-gray-900">₹{(o.totalPrice || 0).toLocaleString()}</td>
                      <td className="px-6 py-4 text-center">
                        {['Shipped to Retailer', 'Final Receipt Verified'].includes(o.status) ? (
                          <button 
                              onClick={() => setSelectedBill(o)}
                              className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 mx-auto hover:bg-blue-700 shadow-md shadow-blue-100"
                          >
                              <FileText className="w-3 h-3" /> View Bill
                          </button>
                        ) : (
                          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-[9px] font-black uppercase border border-slate-200">
                             {o.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {customerOrders.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-20 text-gray-400 italic">No retailer orders recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="bg-white rounded-3xl border p-8 grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in">
            {(products || []).map(p => {
                const qty = distributorInventory?.[p.name] || 0;
                return (
                    <div key={p.id || p.name} className="p-6 border rounded-3xl bg-gray-50 border-gray-100 hover:border-blue-200 transition-all">
                        <Package className="w-8 h-8 text-blue-600 mb-4" />
                        <h4 className="font-bold text-gray-900">{p.name}</h4>
                        <p className="text-3xl font-black">{qty} <span className="text-xs text-gray-400 uppercase">Units</span></p>
                    </div>
                );
            })}
            {(products || []).length === 0 && <p className="col-span-full text-center text-gray-400 py-10">No products registered in the system.</p>}
        </div>
      )}

      {activeTab === 'restock' && <RestockForm products={products} onRestock={requestRestock} />}

      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border p-6 animate-in fade-in">
          <HistoryView history={history} orders={orders} registeredUsers={registeredUsers} userRole="Distributor" />
        </div>
      )}

      {selectedBill && (
        <InvoiceModal 
          order={selectedBill} 
          onClose={() => setSelectedBill(null)} 
          users={registeredUsers} 
          distributor={user} 
          getRetailer={getRetailer} 
        />
      )}
    </div>
  );
};

export default DistributorDashboard;
