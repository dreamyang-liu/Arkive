mod commands;

use commands::fs_commands;
use commands::watcher;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .manage(watcher::init_watcher_state())
        .invoke_handler(tauri::generate_handler![
            fs_commands::read_text_file,
            fs_commands::write_text_file,
            fs_commands::list_directory,
            fs_commands::read_dir_recursive,
            fs_commands::file_exists,
            watcher::watch_directory,
            watcher::unwatch_directory,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
