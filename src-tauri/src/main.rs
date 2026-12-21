#![windows_subsystem = "windows"]
mod database;
mod storage;
use serde_json::{json, Value};
use std::{fs, path::PathBuf, sync::Mutex};
use tauri::Manager;

fn data_root(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    #[cfg(feature = "smoke")]
    {
        let _ = app;
        Ok(std::env::temp_dir().join(format!("astral-native-test-{}", std::process::id())))
    }
    #[cfg(not(feature = "smoke"))]
    app.path().app_local_data_dir().map_err(|e| e.to_string())
}
#[tauri::command]
async fn ledger(app: tauri::AppHandle, op: String, changes: Value) -> Result<Value, String> {
    let dir = data_root(&app)?;
    tauri::async_runtime::spawn_blocking(move || {
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        database::transaction(&dir.join("ledger.sqlite3"), &op, changes)
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
async fn finish_close(window: tauri::WebviewWindow) -> Result<(), String> {
    #[cfg(feature = "smoke")]
    {
        let root = data_root(window.app_handle())?;
        let data = database::transaction(&root.join("ledger.sqlite3"), "load", json!({}))?;
        let saved = data.as_object().unwrap().iter().any(|(k, v)| {
            k.starts_with("hsr-path-intensity-char-")
                && v.as_str().unwrap_or("").contains("test save on close")
        });
        let mirrored = fs::read_dir(root.join("Astral Ledger Preview/Characters"))
            .unwrap()
            .flatten()
            .any(|f| {
                f.path().extension().is_some_and(|e| e == "json")
                    && fs::read_to_string(f.path())
                        .unwrap_or_default()
                        .contains("test save on close")
            });
        if !saved || !mirrored {
            std::process::exit(3)
        }
        fs::write(
            root.join("verified.txt"),
            "SQLite and JSON both committed before closing",
        )
        .unwrap();
    }
    window.destroy().map_err(|e| e.to_string())
}

#[tauri::command]
async fn folder(
    app: tauri::AppHandle,
    op: String,
    name: String,
    data: String,
    expected: Option<u64>,
) -> Result<Value, String> {
    let config = data_root(&app)?.join("preview-folder.json");
    let choice = if op == "choose" {
        match rfd::AsyncFileDialog::new()
            .set_title("Choose a parent for Astral Ledger Preview / Characters")
            .pick_folder()
            .await
        {
            Some(f) => Some(f.path().to_path_buf()),
            None => return Ok(Value::Null),
        }
    } else {
        None
    };
    #[cfg(not(feature = "smoke"))]
    let root = app.path().document_dir().map_err(|e| e.to_string())?;
    #[cfg(feature = "smoke")]
    let (config, root) = (
        config.with_extension("smoke"),
        std::env::temp_dir().join(format!("astral-native-test-{}", std::process::id())),
    );
    tauri::async_runtime::spawn_blocking(move || -> std::io::Result<Value> {
        static LOCK: Mutex<()> = Mutex::new(());
        let _guard = LOCK.lock().unwrap();
        if let Some(parent) = choice {
            fs::create_dir_all(config.parent().unwrap())?;
            fs::write(&config, serde_json::to_vec(&parent)?)?;
        }
        let base: PathBuf = if config.try_exists()? {
            serde_json::from_slice(&fs::read(config)?)?
        } else {
            root
        };
        let dir = base.join("Astral Ledger Preview").join("Characters");
        if op == "choose" {
            return Ok(json!({"path":dir}));
        }
        storage::run(&dir, &op, &name, &data, expected)
    })
    .await
    .map_err(|e| e.to_string())?
    .map_err(|e| e.to_string())
}
fn main() {
    #[cfg(feature = "smoke")]
    {
        let root = std::env::temp_dir().join(format!("astral-native-test-{}", std::process::id()));
        fs::create_dir(&root).unwrap();
        std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", root.join("profile"));
    }
    #[cfg(windows)]
    {
        #[link(name = "kernel32")]
        extern "system" {
            fn CreateMutexW(attr: usize, owner: i32, name: *const u16) -> usize;
            fn GetLastError() -> u32;
        }
        let id: Vec<u16> = if cfg!(feature = "smoke") {
            "Local\\AstralLedgerChecks6\0"
        } else {
            "Local\\AstralLedgerPreview6\0"
        }
        .encode_utf16()
        .collect();
        // Keep this handle until process exit so two windows cannot race on the same roster.
        unsafe {
            if CreateMutexW(0, 0, id.as_ptr()) == 0 || GetLastError() == 183 {
                return;
            }
        }
    }
    let mut ctx = tauri::generate_context!();
    ctx.config_mut().app.windows[0].visible = !cfg!(feature = "smoke");
    tauri::Builder::default()
        .setup(|_app|{
        #[cfg(feature="smoke")]
        {
        let view=_app.get_webview_window("main").unwrap();
        let root=data_root(_app.handle()).unwrap();
        std::thread::spawn(move || {
            let mut requested=false;
            for _ in 0..120 {
                std::thread::sleep(std::time::Duration::from_millis(250));
                if requested{continue}
                if let Ok(files) = fs::read_dir(root.join("Astral Ledger Preview/Characters")) {
                    for f in files.flatten() {
                        if f.path().extension().is_some_and(|e| e == "json") {
                            if let Ok(v) = serde_json::from_slice::<Value>(
                                &fs::read(f.path()).unwrap_or_default(),
                            ) {
                                if v["state"]["classes"].is_array() && v["characterId"].is_string()
                                {
                                    requested=true;
                                    view.close().unwrap();
                                    break;
                                }
                            }
                        }
                    }
                }
            }
            std::process::exit(2);
        });
        }
        Ok(())
        })
        .on_window_event(|window,event|{
            if let tauri::WindowEvent::CloseRequested{api,..}=event{
                if let Some(view)=window.get_webview_window("main"){
                    #[cfg(feature="smoke")]
                    view.eval("{const notes=document.querySelector('#notes');notes.value='test save on close';notes.dispatchEvent(new Event('input'));}").unwrap();
                    if view.eval("if(window.alDesktop?.close)window.alDesktop.close();else window.__TAURI__.core.invoke('finish_close')").is_ok(){
                        api.prevent_close();
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![folder,ledger,finish_close])
        .run(ctx)
        .expect("Could not open Astral Ledger Preview");
}
