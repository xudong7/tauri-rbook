<script setup lang="ts">
import { ElMessage, ElMessageBox } from "element-plus";
import {
  Close,
  Edit,
  ArrowRight,
  Star,
  StarFilled,
} from "@element-plus/icons-vue";
import { invoke } from "@tauri-apps/api/core";
import type { BookMark, Mark } from "../types/model";

const props = defineProps<{
  bookmarks: BookMark;
  showBookmarks: boolean;
  currentPage: number;
  rendition: any;
  book: any;
  currentBookPath: string;
}>();

const emit = defineEmits<{
  (e: "toggleBookmarks"): void;
  (e: "bookmarkUpdated"): void;
}>();

/**
 * 切换书签面板显示
 */
// const toggleBookmarks = () => {
//   emit("toggleBookmarks");
// };

/**
 * 检查当前页是否已有书签
 */
const hasBookmarkOnCurrentPage = (): boolean => {
  return props.bookmarks.list.some((mark) => mark.page === props.currentPage);
};

/**
 * 添加或删除书签
 * @param action 0:添加, 1:删除
 * @param bookmarkPage 指定的书签页码，如果不提供则使用当前页
 * @param bookmarkCfi 指定的CFI，如果不提供则使用当前位置的CFI
 * @param content 书签备注内容
 */
const updateBookmark = async (
  action: number = 0,
  bookmarkPage?: number,
  bookmarkCfi?: string,
  content?: string
) => {
  if (!props.rendition || !props.currentBookPath) return;

  try {
    // 获取页码，优先使用参数提供的页码，否则使用当前页
    const page = bookmarkPage !== undefined ? bookmarkPage : props.currentPage;

    // 获取CFI (Content Fragment Identifier)，用于精确定位
    let cfi = bookmarkCfi;
    if (!cfi && action === 0) {
      // 如果没有指定CFI且是添加书签，获取当前位置的CFI
      const location = props.rendition.currentLocation();
      if (location && location.start) {
        cfi = location.start.cfi;
        console.log(`获取当前位置CFI: ${cfi}`);
      }
    }

    // 书签内容，默认为空字符串
    const bookmarkContent = content !== undefined ? content : "";

    // 记录操作的页码信息
    console.log(
      `操作书签: action=${action}, page=${page}, cfi=${cfi}, content=${bookmarkContent}`
    );

    // 调用后端保存书签
    await invoke<string>("save_bookmark_command", {
      bookPath: props.currentBookPath,
      page,
      content: bookmarkContent,
      width: window.innerWidth,
      height: window.innerHeight,
      cfi,
      action,
    });

    // 发布书签更新事件
    emit("bookmarkUpdated");

    // 显示成功消息
    ElMessage({
      type: "success",
      message: action === 1 ? "书签已删除" : "书签已添加",
      duration: 2000,
    });
  } catch (error) {
    console.error("操作书签失败:", error);
    ElMessage({
      type: "error",
      message: "操作书签失败",
      duration: 2000,
    });
  }
};

/**
 * 跳转到书签页
 */
const navigateToBookmark = (mark: Mark) => {
  if (!props.rendition || !props.book) return;

  try {
    console.log("跳转到书签页:", mark);

    // 优先使用CFI进行精确导航
    if (mark.cfi) {
      console.log(`使用CFI精确跳转: ${mark.cfi}`);
      props.rendition
        .display(mark.cfi)
        .then(() => {
          console.log("成功使用CFI跳转到精确位置");
          // 关闭书签面板
          emit("toggleBookmarks");
        })
        .catch((err: Error) => {
          console.error("使用CFI跳转失败，尝试使用页码跳转:", err);
          // 如果CFI导航失败，回退到基于页面索引的导航
          navigateByPageIndex(mark.page);
        });
    } else {
      // 如果没有CFI，使用页码导航
      console.log("无CFI信息，使用页码导航");
      navigateByPageIndex(mark.page);
    }
  } catch (error) {
    console.error("跳转到书签失败:", error);
    ElMessage({
      type: "error",
      message: "跳转到书签失败",
      duration: 2000,
    });
  }
};

/**
 * 使用页码索引进行导航（作为后备方案）
 */
const navigateByPageIndex = (page: number) => {
  if (!props.rendition || !props.book) return;

  // 页面索引处理 (确保页面索引在合理范围内)
  const pageIndex = Math.min(
    Math.max(0, page),
    props.book.spine.items.length - 1
  );
  console.log(
    "调整后的页面索引:",
    pageIndex,
    "总章节数:",
    props.book.spine.items.length
  );

  // 跳转到指定页码对应的章节
  const spineItem = props.book.spine.items[pageIndex];
  if (spineItem) {
    console.log("找到对应章节:", spineItem);
    props.rendition
      .display(spineItem.href)
      .then(() => {
        console.log("成功跳转到书签章节");
        // 关闭书签面板
        emit("toggleBookmarks");
      })
      .catch((err: Error) => {
        console.error("章节跳转错误:", err);
        ElMessage({
          type: "error",
          message: "章节跳转失败",
          duration: 2000,
        });
      });
  } else {
    console.error("未找到对应页码的章节:", pageIndex);
    ElMessage({
      type: "error",
      message: "未找到对应页码的章节",
      duration: 2000,
    });
  }
};

/**
 * 编辑书签备注
 */
const editBookmarkContent = (mark: Mark) => {
  ElMessageBox.prompt("请输入书签备注:", "编辑书签", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    inputValue: mark.content || "",
    type: "warning",
    inputType: "textarea",
    inputPlaceholder: "输入备注内容...",
    showCancelButton: true,
    distinguishCancelAndClose: true,
  })
    .then(({ value }) => {
      // 保存更新后的书签内容
      updateBookmark(0, mark.page, mark.cfi, value);
    })
    .catch(() => {
      // 用户取消编辑
      ElMessage({
        type: "info",
        message: "取消编辑",
        duration: 2000,
      });
    });
};

/**
 * 切换当前页的书签状态
 */
const toggleCurrentPageBookmark = async () => {
  if (hasBookmarkOnCurrentPage()) {
    await updateBookmark(1); // 删除书签
  } else {
    // 添加书签时，弹出输入框询问备注内容
    ElMessageBox.prompt("请输入书签备注:", "添加书签", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      inputType: "textarea",
      inputPlaceholder: "输入备注内容...",
      type: "info",
      showCancelButton: true,
      distinguishCancelAndClose: true,
    })
      .then(({ value }) => {
        // 添加带备注的书签
        updateBookmark(0, undefined, undefined, value);
      })
      .catch(() => {
        // 用户取消添加
        ElMessage({
          type: "info",
          message: "取消添加书签",
          duration: 2000,
        });
      });
  }
};
</script>

<template>
  <!-- 书签面板 -->
  <Transition name="slide-fade">
    <div class="bookmark-panel" v-if="showBookmarks">
      <div class="bookmark-header">
        <div class="bookmark-heading">
          <span class="bookmark-title">书签</span>
          <span v-if="bookmarks.list.length" class="bookmark-count">
            {{ bookmarks.list.length }}
          </span>
        </div>
        <button
          class="panel-close"
          @click="emit('toggleBookmarks')"
          title="关闭书签"
          aria-label="关闭书签"
        >
          <el-icon :size="16"><Close /></el-icon>
        </button>
      </div>
      <div class="bookmark-content">
        <div v-if="bookmarks.list.length === 0" class="no-bookmarks">
          <div class="no-bookmarks-icon">
            <el-icon :size="30"><Star /></el-icon>
          </div>
          <p>还没有书签</p>
          <span>点击下方按钮，把当前页加入书签</span>
        </div>
        <div v-else>
          <div
            v-for="(mark, index) in bookmarks.list"
            :key="index"
            class="bookmark-item"
          >
            <div class="bookmark-info">
              <span class="bookmark-page">章节 {{ mark.page + 1 }}</span>
              <div class="bookmark-content-text">
                {{ mark.content || "暂无备注" }}
              </div>
            </div>
            <div class="bookmark-actions">
              <button
                class="edit-bookmark"
                @click="editBookmarkContent(mark)"
                title="编辑备注"
              >
                <el-icon :size="16"><Edit /></el-icon>
              </button>
              <button
                class="goto-bookmark"
                @click="navigateToBookmark(mark)"
                title="跳转到书签"
              >
                <el-icon :size="16"><ArrowRight /></el-icon>
              </button>
              <button
                class="remove-bookmark"
                @click="updateBookmark(1, mark.page)"
                title="删除书签"
              >
                <el-icon :size="16"><Close /></el-icon>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="bookmark-footer">
        <button
          class="bookmark-action-button"
          @click="toggleCurrentPageBookmark"
        >
          <el-icon v-if="hasBookmarkOnCurrentPage()" :size="16">
            <StarFilled />
          </el-icon>
          <el-icon v-else :size="16">
            <Star />
          </el-icon>
          {{
            hasBookmarkOnCurrentPage() ? "取消当前页书签" : "将当前页加入书签"
          }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* 书签面板样式 */
.bookmark-panel {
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

.bookmark-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 16px 12px;
  border-bottom: 1px solid var(--app-border);
  transition: border-color 0.25s ease;
}

.bookmark-heading {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bookmark-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--app-text-color);
  transition: color 0.25s ease;
}

.bookmark-count {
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

.bookmark-content {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  scrollbar-width: thin;
  scrollbar-color: var(--app-scrollbar-thumb) var(--app-scrollbar-track);
}

.bookmark-content::-webkit-scrollbar {
  width: 6px;
}

.bookmark-content::-webkit-scrollbar-thumb {
  background: var(--app-scrollbar-thumb);
  border: 1px solid transparent;
  background-clip: padding-box;
  border-radius: 999px;
}

.bookmark-content::-webkit-scrollbar-thumb:hover {
  background: var(--app-scrollbar-thumb-hover);
  background-clip: padding-box;
}

.bookmark-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px;
  margin-bottom: 6px;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background-color: var(--app-surface);
  transition: background-color 0.18s ease, border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.bookmark-item:hover {
  border-color: var(--app-accent-border);
  box-shadow: var(--app-shadow-sm);
}

.bookmark-info {
  flex: 1;
  min-width: 0;
  margin-right: 8px;
}

.bookmark-page {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: var(--app-accent-light);
  color: var(--app-accent);
  font-size: 11.5px;
  font-weight: 500;
  margin-bottom: 6px;
  transition: color 0.25s ease, background-color 0.25s ease;
}

.bookmark-content-text {
  font-size: 13px;
  color: var(--app-text-secondary);
  margin-top: 2px;
  word-break: break-word;
  line-height: 1.5;
  max-height: 80px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--app-scrollbar-thumb) var(--app-scrollbar-track);
  transition: color 0.25s ease;
}

.bookmark-content-text::-webkit-scrollbar {
  width: 4px;
}

.bookmark-content-text::-webkit-scrollbar-thumb {
  background: var(--app-scrollbar-thumb);
  border-radius: 999px;
}

.bookmark-actions {
  display: flex;
  gap: 2px;
  align-self: flex-start;
  margin-top: -2px;
}

.goto-bookmark,
.remove-bookmark,
.edit-bookmark {
  width: 26px;
  height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--app-text-secondary);
  padding: 0;
  border-radius: 7px;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.goto-bookmark:hover {
  background-color: var(--app-accent-light);
  color: var(--app-accent);
}

.edit-bookmark:hover {
  background-color: var(--app-accent-light);
  color: var(--app-success);
}

.remove-bookmark:hover {
  background-color: var(--app-accent-light);
  color: var(--app-danger);
}

.no-bookmarks {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: var(--app-text-secondary);
  padding: 40px 20px;
  min-height: 240px;
  transition: color 0.25s ease;
}

.no-bookmarks-icon {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
  border-radius: 20px;
  color: var(--app-accent);
  background-color: var(--app-accent-light);
  border: 1px solid var(--app-accent-border);
}

.no-bookmarks p {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text-color);
}

.no-bookmarks span {
  font-size: 12.5px;
  line-height: 1.6;
}

.bookmark-footer {
  padding: 12px;
  border-top: 1px solid var(--app-border);
  transition: border-color 0.25s ease;
}

.bookmark-action-button {
  width: 100%;
  min-height: 40px;
  padding: 8px 14px;
  background: linear-gradient(135deg, var(--app-accent), var(--app-accent-hover));
  color: var(--app-accent-text);
  border: none;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  box-shadow: 0 6px 16px var(--app-accent-shadow);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.bookmark-action-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 22px var(--app-accent-shadow-hover);
}

.bookmark-action-button:active {
  transform: translateY(0) scale(0.99);
}
</style>
