<script setup lang="ts">
import { Close } from "@element-plus/icons-vue";
import type { TocItem } from "../types/model";

const props = defineProps<{
  tableOfContents: TocItem[];
  showToc: boolean;
  book: any;
  rendition: any;
}>();

const emit = defineEmits<{
  (e: "toggleToc"): void;
}>();

/**
 * 切换目录显示
 */
// const toggleToc = () => {
//   emit("toggleToc");
// };

/**
 * 准备href用于导航
 */
const prepareHref = (href: string): string => {
  let cleanHref = href;

  // 如果href以#开头，需要特殊处理
  if (cleanHref.startsWith("#")) {
    const currentUrl =
      props.rendition.location && props.rendition.location.start
        ? props.rendition.location.start.href
        : "";
    const baseUrl = currentUrl.split("#")[0];
    cleanHref = baseUrl + cleanHref;
  }

  return cleanHref;
};

/**
 * 使用spine项导航
 */
const navigateUsingSpineItem = (spineItem: any) => {
  console.log("Found spine item:", spineItem);
  props.rendition.display(spineItem.href).catch((error: Error) => {
    console.error("Failed to navigate with spine item href:", error);
  });
};

/**
 * 使用href导航，失败时尝试备选策略
 */
const navigateUsingHref = (href: string) => {
  console.log("No spine item found directly. Trying alternative approaches...");

  props.rendition.display(href).catch((error: Error) => {
    console.error("Failed to navigate with provided href:", error);
    tryFallbackNavigationStrategies(href);
  });
};

/**
 * 尝试备选导航策略
 */
const tryFallbackNavigationStrategies = (href: string) => {
  const fileName = href.split("/").pop() || "";
  let matchedItem = findMatchingSpineItem(href, fileName);

  if (matchedItem) {
    console.log(
      "Found matching chapter using fallback strategies:",
      matchedItem.href
    );
    props.rendition.display(matchedItem.href);
  } else {
    // 最后的尝试：使用第一个spine项目
    useFirstChapterAsFallback();
  }
};

/**
 * 查找匹配的spine项
 */
const findMatchingSpineItem = (href: string, fileName: string) => {
  // 策略1: 根据文件名匹配
  let matchedItem = props.book.spine.items.find((item: any) =>
    item.href.includes(fileName)
  );

  // 策略2: 检查href是否包含在spine项的href中
  if (!matchedItem) {
    matchedItem = props.book.spine.items.find((item: any) =>
      href.includes(item.href)
    );
  }

  // 策略3: 检查是否是相对路径问题，尝试添加基本路径
  if (!matchedItem && !href.startsWith("/")) {
    const possibleFullPath = "/" + href;
    matchedItem = props.book.spine.items.find(
      (item: any) =>
        item.href === possibleFullPath || item.href.includes(fileName)
    );
  }

  // 策略4: 如果是一个锚点引用，尝试在当前章节内导航
  if (!matchedItem && href.includes("#")) {
    const currentSpinePosition =
      props.book.rendition.currentLocation().start.index;
    if (
      currentSpinePosition >= 0 &&
      currentSpinePosition < props.book.spine.items.length
    ) {
      matchedItem = props.book.spine.items[currentSpinePosition];
    }
  }

  return matchedItem;
};

/**
 * 使用第一章作为备选导航选项
 */
const useFirstChapterAsFallback = () => {
  console.error(
    "No matching chapter found. Attempting to use the first chapter as fallback."
  );
  if (props.book.spine.items.length > 0) {
    props.rendition.display(props.book.spine.items[0].href);
  }
};

/**
 * 跳转到指定章节
 */
const navigateToChapter = (href: string) => {
  if (!props.rendition) return;

  try {
    const cleanHref = prepareHref(href);
    console.log("Navigating to chapter:", cleanHref);

    // 尝试使用多种策略导航到章节
    const spineItem = props.book.spine.get(cleanHref);

    if (spineItem) {
      // 直接找到了spine项
      navigateUsingSpineItem(spineItem);
    } else {
      // 尝试直接使用提供的href
      navigateUsingHref(cleanHref);
    }

    // 关闭目录面板
    emit("toggleToc");
  } catch (error: unknown) {
    console.error(
      "Error navigating to chapter:",
      error instanceof Error ? error.message : error
    );
  }
};
</script>

<template>
  <!-- 目录面板 -->
  <Transition name="slide-fade">
    <div class="toc-panel" v-if="showToc">
      <div class="toc-header">
        <div class="toc-heading">
          <span class="toc-title">目录</span>
          <span v-if="tableOfContents.length" class="toc-count">
            {{ tableOfContents.length }}
          </span>
        </div>
        <button
          class="panel-close"
          @click="emit('toggleToc')"
          title="关闭目录"
          aria-label="关闭目录"
        >
          <el-icon :size="16"><Close /></el-icon>
        </button>
      </div>
      <div class="toc-content">
        <div
          v-for="(item, index) in tableOfContents"
          :key="index"
          class="toc-item"
          :style="{ paddingLeft: `${item.level ? item.level * 12 : 0}px` }"
        >
          <a
            href="#"
            @click.prevent="navigateToChapter(item.href)"
            class="toc-link"
            :title="item.href"
          >
            {{ item.label }}
          </a>
          <!-- 处理嵌套目录 -->
          <div
            v-if="item.subitems && item.subitems.length > 0"
            class="toc-subitems"
          >
            <div
              v-for="(subitem, subIndex) in item.subitems"
              :key="`${index}-${subIndex}`"
              class="toc-item"
              :style="{
                paddingLeft: `${subitem.level ? subitem.level * 12 : 12}px`,
              }"
            >
              <a
                href="#"
                @click.prevent="navigateToChapter(subitem.href)"
                class="toc-link"
                :title="subitem.href"
              >
                {{ subitem.label }}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* TOC Panel Styles */
.toc-panel {
  position: fixed;
  top: 48px;
  left: 0;
  width: 320px;
  height: calc(100vh - 48px);
  background-color: var(--app-background);
  border-right: 1px solid var(--app-border);
  box-shadow: var(--app-shadow-lg);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

/* Slide-fade transition */
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.2s ease;
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}

.toc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 16px 12px;
  border-bottom: 1px solid var(--app-border);
  transition: border-color 0.25s ease;
}

.toc-heading {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toc-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--app-text-color);
  transition: color 0.25s ease;
}

.toc-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  background-color: var(--app-surface);
  border: 1px solid var(--app-border);
  color: var(--app-text-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.panel-close {
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--app-text-secondary);
  padding: 0;
  border-radius: 8px;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.panel-close:hover {
  background-color: var(--app-accent-light);
  color: var(--app-accent);
}

.toc-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px 10px 18px;
}

.toc-item {
  margin-bottom: 2px;
}

.toc-subitems {
  margin: 2px 0 4px;
}

.toc-link {
  display: block;
  padding: 8px 10px;
  border-radius: 8px;
  color: var(--app-text-secondary);
  text-decoration: none;
  font-size: 13.5px;
  line-height: 1.5;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.toc-link:hover {
  background-color: var(--app-accent-light);
  color: var(--app-accent);
}

.toc-content::-webkit-scrollbar {
  width: 6px;
}

.toc-content::-webkit-scrollbar-thumb {
  background: var(--app-scrollbar-thumb);
  border: 1px solid transparent;
  background-clip: padding-box;
  border-radius: 999px;
}
</style>
