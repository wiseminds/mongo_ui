use crate::keychain;
use crate::storage;
use crate::types::*;
use serde_json::Value;
use std::process::Command;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};
use uuid::Uuid;

pub struct AppState {
    pub active_connection: Mutex<Option<String>>,
}

fn build_connection_string(profile: &ConnectionProfile, password: Option<&str>) -> String {
    let mut conn_str = String::from("mongodb://");
    
    if let Some(username) = &profile.username {
        conn_str.push_str(username);
        if let Some(pwd) = password {
            conn_str.push(':');
            conn_str.push_str(pwd);
        }
        conn_str.push('@');
    }
    
    conn_str.push_str(&profile.host);
    conn_str.push(':');
    conn_str.push_str(&profile.port.to_string());
    
    // Always add a database path (default to admin if not specified)
    conn_str.push('/');
    if let Some(auth_db) = &profile.auth_database {
        conn_str.push_str(auth_db);
    } else {
        conn_str.push_str("admin");
    }
    
    let mut params = Vec::new();
    
    if let Some(true) = profile.ssl {
        params.push(String::from("ssl=true"));
    }
    
    if let Some(rs) = &profile.replica_set {
        params.push(format!("replicaSet={}", rs));
    }
    
    // Add authSource if we have authentication
    if profile.username.is_some() {
        if let Some(auth_db) = &profile.auth_database {
            params.push(format!("authSource={}", auth_db));
        } else {
            params.push(String::from("authSource=admin"));
        }
    }
    
    if !params.is_empty() {
        conn_str.push('?');
        conn_str.push_str(&params.join("&"));
    }
    
    conn_str
}

fn execute_mongo_command(app: &AppHandle, command: &str, payload: Value) -> Result<Value, String> {
    // In dev mode, use the bridge from src-tauri directory
    // In production, use from resources
    let bridge_path = if cfg!(debug_assertions) {
        // In dev mode, the binary runs from target/debug which is inside src-tauri
        // So we go up two levels to get to workspace root, then into src-tauri
        std::env::current_exe()
            .map_err(|e| format!("Failed to get current exe: {}", e))?
            .parent()
            .ok_or("Failed to get exe parent")?
            .parent()
            .ok_or("Failed to get debug dir parent")?
            .parent()
            .ok_or("Failed to get target parent")?
            .join("mongo-bridge.js")
    } else {
        let resource_path = app
            .path()
            .resource_dir()
            .map_err(|e| format!("Failed to get resource dir: {}", e))?;
        resource_path.join("mongo-bridge.js")
    };
    
    let node_path = "node"; // Assumes node is in PATH
    
    let payload_str = serde_json::to_string(&payload)
        .map_err(|e| format!("Failed to serialize payload: {}", e))?;
    
    let output = Command::new(node_path)
        .arg(bridge_path)
        .arg(command)
        .arg(payload_str)
        .output()
        .map_err(|e| format!("Failed to execute command: {}", e))?;
    
    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);
    
    if !output.status.success() {
        return Err(format!("Command failed: {}", stderr));
    }
    
    let result: Value = serde_json::from_str(&stdout)
        .map_err(|e| format!("Failed to parse result: {} - Output: {}", e, stdout))?;
    
    if let Some(success) = result.get("success").and_then(|v| v.as_bool()) {
        if success {
            Ok(result.get("data").cloned().unwrap_or(Value::Null))
        } else {
            let error = result.get("error")
                .and_then(|v| v.as_str())
                .unwrap_or("Unknown error");
            Err(error.to_string())
        }
    } else {
        Err("Invalid response format".to_string())
    }
}

#[tauri::command]
pub async fn save_connection(
    app: AppHandle,
    profile: crate::types::NewConnectionProfile,
    password: Option<String>,
) -> Result<ConnectionProfile, String> {
    let mut connections = storage::load_connections(&app)?;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    
    let conn_profile = ConnectionProfile {
        id: id.clone(),
        name: profile.name,
        host: profile.host,
        port: profile.port,
        auth_database: profile.auth_database,
        username: profile.username,
        ssl: profile.ssl,
        replica_set: profile.replica_set,
        created_at: now.clone(),
        updated_at: now,
    };
    
    // Store password in keychain if provided
    if let Some(pwd) = password {
        keychain::store_password(&id, &pwd)
            .map_err(|e| format!("Failed to store password: {}", e))?;
    }
    
    connections.push(conn_profile.clone());
    storage::save_connections(&app, &connections)?;
    
    Ok(conn_profile)
}

#[tauri::command]
pub async fn update_connection(
    app: AppHandle,
    id: String,
    profile: crate::types::NewConnectionProfile,
    password: Option<String>,
) -> Result<ConnectionProfile, String> {
    let mut connections = storage::load_connections(&app)?;
    
    // Find and update existing connection
    let conn = connections
        .iter_mut()
        .find(|c| c.id == id)
        .ok_or("Connection not found")?;
    
    // Update fields
    conn.name = profile.name;
    conn.host = profile.host;
    conn.port = profile.port;
    conn.auth_database = profile.auth_database;
    conn.username = profile.username;
    conn.ssl = profile.ssl;
    conn.replica_set = profile.replica_set;
    conn.updated_at = chrono::Utc::now().to_rfc3339();
    
    // Clone the result before saving to avoid borrow checker issues
    let result = conn.clone();
    
    // Update password in keychain if provided
    if let Some(pwd) = password {
        keychain::store_password(&id, &pwd)
            .map_err(|e| format!("Failed to store password: {}", e))?;
    }
    
    storage::save_connections(&app, &connections)?;
    
    Ok(result)
}

#[tauri::command]
pub async fn get_connections(app: AppHandle) -> Result<Vec<ConnectionProfile>, String> {
    storage::load_connections(&app)
}

#[tauri::command]
pub async fn delete_connection(app: AppHandle, id: String) -> Result<(), String> {
    let mut connections = storage::load_connections(&app)?;
    connections.retain(|c| c.id != id);
    storage::save_connections(&app, &connections)?;
    
    // Try to delete password from keychain (ignore errors if not found)
    let _ = keychain::delete_password(&id);
    
    Ok(())
}

#[tauri::command]
pub async fn connect(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<(), String> {
    let connections = storage::load_connections(&app)?;
    let profile = connections
        .iter()
        .find(|c| c.id == id)
        .ok_or("Connection not found")?;
    
    // Get password from keychain
    let password = keychain::get_password(&id).ok();
    
    let conn_str = build_connection_string(profile, password.as_deref());
    
    // Debug: print connection string (with password masked for security)
    let debug_str = if let Some(pwd) = &password {
        conn_str.replace(pwd, "****")
    } else {
        conn_str.clone()
    };
    eprintln!("DEBUG: Connecting with: {}", debug_str);
    
    // Execute connect command
    let payload = serde_json::json!({
        "connectionString": conn_str
    });
    
    execute_mongo_command(&app, "connect", payload)?;
    
    // Store active connection
    let mut active = state.active_connection.lock().unwrap();
    *active = Some(id);
    
    Ok(())
}

fn get_active_connection_string(app: &AppHandle, state: &State<AppState>) -> Result<String, String> {
    let active = state.active_connection.lock().unwrap();
    let conn_id = active.as_ref().ok_or("No active connection")?;
    
    let connections = storage::load_connections(app)?;
    let profile = connections
        .iter()
        .find(|c| &c.id == conn_id)
        .ok_or("Connection profile not found")?;
    
    let password = keychain::get_password(conn_id).ok();
    Ok(build_connection_string(profile, password.as_deref()))
}

#[tauri::command]
pub async fn disconnect(_app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    let mut active = state.active_connection.lock().unwrap();
    *active = None;
    Ok(())
}

#[tauri::command]
pub async fn list_databases(app: AppHandle, state: State<'_, AppState>) -> Result<Vec<DatabaseInfo>, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({ "connectionString": conn_str });
    let result = execute_mongo_command(&app, "listDatabases", payload)?;
    let databases: Vec<DatabaseInfo> = serde_json::from_value(result)
        .map_err(|e| format!("Failed to parse databases: {}", e))?;
    Ok(databases)
}

#[tauri::command]
pub async fn list_collections(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
) -> Result<Vec<CollectionInfo>, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({ "connectionString": conn_str, "database": database });
    let result = execute_mongo_command(&app, "listCollections", payload)?;
    let collections: Vec<CollectionInfo> = serde_json::from_value(result)
        .map_err(|e| format!("Failed to parse collections: {}", e))?;
    Ok(collections)
}

#[tauri::command]
pub async fn create_collection(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    name: String,
) -> Result<(), String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({ "connectionString": conn_str, "database": database, "name": name });
    execute_mongo_command(&app, "createCollection", payload)?;
    Ok(())
}

#[tauri::command]
pub async fn drop_collection(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
) -> Result<(), String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({ "connectionString": conn_str, "database": database, "collection": collection });
    execute_mongo_command(&app, "dropCollection", payload)?;
    Ok(())
}

#[tauri::command]
pub async fn find_documents(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
    filter: Value,
    options: Value,
) -> Result<QueryResult, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection,
        "filter": filter,
        "options": options
    });
    let result = execute_mongo_command(&app, "findDocuments", payload)?;
    let query_result: QueryResult = serde_json::from_value(result)
        .map_err(|e| format!("Failed to parse query result: {}", e))?;
    Ok(query_result)
}

#[tauri::command]
pub async fn insert_document(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
    document: Value,
) -> Result<Value, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection,
        "document": document
    });
    execute_mongo_command(&app, "insertDocument", payload)
}

#[tauri::command]
pub async fn update_document(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
    filter: Value,
    update: Value,
) -> Result<usize, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection,
        "filter": filter,
        "update": update
    });
    let result = execute_mongo_command(&app, "updateDocument", payload)?;
    Ok(result.as_u64().unwrap_or(0) as usize)
}

#[tauri::command]
pub async fn delete_document(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
    filter: Value,
) -> Result<usize, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection,
        "filter": filter
    });
    let result = execute_mongo_command(&app, "deleteDocument", payload)?;
    Ok(result.as_u64().unwrap_or(0) as usize)
}

#[tauri::command]
pub async fn list_users(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
) -> Result<Vec<Value>, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({ "connectionString": conn_str, "database": database });
    let result = execute_mongo_command(&app, "listUsers", payload)?;
    Ok(result.as_array().cloned().unwrap_or_default())
}

#[tauri::command]
pub async fn create_user(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    username: String,
    password: String,
    roles: Vec<Value>,
) -> Result<(), String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "username": username,
        "password": password,
        "roles": roles
    });
    execute_mongo_command(&app, "createUser", payload)?;
    Ok(())
}

#[tauri::command]
pub async fn delete_user(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    username: String,
) -> Result<(), String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "username": username
    });
    execute_mongo_command(&app, "dropUser", payload)?;
    Ok(())
}

#[tauri::command]
pub async fn grant_roles_to_user(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    username: String,
    roles: Vec<Value>,
) -> Result<(), String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "username": username,
        "roles": roles
    });
    execute_mongo_command(&app, "grantRolesToUser", payload)?;
    Ok(())
}

#[tauri::command]
pub async fn revoke_roles_from_user(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    username: String,
    roles: Vec<Value>,
) -> Result<(), String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "username": username,
        "roles": roles
    });
    execute_mongo_command(&app, "revokeRolesFromUser", payload)?;
    Ok(())
}

#[tauri::command]
pub async fn list_indexes(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
) -> Result<Vec<Value>, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection
    });
    let result = execute_mongo_command(&app, "listIndexes", payload)?;
    Ok(result.as_array().cloned().unwrap_or_default())
}

#[tauri::command]
pub async fn create_index(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
    keys: Value,
    options: Option<Value>,
) -> Result<String, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection,
        "keys": keys,
        "options": options.unwrap_or(serde_json::json!({}))
    });
    let result = execute_mongo_command(&app, "createIndex", payload)?;
    Ok(result.as_str().unwrap_or("").to_string())
}

#[tauri::command]
pub async fn drop_index(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
    name: String,
) -> Result<(), String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection,
        "name": name
    });
    execute_mongo_command(&app, "dropIndex", payload)?;
    Ok(())
}

#[tauri::command]
pub async fn run_aggregation(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
    pipeline: Vec<Value>,
) -> Result<Vec<Value>, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection,
        "pipeline": pipeline
    });
    let result = execute_mongo_command(&app, "runAggregation", payload)?;
    Ok(result.as_array().cloned().unwrap_or_default())
}

#[tauri::command]
pub async fn get_collection_stats(
    app: AppHandle,
    state: State<'_, AppState>,
    database: String,
    collection: String,
) -> Result<Value, String> {
    let conn_str = get_active_connection_string(&app, &state)?;
    let payload = serde_json::json!({
        "connectionString": conn_str,
        "database": database,
        "collection": collection
    });
    execute_mongo_command(&app, "getCollectionStats", payload)
}
