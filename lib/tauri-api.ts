import { invoke } from '@tauri-apps/api/core';
import { ConnectionProfile, DatabaseInfo, CollectionInfo, QueryResult, UserInfo, DatabaseRole, IndexInfo, CollectionStats } from '@/types';

export class TauriAPI {
  // Connection Management
  static async saveConnection(profile: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>, password?: string): Promise<ConnectionProfile> {
    return invoke('save_connection', { profile, password });
  }

  static async getConnections(): Promise<ConnectionProfile[]> {
    return invoke('get_connections');
  }

  static async updateConnection(
    id: string,
    profile: Omit<ConnectionProfile, 'id' | 'createdAt' | 'updatedAt'>,
    password?: string
  ): Promise<ConnectionProfile> {
    return invoke('update_connection', { id, profile, password });
  }

  static async deleteConnection(id: string): Promise<void> {
    return invoke('delete_connection', { id });
  }

  static async testConnection(id: string): Promise<boolean> {
    return invoke('test_connection', { id });
  }

  static async connect(id: string): Promise<void> {
    return invoke('connect', { id });
  }

  static async disconnect(): Promise<void> {
    return invoke('disconnect');
  }

  // Database Operations
  static async listDatabases(): Promise<DatabaseInfo[]> {
    return invoke('list_databases');
  }

  static async listCollections(database: string): Promise<CollectionInfo[]> {
    return invoke('list_collections', { database });
  }

  static async createDatabase(name: string): Promise<void> {
    return invoke('create_database', { name });
  }

  static async dropDatabase(name: string): Promise<void> {
    return invoke('drop_database', { name });
  }

  static async createCollection(database: string, name: string): Promise<void> {
    return invoke('create_collection', { database, name });
  }

  static async dropCollection(database: string, collection: string): Promise<void> {
    return invoke('drop_collection', { database, collection });
  }

  static async getCollectionStats(database: string, collection: string): Promise<CollectionStats> {
    return invoke('get_collection_stats', { database, collection });
  }

  // Document Operations
  static async findDocuments(
    database: string,
    collection: string,
    filter: Record<string, any>,
    options: { skip?: number; limit?: number; sort?: Record<string, number> }
  ): Promise<QueryResult> {
    return invoke('find_documents', { database, collection, filter, options });
  }

  static async insertDocument(database: string, collection: string, document: Record<string, any>): Promise<any> {
    return invoke('insert_document', { database, collection, document });
  }

  static async updateDocument(
    database: string,
    collection: string,
    filter: Record<string, any>,
    update: Record<string, any>
  ): Promise<number> {
    return invoke('update_document', { database, collection, filter, update });
  }

  static async deleteDocument(database: string, collection: string, filter: Record<string, any>): Promise<number> {
    return invoke('delete_document', { database, collection, filter });
  }

  // Index Operations
  static async listIndexes(database: string, collection: string): Promise<IndexInfo[]> {
    return invoke('list_indexes', { database, collection });
  }

  static async createIndex(
    database: string,
    collection: string,
    keys: Record<string, number>,
    options?: { unique?: boolean; sparse?: boolean; name?: string }
  ): Promise<string> {
    return invoke('create_index', { database, collection, keys, options });
  }

  static async dropIndex(database: string, collection: string, name: string): Promise<void> {
    return invoke('drop_index', { database, collection, name });
  }

  // User Management
  static async listUsers(database: string): Promise<UserInfo[]> {
    return invoke('list_users', { database });
  }

  static async createUser(
    database: string,
    username: string,
    password: string,
    roles: Array<{ role: string; db: string }>
  ): Promise<void> {
    return invoke('create_user', { database, username, password, roles });
  }

  static async updateUserPassword(database: string, username: string, password: string): Promise<void> {
    return invoke('update_user_password', { database, username, password });
  }

  static async deleteUser(database: string, username: string): Promise<void> {
    return invoke('delete_user', { database, username });
  }

  static async grantRolesToUser(
    database: string,
    username: string,
    roles: Array<{ role: string; db: string }>
  ): Promise<void> {
    return invoke('grant_roles_to_user', { database, username, roles });
  }

  static async revokeRolesFromUser(
    database: string,
    username: string,
    roles: Array<{ role: string; db: string }>
  ): Promise<void> {
    return invoke('revoke_roles_from_user', { database, username, roles });
  }

  // Role Management
  static async listRoles(database: string): Promise<DatabaseRole[]> {
    return invoke('list_roles', { database });
  }

  // Aggregation
  static async runAggregation(
    database: string,
    collection: string,
    pipeline: Array<Record<string, any>>
  ): Promise<any[]> {
    return invoke('run_aggregation', { database, collection, pipeline });
  }

  // Schema Analysis
  static async analyzeSchema(database: string, collection: string, sampleSize?: number): Promise<any> {
    return invoke('analyze_schema', { database, collection, sampleSize });
  }

  // Import/Export
  static async exportCollection(database: string, collection: string, format: 'json' | 'csv'): Promise<string> {
    return invoke('export_collection', { database, collection, format });
  }

  static async importCollection(database: string, collection: string, filePath: string, format: 'json' | 'csv'): Promise<number> {
    return invoke('import_collection', { database, collection, filePath, format });
  }
}
