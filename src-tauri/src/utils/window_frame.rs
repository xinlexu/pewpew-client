//! Blends the title bar and the border that Windows draws into the page below
//! them. Without this they take the accent color chosen in Windows, or plain
//! white. The frame stays native, so dragging, snapping and the window buttons
//! work as in any other app.

use tauri::WebviewWindow;

/// Windows 11 takes the colors; Windows 10 ignores them and keeps its dark or
/// light title bar. The icon and title go on both, the page shows them itself.
#[cfg(target_os = "windows")]
pub fn apply(window: &WebviewWindow, dark: bool) {
    use clash_verge_logging::{Type, logging};
    use std::ffi::c_void;
    use windows::Win32::Foundation::{COLORREF, HWND};
    use windows::Win32::Graphics::Dwm::{
        DWMWA_BORDER_COLOR, DWMWA_CAPTION_COLOR, DWMWA_TEXT_COLOR, DWMWINDOWATTRIBUTE, DwmSetWindowAttribute,
    };
    use windows::Win32::UI::Controls::{
        SetWindowThemeAttribute, WTA_NONCLIENT, WTA_OPTIONS, WTNCA_NODRAWCAPTION, WTNCA_NODRAWICON,
    };

    // 0x00BBGGRR. The caption is the page background (see _theme.tsx).
    let (caption, text, border) = if dark {
        (0x000E_1013, 0x00E4_EEF7, 0x0029_3036)
    } else {
        (0x00E4_F3FD, 0x0017_253A, 0x00A3_C2DD)
    };

    let handle = match window.hwnd() {
        Ok(handle) => HWND(handle.0),
        Err(error) => {
            logging!(warn, Type::Window, "Window frame colors not applied: {error}");
            return;
        }
    };
    let set = |attribute: DWMWINDOWATTRIBUTE, color: u32| {
        let color = COLORREF(color);
        // SAFETY: the handle belongs to our live window, and the pointer and size
        // describe a COLORREF that outlives the call.
        let _ = unsafe {
            DwmSetWindowAttribute(
                handle,
                attribute,
                std::ptr::from_ref(&color).cast::<c_void>(),
                size_of::<COLORREF>() as u32,
            )
        };
    };
    set(DWMWA_CAPTION_COLOR, caption);
    set(DWMWA_TEXT_COLOR, text);
    set(DWMWA_BORDER_COLOR, border);

    let hidden = WTNCA_NODRAWCAPTION | WTNCA_NODRAWICON;
    let options = WTA_OPTIONS {
        dwFlags: hidden,
        dwMask: hidden,
    };
    // SAFETY: as above, with a WTA_OPTIONS as WTA_NONCLIENT requires.
    let _ = unsafe {
        SetWindowThemeAttribute(
            handle,
            WTA_NONCLIENT,
            std::ptr::from_ref(&options).cast::<c_void>(),
            size_of::<WTA_OPTIONS>() as u32,
        )
    };
}

#[cfg(not(target_os = "windows"))]
pub const fn apply(_window: &WebviewWindow, _dark: bool) {}
