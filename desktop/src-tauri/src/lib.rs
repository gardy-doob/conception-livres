//! Moodbook, application de bureau.
//!
//! La fenêtre affiche l'application web (la même que sur téléphone et tablette) : une seule
//! interface à maintenir, toujours à jour. Le code natif vit ici, en Rust, et s'étoffera avec
//! ce que le navigateur ne sait pas faire : dossiers de photos du disque, originaux pour l'export.

use serde::Serialize;

#[derive(Serialize)]
struct DesktopInfo {
    version: &'static str,
    os: &'static str,
    arch: &'static str,
}

/// Dit à la page qu'elle tourne dans l'application de bureau, et dans quelle version.
#[tauri::command]
fn desktop_info() -> DesktopInfo {
    DesktopInfo {
        version: env!("CARGO_PKG_VERSION"),
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![desktop_info])
        .run(tauri::generate_context!())
        .expect("Moodbook n'a pas pu démarrer");
}
