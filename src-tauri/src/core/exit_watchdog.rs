//! Puts the network back when the client is force-quit or crashes.
//!
//! A killed process cannot turn its own system proxy off, and with the core
//! gone too nothing on the computer reaches the internet. So the client starts
//! a second copy of itself that only reads a pipe. The system closes that pipe
//! when the client ends, however it ends; the copy then stops an orphaned core,
//! turns the proxy off if it is still PewPew's, puts the system DNS back, and
//! exits. It uses no CPU while it waits, and after a normal quit it finds
//! nothing left to do.

use clash_verge_logging::{Type, logging};
use std::{
    io::{BufRead, Write as _},
    os::unix::{fs::MetadataExt as _, process::CommandExt as _},
    path::{Path, PathBuf},
    process::{Child, ChildStdin, Command, Stdio},
    sync::Mutex,
    time::Duration,
};
use tauri_plugin_clash_verge_sysinfo::libc;

const FLAG: &str = "--pewpew-exit-watchdog";
const CORES: [&str; 2] = ["verge-mihomo", "verge-mihomo-alpha"];

const RESTARTS: usize = 5;
const RESTART_DELAY: Duration = Duration::from_millis(300);

struct Link {
    pipe: Option<ChildStdin>,
    held: Held,
}

static LINK: Mutex<Link> = Mutex::new(Link {
    pipe: None,
    held: Held {
        proxy: None,
        core: None,
        dns: None,
    },
});

/// What the client held when it ended.
#[derive(Debug, Default, PartialEq, Eq)]
struct Held {
    proxy: Option<(String, u16)>,
    core: Option<u32>,
    /// Where the DNS servers from before are kept; see `lan_dns`.
    dns: Option<PathBuf>,
}

impl Held {
    fn note(&mut self, line: &str) {
        if let Some(saved) = line.strip_prefix("dns ") {
            self.dns = Some(saved.into());
            return;
        }
        let mut words = line.split(' ');
        match (words.next(), words.next(), words.next()) {
            (Some("proxy"), Some(host), Some(port)) => {
                if let Ok(port) = port.parse() {
                    self.proxy = Some((host.to_owned(), port));
                }
            }
            (Some("core"), Some(pid), None) => self.core = pid.parse().ok(),
            _ => {}
        }
    }

    /// What `note` needs to get here again, for a watchdog that starts late.
    fn lines(&self) -> String {
        let proxy = self.proxy.iter().map(|(host, port)| format!("proxy {host} {port}\n"));
        let core = self.core.iter().map(|pid| format!("core {pid}\n"));
        let dns = self.dns.iter().map(|saved| format!("dns {}\n", saved.display()));
        proxy.chain(core).chain(dns).collect()
    }

    fn read(from: impl BufRead) -> Self {
        let mut held = Self::default();
        for line in from.lines().map_while(Result::ok) {
            held.note(&line);
        }
        held
    }
}

/// Starts the watchdog. Called once, by the instance that keeps running.
pub fn start() -> std::io::Result<()> {
    let watchdog = spawn()?;
    std::thread::Builder::new()
        .name("pewpew-exit-watchdog".into())
        .spawn(move || keep_running(watchdog))?;
    Ok(())
}

/// Activity Monitor ends an app's helper processes seconds before the app
/// itself, so a watchdog that is gone while the client still runs is replaced.
fn keep_running(mut watchdog: Child) {
    for _ in 0..RESTARTS {
        let ended = watchdog.wait();
        logging!(
            warn,
            Type::System,
            "Exit watchdog ended early ({ended:?}), starting another"
        );
        std::thread::sleep(RESTART_DELAY);
        match spawn() {
            Ok(next) => watchdog = next,
            Err(e) => {
                logging!(warn, Type::System, "Failed to restart the exit watchdog: {e}");
                return;
            }
        }
    }
}

fn spawn() -> std::io::Result<Child> {
    let mut child = Command::new(std::env::current_exe()?)
        .arg(FLAG)
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        // Its own group, so that ending the client's group spares it.
        .process_group(0)
        .spawn()?;
    if let Ok(mut link) = LINK.lock() {
        link.pipe = child.stdin.take();
        let known = link.held.lines();
        link.send(&known);
    }
    Ok(child)
}

impl Link {
    fn send(&mut self, lines: &str) {
        if let Some(pipe) = self.pipe.as_mut()
            && pipe.write_all(lines.as_bytes()).is_err()
        {
            self.pipe = None;
        }
    }
}

fn tell(line: &str) {
    if let Ok(mut link) = LINK.lock() {
        link.held.note(line);
        link.send(&format!("{line}\n"));
    }
}

/// The client is about to point the system proxy at this address.
pub fn proxy_set(host: &str, port: u16) {
    tell(&format!("proxy {host} {port}"));
}

/// The client started the core itself (the background service looks after its own).
pub fn core_started(pid: u32) {
    tell(&format!("core {pid}"));
}

/// The system DNS may be replaced from now on, with the earlier one saved here.
pub fn dns_replaced(saved: &Path) {
    tell(&format!("dns {}", saved.display()));
}

/// Runs the watchdog when this process was started as one, and returns whether
/// it was. `release` turns the system proxy off if it still has this address.
pub fn run_if_requested(release: impl FnOnce(&str, u16)) -> bool {
    if std::env::args().nth(1).as_deref() != Some(FLAG) {
        return false;
    }
    let held = Held::read(std::io::stdin().lock());
    // The client is gone.
    if let Some(pid) = held.core {
        stop_orphaned_core(pid);
    }
    if let Some((host, port)) = held.proxy {
        release(&host, port);
    }
    if let Some(saved) = held.dns {
        let _ = super::lan_dns::give_back(&saved);
    }
    true
}

fn stop_orphaned_core(pid: u32) {
    let Ok(pid) = i32::try_from(pid) else { return };
    // The number may belong to another program by now.
    if pid > 0 && executable_of(pid).is_some_and(|exe| is_own_core(&exe)) {
        // SAFETY: sends a signal and touches no memory.
        unsafe { libc::kill(pid, libc::SIGTERM) };
    }
}

fn is_own_core(exe: &Path) -> bool {
    let file = |path: &Path| std::fs::metadata(path).ok().map(|meta| (meta.dev(), meta.ino()));
    let Some(running) = file(exe) else { return false };
    std::env::current_exe().is_ok_and(|own| {
        CORES
            .iter()
            .any(|core| file(&own.with_file_name(core)) == Some(running))
    })
}

fn executable_of(pid: i32) -> Option<PathBuf> {
    use std::os::unix::ffi::OsStringExt as _;

    let mut buffer = vec![0_u8; libc::PROC_PIDPATHINFO_MAXSIZE as usize];
    // SAFETY: the buffer is writable for the length passed with it.
    let length = unsafe { libc::proc_pidpath(pid, buffer.as_mut_ptr().cast(), buffer.len() as u32) };
    buffer.truncate(usize::try_from(length).ok().filter(|length| *length > 0)?);
    Some(std::ffi::OsString::from_vec(buffer).into())
}

#[cfg(test)]
mod tests {
    use super::Held;

    #[test]
    fn the_last_proxy_and_core_count() {
        let held = Held::read(&b"proxy 127.0.0.1 7966\ncore 41\nproxy 127.0.0.1 7969\ncore 57\n"[..]);
        assert_eq!(
            held,
            Held {
                proxy: Some(("127.0.0.1".into(), 7969)),
                core: Some(57),
                dns: None,
            }
        );
    }

    #[test]
    fn a_line_cut_off_by_a_crash_is_ignored() {
        let held = Held::read(&b"proxy 127.0.0.1 7966\nproxy 127.0"[..]);
        assert_eq!(held.proxy, Some(("127.0.0.1".into(), 7966)));
        assert_eq!(Held::read(&b""[..]), Held::default());
    }

    #[test]
    fn a_replacement_learns_what_the_first_one_knew() {
        let held = Held {
            proxy: Some(("127.0.0.1".into(), 7966)),
            core: Some(41),
            dns: Some("/Users/a b/Library/Application Support/x/original-dns.txt".into()),
        };
        assert_eq!(Held::read(held.lines().as_bytes()), held);
        assert_eq!(Held::default().lines(), "");
    }
}
