import React, { useState, useMemo } from 'react';
import { 
  Search, ChevronDown, Package, Clock, CheckCircle2, User, 
  Store, Truck, Factory, ShieldCheck, Warehouse, ArrowRight, LayoutDashboard
} from 'lucide-react';
import { STATUS_ENUM } from '../utils/contract';

const HistoryView = ({ history = [], orders = [], registeredUsers = [], userRole }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRetailer, setFilterRetailer] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const safeHistory = Array.isArray(history) ? history : [];
  const safeOrders = Array.isArray(orders) ? orders : [];

  const getStepLog = (orderId, stepName) => {
    return safeHistory.find(h => {
      const action = h?.action || "";
      const step = stepName || "";
      return h?.orderId === orderId && 
        (action === step || action.includes(step) || step.includes(action));
    });
  };

  const filteredOrders = safeOrders.filter(order => {
    if (!order) return false;
    const orderId = order.id || "";
    const matchesSearch = orderId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterRetailer ? order.retailerId === filterRetailer : true;
    return matchesSearch && matchesFilter;
  });

  const pipelineSteps = STATUS_ENUM || [];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
          <input 
            placeholder="Search Order ID..." 
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        {(userRole === 'Admin' || userRole === 'Distributor' || userRole === 'Manager') && (
          <div className="relative">
            <select 
              className="pl-4 pr-10 py-2.5 rounded-xl border border-gray-200 appearance-none bg-white font-medium"
              value={filterRetailer}
              onChange={e => setFilterRetailer(e.target.value)}
            >
              <option value="">All Retailers</option>
              {(registeredUsers || []).filter(u => u?.role === 'Retailer').map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.id})</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-3 text-gray-400 w-5 h-5 pointer-events-none" />
          </div>
        )}
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.map((order, idx) => {
          if (!order) return null;
          const isSelected = selectedOrder === order.id;
          return (
            <div key={order.id || idx} className={`bg-white border rounded-2xl overflow-hidden transition-all ${isSelected ? 'border-blue-600 shadow-lg' : 'border-gray-100 hover:border-gray-200'}`}>
              <div 
                onClick={() => setSelectedOrder(isSelected ? null : order.id)}
                className="p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-gray-50"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${isSelected ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600'}`}>
                    <Package className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">{order.product} (x{order.quantity})</h4>
                    <p className="text-xs text-gray-500 font-mono">ID: {order.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xs font-bold text-gray-400 uppercase">Current Status</p>
                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${(order.status || "").includes('Verified') ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {order.status || 'Processing'}
                    </span>
                  </div>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${isSelected ? 'rotate-180' : ''}`} />
                </div>
              </div>

              {isSelected && (
                <div className="border-t border-gray-100">
                  {/* Interactive Visual Pipeline */}
                  <div className="p-8 bg-slate-50 overflow-x-auto">
                    <h5 className="text-sm font-black text-gray-400 uppercase mb-8 flex items-center gap-2">
                      <LayoutDashboard className="w-5 h-5" /> Live Tracking Pipeline (Chronological)
                    </h5>
                    <div className="flex flex-row min-w-max justify-start relative pb-12 overflow-x-visible">
                      {safeHistory
                        .filter(h => h.orderId === order.id)
                        .sort((a, b) => a.timestamp_raw - b.timestamp_raw)
                        .map((log, sIdx, arr) => {
                          const step = log.action;
                          const icon = getStepIcon(step);
                          const isLast = sIdx === arr.length - 1;

                          return (
                            <div key={sIdx} className="flex items-center group">
                              {/* The Node */}
                              <div className="flex flex-col items-center gap-3 relative z-10 px-6">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border-2 transition-all duration-500 ${
                                  !isLast ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 
                                  'bg-white border-blue-600 text-blue-600 animate-pulse shadow-lg scale-110'
                                }`}>
                                  {!isLast ? <CheckCircle2 className="w-6 h-6" /> : icon}
                                </div>
                                <div className="text-center space-y-2 min-h-[160px]">
                                  <p className="text-sm font-black leading-tight uppercase max-w-[130px] mx-auto text-gray-900">
                                    {step}
                                  </p>
                                  <div className="animate-in fade-in zoom-in-95 duration-700 bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                                    <span className="text-[10px] font-black text-blue-700 bg-blue-50 px-2 py-1 rounded-full uppercase tracking-tighter">
                                      {log.role || 'System'}
                                    </span>
                                    <div className="mt-2 flex flex-col items-center border-t border-gray-50 pt-2">
                                      <p className="text-xs text-gray-600 font-mono font-bold leading-none">{log.timestamp?.split(', ')[1] || log.timestamp}</p>
                                      <p className="text-[10px] text-gray-400 font-mono leading-none mt-1">{log.timestamp?.split(', ')[0] || ''}</p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              
                              {/* Connector Line */}
                              {!isLast && (
                                <div className="w-20 h-1 bg-blue-600 -mt-[174px] relative">
                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-blue-600 rotate-45"></div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Vertical Timeline View */}
                  <div className="p-6 bg-white border-t border-gray-100">
                    <h5 className="text-xs font-bold text-gray-400 uppercase mb-6 flex items-center gap-2">
                      <Clock className="w-4 h-4" /> Comprehensive Immutable Logs
                    </h5>
                    <div className="space-y-6 relative ml-4">
                      <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gray-100"></div>
                      {safeHistory.filter(h => h && h.orderId === order.id).map((log, lIdx) => (
                        <div key={lIdx} className="flex gap-4 relative z-10 group">
                          <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                            {getStepIcon(log.action)}
                          </div>
                          <div className="flex-1 pb-4 border-b border-gray-50 last:border-0">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                              <div>
                                <p className="text-sm font-bold text-gray-900">{log.action || 'Unknown Action'}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-[10px] font-bold text-blue-600 uppercase bg-blue-50 px-2 py-0.5 rounded">{log.role}</span>
                                  <span className="text-[10px] text-gray-400">• {log.timestamp}</span>
                                </div>
                              </div>
                              <div className="flex-1 flex justify-center">
                                <div className="text-[10px] font-mono text-slate-900 bg-slate-100 px-4 py-1.5 rounded-lg border border-slate-200 font-black shadow-sm uppercase tracking-tighter break-all text-center max-w-md">
                                  Block Verified: <span className="text-blue-700">{log.actor}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const getStepIcon = (status) => {
  if (!status || typeof status !== 'string') return <Package className="w-4 h-4" />;
  const s = status.toLowerCase();
  if (s.includes('retailer')) return <Store className="w-4 h-4" />;
  if (s.includes('distributor') || s.includes('available') || s.includes('packaging') || s.includes('shipped')) return <Truck className="w-4 h-4" />;
  if (s.includes('manager')) return <User className="w-4 h-4" />;
  if (s.includes('warehouse')) return <Warehouse className="w-4 h-4" />;
  if (s.includes('supplier')) return <ShieldCheck className="w-4 h-4" />;
  if (s.includes('manufacturer') || s.includes('manufacturing')) return <Factory className="w-4 h-4" />;
  return <Package className="w-4 h-4" />;
};

export default HistoryView;
