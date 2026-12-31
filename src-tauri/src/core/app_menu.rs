//! The macOS menu bar. Tauri's own default menu is English only.

use super::handle::Handle;
use clash_verge_logging::{Type, logging};
use tauri::menu::{Menu, PredefinedMenuItem as Item, Submenu};

/// Shows the menu bar in the client's language.
pub fn refresh() {
    let app = Handle::app_handle();
    if let Err(e) = build(app).and_then(|menu| app.set_menu(menu)) {
        logging!(warn, Type::Setup, "Failed to set the menu bar: {e}");
    }
}

fn build(app: &tauri::AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let chinese = clash_verge_i18n::is_chinese();
    let text = |zh, en| Some(if chinese { zh } else { en });
    let title = |zh, en| if chinese { zh } else { en };
    let name = &app.package_info().name;
    let with_name = |zh: &str, en: &str| format!("{} {name}", if chinese { zh } else { en });
    let line = || Item::separator(app);

    let client = Submenu::with_items(
        app,
        name,
        true,
        &[
            &Item::hide(app, Some(&with_name("隐藏", "Hide")))?,
            &Item::hide_others(app, text("隐藏其他", "Hide Others"))?,
            &Item::show_all(app, text("全部显示", "Show All"))?,
            &line()?,
            &Item::quit(app, Some(&with_name("退出", "Quit")))?,
        ],
    )?;
    // Without these items ⌘C and ⌘V do nothing in text fields.
    let edit = Submenu::with_items(
        app,
        title("编辑", "Edit"),
        true,
        &[
            &Item::undo(app, text("撤销", "Undo"))?,
            &Item::redo(app, text("重做", "Redo"))?,
            &line()?,
            &Item::cut(app, text("剪切", "Cut"))?,
            &Item::copy(app, text("拷贝", "Copy"))?,
            &Item::paste(app, text("粘贴", "Paste"))?,
            &Item::select_all(app, text("全选", "Select All"))?,
        ],
    )?;
    let window = Submenu::with_items(
        app,
        title("窗口", "Window"),
        true,
        &[
            &Item::minimize(app, text("最小化", "Minimize"))?,
            &Item::fullscreen(app, text("进入全屏幕", "Enter Full Screen"))?,
            &line()?,
            &Item::close_window(app, text("关闭窗口", "Close Window"))?,
        ],
    )?;
    Menu::with_items(app, &[&client, &edit, &window])
}
