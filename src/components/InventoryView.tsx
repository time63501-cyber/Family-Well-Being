/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { InventoryItem } from '../types';
import { 
  Package, 
  Plus, 
  Minus, 
  AlertTriangle, 
  CheckCircle, 
  Share2, 
  Copy, 
  Trash2, 
  Edit3, 
  Search, 
  Sparkles, 
  MessageSquare,
  ShoppingBag,
  ExternalLink,
  Info,
  RefreshCw
} from 'lucide-react';

interface InventoryViewProps {
  items?: InventoryItem[];
  inventory?: InventoryItem[];
  onUpdateItem?: (item: InventoryItem) => void;
  onUpdateQuantity?: (id: string, delta: number) => void;
  onAddItem: (item: Omit<InventoryItem, 'id' | 'lastUpdated'>) => void;
  onDeleteItem: (id: string) => void;
  onClearAllInventory?: () => void;
  onSync?: () => Promise<void> | void;
  addToast: (text: string, type: 'success' | 'error' | 'info') => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  inventory,
  onUpdateItem,
  onUpdateQuantity,
  onAddItem,
  onDeleteItem,
  onClearAllInventory,
  onSync,
  addToast
}) => {
  const itemList = items || inventory || [];
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [shareMode, setShareMode] = useState<'low_only' | 'all'>('low_only');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('Just now');

  const handleSyncClick = async () => {
    setIsSyncing(true);
    try {
      if (onSync) {
        await onSync();
      } else {
        localStorage.setItem('niramaya_inventory', JSON.stringify(itemList));
      }
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSyncedTime(timeStr);
      addToast('Inventory stock synchronized with database!', 'success');
    } catch (err) {
      addToast('Inventory synchronized locally.', 'info');
    } finally {
      setTimeout(() => setIsSyncing(false), 500);
    }
  };

  // New item form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('groceries');
  const [currentQuantity, setCurrentQuantity] = useState<number>(10);
  const [unit, setUnit] = useState('pcs');
  const [minThreshold, setMinThreshold] = useState<number>(5);
  const [notes, setNotes] = useState('');

  // Handle quantity increment/decrement
  const handleQuantityChange = (item: InventoryItem, delta: number) => {
    if (onUpdateQuantity) {
      onUpdateQuantity(item.id, delta);
    } else if (onUpdateItem) {
      const updatedQty = Math.max(0, item.currentQuantity + delta);
      const updatedItem: InventoryItem = {
        ...item,
        currentQuantity: updatedQty,
        lastUpdated: new Date().toISOString().split('T')[0]
      };
      onUpdateItem(updatedItem);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Please enter an item name.', 'error');
      return;
    }
    onAddItem({
      name: name.trim(),
      category,
      currentQuantity: Number(currentQuantity),
      unit: unit.trim() || 'pcs',
      minThreshold: Number(minThreshold),
      notes: notes.trim()
    });
    addToast(`Added "${name}" to Pantry Inventory!`, 'success');
    
    // Reset form
    setName('');
    setCategory('groceries');
    setCurrentQuantity(10);
    setUnit('pcs');
    setMinThreshold(5);
    setNotes('');
    setIsAddModalOpen(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (onUpdateItem) {
      onUpdateItem({
        ...editingItem,
        lastUpdated: new Date().toISOString().split('T')[0]
      });
    } else if (onUpdateQuantity) {
      const orig = itemList.find(i => i.id === editingItem.id);
      if (orig) {
        const delta = editingItem.currentQuantity - orig.currentQuantity;
        if (delta !== 0) {
          onUpdateQuantity(editingItem.id, delta);
        }
      }
    }
    addToast(`Updated "${editingItem.name}" stock details.`, 'success');
    setEditingItem(null);
  };

  // Filter items safely
  const filteredItems = (itemList || []).filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const lowStockItems = (itemList || []).filter((item) => item.currentQuantity <= item.minThreshold);
  const urgentItems = (itemList || []).filter((item) => item.currentQuantity <= item.minThreshold / 2);

  // Generate WhatsApp Message - Only stuff to buy
  const generateWhatsAppMessage = () => {
    const targetItems = shareMode === 'low_only' ? lowStockItems : (itemList || []);

    if (targetItems.length === 0) {
      return `🛒 *Shopping List*\n\n✅ Everything is well stocked! No items need to be bought right now.`;
    }

    let msg = `🛒 *Items to Buy / Refill List*:\n\n`;

    targetItems.forEach((item, index) => {
      const isLow = item.currentQuantity <= item.minThreshold;
      const isUrgent = item.currentQuantity <= item.minThreshold / 2;
      const statusText = isUrgent ? ' (URGENT REFILL)' : isLow ? ' (Low Stock)' : '';
      
      msg += `${index + 1}. *${item.name}*${statusText}\n`;
      msg += `   • Current Stock: ${item.currentQuantity} ${item.unit} (Min Target: ${item.minThreshold} ${item.unit})\n`;
      if (item.notes) {
        msg += `   • For: ${item.notes}\n`;
      }
    });

    return msg;
  };

  const shareText = generateWhatsAppMessage();

  const handleWhatsAppShare = () => {
    const encodedText = encodeURIComponent(shareText);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`;
    window.open(whatsappUrl, '_blank');
    addToast('Opening WhatsApp with formatted refill list...', 'info');
  };

  const handleCopyList = () => {
    navigator.clipboard.writeText(shareText);
    addToast('Refill list copied to clipboard!', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* HEADER HERO */}
      <div className="glass-card p-6 md:p-8 relative overflow-hidden bg-linear-to-br from-amber-500/10 via-stone-900/5 to-amber-900/10 border border-amber-500/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 text-amber-800 text-xs font-extrabold uppercase tracking-wider border border-amber-500/30">
              <Package className="w-3.5 h-3.5" /> Kitchen & Health Supplies Tracker
            </div>
            <h1 className="text-2xl md:text-3xl font-display font-extrabold text-stone-900 tracking-tight">
              Pantry, Protein & Supplement Inventory
            </h1>
            <p className="text-stone-600 text-sm max-w-2xl leading-relaxed">
              Track real-time quantities of pea protein isolate, eggs, sattu, chia seeds, and daily supplements. Send formatted 1-click refill orders directly to WhatsApp!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {itemList.length > 0 && onClearAllInventory && (
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to clear all inventory items to start fresh?')) {
                    onClearAllInventory();
                    addToast('All inventory items cleared! You can now add your own items.', 'info');
                  }
                }}
                className="px-4 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-extrabold rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 hover:scale-102 touch-target"
                title="Wipe inventory list to start fresh"
              >
                <Trash2 className="w-4 h-4 text-rose-600" />
                <span>Clear All Items</span>
              </button>
            )}

            <button
              onClick={handleSyncClick}
              disabled={isSyncing}
              title={`Last synced: ${lastSyncedTime}`}
              className="px-4 py-3 bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 border border-amber-500/30 font-extrabold rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 hover:scale-102 touch-target disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 text-amber-700 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Sync Inventory' : 'Sync Inventory'}</span>
            </button>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-5 py-3 bg-stone-900 hover:bg-stone-800 text-white font-extrabold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2.5 hover:scale-102 touch-target"
            >
              <Plus className="w-5 h-5 text-amber-400" />
              Add New Item
            </button>
          </div>
        </div>

        {/* METRIC PILLS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-6 border-t border-amber-500/20">
          <div className="p-3.5 rounded-2xl bg-white/70 border border-amber-100 backdrop-blur-xs">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">Total Tracked</span>
            <span className="text-2xl font-black text-stone-900 mt-0.5 block">{itemList.length} Items</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-300/50 backdrop-blur-xs">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">Needs Refill</span>
            <span className="text-2xl font-black text-amber-900 mt-0.5 block flex items-center gap-1.5">
              {lowStockItems.length}
              {lowStockItems.length > 0 && <AlertTriangle className="w-5 h-5 text-amber-600" />}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-300/50 backdrop-blur-xs">
            <span className="text-[11px] font-bold text-rose-800 uppercase tracking-wider block">Urgent Action</span>
            <span className="text-2xl font-black text-rose-900 mt-0.5 block">{urgentItems.length} Items</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-300/50 backdrop-blur-xs">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">Healthy Stock</span>
            <span className="text-2xl font-black text-emerald-900 mt-0.5 block">
              {itemList.length - lowStockItems.length} Items
            </span>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 glass-card p-4">
        {/* Category Selector */}
        <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'protein', label: '💪 Protein' },
            { id: 'groceries', label: '🥦 Groceries' },
            { id: 'supplements', label: '💊 Supplements' },
            { id: 'kitchen', label: '🍳 Kitchen' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedCategory === cat.id
                  ? 'bg-amber-500 text-stone-950 shadow-xs scale-102'
                  : 'bg-white/50 text-stone-600 hover:bg-white hover:text-stone-900'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search protein, eggs..."
            className="w-full glass-input rounded-xl py-2 pl-9 pr-3 text-xs text-stone-800 font-medium"
          />
        </div>
      </div>

      {/* INVENTORY ITEMS GRID */}
      {filteredItems.length === 0 ? (
        <div className="glass-card p-12 text-center space-y-3">
          <Package className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="text-lg font-bold text-stone-700">No Inventory Items Found</h3>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            No items match your selected filter or search query. Click "Add New Item" to create a new stock item.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isUrgent = item.currentQuantity <= item.minThreshold / 2;
            const isLow = item.currentQuantity <= item.minThreshold;
            const stockPercent = Math.min(100, Math.round((item.currentQuantity / (item.minThreshold * 2)) * 100));

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`glass-card p-5 relative overflow-hidden transition-all border ${
                  isUrgent
                    ? 'border-rose-300 bg-rose-50/40 shadow-xs'
                    : isLow
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-white/60 bg-white/40 hover:border-amber-200'
                }`}
              >
                {/* Top Badge & Category */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-0.5">
                      {item.category}
                    </span>
                    <h3 className="text-base font-extrabold text-stone-900 tracking-tight leading-snug">
                      {item.name}
                    </h3>
                  </div>

                  {/* Status Badge */}
                  {isUrgent ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold uppercase tracking-wider shrink-0 flex items-center gap-1 shadow-xs">
                      <AlertTriangle className="w-3 h-3" /> Urgent Refill
                    </span>
                  ) : isLow ? (
                    <span className="px-2.5 py-1 rounded-full bg-amber-500 text-stone-950 text-[10px] font-extrabold uppercase tracking-wider shrink-0 flex items-center gap-1 shadow-xs">
                      <AlertTriangle className="w-3 h-3" /> Getting Low
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-extrabold uppercase tracking-wider shrink-0 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> In Stock
                    </span>
                  )}
                </div>

                {/* QUANTITY & QUICK ADJUST BUTTONS */}
                <div className="my-4 p-3.5 rounded-2xl bg-white/80 border border-stone-200/60 backdrop-blur-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">Current Stock</span>
                    <div className="text-2xl font-black text-stone-900 flex items-baseline gap-1">
                      {item.currentQuantity}
                      <span className="text-xs font-semibold text-stone-500">{item.unit}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleQuantityChange(item, -1)}
                      className="p-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl transition-all font-bold active:scale-95 touch-target"
                      title="Decrease Stock"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleQuantityChange(item, 1)}
                      className="p-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl transition-all font-bold active:scale-95 touch-target"
                      title="Increase Stock"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* PROGRESS BAR */}
                <div className="space-y-1 mb-3">
                  <div className="flex justify-between text-[11px] font-bold text-stone-500">
                    <span>Threshold: {item.minThreshold} {item.unit}</span>
                    <span>{stockPercent}% capacity</span>
                  </div>
                  <div className="w-full bg-stone-200/80 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        isUrgent ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(5, stockPercent))}%` }}
                    />
                  </div>
                </div>

                {/* NOTES */}
                {item.notes && (
                  <p className="text-xs text-stone-600 bg-stone-50/80 p-2.5 rounded-xl border border-stone-200/50 leading-relaxed mb-4">
                    💡 <span className="font-semibold">{item.notes}</span>
                  </p>
                )}

                {/* ACTIONS */}
                <div className="flex items-center justify-between pt-2 border-t border-stone-200/40 text-xs">
                  <span className="text-[10px] text-stone-400 font-mono">
                    Updated: {item.lastUpdated || 'Today'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditingItem(item)}
                      className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-all"
                      title="Edit Item"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Remove "${item.name}" from inventory?`)) {
                          onDeleteItem(item.id);
                          addToast(`Removed "${item.name}"`, 'info');
                        }
                      }}
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-all"
                      title="Delete Item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* WHATSAPP REFILL SHARE SECTION */}
      <div className="glass-card p-6 md:p-8 bg-linear-to-br from-emerald-900/10 via-stone-900/5 to-emerald-800/10 border border-emerald-500/30 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-900 text-xs font-extrabold uppercase tracking-wider border border-emerald-500/30">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-700" /> WhatsApp Direct Refill Assistant
            </div>
            <h2 className="text-xl md:text-2xl font-display font-extrabold text-stone-900">
              Share Grocery & Supplement Refill Request
            </h2>
            <p className="text-xs text-stone-600 max-w-2xl leading-relaxed">
              Generate a clean, formatted refill request message and send it to your family WhatsApp group or grocer in 1-click.
            </p>
          </div>

          {/* MODE TOGGLES */}
          <div className="flex bg-stone-900/10 p-1 rounded-xl border border-stone-200 shrink-0">
            <button
              onClick={() => setShareMode('low_only')}
              className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition-all ${
                shareMode === 'low_only'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              ⚠️ Low Stock Only ({lowStockItems.length})
            </button>
            <button
              onClick={() => setShareMode('all')}
              className={`px-3 py-1.5 text-xs font-extrabold rounded-lg transition-all ${
                shareMode === 'all'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              📋 Complete List ({itemList.length})
            </button>
          </div>
        </div>

        {/* TEXT PREVIEW BOX */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center justify-between">
            <span>Message Preview:</span>
            <span className="text-[11px] font-mono text-emerald-800">Ready to send</span>
          </label>
          <div className="bg-stone-900 text-emerald-100 font-mono text-xs p-4 rounded-2xl border border-stone-800 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto shadow-inner">
            {shareText}
          </div>
        </div>

        {/* ACTION SHARE BUTTONS */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <button
            onClick={handleWhatsAppShare}
            className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2.5 hover:scale-102 touch-target cursor-pointer"
          >
            <Share2 className="w-5 h-5 text-emerald-200" />
            Send to WhatsApp
          </button>

          <button
            onClick={handleCopyList}
            className="w-full sm:w-auto px-5 py-3.5 bg-white text-stone-800 border border-stone-300 font-extrabold rounded-2xl hover:bg-stone-50 transition-all flex items-center justify-center gap-2 touch-target"
          >
            <Copy className="w-4 h-4 text-stone-600" />
            Copy Message Text
          </button>
        </div>
      </div>

      {/* ADD ITEM MODAL */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card max-w-lg w-full p-6 md:p-8 space-y-6 bg-white border border-stone-200"
            >
              <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-amber-600" /> Add New Pantry / Supplement Item
                </h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Pea Protein Isolate, Eggs, Sattu..."
                    className="w-full glass-input rounded-xl p-3 text-sm text-stone-800 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full glass-input rounded-xl p-3 text-xs text-stone-800 font-medium"
                    >
                      <option value="protein">💪 Protein</option>
                      <option value="groceries">🥦 Groceries</option>
                      <option value="supplements">💊 Supplements</option>
                      <option value="kitchen">🍳 Kitchen</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Measuring Unit
                    </label>
                    <input
                      type="text"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="e.g. g, pcs, kg, scoops"
                      className="w-full glass-input rounded-xl p-3 text-xs text-stone-800 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Current Stock Quantity
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={currentQuantity}
                      onChange={(e) => setCurrentQuantity(Number(e.target.value))}
                      className="w-full glass-input rounded-xl p-3 text-sm font-mono text-stone-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Min Refill Threshold
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={minThreshold}
                      onChange={(e) => setMinThreshold(Number(e.target.value))}
                      className="w-full glass-input rounded-xl p-3 text-sm font-mono text-stone-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Special Notes / Specific Member Need
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. For Goutham (120g protein plan, acne-safe)"
                    className="w-full glass-input rounded-xl p-3 text-xs text-stone-800"
                  />
                </div>

                <div className="flex gap-3 pt-4 border-t border-stone-200">
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-stone-900 text-white font-extrabold rounded-xl hover:bg-stone-800 transition-all text-sm"
                  >
                    Save Item to Pantry
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-3 bg-stone-100 text-stone-700 font-bold rounded-xl hover:bg-stone-200 transition-all text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT ITEM MODAL */}
      <AnimatePresence>
        {editingItem && (
          <div className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card max-w-lg w-full p-6 md:p-8 space-y-6 bg-white border border-stone-200"
            >
              <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-amber-600" /> Edit Stock Details
                </h3>
                <button
                  onClick={() => setEditingItem(null)}
                  className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Item Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.name}
                    onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                    className="w-full glass-input rounded-xl p-3 text-sm text-stone-800 font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Current Stock
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingItem.currentQuantity}
                      onChange={(e) => setEditingItem({ ...editingItem, currentQuantity: Number(e.target.value) })}
                      className="w-full glass-input rounded-xl p-3 text-sm font-mono text-stone-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                      Min Threshold
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={editingItem.minThreshold}
                      onChange={(e) => setEditingItem({ ...editingItem, minThreshold: Number(e.target.value) })}
                      className="w-full glass-input rounded-xl p-3 text-sm font-mono text-stone-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                    Notes
                  </label>
                  <input
                    type="text"
                    value={editingItem.notes || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value })}
                    className="w-full glass-input rounded-xl p-3 text-xs text-stone-800"
                  />
                </div>

                <div className="flex gap-3 pt-4 border-t border-stone-200">
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-stone-900 text-white font-extrabold rounded-xl hover:bg-stone-800 transition-all text-sm"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingItem(null)}
                    className="px-4 py-3 bg-stone-100 text-stone-700 font-bold rounded-xl hover:bg-stone-200 transition-all text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
