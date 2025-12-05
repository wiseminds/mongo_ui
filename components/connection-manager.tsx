'use client';

import { useEffect, useState } from 'react';
import { Database, Plus, Trash2, Play, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConnectionDialog } from './connection-dialog';
import { TauriAPI } from '@/lib/tauri-api';
import { useAppStore } from '@/lib/store';
import { ConnectionProfile } from '@/types';

export function ConnectionManager() {
  const [showDialog, setShowDialog] = useState(false);
  const [editConnection, setEditConnection] = useState<ConnectionProfile | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);

  const { connections, setConnections, setActiveConnection, setIsConnected } = useAppStore();

  useEffect(() => {
    loadConnections();
  }, []);

  const loadConnections = async () => {
    try {
      const conns = await TauriAPI.getConnections();
      setConnections(conns);
    } catch (error) {
      console.error('Failed to load connections:', error);
    }
  };

  const handleConnect = async (connection: ConnectionProfile) => {
    setConnecting(connection.id);
    try {
      await TauriAPI.connect(connection.id);
      setActiveConnection(connection);
      setIsConnected(true);
      
      // Load databases after successful connection
      const databases = await TauriAPI.listDatabases();
      useAppStore.getState().setDatabases(databases);
    } catch (error) {
      console.error('Failed to connect:', error);
      alert('Failed to connect: ' + error);
    } finally {
      setConnecting(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this connection?')) {
      return;
    }

    try {
      await TauriAPI.deleteConnection(id);
      await loadConnections();
    } catch (error) {
      console.error('Failed to delete connection:', error);
      alert('Failed to delete connection: ' + error);
    }
  };

  const handleEdit = (connection: ConnectionProfile) => {
    setEditConnection(connection);
    setShowDialog(true);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">MongoDB Connections</h1>
          <p className="text-muted-foreground">Manage your database connections</p>
        </div>
        <Button onClick={() => setShowDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New Connection
        </Button>
      </div>

      {connections.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No connections yet</CardTitle>
            <CardDescription>Create your first MongoDB connection to get started</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {connections.map((connection) => (
            <Card key={connection.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5" />
                  {connection.name}
                </CardTitle>
                <CardDescription>
                  {connection.host}:{connection.port}
                  {connection.username && ` • ${connection.username}`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => handleConnect(connection)}
                    disabled={connecting === connection.id}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    {connecting === connection.id ? 'Connecting...' : 'Connect'}
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => handleEdit(connection)}>
                    <Settings className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => handleDelete(connection.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConnectionDialog
        open={showDialog}
        onOpenChange={(open) => {
          setShowDialog(open);
          if (!open) {
            setEditConnection(null);
          }
        }}
        editConnection={editConnection}
      />
    </div>
  );
}
