export interface ConnectionProfile {
  id: string;
  name: string;
  host: string;
  port: number;
  authDatabase?: string;
  username?: string;
  ssl?: boolean;
  replicaSet?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseInfo {
  name: string;
  sizeOnDisk?: number;
  empty?: boolean;
  collections?: CollectionInfo[];
}

export interface CollectionInfo {
  name: string;
  type: string;
  options: Record<string, any>;
  info: {
    readOnly: boolean;
    uuid?: string;
  };
  idIndex: {
    v: number;
    key: { _id: number };
    name: string;
  };
}

export interface DocumentData {
  _id: any;
  [key: string]: any;
}

export interface QueryResult {
  documents: DocumentData[];
  total: number;
  page: number;
  limit: number;
}

export interface UserInfo {
  _id: string;
  user: string;
  db: string;
  roles: RoleInfo[];
  mechanisms?: string[];
}

export interface RoleInfo {
  role: string;
  db: string;
}

export interface DatabaseRole {
  role: string;
  db: string;
  isBuiltin: boolean;
  roles: RoleInfo[];
  inheritedRoles: RoleInfo[];
  privileges?: any[];
}

export interface IndexInfo {
  v: number;
  key: Record<string, number>;
  name: string;
  unique?: boolean;
  sparse?: boolean;
  expireAfterSeconds?: number;
  partialFilterExpression?: any;
}

export interface AggregationStage {
  id: string;
  type: string;
  pipeline: Record<string, any>;
  enabled: boolean;
}

export interface SchemaField {
  name: string;
  types: string[];
  count: number;
  percentage: number;
  samples: any[];
}

export interface CollectionStats {
  ns: string;
  count: number;
  size: number;
  avgObjSize: number;
  storageSize: number;
  nindexes: number;
  totalIndexSize: number;
}
