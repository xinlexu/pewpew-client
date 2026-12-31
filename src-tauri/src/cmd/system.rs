use std::sync::Arc;

use crate::{
    core::{CoreManager, manager::RunningMode},
    utils::window_frame,
};

/// 获取当前内核运行模式
#[tauri::command]
pub async fn get_running_mode() -> Result<Arc<RunningMode>, String> {
    Ok(CoreManager::global().get_running_mode())
}

/// Matches the window frame to the page after its theme changed.
#[tauri::command]
pub async fn set_window_frame(window: tauri::WebviewWindow, dark: bool) {
    window_frame::apply(&window, dark);
}
