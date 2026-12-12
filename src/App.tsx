import React, { useState, useEffect, useRef } from 'react';
import { 
  Monitor, 
  Search, 
  Box, 
  Settings as SettingsIcon, 
  FileText, 
  Calculator as CalcIcon, 
  Globe, 
  Folder, 
  X, 
  Minus, 
  Square,
  Wifi,
  Battery,
  Volume2,
  Clock,
  LayoutGrid,
  ChevronRight,
  User,
  Power,
  Map as MapIcon,
  LogOut,
  Mail,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
// @ts-ignore
import firebaseConfig from '@/firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Types
type AppId = 'notepad' | 'calc' | 'edge' | 'settings' | 'explorer' | 'maps';

interface WindowState {
  id: AppId;
  isOpen: boolean;
  isMinimized: boolean;
  zIndex: number;
}

const APPS: Record<AppId, { name: string; icon: React.ReactNode; color: string; size?: 'small' | 'medium' | 'large' | 'wide' }> = {
  notepad: { name: 'Notepad', icon: <FileText size={20} />, color: 'bg-indigo-700', size: 'small' },
  calc: { name: 'Calculator', icon: <CalcIcon size={20} />, color: 'bg-orange-600', size: 'medium' },
  edge: { name: 'Microsoft Edge', icon: <Globe size={20} />, color: 'bg-[#0078d7]', size: 'large' },
  explorer: { name: 'File Explorer', icon: <Folder size={20} />, color: 'bg-yellow-600', size: 'small' },
  maps: { name: 'Maps', icon: <MapIcon size={20} />, color: 'bg-green-700', size: 'medium' },
  settings: { name: 'Settings', icon: <SettingsIcon size={20} />, color: 'bg-white/10 Backdrop-blur-md', size: 'wide' },
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [openWindows, setOpenWindows] = useState<WindowState[]>([]);
  const [activeApp, setActiveApp] = useState<AppId | null>(null);
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isShuttingDown, setIsShuttingDown] = useState(false);
  const [time, setTime] = useState(new Date());
  const [wallpaper, setWallpaper] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        setDoc(doc(db, 'users', u.uid), {
          displayName: u.displayName,
          email: u.email,
          photoURL: u.photoURL,
          lastLogin: new Date().toISOString()
        }, { merge: true });
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setOpenWindows([]);
    setActiveApp(null);
  };

  const openApp = (id: AppId) => {
    setIsStartOpen(false);
    if (openWindows.some(w => w.id === id)) {
      setOpenWindows(prev => prev.map(w => w.id === id ? { ...w, isMinimized: false } : w));
      setActiveApp(id);
    } else {
      const maxZ = Math.max(0, ...openWindows.map(w => w.zIndex));
      setOpenWindows(prev => [...prev, { id, isOpen: true, isMinimized: false, zIndex: maxZ + 1 }]);
      setActiveApp(id);
    }
  };

  const closeApp = (id: AppId) => {
    setOpenWindows(prev => prev.filter(w => w.id !== id));
    if (activeApp === id) setActiveApp(null);
  };

  const toggleMinimize = (id: AppId) => {
    setOpenWindows(prev => prev.map(w => w.id === id ? { ...w, isMinimized: !w.isMinimized } : w));
    if (activeApp === id) setActiveApp(null);
    else setActiveApp(id);
  };

  const focusApp = (id: AppId) => {
    const maxZ = Math.max(0, ...openWindows.map(w => w.zIndex));
    setOpenWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: maxZ + 1, isMinimized: false } : w));
    setActiveApp(id);
  };

  const handlePower = () => {
    setIsStartOpen(false);
    setIsShuttingDown(true);
    setTimeout(() => {
      setIsShuttingDown(false);
      handleLogout();
    }, 3000);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-white/20 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div 
        className="fixed inset-0 fluent-gradient flex flex-col items-center justify-center p-6 text-white"
        style={{ backgroundImage: `url(https://images.unsplash.com/photo-1542831371-d531d36971e6?q=80&w=2070&auto=format&fit=crop)` }}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="relative z-10 flex flex-col items-center gap-8 max-w-sm w-full text-center"
        >
          <div className="text-6xl font-light mb-4">
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div className="text-xl font-medium mb-12">
            {time.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          
          <button 
            onClick={handleLogin}
            className="w-full acrylic p-4 rounded-lg flex items-center justify-center gap-4 hover:bg-white/10 transition-all active:scale-95"
          >
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center overflow-hidden">
               <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" />
            </div>
            <span className="font-medium">Sign in with Google</span>
          </button>
          
          <p className="text-xs text-white/60">
            By signing in, you access the Windows 10 Mobile Emulator experience.
          </p>
        </motion.div>
      </div>
    );
  }

  if (isShuttingDown) {
    return (
      <div className="fixed inset-0 bg-[#0078d7] flex flex-col items-center justify-center text-white z-[99999]">
        <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin mb-4" />
        <h2 className="text-2xl font-light">Shutting down</h2>
      </div>
    );
  }

  return (
    <div 
      className={`relative w-full h-screen overflow-hidden bg-cover bg-center transition-all duration-1000 ${!wallpaper && 'fluent-gradient'}`}
      style={wallpaper ? { backgroundImage: `url(${wallpaper})` } : {}}
      id="desktop-container"
    >
      {/* Top Status Bar */}
      <div className="h-8 px-6 flex items-center justify-between text-white text-[10px] z-[50]">
        <div className="flex items-center gap-1.5 font-medium">
          <span>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div className="flex items-center gap-3 opacity-80">
          <Wifi size={12} />
          <Battery size={12} />
        </div>
      </div>

      {/* Desktop Tiles Grid */}
      <div className="flex-1 p-4 grid grid-cols-4 grid-flow-row-dense gap-2 overflow-y-auto max-h-[calc(100vh-120px)] custom-scrollbar">
        <div className="col-span-4 row-span-2 rounded-lg acrylic-light p-4 flex flex-col justify-end">
          <div className="text-white font-light text-sm">Gallery</div>
          <div className="text-white/60 text-[10px]">Welcome back, {user.displayName}</div>
        </div>

        {(Object.keys(APPS) as AppId[]).map(id => {
          const app = APPS[id];
          let span = "col-span-2 row-span-2";
          if (app.size === 'small') span = "col-span-1 row-span-1";
          if (app.size === 'large') span = "col-span-2 row-span-2";
          if (app.size === 'wide') span = "col-span-4 row-span-1";
          
          return (
            <button
              key={id}
              onClick={() => openApp(id)}
              className={`${span} rounded-lg ${app.color.includes('acrylic') ? app.color : app.color + ' shadow-lg'} p-3 flex flex-col justify-between items-start text-left active:scale-95 transition-transform group cursor-pointer overflow-hidden relative`}
              id={`tile-${id}`}
            >
              {app.size === 'large' && id === 'edge' && (
                 <div className="text-[60px] font-bold text-white/10 absolute top-0 right-2 leading-none">e</div>
              )}
              <div className="text-white">
                {app.icon}
              </div>
              <span className="text-white text-xs font-medium">
                {app.name}
              </span>
            </button>
          );
        })}

        <div className="col-span-2 row-span-1 bg-green-600 rounded-lg p-3 flex flex-col justify-between transition-transform active:scale-95 cursor-pointer">
           <div className="flex justify-end font-light text-lg">24°</div>
           <div className="text-white text-xs font-medium truncate">Weather</div>
        </div>
      </div>

      {/* Search Bar UI */}
      <div className="px-4 mb-2 absolute bottom-20 left-0 right-0 z-40">
        <div 
          onClick={() => openApp('edge')}
          className="w-full h-12 acrylic-light rounded-lg flex items-center px-4 gap-3 shadow-xl cursor-pointer hover:bg-white/20 transition-colors"
        >
           <div className="w-4 h-4 border-2 border-white/60 rounded-full flex items-center justify-center">
             <div className="w-1 h-1 bg-white/60 rounded-full"></div>
           </div>
           <span className="text-white/40 text-sm">Search with Google...</span>
        </div>
      </div>

      {/* Windows Layer */}
      <AnimatePresence>
        {openWindows.filter(win => !win.isMinimized).map(win => (
          <Window 
            key={win.id}
            app={win}
            active={activeApp === win.id}
            onClose={() => closeApp(win.id)}
            onMinimize={() => toggleMinimize(win.id)}
            onFocus={() => focusApp(win.id)}
            user={user}
          />
        ))}
      </AnimatePresence>

      {/* Start Menu Overlay */}
      <AnimatePresence>
        {isStartOpen && (
          <StartMenu 
            onClose={() => setIsStartOpen(false)} 
            onOpenApp={openApp}
            onPower={handlePower}
            user={user}
          />
        )}
      </AnimatePresence>

      {/* Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 h-16 bg-black/40 backdrop-blur-2xl border-t border-white/10 flex items-center justify-around px-4 z-[9999]" id="taskbar">
        <button 
          onClick={() => setActiveApp(null)}
          className="p-3 hover:bg-white/10 rounded-full transition-colors"
        >
          <ChevronRight size={24} className="text-white/80 rotate-180" />
        </button>

        <button 
          onClick={() => setIsStartOpen(!isStartOpen)}
          className={`p-3 transition-colors rounded-full ${isStartOpen ? 'bg-white/20' : 'hover:bg-white/10'}`}
          id="start-button"
        >
          <div className="grid grid-cols-2 gap-[2px] w-5 h-5">
            <div className="bg-white/90"></div>
            <div className="bg-white/90"></div>
            <div className="bg-white/90"></div>
            <div className="bg-white/90"></div>
          </div>
        </button>

        <button 
          onClick={() => openApp('edge')}
          className="p-3 hover:bg-white/10 rounded-full transition-colors"
        >
          <Search size={22} className="text-white/80" />
        </button>
      </div>

      <div className="fixed bottom-1.5 left-1/2 -translate-x-1/2 h-1 w-24 bg-white/20 rounded-full z-[10000]"></div>
    </div>
  );
}

interface WindowProps {
  key?: React.Key;
  app: WindowState;
  active: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onFocus: () => void;
  user: FirebaseUser;
}

function Window({ 
  app, 
  active, 
  onClose, 
  onMinimize, 
  onFocus,
  user
}: WindowProps) {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.9, opacity: 0, y: 20 }}
      className={`fixed inset-0 sm:inset-4 md:inset-10 lg:inset-20 bg-[#1e1e1e] win-shadow rounded-none sm:rounded-lg overflow-hidden flex flex-col z-[${app.zIndex}]`}
      style={{ zIndex: app.zIndex }}
      onClick={onFocus}
      id={`window-${app.id}`}
    >
      {/* Header */}
      <div className={`h-10 flex items-center justify-between px-3 ${active ? 'bg-[#2b2b2b]' : 'bg-[#1e1e1e] opacity-80'} border-b border-white/5`}>
        <div className="flex items-center gap-2">
          <div className={`${APPS[app.id].color} p-1 rounded text-white`}>
            {React.cloneElement(APPS[app.id].icon as React.ReactElement, { size: 14 })}
          </div>
          <span className="text-sm font-medium">{APPS[app.id].name}</span>
        </div>
        <div className="flex items-center h-full">
          <button onClick={(e) => { e.stopPropagation(); onMinimize(); }} className="h-full px-4 hover:bg-white/10 transition-colors">
            <Minus size={14} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="h-full px-4 hover:bg-red-500 transition-colors">
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto bg-[#2b2b2b]">
        {app.id === 'notepad' && <NotepadApp />}
        {app.id === 'calc' && <CalculatorApp />}
        {app.id === 'explorer' && <ExplorerApp />}
        {app.id === 'edge' && <EdgeApp />}
        {app.id === 'settings' && <SettingsApp user={user} />}
        {app.id === 'maps' && <MapsApp />}
      </div>
    </motion.div>
  );
}

function StartMenu({ onClose, onOpenApp, onPower, user }: { onClose: () => void; onOpenApp: (id: AppId) => void; onPower: () => void; user: FirebaseUser }) {
  const [searchTerm, setSearchTerm] = useState('');
  
  return (
    <motion.div
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="fixed bottom-16 left-0 w-full sm:w-[400px] h-[calc(100vh-64px)] sm:h-[600px] acrylic p-4 flex flex-col z-[10000]"
      id="start-menu"
    >
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" size={16} />
        <input 
          autoFocus
          type="text" 
          placeholder="Type here to search" 
          className="w-full bg-white/5 border border-white/10 rounded py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-500 transition-colors"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden">
        <div className="flex flex-col justify-between py-2 border-r border-white/10 pr-4">
          <div className="flex flex-col gap-4">
            <div className="relative group">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10">
                <img src={user.photoURL || 'https://via.placeholder.com/150'} alt="Profile" className="w-full h-full object-cover" />
              </div>
              <span className="absolute left-full ml-2 px-2 py-1 bg-black text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                {user.displayName}
              </span>
            </div>
            <button className="p-2 hover:bg-white/10 rounded transition-colors group relative">
              <Folder size={20} />
            </button>
          </div>
          <div className="flex flex-col gap-4">
            <button 
              onClick={() => onOpenApp('settings')}
              className="p-2 hover:bg-white/10 rounded transition-colors group relative"
            >
              <SettingsIcon size={20} />
            </button>
            <button 
              onClick={onPower}
              className="p-2 hover:bg-white/10 rounded transition-colors group relative text-red-400 hover:text-red-300"
            >
              <Power size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <div className="mb-8">
            <h3 className="text-xs uppercase font-bold text-white/50 tracking-wider mb-4 px-2">Pinned</h3>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(APPS) as AppId[]).map(id => (
                <button
                  key={id}
                  onClick={() => onOpenApp(id)}
                  className={`aspect-square p-3 rounded flex flex-col justify-between items-start hover:opacity-90 transition-opacity ${APPS[id].color}`}
                >
                  <div className="text-white">
                    {React.cloneElement(APPS[id].icon as React.ReactElement, { size: 24 })}
                  </div>
                  <span className="text-[10px] font-bold text-white uppercase">{APPS[id].name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const NotepadApp = () => (
  <textarea 
    className="w-full h-full bg-[#1e1e1e] p-4 text-sm text-gray-300 focus:outline-none resize-none font-mono"
    placeholder="Start typing..."
  />
);

const CalculatorApp = () => {
  const [display, setDisplay] = useState('0');
  const buttons = ['C', '/', '*', '-', '7', '8', '9', '+', '4', '5', '6', '=', '1', '2', '3', '0'];

  const handleClick = (btn: string) => {
    if (btn === 'C') setDisplay('0');
    else if (btn === '=') {
      try { 
        const sanitized = display.replace(/[^-+*/().0-9]/g, '');
        setDisplay(new Function(`return ${sanitized}`)().toString()); 
      } catch { setDisplay('Error'); }
    } else {
      setDisplay(prev => prev === '0' && !isNaN(Number(btn)) ? btn : prev + btn);
    }
  };

  return (
    <div className="p-4 max-w-sm mx-auto h-full flex flex-col justify-center gap-4">
      <div className="bg-[#1e1e1e] p-6 text-right text-3xl font-light rounded border border-white/5">
        {display}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {buttons.map(btn => (
          <button 
            key={btn}
            onClick={() => handleClick(btn)}
            className={`aspect-square sm:aspect-auto sm:py-3 rounded bg-white/5 hover:bg-white/10 active:bg-white/20 transition-colors text-lg font-medium`}
          >
            {btn}
          </button>
        ))}
      </div>
    </div>
  );
};

const ExplorerApp = () => (
  <div className="p-4 flex flex-col h-full bg-[#1e1e1e]">
    <div className="flex items-center gap-2 mb-6 text-sm text-white/50 border-b border-white/5 pb-2">
      <ChevronRight size={14} />
      <span>This PC</span>
      <ChevronRight size={14} />
      <span>Documents</span>
    </div>
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-6">
      {['Photos', 'Projects', 'Budget', 'Notes'].map(folder => (
        <div key={folder} className="flex flex-col items-center gap-2 group cursor-pointer text-center">
          <div className="w-16 h-16 bg-yellow-600/10 rounded flex items-center justify-center text-yellow-500 group-hover:bg-yellow-600/20 transition-colors">
            <Folder size={32} />
          </div>
          <span className="text-[10px] sm:text-xs truncate w-full">{folder}</span>
        </div>
      ))}
    </div>
  </div>
);

const EdgeApp = () => {
  const [search, setSearch] = useState('');
  const [url, setUrl] = useState('https://www.google.com/search?igu=1');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search) {
      setUrl(`https://www.google.com/search?q=${encodeURIComponent(search)}&igu=1`);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white text-black">
      <div className="p-2 bg-gray-100 flex items-center gap-2 border-b border-gray-200">
        <form onSubmit={handleSearch} className="flex-1 bg-white border border-gray-300 rounded px-3 py-1 text-xs flex items-center gap-2">
          <Search size={12} className="text-gray-400" />
          <input 
            type="text" 
            className="flex-1 focus:outline-none" 
            placeholder="Search or enter URL" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
      </div>
      <div className="flex-1 bg-white">
        <iframe 
          src={url} 
          className="w-full h-full border-none"
          title="Google Search"
        />
      </div>
    </div>
  );
};

const MapsApp = () => (
  <div className="w-full h-full bg-white">
    <iframe 
      src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d15000!2d0!3d0!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2sus!4v1234567890" 
      className="w-full h-full border-none"
      allowFullScreen
      loading="lazy"
      title="Google Maps"
    />
  </div>
);

const SettingsApp = ({ user }: { user: FirebaseUser }) => (
  <div className="p-8 h-full bg-[#1e1e1e] overflow-y-auto custom-scrollbar text-white">
    <h1 className="text-3xl font-light mb-8">Settings</h1>
    
    <div className="mb-10 p-6 acrylic rounded-xl flex items-center gap-6">
      <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-blue-500 shadow-xl">
        <img src={user.photoURL || ''} alt="User" className="w-full h-full object-cover" />
      </div>
      <div className="flex-1">
        <h2 className="text-xl font-semibold">{user.displayName}</h2>
        <p className="text-white/60 text-sm">{user.email}</p>
        <div className="flex gap-2 mt-2">
           <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-[10px] rounded border border-blue-500/40">Verified</span>
           <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-[10px] rounded border border-green-500/40">Active</span>
        </div>
      </div>
      <button onClick={() => signOut(auth)} className="p-2 hover:bg-red-500/20 rounded-full text-red-400 transition-colors">
        <LogOut size={20} />
      </button>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {[
        { icon: <ShieldCheck />, name: 'Account Security', desc: 'Manage your password and health' },
        { icon: <Mail />, name: 'Sync Settings', desc: 'Backup documents and photos' },
        { icon: <Monitor />, name: 'Visual Therapy', desc: 'Display, themes, and acrylic' },
        { icon: <Wifi />, name: 'Network & Internet', desc: 'Wi-Fi, Data usage, SIM settings' },
        { icon: <User />, name: 'Personalization', desc: 'Colors, backgrounds, sounds' },
        { icon: <Clock />, name: 'Time & Language', desc: 'Speech, region, date & time' },
      ].map(opt => (
        <div key={opt.name} className="p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg cursor-pointer transition-colors group">
          <div className="text-blue-400 mb-2 group-hover:scale-110 transition-transform">
            {opt.icon}
          </div>
          <h3 className="text-sm font-semibold mb-1">{opt.name}</h3>
          <p className="text-[10px] text-white/50">{opt.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

