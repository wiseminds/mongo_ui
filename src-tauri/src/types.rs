use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionProfile {
    pub id: String,
    pub name: String,
    pub host: String,
    pub port: u16,
    pub auth_database: Option<String>,
    pub username: Option<String>,
    pub ssl: Option<bool>,
    pub replica_set: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct NewConnectionProfile {
    pub name: String,
    pub host: String,
    pub port: u16,
    pub auth_database: Option<String>,
    pub username: Option<String>,
    pub ssl: Option<bool>,
    pub replica_set: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DatabaseInfo {
    pub name: String,
    #[serde(rename = "sizeOnDisk", default)]
    pub size_on_disk: Option<f64>,
    #[serde(default)]
    pub empty: Option<bool>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct CollectionInfo {
    pub name: String,
    #[serde(rename = "type")]
    pub collection_type: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct QueryResult {
    pub documents: Vec<serde_json::Value>,
    pub total: usize,
    pub page: usize,
    pub limit: usize,
}
