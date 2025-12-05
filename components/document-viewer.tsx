'use client';

import { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { TauriAPI } from '@/lib/tauri-api';
import { DocumentData, QueryResult } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronLeft, ChevronRight, RefreshCw, Plus, Trash2, Edit } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

export function DocumentViewer() {
  const { selectedDatabase, selectedCollection } = useAppStore();
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('{}');
  const [viewMode, setViewMode] = useState<'table' | 'json'>('table');

  useEffect(() => {
    if (selectedDatabase && selectedCollection) {
      loadDocuments();
    }
  }, [selectedDatabase, selectedCollection, page]);

  const loadDocuments = async () => {
    if (!selectedDatabase || !selectedCollection) return;

    setLoading(true);
    try {
      let filterObj = {};
      try {
        filterObj = JSON.parse(filter);
      } catch (e) {
        console.error('Invalid filter JSON:', e);
      }

      const result = await TauriAPI.findDocuments(
        selectedDatabase,
        selectedCollection,
        filterObj,
        { skip: (page - 1) * limit, limit }
      );

      setDocuments(result.documents);
      setTotal(result.total);
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (doc: DocumentData) => {
    if (!selectedDatabase || !selectedCollection) return;
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      await TauriAPI.deleteDocument(selectedDatabase, selectedCollection, { _id: doc._id });
      loadDocuments();
    } catch (error) {
      console.error('Failed to delete document:', error);
      alert('Failed to delete document: ' + error);
    }
  };

  const handleInsert = () => {
    // TODO: Open insert dialog
    alert('Insert dialog coming soon!');
  };

  if (!selectedDatabase || !selectedCollection) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <p className="text-lg mb-2">No collection selected</p>
          <p className="text-sm">Select a collection from the sidebar to view documents</p>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(total / limit);
  const allKeys = new Set<string>();
  documents.forEach(doc => {
    Object.keys(doc).forEach(key => allKeys.add(key));
  });
  const columns = Array.from(allKeys);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold">{selectedCollection}</h2>
            <p className="text-sm text-muted-foreground">
              {selectedDatabase} • {total} documents
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleInsert}>
              <Plus className="w-4 h-4 mr-2" />
              Insert Document
            </Button>
            <Button variant="outline" size="sm" onClick={loadDocuments} disabled={loading}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Input
            placeholder="Filter (JSON): { field: value }"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1);
                loadDocuments();
              }
            }}
            className="flex-1"
          />
          <Button onClick={() => { setPage(1); loadDocuments(); }}>Apply</Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          {viewMode === 'table' && documents.length > 0 && (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    {columns.slice(0, 10).map((key) => (
                      <TableHead key={key} className="font-semibold">
                        {key}
                      </TableHead>
                    ))}
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.map((doc, idx) => (
                    <TableRow key={idx}>
                      {columns.slice(0, 10).map((key) => (
                        <TableCell key={key} className="max-w-[200px] truncate">
                          {typeof doc[key] === 'object'
                            ? JSON.stringify(doc[key])
                            : String(doc[key] ?? '')}
                        </TableCell>
                      ))}
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="w-8 h-8">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="w-8 h-8"
                            onClick={() => handleDelete(doc)}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {viewMode === 'json' && (
            <pre className="bg-muted p-4 rounded-lg overflow-auto">
              {JSON.stringify(documents, null, 2)}
            </pre>
          )}

          {documents.length === 0 && !loading && (
            <Card>
              <CardHeader>
                <CardTitle>No documents found</CardTitle>
                <CardDescription>
                  This collection is empty or no documents match your filter.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </ScrollArea>

      {documents.length > 0 && (
        <div className="p-4 border-t flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total} documents
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            <div className="flex items-center px-4">
              Page {page} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
