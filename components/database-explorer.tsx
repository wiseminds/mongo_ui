'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Database, Folder, FileText, Plus, Trash2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppStore } from '@/lib/store';
import { TauriAPI } from '@/lib/tauri-api';
import { DatabaseInfo, CollectionInfo } from '@/types';
import { cn } from '@/lib/utils';

export function DatabaseExplorer() {
  const {
    databases,
    setDatabases,
    selectedDatabase,
    setSelectedDatabase,
    selectedCollection,
    setSelectedCollection,
    isConnected
  } = useAppStore();

  const [expandedDatabases, setExpandedDatabases] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [collectionsMap, setCollectionsMap] = useState<Map<string, CollectionInfo[]>>(new Map());

  useEffect(() => {
    if (isConnected) {
      loadDatabases();
    }
  }, [isConnected]);

  const loadDatabases = async () => {
    setLoading(true);
    try {
      const dbs = await TauriAPI.listDatabases();
      setDatabases(dbs);
    } catch (error) {
      console.error('Failed to load databases:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCollections = async (database: string) => {
    try {
      const collections = await TauriAPI.listCollections(database);
      setCollectionsMap(new Map(collectionsMap.set(database, collections)));
    } catch (error) {
      console.error('Failed to load collections:', error);
    }
  };

  const toggleDatabase = async (dbName: string) => {
    const newExpanded = new Set(expandedDatabases);
    if (newExpanded.has(dbName)) {
      newExpanded.delete(dbName);
    } else {
      newExpanded.add(dbName);
      if (!collectionsMap.has(dbName)) {
        await loadCollections(dbName);
      }
    }
    setExpandedDatabases(newExpanded);
  };

  const handleSelectCollection = (dbName: string, collectionName: string) => {
    setSelectedDatabase(dbName);
    setSelectedCollection(collectionName);
  };

  const handleCreateCollection = async (dbName: string) => {
    const name = prompt('Enter collection name:');
    if (!name) return;

    try {
      await TauriAPI.createCollection(dbName, name);
      await loadCollections(dbName);
    } catch (error) {
      console.error('Failed to create collection:', error);
      alert('Failed to create collection: ' + error);
    }
  };

  const handleDropCollection = async (dbName: string, collectionName: string) => {
    if (!confirm(`Are you sure you want to drop collection "${collectionName}"?`)) return;

    try {
      await TauriAPI.dropCollection(dbName, collectionName);
      await loadCollections(dbName);
      if (selectedCollection === collectionName) {
        setSelectedCollection(null);
      }
    } catch (error) {
      console.error('Failed to drop collection:', error);
      alert('Failed to drop collection: ' + error);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center h-full p-4 text-center text-muted-foreground">
        <div>
          <Database className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Not connected to any database</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold">Databases</h2>
          <Button variant="ghost" size="icon" onClick={loadDatabases} disabled={loading}>
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          {databases.map((db) => (
            <div key={db.name} className="mb-1">
              <div
                className="flex items-center gap-1 p-2 rounded hover:bg-accent cursor-pointer group"
                onClick={() => toggleDatabase(db.name)}
              >
                {expandedDatabases.has(db.name) ? (
                  <ChevronDown className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                )}
                <Database className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1 text-sm font-medium truncate">{db.name}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-6 h-6 opacity-0 group-hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCreateCollection(db.name);
                  }}
                >
                  <Plus className="w-3 h-3" />
                </Button>
              </div>

              {expandedDatabases.has(db.name) && (
                <div className="ml-4 mt-1">
                  {collectionsMap.get(db.name)?.map((collection) => (
                    <div
                      key={collection.name}
                      className={cn(
                        "flex items-center gap-1 p-2 rounded cursor-pointer group",
                        selectedDatabase === db.name && selectedCollection === collection.name
                          ? "bg-accent"
                          : "hover:bg-accent/50"
                      )}
                      onClick={() => handleSelectCollection(db.name, collection.name)}
                    >
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      <span className="flex-1 text-sm truncate">{collection.name}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 opacity-0 group-hover:opacity-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDropCollection(db.name, collection.name);
                        }}
                      >
                        <Trash2 className="w-3 h-3 text-destructive" />
                      </Button>
                    </div>
                  ))}

                  {collectionsMap.get(db.name)?.length === 0 && (
                    <div className="p-2 text-sm text-muted-foreground italic">No collections</div>
                  )}
                </div>
              )}
            </div>
          ))}

          {databases.length === 0 && !loading && (
            <div className="p-4 text-center text-sm text-muted-foreground">No databases found</div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
