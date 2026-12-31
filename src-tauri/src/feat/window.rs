use crate::config::Config;
use crate::core::{CoreManager, handle, sysopt};
use crate::module::lightweight;
#[cfg(target_os = "macos")]
use crate::process::AsyncHandler;
use crate::utils;
use crate::utils::window_manager::WindowManager;
use clash_verge_logging::{Type, logging};
use std::sync::atomic::{AtomicBool, Ordering};
use tokio::time::{Duration, timeout};

/// A normal quit takes about 4 seconds at most, even when the core does not
/// answer; past this the process ends anyway.
const QUIT_DEADLINE: Duration = Duration::from_secs(8);

pub async fn open_or_close_dashboard() {
    if lightweight::is_in_lightweight_mode() {
        let _ = lightweight::exit_lightweight_mode().await;
        return;
    }

    let result = WindowManager::toggle_main_window().await;
    logging!(info, Type::Window, "Window toggle result: {result:?}");
}

pub async fn quit() {
    logging!(info, Type::System, "启动退出流程");
    start_quit_watchdog();
    // 设置退出标志
    handle::Handle::global().set_is_exiting();

    utils::server::shutdown_embedded_server();
    Config::apply_all_and_save_file().await;

    logging!(info, Type::System, "开始异步清理资源");
    let cleanup_result = clean_async().await;

    logging!(
        info,
        Type::System,
        "资源清理完成，退出代码: {}",
        if cleanup_result { 0 } else { 1 }
    );

    let app_handle = handle::Handle::app_handle();
    app_handle.exit(if cleanup_result { 0 } else { 1 });
}

/// The rest of a normal quit (TUN off, DNS restored, core stopped), for when
/// macOS ends the app itself. The process is gone as soon as this returns, so
/// it waits; the watchdog still ends the process if something is stuck.
#[cfg(target_os = "macos")]
pub fn finish_system_quit() {
    logging!(info, Type::System, "系统直接结束应用，补做退出清理");
    start_quit_watchdog();
    utils::server::shutdown_embedded_server();
    let cleaned = AsyncHandler::block_on(async {
        Config::apply_all_and_save_file().await;
        clean_async().await
    });
    logging!(info, Type::System, "退出清理完成: {cleaned}");
}

/// Ends the process if quitting stalls, so 退出 always works and never leaves
/// the system proxy pointing at a client that is gone. Runs on its own thread
/// in case the async runtime is what is stuck.
fn start_quit_watchdog() {
    static STARTED: AtomicBool = AtomicBool::new(false);
    if STARTED.swap(true, Ordering::AcqRel) {
        return;
    }
    let spawned = std::thread::Builder::new()
        .name("pewpew-quit-watchdog".into())
        .spawn(|| {
            std::thread::sleep(QUIT_DEADLINE);
            force_quit();
        });
    if let Err(e) = spawned {
        logging!(warn, Type::System, "无法启动退出超时保护: {e}");
    }
}

fn force_quit() -> ! {
    logging!(
        warn,
        Type::System,
        "退出超过 {} 秒仍未完成，强制退出",
        QUIT_DEADLINE.as_secs()
    );
    if let Err(e) = sysopt::Sysopt::global().release_proxy_now() {
        logging!(warn, Type::System, "强制退出前关闭系统代理失败: {e}");
    }
    if let Some(child) = CoreManager::global().take_child_sidecar() {
        let _ = child.kill();
    }
    std::process::exit(1)
}

/// Leaves the network the way a normal quit does (system proxy restored, TUN
/// off, core stopped) without exiting, so the updater can run the installer.
pub async fn prepare_for_update() -> bool {
    logging!(info, Type::System, "准备安装更新，先恢复网络并停止连接核心");
    handle::Handle::global().set_is_exiting();

    utils::server::shutdown_embedded_server();
    Config::apply_all_and_save_file().await;

    let cleanup_result = clean_async().await;
    logging!(info, Type::System, "更新前清理完成: {}", cleanup_result);
    cleanup_result
}

pub async fn clean_async() -> bool {
    logging!(info, Type::System, "开始执行异步清理操作...");

    // 重置系统代理
    let proxy_task = tokio::task::spawn(async {
        let sys_proxy_enabled = Config::verge().await.data_arc().enable_system_proxy.unwrap_or(false);
        if !sys_proxy_enabled {
            logging!(info, Type::Window, "系统代理未启用，跳过重置");
            return true;
        }

        logging!(info, Type::Window, "开始重置系统代理...");
        match timeout(Duration::from_millis(1500), sysopt::Sysopt::global().reset_sysproxy()).await {
            Ok(Ok(_)) => {
                logging!(info, Type::Window, "系统代理已重置");
                true
            }
            Ok(Err(e)) => {
                logging!(warn, Type::Window, "Warning: 重置系统代理失败: {e}");
                false
            }
            Err(_) => {
                logging!(warn, Type::Window, "Warning: 重置系统代理超时，继续退出");
                false
            }
        }
    });

    // 关闭 Tun 模式 + 停止核心服务
    let core_task = tokio::task::spawn(async {
        logging!(info, Type::System, "disable tun");
        let tun_enabled = Config::verge().await.data_arc().enable_tun_mode.unwrap_or(false);
        if tun_enabled {
            let disable_tun = serde_json::json!({ "tun": { "enable": false } });

            logging!(info, Type::System, "send disable tun request to mihomo");
            match timeout(
                Duration::from_millis(1000),
                handle::Handle::mihomo().await.patch_base_config(&disable_tun),
            )
            .await
            {
                Ok(Ok(_)) => {
                    logging!(info, Type::Window, "TUN模式已禁用");
                }
                Ok(Err(e)) => {
                    logging!(warn, Type::Window, "Warning: 禁用TUN模式失败: {e}");
                }
                Err(_) => {
                    logging!(
                        warn,
                        Type::Window,
                        "Warning: 禁用TUN模式超时（可能系统正在关机），继续退出流程"
                    );
                }
            }
        }

        #[cfg(target_os = "windows")]
        let stop_timeout = Duration::from_secs(2);
        #[cfg(not(target_os = "windows"))]
        let stop_timeout = Duration::from_secs(3);

        let _ = timeout(Duration::from_millis(500), async {
            handle::Handle::mihomo().await.clear_all_ws_connections().await
        })
        .await;
        logging!(info, Type::System, "stop core");
        match timeout(stop_timeout, CoreManager::global().stop_core()).await {
            Ok(Ok(())) => {
                logging!(info, Type::Window, "core已停止");
                true
            }
            Ok(Err(err)) => {
                logging!(warn, Type::Window, "连接核心停止失败: {err}");
                false
            }
            Err(_) => {
                logging!(
                    warn,
                    Type::Window,
                    "Warning: 停止core超时（可能系统正在关机），继续退出"
                );
                false
            }
        }
    });

    // DNS恢复（仅macOS）
    let dns_task = tokio::task::spawn(async {
        #[cfg(target_os = "macos")]
        match timeout(Duration::from_millis(1000), crate::utils::resolve::dns::restore()).await {
            Ok(_) => {
                logging!(info, Type::Window, "DNS设置已恢复");
                true
            }
            Err(_) => {
                logging!(warn, Type::Window, "Warning: 恢复DNS设置超时");
                false
            }
        }
        #[cfg(not(target_os = "macos"))]
        true
    });

    // 并行执行清理任务
    let (proxy_result, core_result, dns_result) = tokio::join!(proxy_task, core_task, dns_task);

    let proxy_success = proxy_result.unwrap_or_default();
    let core_success = core_result.unwrap_or_default();
    let dns_success = dns_result.unwrap_or_default();

    let all_success = proxy_success && core_success && dns_success;

    logging!(
        info,
        Type::System,
        "异步关闭操作完成 - 代理: {}, 核心: {}, DNS: {}, 总体: {}",
        proxy_success,
        core_success,
        dns_success,
        all_success
    );

    all_success
}

#[cfg(target_os = "macos")]
pub async fn hide() {
    use crate::module::lightweight::add_light_weight_timer;

    let enable_auto_light_weight_mode = Config::verge()
        .await
        .data_arc()
        .enable_auto_light_weight_mode
        .unwrap_or(false);

    if enable_auto_light_weight_mode {
        add_light_weight_timer().await;
    }

    if let Some(window) = WindowManager::get_main_window()
        && window.is_visible().unwrap_or(false)
    {
        let _ = window.hide();
    }
    handle::Handle::global().set_activation_policy_accessory();
}
