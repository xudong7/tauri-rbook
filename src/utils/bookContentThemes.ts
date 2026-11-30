import type { Theme } from "./themeManager";
import { THEME_CONFIGS } from "./themeManager";

/**
 * 书籍内容主题样式定义
 */
export interface BookContentThemeStyle {
  body: Record<string, string>;
  p: Record<string, string>;
  h1: Record<string, string>;
  h2: Record<string, string>;
  h3: Record<string, string>;
  h4: Record<string, string>;
  h5: Record<string, string>;
  h6: Record<string, string>;
  "*": Record<string, string>;
}

/**
 * 浅色模式书籍内容样式
 */
const lightThemeStyle: BookContentThemeStyle = {
  body: {
    "background-color": "#fbfcff !important",
    color: "#1f2430 !important",
  },
  p: {
    color: "#1f2430 !important",
  },
  h1: {
    color: "#1f2430 !important",
  },
  h2: {
    color: "#1f2430 !important",
  },
  h3: {
    color: "#1f2430 !important",
  },
  h4: {
    color: "#1f2430 !important",
  },
  h5: {
    color: "#1f2430 !important",
  },
  h6: {
    color: "#1f2430 !important",
  },
  "*": {
    color: "#1f2430 !important",
  },
};

/**
 * 深色模式书籍内容样式
 */
const darkThemeStyle: BookContentThemeStyle = {
  body: {
    "background-color": "#14161b !important",
    color: "#e8eaf0 !important",
  },
  p: {
    color: "#e8eaf0 !important",
  },
  h1: {
    color: "#e8eaf0 !important",
  },
  h2: {
    color: "#e8eaf0 !important",
  },
  h3: {
    color: "#e8eaf0 !important",
  },
  h4: {
    color: "#e8eaf0 !important",
  },
  h5: {
    color: "#e8eaf0 !important",
  },
  h6: {
    color: "#e8eaf0 !important",
  },
  "*": {
    color: "#e8eaf0 !important",
  },
};

/**
 * 护眼模式书籍内容样式
 */
const sepiaThemeStyle: BookContentThemeStyle = {
  body: {
    "background-color": "#f3eee3 !important",
    color: "#3f372a !important",
  },
  p: {
    color: "#3f372a !important",
  },
  h1: {
    color: "#3f372a !important",
  },
  h2: {
    color: "#3f372a !important",
  },
  h3: {
    color: "#3f372a !important",
  },
  h4: {
    color: "#3f372a !important",
  },
  h5: {
    color: "#3f372a !important",
  },
  h6: {
    color: "#3f372a !important",
  },
  "*": {
    color: "#3f372a !important",
  },
};

/**
 * 所有书籍内容主题样式的映射
 */
const bookContentThemes: Record<Theme, BookContentThemeStyle> = {
  light: lightThemeStyle,
  dark: darkThemeStyle,
  sepia: sepiaThemeStyle,
};

/**
 * 获取指定主题的书籍内容样式
 * @param theme 主题名称
 * @returns 主题样式对象
 */
export const getBookContentTheme = (theme: Theme): BookContentThemeStyle => {
  return bookContentThemes[theme] || lightThemeStyle;
};

/**
 * 获取所有可用的主题名称
 * @returns 主题名称数组
 */
export const getAvailableThemes = (): Theme[] => {
  return THEME_CONFIGS.map(config => config.key);
};

/**
 * 应用书籍内容主题到渲染器
 * @param rendition EPUB渲染器实例
 * @param theme 要应用的主题
 */
export const applyBookContentTheme = (rendition: any, theme: Theme): void => {
  if (!rendition) {
    console.warn("Rendition is not available");
    return;
  }

  const contentColors = getBookContentTheme(theme);

  try {
    // 注册内容主题
    rendition.themes.register("content-theme", contentColors);

    // 应用内容主题
    rendition.themes.select("content-theme");

    console.log("应用书籍内容主题:", theme, contentColors);
  } catch (error) {
    console.error("应用书籍内容主题失败:", error);
  }
};

export default {
  getBookContentTheme,
  getAvailableThemes,
  applyBookContentTheme,
};
