<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { Window } from "@tauri-apps/api/window";
import { isMacOS, platform } from "../utils/platform";

const props = defineProps<{
  appWindow?: Window;
}>();

const isMaximized = ref(false);
let unlistenResize: (() => void) | undefined;

const minimizeWindow = async () => {
  await props.appWindow?.minimize();
};

const maximizeWindow = async () => {
  if (!props.appWindow) return;

  if (isMaximized.value) {
    await props.appWindow.unmaximize();
  } else {
    await props.appWindow.maximize();
  }

  isMaximized.value = await props.appWindow.isMaximized();
};

const closeWindow = async () => {
  await props.appWindow?.close();
};

onMounted(async () => {
  const appWindow = props.appWindow;
  if (!appWindow) return;

  isMaximized.value = await appWindow.isMaximized();
  unlistenResize = await appWindow.onResized(async () => {
    isMaximized.value = await appWindow.isMaximized();
  });
});

onUnmounted(() => {
  unlistenResize?.();
});
</script>

<template>
  <!-- macOS: custom traffic lights at the top-left, matching the system look. -->
  <div v-if="isMacOS" class="window-controls window-controls--macos">
    <button
      class="mac-traffic-light mac-traffic-light--close"
      @click="closeWindow"
      title="关闭"
      aria-label="关闭"
    >
      <svg
        class="mac-traffic-icon"
        viewBox="0 0 6 6"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M1 1l4 4M5 1l-4 4" />
      </svg>
    </button>

    <button
      class="mac-traffic-light mac-traffic-light--minimize"
      @click="minimizeWindow"
      title="最小化"
      aria-label="最小化"
    >
      <svg
        class="mac-traffic-icon"
        viewBox="0 0 6 6"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M1 3h4" />
      </svg>
    </button>

    <button
      class="mac-traffic-light mac-traffic-light--maximize"
      @click="maximizeWindow"
      :title="isMaximized ? '还原' : '缩放'"
      :aria-label="isMaximized ? '还原' : '缩放'"
    >
      <svg
        class="mac-traffic-icon"
        viewBox="0 0 6 6"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 1v4M1 3h4" />
      </svg>
    </button>
  </div>

  <!-- Windows/Linux: keep the controls on the right side. -->
  <div
    v-else
    class="window-controls"
    :class="`window-controls--${platform}`"
  >
    <button
      class="window-control-button"
      @click="minimizeWindow"
      title="最小化"
      aria-label="最小化"
    >
      <svg
        class="window-control-icon"
        viewBox="0 0 10 10"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M0 5h10" />
      </svg>
    </button>

    <button
      class="window-control-button"
      @click="maximizeWindow"
      :title="isMaximized ? '还原' : '最大化'"
      :aria-label="isMaximized ? '还原' : '最大化'"
    >
      <svg
        v-if="!isMaximized"
        class="window-control-icon"
        viewBox="0 0 10 10"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="0.5" y="0.5" width="9" height="9" rx="0.5" />
      </svg>
      <svg
        v-else
        class="window-control-icon"
        viewBox="0 0 10 10"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="0.5" y="2.5" width="7" height="7" rx="0.5" />
        <path d="M2.5 2.5V0.5h7v7h-2" />
      </svg>
    </button>

    <button
      class="window-control-button close-button"
      @click="closeWindow"
      title="关闭"
      aria-label="关闭"
    >
      <svg
        class="window-control-icon"
        viewBox="0 0 10 10"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M0.5 0.5l9 9M9.5 0.5l-9 9" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.window-controls {
  display: flex;
  align-items: center;
  gap: 0;
  height: 100%;
  -webkit-app-region: no-drag;
}

/* macOS traffic lights: absolute left, vertically centered in the 48px bar. */
.window-controls--macos {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  width: auto;
  height: auto;
  gap: 8px;
  z-index: 1;
}

.mac-traffic-light {
  width: 12px;
  height: 12px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: default;
  transition: filter 0.12s ease;
}

.mac-traffic-light:active {
  filter: brightness(0.85);
}

.mac-traffic-light:focus-visible {
  outline: 2px solid var(--app-accent);
  outline-offset: 2px;
}

.mac-traffic-light--close {
  background-color: #ff5f57;
}

.mac-traffic-light--minimize {
  background-color: #febc2e;
}

.mac-traffic-light--maximize {
  background-color: #28c840;
}

.mac-traffic-icon {
  width: 6px;
  height: 6px;
  fill: none;
  stroke: rgba(0, 0, 0, 0.55);
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s ease;
}

.window-controls--macos:hover .mac-traffic-icon {
  opacity: 1;
}

.window-control-button {
  width: 46px;
  height: 32px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--app-text-secondary);
  cursor: default;
  transition: background-color 0.12s ease, color 0.12s ease;
}

.window-control-button:hover {
  background-color: var(--app-surface);
  color: var(--app-text-color);
}

.window-control-button:active {
  background-color: var(--app-border);
}

.window-control-button:focus-visible {
  outline: 1px solid var(--app-accent);
  outline-offset: -1px;
}

.window-control-button.close-button:hover {
  background-color: #e81123;
  color: #ffffff;
}

.window-control-button.close-button:active {
  background-color: #c50f1f;
  color: #ffffff;
}

.window-control-icon {
  width: 10px;
  height: 10px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}

/* Linux window managers usually use slightly rounded controls. */
.window-controls--linux .window-control-button {
  border-radius: 4px;
  margin: 0 2px;
}
</style>
