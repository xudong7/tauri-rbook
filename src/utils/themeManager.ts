import type { ThemeColors } from "../types/model";

export type Theme = "light" | "dark" | "sepia";

// 主题配置接口
export interface ThemeConfig {
  key: Theme;
  label: string;
  icon: "Sunny" | "Moon" | "Coffee";
  tooltip: string;
  colors: ThemeColors;
}

// 所有可用主题的配置
export const THEME_CONFIGS: ThemeConfig[] = [
  {
    key: "light",
    label: "浅色模式",
    icon: "Sunny",
    tooltip: "当前：浅色模式",
    colors: {
      background: "#f7f8fb",
      surface: "#ffffff",
      text: "#1f2430",
      textSecondary: "#667085",
      border: "#e6e8ef",
      accent: "#4f7cff",
    },
  },
  {
    key: "dark",
    label: "深色模式",
    icon: "Moon",
    tooltip: "当前：深色模式",
    colors: {
      background: "#14161b",
      surface: "#1d2027",
      text: "#e8eaf0",
      textSecondary: "#9aa1b2",
      border: "#2e323c",
      accent: "#6690ff",
    },
  },
  {
    key: "sepia",
    label: "护眼模式",
    icon: "Coffee",
    tooltip: "当前：护眼模式",
    colors: {
      background: "#f3eee3",
      surface: "#fbf7ee",
      text: "#3f372a",
      textSecondary: "#7a6d58",
      border: "#e0d6c3",
      accent: "#9a7b4f",
    },
  },
];

// 保持向后兼容的主题颜色映射
export const themeColors: Record<Theme, ThemeColors> = THEME_CONFIGS.reduce(
  (acc, config) => {
    acc[config.key] = config.colors;
    return acc;
  },
  {} as Record<Theme, ThemeColors>
);

export class ThemeManager {
  private currentTheme: Theme = "light";

  constructor() {
    this.loadThemeFromStorage();
    this.setupStorageListener();
  }
  private setupStorageListener() {
    // 监听localStorage变化，实现跨窗口主题同步
    window.addEventListener("storage", (e) => {
      if (e.key === "app-theme" && e.newValue) {
        if (this.isValidTheme(e.newValue)) {
          this.currentTheme = e.newValue as Theme;
          this.applyTheme(this.currentTheme);
          console.log("主题已从其他窗口同步:", this.currentTheme);
        }
      }
    });

    // 监听自定义主题变化事件，实现同窗口内主题同步
    window.addEventListener("themeChanged", (e: any) => {
      const { theme } = e.detail;
      if (theme !== this.currentTheme && this.isValidTheme(theme)) {
        this.currentTheme = theme;
        this.applyTheme(this.currentTheme);
        console.log("主题已从同窗口同步:", this.currentTheme);
      }
    });
  }

  private loadThemeFromStorage() {
    try {
      const saved = localStorage.getItem("app-theme");
      if (saved && this.isValidTheme(saved)) {
        this.currentTheme = saved as Theme;
      }
    } catch (error) {
      console.warn("Failed to load theme from storage:", error);
    }
  }
  private isValidTheme(theme: string): theme is Theme {
    return THEME_CONFIGS.some((config) => config.key === theme);
  }

  /**
   * 获取所有可用的主题配置
   */
  public getAvailableThemes(): ThemeConfig[] {
    return THEME_CONFIGS;
  }

  /**
   * 获取所有主题的键值数组
   */
  public getThemeKeys(): Theme[] {
    return THEME_CONFIGS.map((config) => config.key);
  }

  /**
   * 根据主题键获取主题配置
   */
  public getThemeConfig(theme?: Theme): ThemeConfig {
    const targetTheme = theme || this.currentTheme;
    return (
      THEME_CONFIGS.find((config) => config.key === targetTheme) ||
      THEME_CONFIGS[0]
    );
  }

  /**
   * 获取下一个主题
   */
  public getNextTheme(): Theme {
    const themes = this.getThemeKeys();
    const currentIndex = themes.indexOf(this.currentTheme);
    const nextIndex = (currentIndex + 1) % themes.length;
    return themes[nextIndex];
  }

  /**
   * 切换到下一个主题
   */
  public toggleToNextTheme(): Theme {
    const nextTheme = this.getNextTheme();
    this.setTheme(nextTheme);
    return nextTheme;
  }

  /**
   * 获取主题选项列表（用于下拉选择器）
   */
  public getThemeOptions(): Array<{ label: string; value: Theme }> {
    return THEME_CONFIGS.map((config) => ({
      label: config.label,
      value: config.key,
    }));
  }
  public setTheme(theme: Theme) {
    this.currentTheme = theme;
    this.applyTheme(theme);
    this.saveThemeToStorage(theme);

    // 触发自定义事件，用于同窗口内的主题同步
    window.dispatchEvent(
      new CustomEvent("themeChanged", {
        detail: { theme },
      })
    );
  }

  public getCurrentTheme(): Theme {
    return this.currentTheme;
  }

  public getThemeColors(theme?: Theme): ThemeColors {
    return themeColors[theme || this.currentTheme];
  }

  private applyTheme(theme: Theme) {
    const colors = themeColors[theme];
    const root = document.documentElement;

    // 应用 CSS 变量
    root.style.setProperty("--app-background", colors.background);
    root.style.setProperty("--app-surface", colors.surface);
    root.style.setProperty("--app-text-color", colors.text);
    root.style.setProperty("--app-text-secondary", colors.textSecondary);
    root.style.setProperty("--app-border", colors.border);
    root.style.setProperty("--app-accent", colors.accent);

    // 更新 body 类名
    document.body.className = document.body.className.replace(/theme-\w+/g, "");
    document.body.classList.add(`theme-${theme}`);

    // 主题相关的组件样式统一由 global.css 的 CSS 变量控制。
  }

  private saveThemeToStorage(theme: Theme) {
    try {
      localStorage.setItem("app-theme", theme);
    } catch (error) {
      console.warn("Failed to save theme to storage:", error);
    }
  }

  public initializeTheme() {
    this.applyTheme(this.currentTheme);
  }
}

// 导出单例实例
export const themeManager = new ThemeManager();
