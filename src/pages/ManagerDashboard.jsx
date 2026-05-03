import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  LayoutDashboard, History, Package, AlertTriangle, CheckCircle2, 
  Clock, ArrowRight, ShieldCheck, Warehouse, Factory, Search,
  TrendingUp, TrendingDown, Bell, Zap, Printer, Truck, Plus, List, Beaker
} from 'lucide-react';
import HistoryView from '../components/HistoryView';

const ManagerDashboard = () => {
  const context = useAppContext();

  // High-Level crash prevention
  if (!context) return <div className="p-20 text-center text-red-500 font-bold">Application Error: Context not found.</div>;

  const { 
    orders = [], 
    updateOrderStatus = () => {}, 
    managerRestock,
    inventory = {}, 
    history = [], 
    registeredUsers = [], 
    products = [] 
  } = context;

  const [activeTab, setActiveTab] = useState('dashboard');
  const [supplierSubTab, setSupplierSubTab] = useState('active');
  const [restockForm, setRestockForm] = useState({ productName: '', quantity: 1 });
  const [isSubmitting, setIsRestockSubmitting] = useState(false);

  const incomingDemands = orders.filter(o => o && o.status === 'Forwarded to Manager');
  const dispatchQueue = orders.filter(o => o && o.status === 'Product Received by Warehouse' && !String(o.id).startsWith('MGR-RS-'));

  // Logic for Supplier Tab
  const supplierOrders = orders.filter(o => 
    String(o.id).startsWith('MGR-RS-') || 
    ['Raw Material Requested from supplier', 'Raw Material Shipped to Manufacturer'].includes(o.status)
  );
  
  const activeSupplierOrders = supplierOrders.filter(o => !['Product Received by Warehouse', 'Final Receipt Verified'].includes(o.status));
  const completedSupplierOrders = supplierOrders.filter(o => ['Product Received by Warehouse', 'Final Receipt Verified'].includes(o.status));

  const getMaterialsForOrder = (productName, quantity) => {
    const item = products.find(p => p.name === productName);
    if (!item || !item.bom) return [];
    return item.bom.map(m => ({
      name: m.material,
      total: `${(parseFloat(m.qty) || 0) * quantity}${m.qty.replace(/[0-9.]/g, '')}`
    }));
  };

  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!restockForm.productName) return alert("Select a product");
    setIsRestockSubmitting(true);
    const success = await managerRestock(restockForm.productName, restockForm.quantity);
    if (success) {
      alert("Restock request sent to Supplier!");
      setRestockForm({ productName: '', quantity: 1 });
    }
    setIsRestockSubmitting(false);
  };

  const lowStockItems = (products || []).filter(p => (inventory?.[p.name] || 0) < 5);

  const stats = [
    { label: 'Pending Demands', value: incomingDemands.length, icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Ready for Dispatch', value: dispatchQueue.length, icon: Truck, color: 'text-emerald-600', bg: 'bg-emerald-50' }
  ];

  return (
    <div className="space-y-8 min-h-[500px]">
      {/* Tab Navigation */}
      <div className="flex flex-wrap border-b border-gray-200 gap-4 md:gap-8">
        {[
          { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
          { id: 'restock', label: 'Restock Menu', icon: Plus },
          { id: 'inventory', label: 'Inventory Audit', icon: Warehouse },
          { id: 'supplier', label: 'Supplier', icon: ShieldCheck },
          { id: 'history', label: 'Global History', icon: History },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 py-4 px-2 border-b-2 font-bold transition-all ${
              activeTab === tab.id 
                ? 'border-slate-900 text-slate-900' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'dashboard' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((s, i) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                <div className={`p-4 ${s.bg} ${s.color} rounded-2xl`}><s.icon className="w-6 h-6" /></div>
                <div><p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{s.label}</p><p className="text-2xl font-black text-gray-900">{s.value}</p></div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            <div className="xl:col-span-2 space-y-8">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="relative"><Truck className="text-emerald-600 w-6 h-6" /></div>
                  <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Warehouse Dispatch Control</h2>
                </div>
                {dispatchQueue.length === 0 ? (
                  <div className="bg-emerald-50/30 py-8 rounded-3xl border border-dashed border-emerald-100 text-center">
                    <p className="text-emerald-600/50 text-sm font-medium">No verified items awaiting dispatch instructions.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {dispatchQueue.map(order => (
                      <div key={order.id} className="bg-white p-6 rounded-3xl border-2 border-emerald-100 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 transition-all">
                        <div className="flex-1">
                          <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase tracking-widest">Verified by Warehouse</span>
                          <h4 className="text-xl font-black text-gray-900 mt-2">{order.product} <span className="text-emerald-500">x{order.quantity}</span></h4>
                          <p className="text-xs text-gray-400 font-mono mt-1">ID: {order.id}</p>
                        </div>
                        <button onClick={() => updateOrderStatus(order.id, 'Instruction to Warehouse', 'Manager')}
                          className="w-full md:w-auto px-8 py-3 bg-emerald-600 text-white rounded-xl font-black text-sm hover:bg-emerald-700 shadow-lg shadow-emerald-100 transition-all active:scale-95">
                          Authorize Dispatch <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <TrendingUp className="text-blue-600 w-6 h-6" />
                  <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Demand Orchestration</h2>
                </div>
                {incomingDemands.length === 0 ? (
                <div className="bg-white py-16 rounded-3xl border border-dashed border-gray-200 text-center">
                  <Zap className="w-12 h-12 mx-auto text-gray-200 mb-4" />
                  <p className="text-gray-400 font-medium">No pending demands requiring instructions.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {incomingDemands.map(order => {
                    const isAvailable = (inventory[order.product] || 0) >= order.quantity;
                    return (
                      <div key={order.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between gap-6">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${isAvailable ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                              {isAvailable ? 'In Stock' : 'Out of Stock'}
                            </span>
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Order ID: {order.id}</span>
                          </div>
                          <h4 className="text-xl font-black text-gray-900">{order.product} <span className="text-blue-600">x{order.quantity}</span></h4>
                          <p className="text-sm text-gray-500 mt-1 font-medium">Warehouse Level: {inventory[order.product] || 0} units</p>
                        </div>
                        <div className="flex items-center gap-3">
                            {isAvailable ? (
                              <button onClick={() => updateOrderStatus(order.id, 'Instruction to Warehouse', 'Manager')}
                                className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 flex items-center gap-2 shadow-lg shadow-emerald-100">
                                Instruct Warehouse <ArrowRight className="w-4 h-4" />
                              </button>
                            ) : (
                              <button onClick={() => updateOrderStatus(order.id, 'Raw Material Requested from supplier', 'Manager')}
                                className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 flex items-center gap-2 shadow-lg shadow-blue-100">
                                Instruct Supplier <ShieldCheck className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <Bell className="text-red-500 w-6 h-6" />
                <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Critical Alerts</h2>
              </div>
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-50">
                {lowStockItems.map(p => {
                  const qty = inventory?.[p.name] || 0;
                  return (
                    <div key={p.id || p.name} className="p-5 flex items-start gap-4 hover:bg-red-50 transition-colors">
                      <div className="p-2 bg-red-100 text-red-600 rounded-lg"><AlertTriangle className="w-5 h-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">Low Stock Alert: {p.name}</p>
                        <p className="text-xs text-gray-500 mt-1">Current level: {qty} units.</p>
                      </div>
                    </div>
                  );
                })}
                {lowStockItems.length === 0 && (
                  <div className="p-12 text-center text-gray-400 italic text-sm">All stock levels normal.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'supplier' && (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex bg-slate-100 p-2 rounded-2xl w-fit gap-3">
                {[
                    { id: 'active', label: 'Orders Going On', count: activeSupplierOrders.length },
                    { id: 'completed', label: 'Orders Completed', count: completedSupplierOrders.length },
                    { id: 'materials', label: 'Raw Material Usage', count: null }
                ].map(sub => (
                    <button 
                        key={sub.id} 
                        onClick={() => setSupplierSubTab(sub.id)}
                        className={`px-8 py-3 rounded-xl text-sm font-black uppercase tracking-widest transition-all ${
                            supplierSubTab === sub.id ? 'bg-white text-blue-700 shadow-md' : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        {sub.label} {sub.count !== null && <span className="ml-2 opacity-60">({sub.count})</span>}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-3xl border-2 border-gray-100 shadow-sm overflow-hidden">
                {supplierSubTab === 'active' && (
                    <div className="p-10 space-y-8">
                        {activeSupplierOrders.map(o => (
                            <div key={o.id} className="p-8 border-2 rounded-3xl bg-gray-50 flex justify-between items-center hover:border-blue-200 transition-all">
                                <div>
                                    <span className="text-xs font-black text-blue-700 bg-blue-50 px-3 py-1 rounded uppercase mb-3 inline-block tracking-wider border border-blue-100">Active Request</span>
                                    <h4 className="text-2xl font-black text-slate-900">{o.product} <span className="text-blue-600 ml-2">x{o.quantity}</span></h4>
                                    <p className="text-sm text-slate-500 font-mono mt-2 font-bold">Network Order ID: {o.id}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-black text-slate-400 uppercase mb-2 tracking-widest">Current Status</p>
                                    <span className="px-5 py-2 bg-amber-100 text-amber-800 rounded-xl text-sm font-black uppercase border border-amber-200 shadow-sm">{o.status}</span>
                                </div>
                            </div>
                        ))}
                        {activeSupplierOrders.length === 0 && <p className="text-center py-24 text-slate-400 font-bold italic text-lg">No active supplier orders in the pipeline.</p>}
                    </div>
                )}

                {supplierSubTab === 'completed' && (
                    <div className="p-10 space-y-8">
                        {completedSupplierOrders.map(o => (
                            <div key={o.id} className="p-8 border-2 rounded-3xl bg-emerald-50/30 border-emerald-100 flex justify-between items-center hover:bg-emerald-50 transition-all">
                                <div>
                                    <h4 className="text-2xl font-black text-slate-900">{o.product} <span className="text-emerald-600 ml-2">x{o.quantity}</span></h4>
                                    <p className="text-sm text-slate-500 font-mono mt-2 font-bold">Network Verification Date: {o.requestedAt}</p>
                                </div>
                                <div className="flex items-center gap-3 text-emerald-700 bg-emerald-100 px-6 py-3 rounded-2xl border border-emerald-200 shadow-sm">
                                    <CheckCircle2 className="w-6 h-6" />
                                    <span className="text-sm font-black uppercase tracking-widest">Fulfillment Verified</span>
                                </div>
                            </div>
                        ))}
                        {completedSupplierOrders.length === 0 && <p className="text-center py-24 text-slate-400 font-bold italic text-lg">No completed orders found in the ledger.</p>}
                    </div>
                )}

                {supplierSubTab === 'materials' && (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-900 border-b">
                                <tr className="text-xs font-black text-slate-300 uppercase tracking-widest">
                                    <th className="px-10 py-6">Order Context</th>
                                    <th className="px-10 py-6">Product Target</th>
                                    <th className="px-10 py-6">Calculated Raw Materials</th>
                                    <th className="px-10 py-6 text-left">Audit Trail</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {supplierOrders.map(o => {
                                    const mats = getMaterialsForOrder(o.product, o.quantity);
                                    return (
                                        <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-10 py-8">
                                                <p className="text-sm font-black text-slate-900 uppercase">Batch Request</p>
                                                <p className="text-xs text-blue-600 font-mono font-bold mt-1 tracking-tighter">{o.id}</p>
                                            </td>
                                            <td className="px-10 py-8">
                                                <p className="text-lg font-black text-slate-900 mb-1">{o.product}</p>
                                                <span className="text-xs font-black px-3 py-1 bg-slate-100 text-slate-700 rounded-full border border-slate-200">Target Qty: {o.quantity} Units</span>
                                            </td>
                                            <td className="px-10 py-8">
                                                <div className="flex flex-wrap gap-3">
                                                    {mats.map((m, idx) => (
                                                        <div key={idx} className="px-4 py-2 bg-white border-2 border-slate-100 rounded-2xl flex items-center gap-3 shadow-sm hover:border-blue-300 transition-all">
                                                            <div className="w-2 h-2 rounded-full bg-blue-600 shadow-sm shadow-blue-200"></div>
                                                            <div className="flex flex-col">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">{m.name}</span>
                                                                <span className="text-sm font-black text-slate-900 leading-none">{m.total}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-10 py-8 text-left">
                                                <div className="flex justify-start">
                                                    <span className="text-[11px] font-black px-4 py-2 bg-slate-900 text-white rounded-xl uppercase tracking-tighter shadow-lg shadow-slate-200 whitespace-nowrap border-b-2 border-blue-500">
                                                        IMMUTABLE DATA
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
      )}

      {activeTab === 'restock' && (
        <div className="space-y-12 animate-in fade-in duration-500">
          <section className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3 mb-8">
              <Zap className="text-blue-600 w-6 h-6" />
              <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tighter">Warehouse Inventory Replenishment</h2>
            </div>
            <form onSubmit={handleRestockSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Product</label>
                <select 
                  className="w-full p-4 border rounded-2xl bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                  value={restockForm.productName}
                  onChange={e => setRestockForm({...restockForm, productName: e.target.value})}
                  required
                >
                  <option value="">Choose product...</option>
                  {products.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Quantity</label>
                <input 
                  type="number" min="1"
                  className="w-full p-4 border rounded-2xl bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none font-bold"
                  value={restockForm.quantity}
                  onChange={e => setRestockForm({...restockForm, quantity: e.target.value})}
                  required
                />
              </div>
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full p-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? 'Processing...' : 'Send to Supplier'}
              </button>
            </form>
          </section>

          <section className="space-y-6">
            <h3 className="text-xl font-black text-gray-900 uppercase tracking-tighter flex items-center gap-3">
              <History className="text-gray-400 w-6 h-6" /> Internal Restock History
            </h3>
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b">
                  <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                    <th className="px-6 py-4">Batch ID</th>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4 text-center">Quantity</th>
                    <th className="px-6 py-4">Current Status</th>
                    <th className="px-6 py-4 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {orders.filter(o => String(o.id).startsWith('MGR-RS-')).map(o => (
                    <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono text-[10px] font-bold text-blue-600">{o.id}</td>
                      <td className="px-6 py-4 font-black text-gray-900">{o.product}</td>
                      <td className="px-6 py-4 text-center font-bold text-gray-500">{o.quantity} Units</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-[10px] font-black uppercase ${o.status === 'Product Received by Warehouse' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-xs font-bold text-gray-400">{o.requestedAt}</td>
                    </tr>
                  ))}
                  {orders.filter(o => String(o.id).startsWith('MGR-RS-')).length === 0 && (
                    <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-400 italic">No manager-initiated restock orders found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
          <div className="p-8 border-b flex justify-between items-center text-slate-900">
            <h3 className="text-2xl font-black uppercase tracking-tighter">Live Inventory Audit</h3>
            <button className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all flex items-center gap-2">
              <Printer className="w-4 h-4" /> Export Report
            </button>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(products || []).length > 0 ? (products || []).map(p => {
              const qty = inventory?.[p.name] || 0;
              return (
                <div key={p.id || p.name} className="p-6 border rounded-3xl bg-slate-50 hover:border-slate-300 transition-all group">
                  <div className="flex justify-between items-start mb-6">
                    <div className={`p-4 bg-white rounded-2xl shadow-sm ${qty < 10 ? 'text-red-600' : 'text-slate-900'}`}><Package className="w-8 h-8" /></div>
                    <span className={`text-[10px] font-black px-2 py-1 rounded-md uppercase ${qty < 10 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {qty < 10 ? 'Restock Soon' : 'Healthy'}
                    </span>
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mb-1">{p.name}</h4>
                  <p className={`text-4xl font-black text-slate-900 tracking-tighter mt-4`}>{qty} <span className="text-lg text-slate-400 font-bold uppercase tracking-widest ml-1">Units</span></p>
                </div>
              );
            }) : <p className="col-span-full text-center text-gray-400 py-12">No products registered in the system.</p>}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm">
          <HistoryView history={history} orders={orders} registeredUsers={registeredUsers} userRole="Manager" />
        </div>
      )}
    </div>
  );
};

export default ManagerDashboard;