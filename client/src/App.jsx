import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import { 
  LayoutDashboard, Calculator, Package, Tags, Settings, LogOut, Plus, Trash2, User, Printer, 
  Menu, X, Loader2, AlertTriangle, RefreshCw, Search, Lock, FileSpreadsheet, CheckCircle2,
  Palette, Coffee, Calendar, List, Grid3X3, ArrowDownToLine, Shirt, Scissors, Notebook, Layers, 
  Users, ShoppingBag, ImageIcon, MapPin, Phone, Upload, ZoomIn, Edit, Share2, MessageCircle,
  ChevronLeft, ChevronRight
} from 'lucide-react';

// --- KONFIGURASI API (SIAP ONLINE/CYBERPANEL) ---
// Gunakan Environment Variable atau fallback ke Port 3000
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000/api';
const BASE_URL = import.meta.env.VITE_BASE_URL || 'http://127.0.0.1:3000';

// KATEGORI LENGKAP
const CATEGORIES = [
    'A3', 'Indoor', 'Outdoor', 'Merchandise', 'Kalender', 
    'Laminasi', 'Desain', 'Paket', 'Tekstile', 'Kiss Cut', 'Spiral'
];

// --- HELPER FUNCTIONS ---
const getCategoryColor = (cat) => {
    switch(cat) {
        case 'A3': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
        case 'Indoor': return 'bg-purple-100 text-purple-700 border-purple-200';
        case 'Outdoor': return 'bg-orange-100 text-orange-700 border-orange-200';
        case 'Merchandise': return 'bg-pink-100 text-pink-700 border-pink-200';
        case 'Kalender': return 'bg-blue-100 text-blue-700 border-blue-200';
        case 'Laminasi': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'Desain': return 'bg-gray-100 text-gray-700 border-gray-200';
        case 'Paket': return 'bg-teal-100 text-teal-700 border-teal-200';
        case 'Tekstile': return 'bg-rose-100 text-rose-700 border-rose-200';
        case 'Kiss Cut': return 'bg-lime-100 text-lime-700 border-lime-200';
        case 'Spiral': return 'bg-slate-100 text-slate-700 border-slate-200';
        default: return 'bg-gray-50 text-gray-600 border-gray-200';
    }
};

const getUnitType = (category) => {
    if (category === 'Indoor' || category === 'Outdoor' || category === 'Tekstile') return 'meter';
    if (category === 'A3' || category === 'Laminasi' || category === 'Kiss Cut') return 'sheet';
    return 'pcs'; 
};

// --- COMPONENT: IMAGE PREVIEW MODAL ---
const ImageModal = ({ src, alt, onClose }) => {
    if (!src) return null;
    return (
        <div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
            <button onClick={onClose} className="absolute top-4 right-4 text-white hover:text-gray-300 bg-white/10 p-2 rounded-full backdrop-blur-md"><X size={32} /></button>
            <div className="relative max-w-4xl max-h-[90vh] w-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
                <img src={src} alt={alt} className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl border border-white/10"/>
            </div>
        </div>
    );
};

// --- COMPONENT: LOGIN MODAL ---
const LoginModal = ({ isOpen, onClose, onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/login`, { email, password });
      if (res.data.success) { onLogin(res.data.user); onClose(); }
    } catch (err) {
      setError(err.code === "ERR_NETWORK" ? 'Gagal Connect Server 3000' : 'Login Gagal');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in zoom-in duration-200">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md border border-gray-100 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X size={24} /></button>
        <h2 className="text-2xl font-bold text-center mb-6">Admin Login</h2>
        {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-center text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required className="w-full px-4 py-3 border rounded-xl" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" required className="w-full px-4 py-3 border rounded-xl" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
          <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-3 rounded-xl hover:bg-indigo-700 font-bold">{loading ? '...' : 'Masuk'}</button>
        </form>
      </div>
    </div>
  );
};

// --- COMPONENT: IMPORT MODAL ---
const ImportModal = ({ isOpen, onClose, onImportCompleted }) => {
    const [rawText, setRawText] = useState('');
    const [parsedData, setParsedData] = useState([]);
    const [importing, setImporting] = useState(false);
    const [progress, setProgress] = useState({ current: 0, total: 0 });
    const [mode, setMode] = useState('standard'); 

    if (!isOpen) return null;

    const handleParse = () => {
        if (!rawText.trim()) return;
        const lines = rawText.trim().split('\n');
        const newData = [];
        
        if (mode === 'standard') {
            lines.forEach(line => {
                if (line.toLowerCase().includes('produk') && line.toLowerCase().includes('harga')) return;
                if (!line.trim()) return;
                let parts = line.split('\t'); if (parts.length < 2) parts = line.split(','); 
                let name = parts[0]?.trim();
                if (!name) return;

                let category = 'A3'; 
                const lowerName = name.toLowerCase();
                CATEGORIES.forEach(cat => { if (lowerName.includes(cat.toLowerCase())) category = cat; });
                if (lowerName.includes('spanduk')) category = 'Outdoor';
                if (lowerName.includes('stiker')) category = 'A3';

                const priceRetail = parseInt((parts[1] || '0').replace(/[^0-9]/g, '')) || 0;
                const priceReseller = parseInt((parts[2] || '0').replace(/[^0-9]/g, '')) || priceRetail;

                if (priceRetail > 0) {
                    newData.push({ name, category, price_retail: priceRetail, price_reseller: priceReseller });
                }
            });
            setParsedData(newData);
        } else if (mode === 'matrix') {
            const headerParts = lines[0].split('\t').map(h => h.trim());
            const qtyIndices = [];
            headerParts.forEach((header, index) => {
                const qty = parseInt(header.replace(/[^0-9]/g, ''));
                if (qty > 0) qtyIndices.push({ index, qty });
            });
            if (qtyIndices.length === 0) { alert("Header Qty tidak ditemukan"); return; }

            for (let i = 1; i < lines.length; i++) {
                const line = lines[i]; if (!line.trim()) continue;
                const parts = line.split('\t');
                const productName = parts[0]?.trim();
                if (!productName) continue;
                qtyIndices.forEach(col => {
                    if (parts[col.index]) {
                        const price = parseInt(parts[col.index].replace(/[^0-9]/g, '')) || 0;
                        if (price > 0) {
                            newData.push({ name: `${productName} (Qty ${col.qty})`, category: 'Kalender', price_retail: price, price_reseller: price });
                        }
                    }
                });
            }
            setParsedData(newData);
        }
    };

    const handleImport = async () => {
        setImporting(true);
        let successCount = 0;
        for (let i = 0; i < parsedData.length; i++) {
            setProgress({ current: i + 1, total: parsedData.length });
            try {
                const item = parsedData[i];
                await axios.post(`${API_URL}/products`, { ...item, unit_type: getUnitType(item.category) });
                successCount++;
            } catch (err) { console.error(err); }
        }
        setImporting(false);
        alert(`Sukses import ${successCount} produk.`);
        onImportCompleted(); onClose(); setParsedData([]); setRawText('');
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white p-6 rounded-xl w-full max-w-2xl shadow-2xl h-[85vh] flex flex-col">
                <div className="flex justify-between items-center mb-4"><h3 className="text-xl font-bold flex gap-2"><FileSpreadsheet className="text-green-600"/> Import Data</h3><button onClick={onClose}><X/></button></div>
                <div className="flex bg-gray-100 p-1 rounded-lg mb-4">
                    <button onClick={() => { setMode('standard'); setParsedData([]); }} className={`flex-1 py-2 text-sm font-medium rounded-md ${mode === 'standard' ? 'bg-white shadow text-indigo-600' : 'text-gray-500'}`}>Standard</button>
                    <button onClick={() => { setMode('matrix'); setParsedData([]); }} className={`flex-1 py-2 text-sm font-medium rounded-md ${mode === 'matrix' ? 'bg-white shadow text-indigo-600' : 'text-gray-500'}`}>Matrix (Kalender)</button>
                </div>
                {!importing ? (
                    <>
                        <textarea className="w-full flex-1 border p-4 rounded-lg font-mono text-xs mb-4 whitespace-pre" value={rawText} onChange={(e) => setRawText(e.target.value)} onBlur={handleParse} placeholder="Paste data excel disini..." />
                        <div className="flex justify-end gap-2 mt-auto"><button onClick={handleImport} disabled={parsedData.length === 0} className="px-6 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50">Mulai Import ({parsedData.length})</button></div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center"><Loader2 className="animate-spin text-indigo-600 mb-4" size={40} /><p>{progress.current} / {progress.total}...</p></div>
                )}
            </div>
        </div>
    );
};

// --- COMPONENT: PUBLIC PRICELIST ---
const PublicPricelist = ({ products, onLoginClick, loadingData, onRefresh, appSettings }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [previewImage, setPreviewImage] = useState(null); 

  const filteredProducts = useMemo(() => {
    let result = [...products].sort((a, b) => a.name.localeCompare(b.name));
    if (filterCategory !== 'All') result = result.filter(p => p.category === filterCategory);
    if (searchTerm) result = result.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    return result;
  }, [products, searchTerm, filterCategory]);

  const handleWhatsAppChat = () => {
    const phone = appSettings?.phone || '';
    if (!phone) { alert('Nomor WhatsApp belum disetting.'); return; }
    const formattedPhone = phone.replace(/^0/, '62').replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${formattedPhone}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800 pb-20">
        <ImageModal src={previewImage} onClose={() => setPreviewImage(null)} alt="Preview Produk" />

        <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm backdrop-blur-md bg-white/90">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    {appSettings.app_logo ? (
                        <img src={`${BASE_URL}${appSettings.app_logo}`} alt="Logo" className="h-10 w-10 object-contain" />
                    ) : (
                        <div className="bg-indigo-600 p-2 rounded-lg shadow-sm"><Printer className="text-white w-6 h-6" /></div>
                    )}
                    <div>
                        <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 leading-tight">{appSettings.app_name || 'PrintOS'}</h1>
                        <p className="text-[10px] sm:text-xs text-gray-500 font-bold tracking-widest uppercase">{appSettings.description || 'Digital Printing Solution'}</p>
                    </div>
                </div>
                <button onClick={onLoginClick} className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600 transition px-3 py-2 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200">
                    <User size={18} /> <span className="hidden sm:inline">Login</span>
                </button>
            </div>
        </header>

        <div className="bg-indigo-700 py-12 px-4 text-center text-white bg-gradient-to-br from-indigo-700 to-purple-800 relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            <div className="relative z-10">
                <h2 className="text-2xl sm:text-4xl font-extrabold mb-4 tracking-tight">Harga Cetak Terupdate</h2>
                <div className="text-indigo-100 mb-8 max-w-xl mx-auto text-sm sm:text-base opacity-90 flex flex-col items-center justify-center gap-2">
                    {appSettings.address && <p className="flex items-center gap-2"><MapPin size={16}/> {appSettings.address}</p>}
                    {appSettings.phone && <p className="flex items-center gap-2"><Phone size={16}/> {appSettings.phone}</p>}
                </div>
                <div className="max-w-xl mx-auto relative group">
                    <input type="text" placeholder="Cari produk..." className="w-full pl-11 pr-4 py-3.5 rounded-full text-gray-800 shadow-xl focus:ring-4 focus:ring-indigo-400/50 outline-none transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    <Search className="absolute left-4 top-3.5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" size={20} />
                </div>
            </div>
        </div>

        <div className="sticky top-20 z-40 bg-white/95 border-b shadow-sm">
            <div className="max-w-7xl mx-auto px-4 py-3 overflow-x-auto no-scrollbar">
                <div className="flex gap-2 min-w-max">
                    <button onClick={() => setFilterCategory('All')} className={`px-5 py-1.5 rounded-full text-sm font-bold border ${filterCategory==='All' ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-gray-600'}`}>All</button>
                    {CATEGORIES.map(cat => (
                        <button key={cat} onClick={() => setFilterCategory(cat)} className={`px-5 py-1.5 rounded-full text-sm font-bold border ${filterCategory===cat ? 'bg-indigo-600 text-white shadow-md' : 'bg-white text-gray-600'}`}>{cat}</button>
                    ))}
                </div>
            </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ring-1 ring-black/5">
                <div className="overflow-x-auto">
                    <table className="w-full text-left min-w-[600px] sm:min-w-full">
                        <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] sm:text-xs font-bold tracking-wider border-b sticky top-0 z-30">
                            <tr>
                                <th className="p-4 w-16 bg-gray-50 text-center">Img</th>
                                <th className="p-4 sm:pl-8 w-1/3 bg-gray-50">Produk</th>
                                <th className="p-4 text-center bg-gray-50">Kategori</th>
                                <th className="p-4 text-center bg-gray-50">Satuan</th>
                                <th className="p-4 text-right bg-gray-50">Harga Umum</th>
                                <th className="p-4 text-right sm:pr-8 bg-gray-50 text-orange-600 bg-orange-50/30">Harga Reseller</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                            {filteredProducts.map((p) => (
                                <tr key={p.id} className="hover:bg-indigo-50/40 transition-colors group text-sm sm:text-base">
                                    <td className="p-4 text-center">
                                        {p.image_url ? (
                                            <div className="relative group/img inline-block cursor-pointer" onClick={() => setPreviewImage(`${BASE_URL}${p.image_url}`)}>
                                                <img src={`${BASE_URL}${p.image_url}`} alt="Product" className="h-10 w-10 object-cover rounded-md border shadow-sm" />
                                                <div className="absolute inset-0 bg-black/20 rounded-md flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"><ZoomIn size={16} className="text-white drop-shadow-md"/></div>
                                            </div>
                                        ) : (
                                            <div className="h-10 w-10 bg-gray-100 rounded-md flex items-center justify-center text-gray-300 mx-auto"><ImageIcon size={16}/></div>
                                        )}
                                    </td>
                                    <td className="p-4 sm:pl-8 font-medium text-gray-800">{p.name}</td>
                                    <td className="p-4 text-center"><span className={`px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-bold border whitespace-nowrap ${getCategoryColor(p.category)}`}>{p.category}</span></td>
                                    <td className="p-4 text-center text-gray-500 text-xs">{p.unit_type}</td>
                                    <td className="p-4 text-right font-bold text-gray-800 whitespace-nowrap">Rp {parseInt(p.price_retail).toLocaleString()}</td>
                                    <td className="p-4 text-right sm:pr-8 font-bold text-orange-600 whitespace-nowrap bg-orange-50/10">Rp {parseInt(p.price_reseller).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        
        {appSettings?.phone && (
            <button onClick={handleWhatsAppChat} className="fixed bottom-6 right-6 bg-green-500 text-white p-4 rounded-full shadow-xl hover:bg-green-600 transition-all z-50 animate-bounce hover:animate-none flex items-center gap-2 group">
                <MessageCircle size={28} className="fill-current" />
                <span className="hidden group-hover:inline-block font-bold text-sm">Chat Admin</span>
            </button>
        )}

        <footer className="bg-white border-t border-gray-200 py-8 mt-12">
            <div className="max-w-4xl mx-auto px-4 text-center text-xs text-gray-400">
                &copy; {new Date().getFullYear()} {appSettings.app_name || 'PrintOS'}. All rights reserved.
            </div>
        </footer>
    </div>
  );
};

// --- COMPONENT: SETTINGS PAGE ---
const SettingsPage = ({ appSettings, onUpdateSettings }) => {
    const [formData, setFormData] = useState({ app_name: '', address: '', description: '', phone: '', logo: null });
    const [previewLogo, setPreviewLogo] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (appSettings) {
            setFormData({
                app_name: appSettings.app_name || '',
                address: appSettings.address || '',
                description: appSettings.description || '',
                phone: appSettings.phone || '',
                logo: null
            });
            if (appSettings.app_logo) setPreviewLogo(`${BASE_URL}${appSettings.app_logo}`);
        }
    }, [appSettings]);

    const handleFileChange = (e) => { 
        const file = e.target.files[0]; 
        if (file) { setFormData({...formData, logo: file}); setPreviewLogo(URL.createObjectURL(file)); } 
    };

    const handleSubmit = async (e) => {
        e.preventDefault(); setLoading(true);
        const data = new FormData(); 
        data.append('app_name', formData.app_name); 
        data.append('address', formData.address); 
        data.append('description', formData.description); 
        data.append('phone', formData.phone); 
        if (formData.logo) data.append('logo', formData.logo); 
        data.append('existing_logo', appSettings.app_logo || '');
        
        try { 
            await axios.post(`${API_URL}/settings`, data, { headers: { 'Content-Type': 'multipart/form-data' } }); 
            alert('Pengaturan berhasil disimpan!'); onUpdateSettings(); 
        } catch { alert('Gagal menyimpan pengaturan'); } finally { setLoading(false); }
    };

    return (
        <div className="p-6 max-w-4xl mx-auto animate-in fade-in zoom-in duration-300">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2"><Settings className="text-indigo-600"/> Pengaturan Toko</h2>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50/50 hover:bg-gray-50 transition">
                        <div className="h-32 w-32 bg-white rounded-full shadow-md flex items-center justify-center overflow-hidden mb-4 border border-gray-200">
                            {previewLogo ? <img src={previewLogo} alt="Logo" className="h-full w-full object-contain p-2" /> : <Printer size={48} className="text-gray-300" />}
                        </div>
                        <label className="cursor-pointer bg-indigo-50 text-indigo-600 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-100 transition shadow-sm">
                            <span className="flex items-center gap-2"><Upload size={16}/> Upload Logo Baru</span>
                            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                        </label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div><label className="block text-sm font-bold text-gray-700 mb-2">Nama Usaha</label><input type="text" className="w-full p-3 border border-gray-300 rounded-xl" value={formData.app_name} onChange={e => setFormData({...formData, app_name: e.target.value})} required /></div>
                        <div><label className="block text-sm font-bold text-gray-700 mb-2">Nomor Telepon / WA</label><input type="text" className="w-full p-3 border border-gray-300 rounded-xl" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="08..." /></div>
                        <div className="md:col-span-2"><label className="block text-sm font-bold text-gray-700 mb-2">Alamat Lengkap</label><textarea className="w-full p-3 border border-gray-300 rounded-xl h-24" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /></div>
                        <div className="md:col-span-2"><label className="block text-sm font-bold text-gray-700 mb-2">Deskripsi Singkat</label><input type="text" className="w-full p-3 border border-gray-300 rounded-xl" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
                    </div>
                    <div className="flex justify-end pt-6 border-t border-gray-100">
                        <button type="submit" disabled={loading} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition flex items-center gap-2 shadow-lg shadow-indigo-200">{loading ? <Loader2 className="animate-spin" size={18}/> : <CheckCircle2 size={18}/>} Simpan Perubahan</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// --- COMPONENT: MASTER DATA ADMIN ---
const MasterData = ({ products = [], fetchProducts }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false); 
  const [loading, setLoading] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', category: 'A3', price_retail: '', price_reseller: '', image: null });
  const [previewImage, setPreviewImage] = useState(null); 
  const [tablePreviewImage, setTablePreviewImage] = useState(null); 
  
  // NEW STATES FOR PAGINATION AND SEARCH
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // FETCH DATA WITH PARAMS (Backend Search & Pagination)
  const fetchLocalData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/products`, {
        params: {
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm
        }
      });
      return res.data;
    } catch (err) {
      console.error(err);
      return { data: [], pagination: {} };
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm]);

  // Local state for table data (distinct from global products for Calculator)
  const [tableData, setTableData] = useState([]);
  const [paginationInfo, setPaginationInfo] = useState({});

  useEffect(() => {
    fetchLocalData().then(res => {
       if (res.data) setTableData(res.data);
       if (res.pagination) setPaginationInfo(res.pagination);
       // Also update global cache if needed, but here we keep them separate for purpose
    });
  }, [fetchLocalData]);

  // Handlers
  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price_retail) { alert("Wajib isi Nama & Harga!"); return; }
    setLoading(true);
    const formData = new FormData();
    formData.append('name', newProduct.name);
    formData.append('category', newProduct.category);
    formData.append('unit_type', getUnitType(newProduct.category));
    formData.append('price_retail', newProduct.price_retail);
    formData.append('price_reseller', newProduct.price_reseller || newProduct.price_retail);
    if (newProduct.image) formData.append('image', newProduct.image);

    try { 
      await axios.post(`${API_URL}/products`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }); 
      fetchProducts(); // Update global
      fetchLocalData().then(res => setTableData(res.data)); // Update local
      setIsModalOpen(false); 
      setNewProduct({ name: '', category: 'A3', price_retail: '', price_reseller: '', image: null }); 
    } catch (err) { alert('Gagal: ' + err.message); } finally { setLoading(false); }
  };

  const handleDelete = async (id) => { 
    if (confirm('Hapus produk?')) { 
      try { 
        await axios.delete(`${API_URL}/products/${id}`); 
        fetchProducts(); 
        fetchLocalData().then(res => setTableData(res.data));
      } catch { alert('Gagal hapus'); } 
    } 
  };

  const handlePageChange = (newPage) => {
      if (newPage >= 1 && newPage <= (paginationInfo.totalPages || 1)) {
          setCurrentPage(newPage);
      }
  };

  const handleSearch = (e) => {
      setSearchTerm(e.target.value);
      setCurrentPage(1); // Reset page on search
  };

  return (
    <div className="p-6">
      <ImageModal src={tablePreviewImage} onClose={() => setTablePreviewImage(null)} alt="Preview Admin" />
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Master Produk</h2>
        
        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
           <input 
             type="text" 
             placeholder="Cari produk..." 
             className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
             value={searchTerm}
             onChange={handleSearch}
           />
           <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
        </div>

        <div className="flex gap-2">
            <button onClick={() => setIsImportModalOpen(true)} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 shadow-sm text-sm"><FileSpreadsheet size={18}/> Import</button>
            <button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 shadow-sm text-sm"><Plus size={18}/> Tambah</button>
        </div>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
                    <tr><th className="p-4 w-16 text-center">Img</th><th className="p-4">Produk</th><th className="p-4 text-center">Kategori</th><th className="p-4 text-right">Umum</th><th className="p-4 text-right">Reseller</th><th className="p-4 text-center">Aksi</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {loading ? (
                        <tr><td colSpan="6" className="p-8 text-center text-gray-500"><Loader2 className="animate-spin inline mr-2"/> Memuat data...</td></tr>
                    ) : tableData.length === 0 ? (
                        <tr><td colSpan="6" className="p-8 text-center text-gray-400">Data kosong.</td></tr>
                    ) : (
                        tableData.map((p) => (
                            <tr key={p.id} className="hover:bg-gray-50 text-sm">
                                <td className="p-4 text-center">{p.image_url ? <div onClick={() => setTablePreviewImage(`${BASE_URL}${p.image_url}`)} className="cursor-pointer hover:opacity-80"><img src={`${BASE_URL}${p.image_url}`} className="h-10 w-10 object-cover rounded border" /></div> : <div className="h-10 w-10 bg-gray-100 rounded flex items-center justify-center text-gray-300 mx-auto"><ImageIcon size={16} /></div>}</td>
                                <td className="p-4 font-medium">{p.name}</td>
                                <td className="p-4 text-center"><span className={`px-2 py-1 rounded text-xs border ${getCategoryColor(p.category)}`}>{p.category}</span></td>
                                <td className="p-4 text-right">{parseInt(p.price_retail).toLocaleString()}</td>
                                <td className="p-4 text-right text-orange-600">{parseInt(p.price_reseller).toLocaleString()}</td>
                                <td className="p-4 text-center"><button onClick={() => handleDelete(p.id)} className="text-red-500 hover:bg-red-50 p-2 rounded"><Trash2 size={18}/></button></td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {paginationInfo.totalPages > 1 && (
             <div className="flex justify-between items-center p-4 border-t bg-gray-50">
                <span className="text-sm text-gray-600">Halaman {paginationInfo.currentPage} dari {paginationInfo.totalPages} ({paginationInfo.totalItems} Produk)</span>
                <div className="flex gap-2">
                    <button 
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="p-2 border rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button 
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === paginationInfo.totalPages}
                        className="p-2 border rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
             </div>
          )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-white p-6 rounded-xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"><h3 className="text-xl font-bold mb-4">Tambah Produk</h3><form onSubmit={handleAdd} className="space-y-4"><div className="border-2 border-dashed rounded-lg p-4 text-center relative cursor-pointer hover:bg-gray-50"><input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => { const f = e.target.files[0]; if(f){ setFormData({...formData, image: f}); setPreviewImage(URL.createObjectURL(f)); } }} /><div className="flex flex-col items-center text-gray-500">{previewImage ? <img src={previewImage} className="h-32 object-contain mb-2"/> : <ImageIcon size={32} className="mb-2 text-gray-400"/>}<span className="text-sm">{formData.image ? 'Ganti Gambar' : 'Upload Gambar'}</span></div></div><input className="w-full border p-2 rounded-lg" placeholder="Nama Produk" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required/><select className="w-full border p-2 rounded-lg" value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})}>{CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}</select><div className="grid grid-cols-2 gap-4"><div><label className="text-xs text-gray-500">Harga Umum</label><input type="number" className="w-full border p-2 rounded-lg" value={newProduct.price_retail} onChange={e => setNewProduct({...newProduct, price_retail: e.target.value})} required/></div><div><label className="text-xs text-gray-500">Harga Reseller</label><input type="number" className="w-full border p-2 rounded-lg" value={newProduct.price_reseller} onChange={e => setNewProduct({...newProduct, price_reseller: e.target.value})}/></div></div><div className="flex justify-end gap-2 pt-4"><button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 bg-gray-100 rounded-lg">Batal</button><button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Simpan</button></div></form></div></div>
      )}
      <ImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} onImportCompleted={() => { fetchProducts(); fetchLocalData().then(res=>setTableData(res.data)); }}/>
    </div>
  );
};

// --- COMPONENT: CALCULATOR & DASHBOARD (Reuse existing logic) ---
const CalculatorApp = ({ products = [], appSettings }) => {
  const [selectedCategory, setSelectedCategory] = useState('A3');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qty, setQty] = useState('1');
  const [width, setWidth] = useState('1'); 
  const [height, setHeight] = useState('1');
  const [finishing, setFinishing] = useState('');
  const [priceType, setPriceType] = useState('retail');

  const filteredProducts = useMemo(() => products.filter(p => p.category === selectedCategory), [products, selectedCategory]);
  useEffect(() => { if (filteredProducts.length > 0) setSelectedProduct(filteredProducts[0].id); else setSelectedProduct(''); }, [selectedCategory, filteredProducts]);

  const result = useMemo(() => {
    const product = products.find(p => p.id == selectedProduct);
    if (!product) return { total: 0, details: '-' };
    const q = parseInt(qty)||0; const w = parseFloat(width)||0; const h = parseFloat(height)||0; const f = parseInt(finishing)||0;
    const basePrice = priceType === 'retail' ? parseInt(product.price_retail) : parseInt(product.price_reseller);
    let sub = 0; let det = '';
    if (product.unit_type === 'sheet' || product.unit_type === 'pcs') { sub = basePrice * q; det = `${q} ${product.unit_type} x Rp ${basePrice.toLocaleString()}`; } 
    else { const area = Math.max(1, w * h); sub = basePrice * area * q; det = `${q} pcs x ${area.toFixed(2)}m² x Rp ${basePrice.toLocaleString()}`; }
    return { total: sub + f, details: det };
  }, [products, selectedProduct, qty, width, height, finishing, priceType]);

  const handleWhatsApp = () => {
      const product = products.find(p => p.id == selectedProduct);
      if (!product) return;
      const text = `Halo, saya mau pesan:\n*${product.name}*\n${result.details}\nFinishing: Rp ${finishing}\n*Total: Rp ${result.total.toLocaleString()}*`;
      const phone = appSettings?.phone || '';
      window.open(`https://wa.me/${phone.replace(/^0/,'62').replace(/[^0-9]/g,'')}?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="font-bold mb-4 flex gap-2"><Settings size={18}/> Parameter</h3>
            <div className="flex bg-gray-100 p-1 rounded-lg mb-6"><button onClick={()=>setPriceType('retail')} className={`flex-1 py-2 text-sm font-bold rounded-md flex gap-2 justify-center transition ${priceType==='retail' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}><Users size={16}/> Umum</button><button onClick={()=>setPriceType('reseller')} className={`flex-1 py-2 text-sm font-bold rounded-md flex gap-2 justify-center transition ${priceType==='reseller' ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-500'}`}><ShoppingBag size={16}/> Reseller</button></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div><label className="text-xs font-bold text-gray-500">Kategori</label><select className="w-full border p-2 rounded-lg mt-1" value={selectedCategory} onChange={e=>setSelectedCategory(e.target.value)}>{CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
                <div><label className="text-xs font-bold text-gray-500">Produk</label><select className="w-full border p-2 rounded-lg mt-1" value={selectedProduct} onChange={e=>setSelectedProduct(e.target.value)}>{filteredProducts.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-4">{(getUnitType(selectedCategory) === 'meter') ? (<><div><label className="text-xs">Panjang</label><input className="w-full border p-2 rounded" value={width} onChange={e=>setWidth(e.target.value)}/></div><div><label className="text-xs">Lebar</label><input className="w-full border p-2 rounded" value={height} onChange={e=>setHeight(e.target.value)}/></div><div><label className="text-xs">Qty</label><input className="w-full border p-2 rounded" value={qty} onChange={e=>setQty(e.target.value)}/></div></>) : (<div className="col-span-3"><label className="text-xs">Jumlah</label><input className="w-full border p-2 rounded" value={qty} onChange={e=>setQty(e.target.value)}/></div>)}</div>
            <input className="w-full border p-2 rounded" placeholder="Biaya Finishing (Rp)" value={finishing} onChange={e=>setFinishing(e.target.value)}/>
        </div>
        <div className={`p-6 rounded-xl shadow-lg text-white h-fit sticky top-6 ${priceType==='reseller' ? 'bg-orange-600' : 'bg-indigo-900'}`}><h3 className="font-bold mb-4 flex gap-2"><Calculator/> Estimasi</h3><div className="mb-6 space-y-2 text-sm opacity-90"><div className="flex justify-between"><span>Detail</span><span>{result.details}</span></div><div className="flex justify-between"><span>Finishing</span><span>Rp {parseInt(finishing||0).toLocaleString()}</span></div></div><div className="pt-4 border-t border-white/20 flex justify-between items-center"><span className="text-lg font-bold">Total</span><span className="text-2xl font-bold">Rp {result.total.toLocaleString('id-ID')}</span></div>
        <button onClick={handleWhatsApp} className="w-full mt-6 bg-white text-indigo-900 py-3 rounded-lg font-bold hover:bg-gray-100 transition shadow-lg flex items-center justify-center gap-2"><Share2 size={18}/> Kirim WA</button></div>
    </div>
  );
};

const Dashboard = ({ products = [], serverError, onRetry, isLoading }) => {
  const productList = Array.isArray(products) ? products : [];
  const categoryStats = CATEGORIES.map((cat, index) => {
      let icon = Tags;
      if (cat === 'Merchandise') icon = Coffee; else if (cat === 'Desain') icon = Palette; else if (cat === 'Kalender') icon = Calendar;
      const colors = ['bg-emerald-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500', 'bg-blue-500', 'bg-yellow-500', 'bg-gray-500', 'bg-teal-500', 'bg-rose-500', 'bg-lime-500', 'bg-slate-500'];
      return { label: cat, value: products.filter(p => p.category === cat).length, icon: icon, color: colors[index % colors.length] };
  });
  const stats = [{ label: 'Total Produk', value: products.length, icon: Package, color: 'bg-indigo-600' }, ...categoryStats];
  return (<div className="p-6"><h2 className="text-2xl font-bold mb-6">Dashboard</h2><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">{stats.map((stat, idx) => (<div key={idx} className="bg-white p-6 rounded-xl shadow-sm border flex items-center"><div className={`${stat.color} p-4 rounded-lg text-white mr-4`}><stat.icon size={24} /></div><div><p className="text-gray-500 text-sm">{stat.label}</p><h3 className="text-2xl font-bold">{stat.value}</h3></div></div>))}</div></div>);
};

// --- MAIN APP ---
function App() {
  const [user, setUser] = useState(() => { try { const u = localStorage.getItem('printos_user'); return u ? JSON.parse(u) : null; } catch { return null; } });
  const [products, setProducts] = useState([]);
  const [appSettings, setAppSettings] = useState({});
  const [loadingData, setLoadingData] = useState(false);
  const [isLoginModalOpen, setLoginModalOpen] = useState(false);
  const [view, setView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [prodRes, settRes] = await Promise.all([ axios.get(`${API_URL}/products`), axios.get(`${API_URL}/settings`) ]);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      setAppSettings(settRes.data || {});
    } catch (err) { console.error(err); setProducts([]); } finally { setLoadingData(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleLogin = (u) => { setUser(u); localStorage.setItem('printos_user', JSON.stringify(u)); setLoginModalOpen(false); setView('dashboard'); };
  const handleLogout = () => { if (confirm('Keluar?')) { setUser(null); localStorage.removeItem('printos_user'); } };

  if (!user) {
    return (
        <>
            <PublicPricelist products={products} onLoginClick={() => setLoginModalOpen(true)} loadingData={loadingData} onRefresh={fetchData} appSettings={appSettings} />
            <LoginModal isOpen={isLoginModalOpen} onClose={() => setLoginModalOpen(false)} onLogin={handleLogin} />
        </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex font-sans text-gray-800">
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-white border-r transition-all duration-300 flex flex-col fixed h-full z-20`}>
        <div className="h-16 flex items-center justify-center border-b text-indigo-600 font-bold text-xl overflow-hidden whitespace-nowrap"><Printer className="inline-block mr-2" /> {sidebarOpen && "Admin"}</div>
        <nav className="p-4 space-y-2 flex-1">
          {[{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }, { id: 'products', label: 'Master Produk', icon: Package }, { id: 'calculator', label: 'Kalkulator', icon: Calculator }, { id: 'settings', label: 'Pengaturan', icon: Settings }].map(item => (
            <button key={item.id} onClick={() => setView(item.id)} className={`flex items-center w-full p-3 rounded-lg transition-colors ${view === item.id ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-gray-100'}`} title={item.label}><item.icon size={20} /> {sidebarOpen && <span className="ml-3">{item.label}</span>}</button>
          ))}
        </nav>
        <div className="p-4 border-t"><button onClick={handleLogout} className="flex items-center text-red-500 w-full p-2 hover:bg-red-50 rounded-lg"><LogOut size={20}/> {sidebarOpen && <span className="ml-3">Keluar</span>}</button></div>
      </aside>
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-20'}`}>
        <header className="h-16 bg-white border-b flex items-center justify-between px-6 sticky top-0 z-10 shadow-sm">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-gray-100"><Menu size={20}/></button>
            <div className="flex items-center gap-4"><div className="text-right hidden md:block"><div className="font-bold text-sm">{user.name}</div><div className="text-xs text-gray-500">Admin</div></div><div className="bg-indigo-100 h-10 w-10 rounded-full flex items-center justify-center text-indigo-600"><User size={20}/></div></div>
        </header>
        <div className="min-h-[calc(100vh-64px)]">
            {view === 'dashboard' && <Dashboard products={products} serverError={false} onRetry={fetchData} isLoading={loadingData} />}
            {view === 'products' && <MasterData products={products} fetchProducts={fetchData} />}
            {view === 'calculator' && <CalculatorApp products={products} appSettings={appSettings} />}
            {view === 'settings' && <SettingsPage appSettings={appSettings} onUpdateSettings={fetchData} />}
        </div>
      </main>
    </div>
  );
}

export default App;