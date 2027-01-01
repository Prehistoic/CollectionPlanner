use std::{thread, time::Duration};
use tauri::Manager;

pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_http::init())
    .plugin(tauri_plugin_opener::init())
    .plugin(tauri_plugin_process::init())
    .plugin(tauri_plugin_updater::Builder::new().build())
    .setup(|app| {
      // The window is created hidden and shown by the frontend once it is painted. If that never
      // happens (a script error), show it anyway so the app cannot stay invisible.
      if let Some(window) = app.get_webview_window("main") {
        thread::spawn(move || {
          thread::sleep(Duration::from_secs(8));
          let _ = window.show();
        });
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running the application");
}
