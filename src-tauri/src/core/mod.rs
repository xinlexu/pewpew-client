#[cfg(target_os = "macos")]
pub mod app_menu;
pub mod autostart;
pub mod backup;
#[cfg(target_os = "macos")]
pub mod exit_watchdog;
pub mod handle;
pub mod hotkey;
#[cfg(target_os = "macos")]
pub mod lan_dns;
pub mod logger;
pub mod manager;
mod notification;
pub mod service;
pub mod sysopt;
pub mod timer;
pub mod tray;
#[allow(dead_code)]
pub mod updater;
pub mod validate;
pub mod win_uwp;

pub use self::{manager::CoreManager, timer::Timer};
