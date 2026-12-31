use std::path::PathBuf;

use crate::{
    config::Config,
    core::{CoreManager, exit_watchdog, lan_dns, manager::RunningMode},
    process::AsyncHandler,
    utils::dirs,
};
use clash_verge_logging::{Type, logging};

fn saved_dns() -> anyhow::Result<PathBuf> {
    Ok(dirs::app_home_dir()?.join("original-dns.txt"))
}

/// Matches the system DNS to the enhanced mode; see `core::lan_dns`.
pub async fn sync() {
    let enhanced = Config::verge().await.latest_arc().enable_tun_mode.unwrap_or(false);
    apply(enhanced && !matches!(*CoreManager::global().get_running_mode(), RunningMode::NotRunning)).await;
}

pub async fn restore() {
    apply(false).await;
}

async fn apply(take_over: bool) {
    let done = AsyncHandler::spawn_blocking(move || -> anyhow::Result<()> {
        let saved = saved_dns()?;
        if take_over {
            exit_watchdog::dns_replaced(&saved);
            lan_dns::take_over(&saved)?;
        } else {
            lan_dns::give_back(&saved)?;
        }
        Ok(())
    })
    .await;
    match done {
        Ok(Ok(())) => {}
        Ok(Err(e)) => logging!(warn, Type::Network, "Failed to update the system DNS: {e}"),
        Err(e) => logging!(warn, Type::Network, "Failed to update the system DNS: {e}"),
    }
}
