import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { 
  Warehouse, LayoutDashboard, History, Package, Clock, 
  Truck, CheckCircle2, AlertCircle, Search, Filter, 
  ChevronDown, ArrowRight, ClipboardCheck, Zap, XCircle, AlertTriangle, Factory, Send
} from 'lucide-react';
import HistoryView from '../components/HistoryView';

const WarehouseDashboard = () => {
  const { 
    orders = [], updateOrderStatus, inventory = {}, history = [], 
    registeredUsers = [], products = [], requestRestock
  } = useAppContext();
  
  const [activeTab, setActiveTab] = useState('dashboard');

  const handleDispatch = async (order) => {
    const availableQty = inventory[order.product] || 0;
    
    if (availableQty < order.quantity) {
      alert("not enough product in stock");
      
      // Send message to manager by triggering a restock request
      if (window.confirm(`Would you like to send an automated restock request to the Manager for ${order.product} (Qty: ${order.quantity})?`)) {
        await managerRestock(order.product, order.quantity);
      }
      return;
    }

    // Proceed with dispatch if stock is available
    updateOrderStatus(order.id, 'Sent to Distributor', 'Warehouse Officer');
  };

  const inboundShipments = orders.filter(o => o && o.status === 'Sent to Warehouse');
  const outboundShipments = orders.filter(o => o && o.status === 'Instruction to Warehouse');
  
  // Historical Logs: Derived from global history to show all past actions
  const manufacturingReceivedLog = history
    .filter(h => h && h.action === 'Product Received by Warehouse')
    .map(h => {
      const order = orders.find(o => o.id === h.orderId);
      return { ...h, product: order?.product || 'Unknown', quantity: order?.quantity || 0 };
    });

  const dispatchedProductsLog = history
    .filter(h => h && h.action === 'Sent to Distributor')
    .map(h => {
      const order = orders.find(o => o.id === h.orderId);
      return { ...h, product: order?.product || 'Unknown', quantity: order?.quantity || 0 };
    });

  const stats = [
    { label: 'Total SKU', value: Object.keys(inventory || {}).length, icon: Package, color: 'text-slate-600', bg: 'bg-slate-50' },
    { label: 'Inbound Pending', value: inboundShipments.length, icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Ready for Dispatch', value: outboundShipments.length, icon: Truck, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Verified Today', value: (orders || []).filter(o => o && o.status && o.status.includes('Warehouse') && o.timestamp > (Date.now()/1000 - 86400)).length, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' }
  ];

  return (
    <div className="space-y-8">
      {/* Tab Navigation */}
      <div className="flex flex-wrap border-b border-gray-200 gap-4 md:gap-8">
        {[
          { id: 'dashboard', label: 'Logistics', icon: LayoutDashboard },
          { id: 'inventory', label: 'Inventory', icon: Warehouse },
          { id: 'manufacturing', label: 'Mfg Received', icon: Factory },
          { id: 'dispatched', label: 'Dispatched', icon: Send },
          { id: 'history', label: 'Global Logs', icon: History },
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Inbound Logistics */}
            <section className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <ClipboardCheck className="text-orange-600 w-6 h-6" />
                <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Inbound Logistics</h2>
              </div>
              {inboundShipments.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl border border-dashed border-gray-200 text-center text-gray-400 italic">No incoming shipments from manufacturer.</div>
              ) : (
                inboundShipments.map(order => (
                  <div key={order.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest bg-orange-50 px-2 py-0.5 rounded">Incoming Goods</span>
                        <h3 className="font-mono font-bold text-gray-900 mt-1">{order.id}</h3>
                        <p className="text-sm text-gray-600 font-bold">{order.product} (x{order.quantity})</p>
                      </div>
                      <button onClick={() => updateOrderStatus(order.id, 'Product Received by Warehouse', 'Warehouse Officer')} 
                        className="px-6 py-3 bg-slate-900 text-white rounded-xl text-sm font-black hover:bg-black flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-slate-100">
                        Verify & Audit <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Outbound Logistics */}
            <section className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <Truck className="text-blue-600 w-6 h-6" />
                <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">Outbound Logistics</h2>
              </div>
              {outboundShipments.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl border border-dashed border-gray-200 text-center text-gray-400 italic">No dispatch instructions from manager.</div>
              ) : (
                outboundShipments.map(order => (
                  <div key={order.id} className="bg-white p-6 rounded-3xl border-blue-50 border-2 shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded">Manager Instruction</span>
                        <h3 className="font-mono font-bold text-gray-900 mt-1">{order.id}</h3>
                        <p className="text-sm text-gray-500 font-bold">{order.product} (x{order.quantity})</p>
                      </div>
                      <button onClick={() => handleDispatch(order)} 
                        className="px-6 py-3 bg-blue-600 text-white rounded-xl text-sm font-black hover:bg-blue-700 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-blue-100">
                        Dispatch Now <Truck className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
          <div className="p-8 border-b flex justify-between items-center bg-slate-900 text-white">
            <h3 className="text-2xl font-black uppercase tracking-tighter">Warehouse Inventory Audit</h3>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(products || []).map(p => {
              const qty = inventory?.[p.name] || 0;
              const isLow = qty < 5;
              const isOut = qty === 0;
              return (
                <div key={p.id || p.name} className={`p-6 border rounded-3xl transition-all ${isOut ? 'bg-red-50 border-red-200' : isLow ? 'bg-orange-50 border-orange-200' : 'bg-slate-50 border-slate-100 hover:border-slate-300'}`}>
                  <div className="flex justify-between items-start mb-6">
                    <div className={`p-4 rounded-2xl shadow-sm ${isOut ? 'bg-white text-red-600' : isLow ? 'bg-white text-orange-600' : 'bg-white text-slate-900'}`}><Package className="w-8 h-8" /></div>
                    <div className="flex flex-col items-end gap-1">
                      {isOut && <span className="text-[9px] font-black px-2 py-1 bg-red-600 text-white rounded uppercase flex items-center gap-1"><XCircle className="w-2 h-2" /> Out of Stock</span>}
                      {isLow && !isOut && <span className="text-[9px] font-black px-2 py-1 bg-orange-500 text-white rounded uppercase flex items-center gap-1"><AlertTriangle className="w-2 h-2" /> Low Stock</span>}
                    </div>
                  </div>
                  <h4 className="text-xl font-black text-slate-900 mb-1">{p.name}</h4>
                  <p className={`text-4xl font-black tracking-tighter mt-4 ${isOut ? 'text-red-700' : 'text-slate-900'}`}>{qty} <span className="text-lg text-slate-400 font-bold uppercase tracking-widest ml-1">Units</span></p>
                </div>
              );
            })}
            {(products || []).length === 0 && <p className="col-span-full text-center text-gray-400 py-10">No products registered in the system.</p>}
          </div>
        </div>
      )}

      {activeTab === 'manufacturing' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
          <div className="p-8 border-b bg-emerald-900 text-white flex justify-between items-center">
            <h3 className="text-2xl font-black uppercase tracking-tighter text-white">Manufacturing Intake Log</h3>
            <Factory className="w-8 h-8 opacity-20" />
          </div>
          <div className="p-8 space-y-4">
            {manufacturingReceivedLog.map((log, idx) => (
              <div key={idx} className="p-6 border rounded-2xl bg-emerald-50 border-emerald-100 flex justify-between items-center">
                <div>
                  <p className="text-[10px] font-mono text-emerald-600 font-bold uppercase tracking-widest mb-1">Receipt Verified</p>
                  <h4 className="font-bold text-gray-900">{log.product} x{log.quantity}</h4>
                  <p className="text-xs text-gray-500">Order ID: {log.orderId}</p>
                </div>
                <div className="text-right">
                   <p className="text-[10px] font-bold text-gray-400 uppercase">Received At</p>
                   <p className="text-xs font-mono font-bold text-gray-700">{log.timestamp || 'N/A'}</p>
                </div>
              </div>
            ))}
            {manufacturingReceivedLog.length === 0 && <p className="text-center py-20 text-gray-400 italic font-medium">No manufacturing intake records found.</p>}
          </div>
        </div>
      )}

      {activeTab === 'dispatched' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
          <div className="p-8 border-b bg-blue-900 text-white flex justify-between items-center">
            <h3 className="text-2xl font-black uppercase tracking-tighter text-white">Warehouse Dispatch Log</h3>
            <Send className="w-8 h-8 opacity-20" />
          </div>
          <div className="p-8 space-y-4">
            {dispatchedProductsLog.map((log, idx) => (
              <div key={idx} className="p-6 border rounded-2xl bg-blue-50 border-blue-100 flex justify-between items-center">
                <div>
                  <p className="text-[10px] font-mono text-blue-600 font-bold uppercase tracking-widest mb-1">Dispatch Confirmed</p>
                  <h4 className="font-bold text-gray-900">{log.product} x{log.quantity}</h4>
                  <p className="text-xs text-gray-500">Target: Distributor Hub • ID: {log.orderId}</p>
                </div>
                <div className="text-right flex flex-col items-end gap-1">
                   <span className="px-2 py-0.5 bg-blue-600 text-white text-[9px] font-black rounded uppercase">Processed</span>
                   <p className="text-xs font-mono font-bold text-gray-400 mt-1">{log.timestamp || 'N/A'}</p>
                </div>
              </div>
            ))}
            {dispatchedProductsLog.length === 0 && <p className="text-center py-20 text-gray-400 italic font-medium">No dispatch records found.</p>}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm">
          <HistoryView history={history} orders={orders} registeredUsers={registeredUsers} userRole="Warehouse" />
        </div>
      )}
    </div>
  );
};

export default WarehouseDashboard;
