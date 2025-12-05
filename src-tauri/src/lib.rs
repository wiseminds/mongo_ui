mod commands;
mod keychain;
mod storage;
mod types;

use commands::AppState;
use std::sync::Mutex;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_shell::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .manage(AppState {
      active_connection: Mutex::new(None),
    })
    .invoke_handler(tauri::generate_handler![
      commands::save_connection,
      commands::update_connection,
      commands::get_connections,
      commands::delete_connection,
      commands::connect,
      commands::disconnect,
      commands::list_databases,
      commands::list_collections,
      commands::create_collection,
      commands::drop_collection,
      commands::find_documents,
      commands::insert_document,
      commands::update_document,
      commands::delete_document,
      commands::list_users,
      commands::create_user,
      commands::delete_user,
      commands::grant_roles_to_user,
      commands::revoke_roles_from_user,
      commands::list_indexes,
      commands::create_index,
      commands::drop_index,
      commands::run_aggregation,
      commands::get_collection_stats,
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
