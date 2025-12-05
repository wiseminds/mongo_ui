'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { TauriAPI } from '@/lib/tauri-api';
import { UserInfo, RoleInfo } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Shield, RefreshCw } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

const BUILTIN_ROLES = [
  { role: 'read', description: 'Read any database' },
  { role: 'readWrite', description: 'Read and write any database' },
  { role: 'dbAdmin', description: 'Database administration' },
  { role: 'userAdmin', description: 'User administration' },
  { role: 'clusterAdmin', description: 'Cluster administration' },
  { role: 'root', description: 'Root access (all privileges)' },
];

export function UserManagement() {
  const { selectedDatabase, isConnected } = useAppStore();
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    role: 'read',
    database: selectedDatabase || 'admin',
  });

  useEffect(() => {
    if (selectedDatabase && isConnected) {
      loadUsers();
    }
  }, [selectedDatabase, isConnected]);

  const loadUsers = async () => {
    if (!selectedDatabase) return;

    setLoading(true);
    try {
      const userList = await TauriAPI.listUsers(selectedDatabase);
      setUsers(userList as any);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async () => {
    if (!selectedDatabase) return;

    try {
      await TauriAPI.createUser(
        selectedDatabase,
        newUser.username,
        newUser.password,
        [{ role: newUser.role, db: newUser.database }]
      );
      setShowCreateDialog(false);
      setNewUser({
        username: '',
        password: '',
        role: 'read',
        database: selectedDatabase || 'admin',
      });
      await loadUsers();
    } catch (error) {
      console.error('Failed to create user:', error);
      alert('Failed to create user: ' + error);
    }
  };

  const handleDeleteUser = async (username: string) => {
    if (!selectedDatabase) return;
    if (!confirm(`Are you sure you want to delete user "${username}"?`)) return;

    try {
      await TauriAPI.deleteUser(selectedDatabase, username);
      await loadUsers();
    } catch (error) {
      console.error('Failed to delete user:', error);
      alert('Failed to delete user: ' + error);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Not connected to database</p>
        </div>
      </div>
    );
  }

  if (!selectedDatabase) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="text-lg mb-2">No database selected</p>
          <p className="text-sm">Select a database to manage users and roles</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">User & Role Management</h2>
          <p className="text-sm text-muted-foreground">Database: {selectedDatabase}</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create User
          </Button>
          <Button variant="outline" onClick={loadUsers} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      <Card className="flex-1">
        <CardHeader>
          <CardTitle>Users</CardTitle>
          <CardDescription>{users.length} user(s) in this database</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Database</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id}>
                    <TableCell className="font-medium">{user.user}</TableCell>
                    <TableCell>{user.db}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.roles?.map((role, idx) => (
                          <Badge key={idx} variant="secondary">
                            {role.role}@{role.db}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteUser(user.user)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {users.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No users found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New User</DialogTitle>
            <DialogDescription>
              Create a new user with specific roles for database access
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="username"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="role">Role</Label>
              <Select value={newUser.role} onValueChange={(value) => setNewUser({ ...newUser, role: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BUILTIN_ROLES.map((role) => (
                    <SelectItem key={role.role} value={role.role}>
                      {role.role} - {role.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="database">Database</Label>
              <Input
                id="database"
                value={newUser.database}
                onChange={(e) => setNewUser({ ...newUser, database: e.target.value })}
                placeholder="admin"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateUser} disabled={!newUser.username || !newUser.password}>
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
