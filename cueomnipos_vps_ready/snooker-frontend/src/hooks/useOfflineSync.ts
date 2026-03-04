import { useEffect } from 'react';
import { db } from '../db/schema';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const useOfflineSync = () => {
    useEffect(() => {
        const syncData = async () => {
            if (!navigator.onLine) return;

            const unsyncedSessions = await db.sessions
                .where('isSynced')
                .equals(0)
                .toArray();

            if (unsyncedSessions.length === 0) return;

            try {
                const response = await axios.post(`${API_URL}/sync/sessions`, unsyncedSessions);
                const { syncedIds } = response.data;

                await db.sessions.bulkUpdate(
                    syncedIds.map((syncId: string) => ({
                        key: syncId,
                        changes: { isSynced: 1 }
                    }))
                );

                console.log(`Synced ${syncedIds.length} sessions`);
            } catch (error) {
                console.error('Sync failed', error);
            }
        };

        window.addEventListener('online', syncData);
        const interval = setInterval(syncData, 30000); // Try every 30s

        return () => {
            window.removeEventListener('online', syncData);
            clearInterval(interval);
        };
    }, []);
};
