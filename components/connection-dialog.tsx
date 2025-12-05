'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ConnectionProfile } from '@/types';
import { TauriAPI } from '@/lib/tauri-api';
import { useAppStore } from '@/lib/store';

interface ConnectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editConnection?: ConnectionProfile | null;
}

export function ConnectionDialog({ open, onOpenChange, editConnection }: ConnectionDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    host: 'localhost',
    port: 27017,
    username: '',
    password: '',
    authDatabase: 'admin',
    ssl: false,
    replicaSet: '',
  });

  // Update form when editConnection changes
  useEffect(() => {
    if (editConnection) {
      setFormData({
        name: editConnection.name,
        host: editConnection.host,
        port: editConnection.port,
        username: editConnection.username || '',
        password: '',
        authDatabase: editConnection.authDatabase || 'admin',
        ssl: editConnection.ssl || false,
        replicaSet: editConnection.replicaSet || '',
      });
    } else {
      setFormData({
        name: '',
        host: 'localhost',
        port: 27017,
        username: '',
        password: '',
        authDatabase: 'admin',
        ssl: false,
        replicaSet: '',
      });
    }
  }, [editConnection, open]);

  const setConnections = useAppStore((state) => state.setConnections);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const profileData = {
        name: formData.name,
        host: formData.host,
        port: formData.port,
        username: formData.username || undefined,
        authDatabase: formData.authDatabase || undefined,
        ssl: formData.ssl,
        replicaSet: formData.replicaSet || undefined,
      };

      const profile = editConnection
        ? await TauriAPI.updateConnection(
            editConnection.id,
            profileData,
            formData.password || undefined
          )
        : await TauriAPI.saveConnection(
            profileData,
            formData.password || undefined
          );

      const connections = await TauriAPI.getConnections();
      setConnections(connections);
      
      onOpenChange(false);
      setFormData({
        name: '',
        host: 'localhost',
        port: 27017,
        username: '',
        password: '',
        authDatabase: 'admin',
        ssl: false,
        replicaSet: '',
      });
    } catch (error) {
      console.error('Failed to save connection:', error);
      alert('Failed to save connection: ' + error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{editConnection ? 'Edit Connection' : 'New Connection'}</DialogTitle>
          <DialogDescription>
            Configure your MongoDB connection. Credentials will be stored securely in your system keychain.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Connection Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="My MongoDB"
                required
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-3 grid gap-2">
                <Label htmlFor="host">Host</Label>
                <Input
                  id="host"
                  value={formData.host}
                  onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                  placeholder="localhost"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="port">Port</Label>
                <Input
                  id="port"
                  type="number"
                  value={formData.port}
                  onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) })}
                  placeholder="27017"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="username">Username (optional)</Label>
                <Input
                  id="username"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="admin"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password (optional)</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="authDatabase">Authentication Database</Label>
              <Input
                id="authDatabase"
                value={formData.authDatabase}
                onChange={(e) => setFormData({ ...formData, authDatabase: e.target.value })}
                placeholder="admin"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="replicaSet">Replica Set (optional)</Label>
              <Input
                id="replicaSet"
                value={formData.replicaSet}
                onChange={(e) => setFormData({ ...formData, replicaSet: e.target.value })}
                placeholder="rs0"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="ssl"
                checked={formData.ssl}
                onCheckedChange={(checked) => setFormData({ ...formData, ssl: checked })}
              />
              <Label htmlFor="ssl">Use SSL/TLS</Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Connection'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
