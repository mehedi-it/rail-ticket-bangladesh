// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct PrinterStatus {
    pub is_connected: bool,
    pub transport: String,
    pub model: String,
    pub paper_status: String,
    pub preview_only: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct AppInfo {
    pub app_name: String,
    pub version: String,
    pub release_channel: String,
    pub auto_update_enabled: bool,
}

#[tauri::command]
fn get_app_info() -> AppInfo {
    AppInfo {
        app_name: "Rail Ticket Bangladesh (Open-Source Demo)".into(),
        version: "1.0.0".into(),
        release_channel: "demo-manual".into(),
        auto_update_enabled: false,
    }
}

#[tauri::command]
fn check_pos_printer(transport: Option<String>, network_host: Option<String>) -> PrinterStatus {
    let mode = transport.unwrap_or_else(|| "PREVIEW_ONLY".into());
    if mode == "USB" {
        return PrinterStatus {
            is_connected: false,
            transport: "USB (ESC/POS 80mm)".into(),
            model: "Generic ESC/POS Thermal Printer".into(),
            paper_status: "NO_HARDWARE_DETECTED (Use Print Preview)".into(),
            preview_only: true,
        };
    }
    if mode == "NETWORK" {
        let host = network_host.unwrap_or_else(|| "192.168.1.200:9100".into());
        return PrinterStatus {
            is_connected: false,
            transport: format!("TCP/IP {}", host),
            model: "Network ESC/POS Thermal Printer".into(),
            paper_status: "STANDBY_PREVIEW_FALLBACK".into(),
            preview_only: true,
        };
    }
    PrinterStatus {
        is_connected: true,
        transport: "Virtual ESC/POS Preview".into(),
        model: "80mm Thermal Preview Renderer".into(),
        paper_status: "READY".into(),
        preview_only: true,
    }
}

#[tauri::command]
fn print_ticket_receipt(pnr: String, thermal_esc_pos_bytes: String, preview_only: Option<bool>) -> Result<String, String> {
    if preview_only.unwrap_or(true) {
        return Ok(format!(
            "Print Preview rendered for PNR {} ({} ESC/POS bytes, no physical printer required)",
            pnr,
            thermal_esc_pos_bytes.len()
        ));
    }
    println!("[POS-PRINTER] Transmitting ESC/POS job for PNR {}: {} bytes", pnr, thermal_esc_pos_bytes.len());
    Ok(format!("ESC/POS receipt queued for PNR {}", pnr))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            check_pos_printer,
            print_ticket_receipt
        ])
        .run(tauri::generate_context!())
        .expect("error while running Rail Ticket Bangladesh Desktop application");
}
