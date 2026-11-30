import { WebviewWindow } from "@tauri-apps/api/webviewWindow";

export async function createSettingsWindow(_options = {}) {
  try {
    // Reuse the existing settings window instead of failing on a duplicate label.
    const existingWindow = await WebviewWindow.getByLabel("settings");
    if (existingWindow) {
      await existingWindow.show();
      await existingWindow.setFocus();
      return existingWindow;
    }

    const windowOptions = {
      width: 800,
      height: 600,
      resizable: true,
      center: true,
      // All platforms use the custom title bar so drag behavior is consistent.
      decorations: false,
      url: "/settings",
    };

    const settingWindow = new WebviewWindow("settings", windowOptions);

    settingWindow.once("tauri://created", async () => {
      await settingWindow.show();
      await settingWindow.setFocus();
      console.log("Settings window created successfully");
    });
    settingWindow.once("tauri://error", (e) => {
      console.error("Error creating settings window:", e);
    });

    return settingWindow;
  } catch (error) {
    console.error("Failed to create settings window:", error);
    return null;
  }
}
