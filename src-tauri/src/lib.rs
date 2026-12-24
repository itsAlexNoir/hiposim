//! Native shell. The calculation engine lives in TypeScript (`src/core`, so it
//! runs and is tested identically in a plain browser); this side owns what a
//! webview can't do well on its own:
//!
//! * crash-safe, debounced persistence of the app state (`persist.rs`), with
//!   no filesystem access granted to the webview at all;
//! * native "Save as…" dialogs for CSV exports — `<a download>` with a blob
//!   URL is silently ignored by WKWebView/WebView2, so exports were a no-op
//!   in the desktop build.

mod persist;

use persist::Persister;
use tauri::{Manager, RunEvent, State};
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
fn load_state(persister: State<'_, Persister>) -> Option<String> {
    persister.load()
}

#[tauri::command]
fn save_state(persister: State<'_, Persister>, contents: String) {
    persister.save(contents);
}

#[tauri::command]
fn clear_state(persister: State<'_, Persister>) -> Result<(), String> {
    persister.clear().map_err(|e| e.to_string())
}

/// Shows a native save dialog and writes `contents` to the chosen file.
/// Returns the path written, or `None` if the user cancelled. `async` so the
/// (blocking) dialog never runs on — and freezes — the main thread.
#[tauri::command]
async fn export_text_file(
    app: tauri::AppHandle,
    default_name: String,
    contents: String,
    filter_name: String,
    extensions: Vec<String>,
) -> Result<Option<String>, String> {
    let exts: Vec<&str> = extensions.iter().map(String::as_str).collect();
    let Some(chosen) = app
        .dialog()
        .file()
        .set_file_name(&default_name)
        .add_filter(&filter_name, &exts)
        .blocking_save_file()
    else {
        return Ok(None);
    };
    let path = chosen.into_path().map_err(|e| e.to_string())?;
    std::fs::write(&path, contents).map_err(|e| e.to_string())?;
    Ok(Some(path.display().to_string()))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            app.manage(Persister::new(dir));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_state,
            save_state,
            clear_state,
            export_text_file
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|handle, event| {
        // Write the last debounced snapshot before the process goes away.
        if let RunEvent::Exit = event {
            if let Some(p) = handle.try_state::<Persister>() {
                if let Err(e) = p.flush() {
                    eprintln!("hiposim: no se pudo guardar el estado al salir: {e}");
                }
            }
        }
    });
}
