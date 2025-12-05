use crate::types::ConnectionProfile;
use serde_json;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

pub fn get_storage_path(app: &AppHandle) -> Result<PathBuf, String> {
    let app_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data dir: {}", e))?;
    
    if !app_dir.exists() {
        fs::create_dir_all(&app_dir)
            .map_err(|e| format!("Failed to create app data dir: {}", e))?;
    }
    
    Ok(app_dir.join("connections.json"))
}

pub fn load_connections(app: &AppHandle) -> Result<Vec<ConnectionProfile>, String> {
    let path = get_storage_path(app)?;
    
    if !path.exists() {
        return Ok(Vec::new());
    }
    
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read connections file: {}", e))?;
    
    let connections: Vec<ConnectionProfile> = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse connections: {}", e))?;
    
    Ok(connections)
}

pub fn save_connections(app: &AppHandle, connections: &[ConnectionProfile]) -> Result<(), String> {
    let path = get_storage_path(app)?;
    
    let content = serde_json::to_string_pretty(connections)
        .map_err(|e| format!("Failed to serialize connections: {}", e))?;
    
    fs::write(&path, content)
        .map_err(|e| format!("Failed to write connections file: {}", e))?;
    
    Ok(())
}
