<template>
  <div class="config-select" ref="root" :class="{ 'is-open': open }">
    <span class="config-select_title" v-if="title">{{ title }}</span>
    <button
      type="button"
      class="config-select_trigger"
      aria-haspopup="listbox"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-label="title || '选择'"
      @pointerdown.stop="onTriggerPress"
      @click.stop="onTriggerClick"
      @keydown="onTriggerKeydown"
    >
      <span class="config-select_value">{{ value }}</span>
      <span class="config-select_caret" aria-hidden="true"></span>
    </button>
    <ul
      v-if="open"
      class="config-select_menu"
      role="listbox"
      :aria-label="title || '选项'"
    >
      <li
        v-for="(o, i) in options"
        :key="o.label"
        role="option"
        class="config-select_option"
        :class="{ 'is-active': o.label === value, 'is-highlight': i === highlightIndex }"
        :aria-selected="o.label === value ? 'true' : 'false'"
        @pointerdown.stop.prevent="choose(o)"
        @mouseenter="highlightIndex = i"
      >
        <span class="config-select_label">{{ o.label }}</span>
        <span v-if="o.label === value" class="config-select_check" aria-hidden="true"></span>
      </li>
    </ul>
  </div>
</template>

<script>
export default {
  name: "ConfigSelect",
  props: {
    title: { type: String, default: "选项" },
    options: { type: Array, required: true },
    initial: { type: String, default: "" },
  },
  data() {
    return {
      value: "",
      open: false,
      highlightIndex: 0,
      lastPointerAt: 0,
    };
  },
  created() {
    this.syncValue(this.initial);
  },
  mounted() {
    document.addEventListener("pointerdown", this.onDocumentPointerDown, true);
    document.addEventListener("keydown", this.onDocumentKeydown, true);
  },
  beforeDestroy() {
    document.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
    document.removeEventListener("keydown", this.onDocumentKeydown, true);
  },
  watch: {
    initial(v) {
      this.syncValue(v);
    },
  },
  methods: {
    syncValue(label) {
      const hit =
        (label && this.options.find(o => o.label === label)) || this.options[0];
      this.value = hit ? hit.label : "";
    },
    selectedIndex() {
      const idx = this.options.findIndex(o => o.label === this.value);
      return idx >= 0 ? idx : 0;
    },
    openMenu() {
      this.highlightIndex = this.selectedIndex();
      this.open = true;
    },
    close() {
      this.open = false;
    },
    toggle() {
      if (this.open) this.close();
      else this.openMenu();
    },
    onTriggerPress(event) {
      if (event && typeof event.button === "number" && event.button !== 0) return;
      this.lastPointerAt = Date.now();
      this.toggle();
    },
    onTriggerClick() {
      if (Date.now() - this.lastPointerAt < 500) return;
      this.toggle();
    },
    onTriggerKeydown(event) {
      const key = event.key;
      if (key === "Escape") {
        if (this.open) {
          event.preventDefault();
          this.close();
        }
        return;
      }
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        if (!this.open) {
          this.openMenu();
        } else if (this.options.length) {
          const dir = key === "ArrowDown" ? 1 : -1;
          const len = this.options.length;
          this.highlightIndex = (this.highlightIndex + dir + len) % len;
        }
        return;
      }
      if ((key === "Enter" || key === " ") && this.open) {
        event.preventDefault();
        const opt = this.options[this.highlightIndex];
        if (opt) this.choose(opt);
      }
    },
    choose(option) {
      if (!option) return;
      this.value = option.label;
      this.open = false;
      this.$emit("apply", option);
    },
    onDocumentPointerDown(event) {
      if (!this.open) return;
      const root = this.$refs.root;
      if (root && event.target && root.contains(event.target)) return;
      this.close();
    },
    onDocumentKeydown(event) {
      if (event.key === "Escape" && this.open) this.close();
    },
  },
};
</script>

<style scoped>
.config-select {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

.config-select.is-open {
  z-index: 45;
}

.config-select_title {
  margin-right: 6px;
  font-size: 14px;
  color: var(--ui-dim, #94a3b8);
  white-space: nowrap;
}

.config-select_trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-width: 96px;
  height: var(--ctl-h, 38px);
  margin: 0;
  padding: 0 12px;
  box-sizing: border-box;
  border: 1px solid var(--ui-line, rgba(148, 163, 184, 0.25));
  border-radius: 10px;
  background: rgba(148, 163, 184, 0.12);
  color: var(--ui-text, #e2e8f0);
  font-family: inherit;
  font-size: var(--font-ui, 14px);
  line-height: 1;
  cursor: pointer;
  transition: transform 0.06s ease-out, background-color 0.06s ease-out, border-color 0.06s ease-out;
  touch-action: manipulation;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
}

.config-select_trigger:active {
  transform: scale(0.98);
  background-color: rgba(148, 163, 184, 0.2);
}

.config-select_trigger:focus,
.config-select_trigger:focus-visible {
  outline: 2px solid var(--accent, #4ade80);
  outline-offset: 2px;
}

.config-select.is-open .config-select_trigger {
  border-color: rgba(74, 222, 128, 0.55);
}

.config-select_value {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}

.config-select_caret {
  width: 0;
  height: 0;
  flex: 0 0 auto;
  margin-left: 8px;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 5px solid var(--ui-dim, #94a3b8);
  transition: transform 0.12s ease;
}

.config-select.is-open .config-select_caret {
  transform: rotate(180deg);
}

.config-select_menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: auto;
  z-index: 40;
  width: max-content;
  min-width: 100%;
  max-width: calc(100vw - 32px);
  margin: 0;
  padding: 6px;
  box-sizing: border-box;
  list-style: none;
  text-indent: 0;
  border: 1px solid var(--ui-line, rgba(148, 163, 184, 0.25));
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.97);
  box-shadow: 0 16px 32px -12px rgba(0, 0, 0, 0.65);
  max-height: 264px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.config-select_option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 40px;
  padding: 0 10px;
  box-sizing: border-box;
  border-radius: 8px;
  color: var(--ui-text, #e2e8f0);
  font-size: 13px;
  white-space: nowrap;
  text-indent: 0;
  cursor: pointer;
}

.config-select_option::before {
  content: none;
  display: none;
}

.config-select_option + .config-select_option {
  margin-top: 2px;
}

.config-select_option.is-highlight {
  background: rgba(148, 163, 184, 0.16);
}

.config-select_option.is-active {
  color: var(--accent, #4ade80);
  background: rgba(74, 222, 128, 0.14);
}

.config-select_label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.config-select_check {
  flex: 0 0 auto;
  width: 6px;
  height: 10px;
  margin: 0 4px 0 10px;
  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  transform: rotate(45deg);
}

@media (max-width: 1023.98px) {
  .config-select {
    display: flex;
    width: 100%;
    min-width: 0;
  }
  .config-select_title {
    display: none;
  }
  .config-select_trigger {
    width: 100%;
    min-width: 0;
  }
}

@media (max-width: 767.98px) {
  .config-select {
    width: 100%;
  }
  .config-select_trigger {
    padding: 0 10px;
    font-size: 14px;
  }
}
</style>
