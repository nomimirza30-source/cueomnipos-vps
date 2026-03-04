import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type LocalTable, type LocalSession, type User } from './db/schema';
import { TableCard } from './components/TableCard';
import { useOfflineSync } from './hooks/useOfflineSync';
import { LayoutDashboard, Settings, History, Wifi, WifiOff, Calendar, TrendingUp, Users, LogOut } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { CalendarView } from './components/CalendarView';
import { AnalyticsView } from './components/AnalyticsView';
import { CustomerManager } from './components/CustomerManager';
import { ConsumablesMenu } from './components/ConsumablesMenu';
import { LoginView } from './components/LoginView';

import { PaymentModal } from './components/PaymentModal';

import { MENU_ITEMS } from './constants/MenuItems';
import { v4 as uuidv4 } from 'uuid';

function App() {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [isAdminOpen, setIsAdminOpen] = useState(false);
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
    const [isCustomersOpen, setIsCustomersOpen] = useState(false);
    const [activePaymentSession, setActivePaymentSession] = useState<LocalSession | null>(null);
    const [activeConsumablesSession, setActiveConsumablesSession] = useState<LocalSession | null>(null);
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    const tables = useLiveQuery(() => db.snookerTables.toArray(), []) || [];

    useOfflineSync();

    useEffect(() => {
        const seedData = async () => {
            // Seed Menu Items
            if (await db.menuItems.count() === 0) {
                await db.menuItems.bulkAdd(MENU_ITEMS);
            }
            // Seed Admin
            if (await db.users.count() === 0) {
                await db.users.add({
                    id: uuidv4(),
                    username: 'admin',
                    password: '123',
                    displayName: 'System Admin',
                    role: 'Admin',
                    createdAt: Date.now()
                });
            }
            // Seed Initial Tables if none exist
            if (await db.snookerTables.count() === 0) {
                const initialTables: LocalTable[] = Array.from({ length: 8 }, (_, i) => ({
                    id: (i + 1).toString(),
                    tableNumber: i + 1,
                    status: 'Available'
                }));
                await db.snookerTables.bulkAdd(initialTables);
            }
        };
        seedData();
    }, []);

    useEffect(() => {
        const handleStatus = () => setIsOnline(navigator.onLine);
        window.addEventListener('online', handleStatus);
        window.addEventListener('offline', handleStatus);
        return () => {
            window.removeEventListener('online', handleStatus);
            window.removeEventListener('offline', handleStatus);
        };
    }, []);

    const handlePaymentComplete = () => {
        setActivePaymentSession(null);
    };

    if (!currentUser) {
        return <LoginView onLogin={setCurrentUser} />;
    }

    return (
        <div className="min-h-screen bg-slate-950 p-6 sm:p-12 relative overflow-hidden">
            {/* Header */}
            <header className="max-w-7xl mx-auto flex justify-between items-center mb-16 relative z-10">
                <div className="flex items-center gap-4">
                    <div className="w-1.5 h-10 bg-emerald-500 rounded-full" />
                    <div>
                        <h1 className="text-4xl font-black text-white uppercase tracking-tighter">CueOmni</h1>
                        <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Snooker Table Management</p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="glass px-6 py-3 rounded-2xl flex items-center gap-4">
                        <div className="flex flex-col text-right">
                            <span className="text-[10px] uppercase font-black text-slate-500 tracking-widest leading-none mb-1">User Role: {currentUser.role}</span>
                            <span className="text-white font-bold leading-none">{currentUser.displayName}</span>
                        </div>
                        <button
                            onClick={() => setCurrentUser(null)}
                            className="p-2 hover:bg-rose-500/10 text-rose-500 rounded-xl transition-all"
                            title="Log Out"
                        >
                            <LogOut size={20} />
                        </button>
                    </div>

                    {currentUser.role === 'Admin' && (
                        <button
                            onClick={() => setIsAdminOpen(true)}
                            className="p-4 glass rounded-3xl hover:bg-white/10 text-slate-400 transition-all active:scale-95"
                        >
                            <Settings size={24} />
                        </button>
                    )}
                </div>
            </header>

            {/* Main Grid */}
            <main className="max-w-7xl mx-auto pb-32">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {[...tables].sort((a, b) => a.tableNumber - b.tableNumber).map(table => (
                        <TableCard
                            key={table.id}
                            table={table}
                            onSessionStop={(session) => setActivePaymentSession(session)}
                            onConsumablesClick={(session) => setActiveConsumablesSession(session)}
                        />
                    ))}
                </div>
            </main>

            {isAdminOpen && <AdminPanel onClose={() => setIsAdminOpen(false)} />}
            {isCalendarOpen && <CalendarView onClose={() => setIsCalendarOpen(false)} />}
            {isAnalyticsOpen && <AnalyticsView onClose={() => setIsAnalyticsOpen(false)} />}
            {isCustomersOpen && <CustomerManager onClose={() => setIsCustomersOpen(false)} />}

            {/* Render Modals */}
            {activeConsumablesSession && (
                <ConsumablesMenu
                    session={activeConsumablesSession}
                    onClose={() => setActiveConsumablesSession(null)}
                />
            )}

            {activePaymentSession && (
                <PaymentModal
                    session={activePaymentSession}
                    onComplete={handlePaymentComplete}
                    onCancel={() => setActivePaymentSession(null)}
                />
            )}

            {/* Sidebar (Bottom Mobile / Fixed for Web) */}
            <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 glass px-8 py-4 rounded-full flex gap-10 text-slate-400 shadow-2xl z-[50]">
                <button
                    onClick={() => {
                        setIsCalendarOpen(false);
                        setIsAnalyticsOpen(false);
                        setIsCustomersOpen(false);
                    }}
                    className={`flex flex-col items-center gap-1 ${(!isCalendarOpen && !isAnalyticsOpen && !isCustomersOpen) ? 'text-emerald-500' : 'hover:text-white transition-colors'}`}
                >
                    <LayoutDashboard size={20} />
                    <span className="text-[10px] uppercase font-bold tracking-widest">Tables</span>
                </button>
                <button
                    onClick={() => setIsCalendarOpen(true)}
                    className={`flex flex-col items-center gap-1 ${isCalendarOpen ? 'text-emerald-500' : 'hover:text-white transition-colors'}`}
                >
                    <Calendar size={20} />
                    <span className="text-[10px] uppercase font-bold tracking-widest">Calendar</span>
                </button>

                {currentUser.role === 'Admin' && (
                    <>
                        <button
                            onClick={() => setIsAnalyticsOpen(true)}
                            className={`flex flex-col items-center gap-1 ${isAnalyticsOpen ? 'text-emerald-500' : 'hover:text-white transition-colors'}`}
                        >
                            <TrendingUp size={20} />
                            <span className="text-[10px] uppercase font-bold tracking-widest">Analytics</span>
                        </button>
                        <button
                            onClick={() => setIsCustomersOpen(true)}
                            className={`flex flex-col items-center gap-1 ${isCustomersOpen ? 'text-emerald-500' : 'hover:text-white transition-colors'}`}
                        >
                            <Users size={20} />
                            <span className="text-[10px] uppercase font-bold tracking-widest">CRM</span>
                        </button>
                    </>
                )}
            </nav>
        </div>
    );
}

export default App;
