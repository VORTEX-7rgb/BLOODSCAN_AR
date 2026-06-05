import React, { createContext, useContext, useEffect, useState } from 'react';
import { dbOps, seedInitialData } from '../services/db';

export type Page =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'scanner'
  | 'assistant'
  | 'history'
  | 'nearby'
  | 'admin';

interface User {
  email: string;
  name: string;
  role: 'user' | 'admin';
}

interface NavigationContextType {
  currentPage: Page;
  currentParams: any;
  navigateTo: (page: Page, params?: any) => void;
  user: User | null;
  login: (email: string, name: string, role: 'user' | 'admin') => void;
  logout: () => void;
  isOnline: boolean;
  syncOfflineQueue: () => Promise<void>;
  pendingSyncCount: number;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPage, setCurrentPage] = useState<Page>('landing');
  const [currentParams, setCurrentParams] = useState<any>(null);
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('bloodscan-user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);

  // Sync state with online/offline browser events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial database seeding
    seedInitialData().then(() => {
      updatePendingSyncCount();
    });

    // Check for service worker message sync completion
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'SYNC_COMPLETE') {
          updatePendingSyncCount();
        }
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const updatePendingSyncCount = async () => {
    const queue = await dbOps.getSyncQueue();
    setPendingSyncCount(queue.length);
  };

  const navigateTo = (page: Page, params: any = null) => {
    setCurrentPage(page);
    setCurrentParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const login = (email: string, name: string, role: 'user' | 'admin') => {
    const sessionUser: User = { email, name, role };
    setUser(sessionUser);
    localStorage.setItem('bloodscan-user', JSON.stringify(sessionUser));
    navigateTo('dashboard');
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('bloodscan-user');
    navigateTo('landing');
  };

  const syncOfflineQueue = async () => {
    const queue = await dbOps.getSyncQueue();
    if (queue.length === 0) return;

    // Simulate sending queue items to server with delay
    for (const item of queue) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await dbOps.removeFromSyncQueue(item.id);
    }

    // Trigger service worker postMessage sync completion message if present
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: 'SYNC_DATA' });
    } else {
      updatePendingSyncCount();
    }
  };

  return (
    <NavigationContext.Provider
      value={{
        currentPage,
        currentParams,
        navigateTo,
        user,
        login,
        logout,
        isOnline,
        syncOfflineQueue,
        pendingSyncCount
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
