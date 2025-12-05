'use client';

import { useAppStore } from '@/lib/store';
import { ConnectionManager } from '@/components/connection-manager';
import { DatabaseExplorer } from '@/components/database-explorer';
import { DocumentViewer } from '@/components/document-viewer';
import { UserManagement } from '@/components/user-management';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Database, Users, BarChart3, Settings, LogOut } from 'lucide-react';
import { TauriAPI } from '@/lib/tauri-api';

export default function Home() {
  const { isConnected, activeConnection, setIsConnected, setActiveConnection } = useAppStore();

  const handleDisconnect = async () => {
    try {
      await TauriAPI.disconnect();
      setIsConnected(false);
      setActiveConnection(null);
    } catch (error) {
      console.error('Failed to disconnect:', error);
    }
  };

  if (!isConnected) {
    return <ConnectionManager />;
  }

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5" />
          <h1 className="font-semibold">MongoDB Manager</h1>
          {activeConnection && (
            <span className="text-sm text-muted-foreground">
              • {activeConnection.name}
            </span>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={handleDisconnect}>
          <LogOut className="w-4 h-4 mr-2" />
          Disconnect
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 border-r flex-shrink-0">
          <DatabaseExplorer />
        </div>

        {/* Main Panel */}
        <div className="flex-1 flex flex-col">
          <Tabs defaultValue="documents" className="flex-1 flex flex-col">
            <div className="border-b px-4">
              <TabsList>
                <TabsTrigger value="documents">
                  <Database className="w-4 h-4 mr-2" />
                  Documents
                </TabsTrigger>
                <TabsTrigger value="users">
                  <Users className="w-4 h-4 mr-2" />
                  Users & Roles
                </TabsTrigger>
                <TabsTrigger value="aggregation">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Aggregation
                </TabsTrigger>
                <TabsTrigger value="indexes">
                  <Settings className="w-4 h-4 mr-2" />
                  Indexes
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="documents" className="flex-1 m-0">
              <DocumentViewer />
            </TabsContent>

            <TabsContent value="users" className="flex-1 m-0">
              <UserManagement />
            </TabsContent>

            <TabsContent value="aggregation" className="flex-1 m-0 p-4">
              <div className="text-center text-muted-foreground">
                Aggregation pipeline builder coming soon...
              </div>
            </TabsContent>

            <TabsContent value="indexes" className="flex-1 m-0 p-4">
              <div className="text-center text-muted-foreground">
                Index management coming soon...
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
