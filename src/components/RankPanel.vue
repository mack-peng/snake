<template>
  <transition name="fade">
    <div v-if="visible" class="rank-overlay" @click.self="close">
      <div class="rank-card" role="dialog" aria-modal="true" aria-label="排行榜">
        <span class="rank-handle" aria-hidden="true"></span>

        <header class="rank-head">
          <div class="rank-head_main">
            <p class="rank-title">排行榜</p>
            <p class="rank-sub">{{ difficultyLabel }} · {{ periodLabel }}</p>
          </div>
          <button
            class="rank-close"
            type="button"
            aria-label="关闭排行榜"
            @pointerdown="close"
            @click="clickClose($event)"
          >
            <svg class="rank-close-icon" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 3 9 9M9 3 3 9" />
            </svg>
          </button>
        </header>

        <div class="rank-tabs">
          <button
            v-for="item in periods"
            :key="item.key"
            type="button"
            class="rank-tab"
            :class="{ 'is-active': period === item.key }"
            @pointerdown="pickPeriod(item.key)"
            @click="clickPeriod($event, item.key)"
          >
            {{ item.label }}
          </button>
        </div>

        <div class="rank-body">
          <p v-if="loading" class="rank-state">榜单身位争夺中…</p>
          <div v-else-if="error" class="rank-state rank-state--error">
            <span>{{ error }}</span>
            <button
              v-if="canRetry"
              class="rank-retry"
              type="button"
              @pointerdown="retry"
              @click="clickRetry($event)"
            >
              重试
            </button>
          </div>
          <p v-else-if="!list.length" class="rank-state">
            这个榜单还没有人上榜，来当第一个。
          </p>
          <ol v-else class="rank-list">
            <li v-for="item in list" :key="item.rank" class="rank-row">
              <span class="rank-index" :class="rankTone(item.rank)">{{ item.rank }}</span>
              <span class="rank-avatar" :class="rankTone(item.rank)">{{ avatarText(item) }}</span>
              <span class="rank-name">{{ item.nickname || "匿名玩家" }}</span>
              <span class="rank-score">{{ item.score }}</span>
            </li>
          </ol>
        </div>

        <p v-if="myRankText" class="rank-foot">{{ myRankText }}</p>
      </div>
    </div>
  </transition>
</template>

<script>
import {
  getRankList,
  getMyRank,
  errorCode
} from "../utils/platform.js";

const CACHE_TTL = 45000;
const RETRY_DELAYS = [500, 1000, 2000, 4000];

export default {
  name: "RankPanel",
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    board: {
      type: Number,
      default: 1
    },
    difficultyLabel: {
      type: String,
      default: ""
    }
  },
  data() {
    return {
      period: "all",
      periods: [
        { key: "day", label: "日榜" },
        { key: "week", label: "周榜" },
        { key: "all", label: "总榜" }
      ],
      loading: false,
      error: "",
      list: [],
      myRank: null,
      cache: {},
      retryCount: 0,
      retryTimer: null,
      requestId: 0
    };
  },
  computed: {
    periodLabel() {
      const current = this.periods.find(item => item.key === this.period);
      return current ? current.label : "";
    },
    myRankText() {
      const mine = this.myRank;
      if (!mine || !mine.status) return "";
      switch (mine.status) {
        case "EXACT":
          return "我的排名 #" + mine.rank + (mine.score === null ? "" : " · " + mine.score + " 分");
        case "OVER_LIMIT":
          return "我的排名 500+";
        case "NO_SCORE":
          return "本期暂无成绩";
        case "NOT_PARTICIPATING":
          return "未参与本期榜单";
        default:
          return "";
      }
    },
    canRetry() {
      return !!this.error && !this.loading;
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.load();
      } else {
        this.clearRetry();
      }
    },
    board() {
      if (this.visible) this.load(true);
    },
    period() {
      if (this.visible) this.load(true);
    }
  },
  beforeDestroy() {
    this.clearRetry();
  },
  methods: {
    close() {
      this.clearRetry();
      this.$emit("close");
    },
    clickClose(event) {
      if (event && event.detail === 0) this.close();
    },
    pickPeriod(key) {
      if (this.period === key) return;
      this.period = key;
    },
    clickPeriod(event, key) {
      if (event && event.detail === 0) this.pickPeriod(key);
    },
    retry() {
      this.load(true);
    },
    clickRetry(event) {
      if (event && event.detail === 0) this.retry();
    },
    rankTone(rank) {
      if (rank === 1) return "is-gold";
      if (rank === 2) return "is-silver";
      if (rank === 3) return "is-bronze";
      return "";
    },
    avatarText(item) {
      if (!item || !item.nickname) return "匿";
      return String(item.nickname).slice(0, 1);
    },
    cacheKey() {
      return this.board + ":" + this.period;
    },
    applyCache() {
      const entry = this.cache[this.cacheKey()];
      if (!entry) return false;
      if (Date.now() - entry.at > CACHE_TTL) return false;
      this.list = entry.list;
      this.myRank = entry.myRank;
      this.error = "";
      this.loading = false;
      return true;
    },
    async load(force, isRetry) {
      if (!this.visible) return;
      if (!force && this.applyCache()) return;
      this.clearRetry();
      this.loading = true;
      this.error = "";
      if (!isRetry) this.retryCount = 0;
      const requestId = ++this.requestId;
      const board = this.board;
      const period = this.period;
      const listResult = await getRankList(board, period);
      if (requestId !== this.requestId) return;
      if (!listResult.ok) {
        this.loading = false;
        this.handleError(listResult, force);
        return;
      }
      const mineResult = await getMyRank(board, period);
      if (requestId !== this.requestId) return;
      if (!mineResult.ok && errorCode(mineResult) === 1005) {
        this.loading = false;
        this.handleError(mineResult, force);
        return;
      }
      const list = ((listResult.data && listResult.data.data) || []).slice(0, 20);
      const mine = mineResult.ok && mineResult.data ? mineResult.data : null;
      this.list = list;
      this.myRank = mine;
      this.loading = false;
      this.error = "";
      this.cache[this.cacheKey()] = {
        at: Date.now(),
        list,
        myRank: mine
      };
    },
    handleError(result, force) {
      const code = errorCode(result);
      if (code === 1005) {
        this.error = "排行榜暂不可用";
        this.$emit("unavailable");
        return;
      }
      if (code === 2002 && this.retryCount < RETRY_DELAYS.length) {
        this.error = "榜单加载中…";
        const delay = RETRY_DELAYS[this.retryCount];
        this.retryCount += 1;
        this.retryTimer = setTimeout(() => this.load(force, true), delay);
        return;
      }
      this.error = code === 2009
        ? "操作太频繁，请稍后再试"
        : "排行榜暂时不可用";
    },
    clearRetry() {
      if (this.retryTimer) {
        clearTimeout(this.retryTimer);
        this.retryTimer = null;
      }
    }
  }
};
</script>

<style lang="scss" scoped>
.rank-overlay {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 50;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(8, 12, 24, 0.72);
}

.rank-card {
  box-sizing: border-box;
  width: 100%;
  max-width: 430px;
  height: calc(100% - var(--container-top-inset, 0px) - 16px);
  max-height: 640px;
  display: flex;
  flex-direction: column;
  padding: 12px 24px calc(24px + var(--container-bottom-inset, 0px));
  border-radius: 24px 24px 0 0;
  background: #0f172a;
  color: var(--ui-text, #e2e8f0);
}

.rank-card > * + * {
  margin-top: 14px;
}

.rank-handle {
  width: 36px;
  height: 4px;
  flex: 0 0 4px;
  align-self: center;
  margin-top: 0;
  border-radius: 2px;
  background: rgba(148, 163, 184, 0.4);
}

.rank-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.rank-head_main {
  flex: 1;
  min-width: 0;
}

.rank-title {
  margin: 0;
  font-size: 20px;
  letter-spacing: 2px;
  color: #f8fafc;
}

.rank-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

.rank-close {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  margin: 0 0 0 12px;
  padding: 0;
  border: 1px solid var(--ui-line, rgba(148, 163, 184, 0.25));
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
  box-sizing: border-box;
  background: transparent;
  color: var(--ui-text, #e2e8f0);
  cursor: pointer;
}

.rank-close-icon {
  display: block;
  width: 12px;
  height: 12px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
}

.rank-tabs {
  display: flex;
  height: 36px;
  flex: 0 0 36px;
  padding: 0;
  border-radius: 10px;
  background: rgba(148, 163, 184, 0.12);
}

.rank-tab {
  flex: 1;
  height: 36px;
  margin: 0;
  padding: 0 8px;
  border: 0;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  background: transparent;
  color: var(--ui-text, #e2e8f0);
  font-family: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}

.rank-tab.is-active {
  background: var(--accent, #4ade80);
  color: #0b1220;
  font-weight: 600;
}

.rank-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.rank-state {
  margin: auto;
  padding: 24px 8px;
  text-align: center;
  font-size: 14px;
  color: #94a3b8;
}

.rank-state--error {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.rank-retry {
  width: 120px;
  height: 40px;
  margin: 16px 0 0;
  padding: 0;
  border: 1px solid var(--ui-line, rgba(148, 163, 184, 0.25));
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  background: transparent;
  color: var(--ui-text, #e2e8f0);
  font-family: inherit;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}

.rank-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.rank-row {
  display: flex;
  align-items: center;
  height: 52px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.18);
  font-size: 14px;
}

.rank-index {
  width: 20px;
  flex: 0 0 20px;
  font-size: 13px;
  color: #94a3b8;
}

.rank-avatar {
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  margin-left: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.14);
  color: var(--ui-text, #e2e8f0);
  font-size: 12px;
  font-weight: 600;
}

.rank-index.is-gold {
  color: #fbbf24;
}

.rank-index.is-silver {
  color: #cbd5e1;
}

.rank-index.is-bronze {
  color: #d97706;
}

.rank-avatar.is-gold {
  border-color: #fbbf24;
  background: rgba(251, 191, 36, 0.16);
  color: #fbbf24;
}

.rank-avatar.is-silver {
  border-color: #cbd5e1;
  background: rgba(203, 213, 225, 0.14);
  color: #cbd5e1;
}

.rank-avatar.is-bronze {
  border-color: #d97706;
  background: rgba(217, 119, 6, 0.16);
  color: #d97706;
}

.rank-name {
  flex: 1;
  min-width: 0;
  margin-left: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-score {
  width: 68px;
  flex: 0 0 68px;
  margin-left: 12px;
  text-align: right;
  font-family: "Neucha", sans-serif;
  font-size: 16px;
  color: #e2e8f0;
}

.rank-foot {
  margin: 14px 0 0;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(74, 222, 128, 0.1);
  color: var(--accent, #4ade80);
  font-size: 13px;
  font-weight: 600;
  flex: 0 0 auto;
  text-align: center;
}

@media (max-width: 767.98px) {
  .rank-card {
    padding-left: 20px;
    padding-right: 20px;
  }

  .rank-title {
    font-size: 18px;
  }
}
</style>
