import { create } from 'zustand';
import { ConnectionProfile, DatabaseInfo, CollectionInfo } from '@/types';

interface AppState {
  // Connection state
  connections: ConnectionProfile[];
  activeConnection: ConnectionProfile | null;
  isConnected: boolean;
  
  // Database navigation
  databases: DatabaseInfo[];
  selectedDatabase: string | null;
  selectedCollection: string | null;
  
  // UI state
  sidebarOpen: boolean;
  activeTab: string;
  
  // Actions
  setConnections: (connections: ConnectionProfile[]) => void;
  setActiveConnection: (connection: ConnectionProfile | null) => void;
  setIsConnected: (connected: boolean) => void;
  setDatabases: (databases: DatabaseInfo[]) => void;
  setSelectedDatabase: (database: string | null) => void;
  setSelectedCollection: (collection: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
  setActiveTab: (tab: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Initial state
  connections: [],
  activeConnection: null,
  isConnected: false,
  databases: [],
  selectedDatabase: null,
  selectedCollection: null,
  sidebarOpen: true,
  activeTab: 'documents',
  
  // Actions
  setConnections: (connections) => set({ connections }),
  setActiveConnection: (connection) => set({ activeConnection: connection }),
  setIsConnected: (connected) => set({ isConnected: connected }),
  setDatabases: (databases) => set({ databases }),
  setSelectedDatabase: (database) => set({ selectedDatabase: database }),
  setSelectedCollection: (collection) => set({ selectedCollection: collection }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
