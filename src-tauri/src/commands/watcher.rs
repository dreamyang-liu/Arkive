use notify_debouncer_mini::{new_debouncer, DebouncedEventKind};
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};

pub struct WatcherState {
    _watcher: Option<notify_debouncer_mini::Debouncer<notify::RecommendedWatcher>>,
}

#[tauri::command]
pub fn watch_directory(app: AppHandle, path: String) -> Result<(), String> {
    let app_clone = app.clone();

    let mut debouncer = new_debouncer(
        Duration::from_millis(500),
        move |res: Result<Vec<notify_debouncer_mini::DebouncedEvent>, notify::Error>| match res {
            Ok(events) => {
                for event in events {
                    if event.kind == DebouncedEventKind::Any {
                        let path_str = event.path.to_string_lossy().to_string();
                        let _ = app_clone.emit("file-changed", path_str);
                    }
                }
            }
            Err(e) => {
                eprintln!("Watch error: {:?}", e);
            }
        },
    )
    .map_err(|e| format!("Failed to create watcher: {}", e))?;

    debouncer
        .watcher()
        .watch(
            std::path::Path::new(&path),
            notify::RecursiveMode::Recursive,
        )
        .map_err(|e| format!("Failed to watch directory: {}", e))?;

    // Store watcher in app state to keep it alive
    let state = app.state::<Mutex<WatcherState>>();
    let mut state = state.lock().unwrap();
    state._watcher = Some(debouncer);

    Ok(())
}

#[tauri::command]
pub fn unwatch_directory(app: AppHandle) -> Result<(), String> {
    let state = app.state::<Mutex<WatcherState>>();
    let mut state = state.lock().unwrap();
    state._watcher = None;
    Ok(())
}

pub fn init_watcher_state() -> Mutex<WatcherState> {
    Mutex::new(WatcherState { _watcher: None })
}
