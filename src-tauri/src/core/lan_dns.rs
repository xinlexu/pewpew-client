//! Keeps DNS inside the enhanced mode (TUN) on macOS.
//!
//! macOS sends queries for a DNS server on the local network, such as a home
//! router, straight to it; they never enter the TUN, so apps that do not use
//! the system proxy get whatever answer the local network gives. While the
//! enhanced mode is on, such a server is replaced by a public one, whose
//! queries the TUN does catch. A public server is left alone.
//!
//! What was there before is in a file, so that it also comes back after a
//! crash: from the exit watchdog, or else from the next start.

use std::{
    io::{Error, ErrorKind, Result, Write as _},
    net::IpAddr,
    path::Path,
    process::{Command, Stdio},
};

/// Reachable from mainland China and abroad, should it ever stay behind.
const PUBLIC_DNS: &str = "223.5.5.5";

/// Replaces a local DNS server, unless that is already done.
pub fn take_over(saved: &Path) -> Result<()> {
    let service = active_service()?;
    let own = manual_servers(&service)?;
    if let Some((earlier, _)) = read(saved)? {
        if earlier == service && own == [PUBLIC_DNS] {
            return Ok(());
        }
        give_back(saved)?;
    }
    let current = if own.is_empty() {
        servers_in_use(&output("scutil", &["--dns"])?)
    } else {
        own.clone()
    };
    if !current.iter().any(|server| is_local(server)) {
        return Ok(());
    }
    // First the file: without it nothing knows what to put back.
    std::fs::write(saved, format!("{service}\n{}", own.join("\n")))?;
    set_servers(&service, &[PUBLIC_DNS.to_owned()])
}

/// Puts the earlier servers back, unless someone changed them since.
pub fn give_back(saved: &Path) -> Result<()> {
    let Some((service, servers)) = read(saved)? else {
        return Ok(());
    };
    if manual_servers(&service)? == [PUBLIC_DNS] {
        set_servers(&service, &servers)?;
    }
    std::fs::remove_file(saved)
}

fn read(saved: &Path) -> Result<Option<(String, Vec<String>)>> {
    let text = match std::fs::read_to_string(saved) {
        Ok(text) => text,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(e),
    };
    let mut lines = text.lines().map(str::to_owned);
    Ok(lines.next().map(|service| (service, addresses(lines))))
}

/// The servers set by hand. Empty when the network hands them out.
fn manual_servers(service: &str) -> Result<Vec<String>> {
    let text = output("networksetup", &["-getdnsservers", service])?;
    Ok(addresses(text.lines().map(str::to_owned)))
}

fn set_servers(service: &str, servers: &[String]) -> Result<()> {
    let mut args = vec!["-setdnsservers", service];
    if servers.is_empty() {
        args.push("empty");
    }
    args.extend(servers.iter().map(String::as_str));
    output("networksetup", &args).map(drop)
}

/// The name, such as "Wi-Fi", of the network that carries the traffic.
fn active_service() -> Result<String> {
    let mut scutil = Command::new("scutil")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()?;
    if let Some(mut stdin) = scutil.stdin.take() {
        stdin.write_all(b"show State:/Network/Global/IPv4\n")?;
    }
    let state = String::from_utf8_lossy(&scutil.wait_with_output()?.stdout).into_owned();
    let services = output("networksetup", &["-listnetworkserviceorder"])?;
    value_after(&state, "PrimaryInterface : ")
        .and_then(|device| service_of(&services, device))
        .ok_or_else(|| Error::new(ErrorKind::NotFound, "no active network service"))
}

fn output(program: &str, args: &[&str]) -> Result<String> {
    let done = Command::new(program).args(args).stdin(Stdio::null()).output()?;
    let text = String::from_utf8_lossy(&done.stdout).into_owned();
    if done.status.success() {
        return Ok(text);
    }
    Err(Error::other(format!("{program} {args:?}: {} {text}", done.status)))
}

fn value_after<'a>(text: &'a str, key: &str) -> Option<&'a str> {
    text.lines()
        .find_map(|line| line.trim().strip_prefix(key))
        .map(str::trim)
}

/// Finds "(2) Wi-Fi" above "(Hardware Port: Wi-Fi, Device: en0)".
fn service_of(services: &str, device: &str) -> Option<String> {
    let end = format!("Device: {device})");
    let mut name = None;
    for line in services.lines() {
        if line.ends_with(&end) {
            return name;
        }
        if let Some((number, rest)) = line.strip_prefix('(').and_then(|line| line.split_once(") "))
            && number.bytes().all(|byte| byte.is_ascii_digit())
        {
            name = Some(rest.to_owned());
        }
    }
    None
}

/// The servers of the first resolver in `scutil --dns`, the general one.
fn servers_in_use(resolvers: &str) -> Vec<String> {
    addresses(
        resolvers
            .lines()
            .skip_while(|line| !line.starts_with("resolver #1"))
            .skip(1)
            .take_while(|line| !line.starts_with("resolver #"))
            .filter_map(|line| line.trim().strip_prefix("nameserver["))
            .filter_map(|line| line.split_once(" : "))
            .map(|(_, server)| server.to_owned()),
    )
}

fn addresses(lines: impl Iterator<Item = String>) -> Vec<String> {
    lines
        .map(|line| line.trim().to_owned())
        .filter(|line| address(line).is_some())
        .collect()
}

fn address(server: &str) -> Option<IpAddr> {
    // A link-local address names its interface: fe80::1%en0
    server.split('%').next()?.parse().ok()
}

fn is_local(server: &str) -> bool {
    match address(server) {
        Some(IpAddr::V4(ip)) => ip.is_private() || ip.is_link_local() || ip.is_loopback() || ip.is_unspecified(),
        Some(IpAddr::V6(ip)) => {
            ip.is_loopback() || ip.is_unspecified() || ip.is_unicast_link_local() || ip.is_unique_local()
        }
        None => false,
    }
}

#[cfg(test)]
mod tests {
    use super::{is_local, servers_in_use, service_of};

    #[test]
    fn finds_the_service_of_a_device() {
        let services = "An asterisk (*) denotes that a network service is disabled.\n\
            (1) USB 10/100/1000 LAN\n(Hardware Port: USB 10/100/1000 LAN, Device: en10)\n\n\
            (2) Wi-Fi (家)\n(Hardware Port: Wi-Fi, Device: en1)\n\n\
            (*) Old VPN\n(Hardware Port: L2TP, Device: )\n";
        assert_eq!(service_of(services, "en1").as_deref(), Some("Wi-Fi (家)"));
        assert_eq!(service_of(services, "en10").as_deref(), Some("USB 10/100/1000 LAN"));
        assert_eq!(service_of(services, "utun4"), None);
    }

    #[test]
    fn reads_only_the_general_resolver() {
        let resolvers = "DNS configuration\n\nresolver #1\n  search domain[0] : lan\n  \
            nameserver[0] : fe80::1%en0\n  nameserver[1] : 192.168.1.1\n  flags    : Request A records\n\n\
            resolver #2\n  domain   : corp.example\n  nameserver[0] : 10.0.0.53\n\n\
            DNS configuration (for scoped queries)\n\nresolver #1\n  nameserver[0] : 9.9.9.9\n";
        assert_eq!(servers_in_use(resolvers), ["fe80::1%en0", "192.168.1.1"]);
        assert!(servers_in_use("No DNS configuration available\n").is_empty());
    }

    #[test]
    fn tells_local_servers_from_public_ones() {
        for local in [
            "192.168.1.1",
            "10.0.0.1",
            "172.20.10.1",
            "127.0.0.1",
            "169.254.1.1",
            "fe80::1%en0",
            "fd00::1",
        ] {
            assert!(is_local(local), "{local}");
        }
        for public in ["1.1.1.1", "223.5.5.5", "202.106.0.20", "2606:4700:4700::1111"] {
            assert!(!is_local(public), "{public}");
        }
    }
}
