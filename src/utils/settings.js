import { VERSION } from "../constants/capabilities.js";
import { hasVersion, getStorage, setStorage } from "./platform.js";

const KEY_PREFIX = "snake_best_";
const memoryBest = {};

const readScore = raw => {
  if (typeof raw !== "string" || raw === "") return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "number" && isFinite(parsed) && parsed >= 0) return parsed;
  } catch (error) {
    return null;
  }
  return null;
};

export const loadBestScore = async difficulty => {
  if (!difficulty) return 0;
  const cached = memoryBest[difficulty] || 0;
  if (await hasVersion(VERSION.storage)) {
    const result = await getStorage(KEY_PREFIX + difficulty);
    const data = result.ok && result.data && result.data.data;
    const score = readScore(data);
    if (score !== null) {
      memoryBest[difficulty] = Math.max(cached, score);
      return memoryBest[difficulty];
    }
  }
  return cached;
};

export const saveBestScore = async (difficulty, score) => {
  if (!difficulty) return 0;
  let value = Math.max(Number(score) || 0, memoryBest[difficulty] || 0);
  if (await hasVersion(VERSION.storage)) {
    const read = await getStorage(KEY_PREFIX + difficulty);
    const stored = readScore(read.ok && read.data && read.data.data);
    if (stored !== null) value = Math.max(value, stored);
    memoryBest[difficulty] = value;
    const result = await setStorage(KEY_PREFIX + difficulty, JSON.stringify(value));
    if (result.ok) return value;
  }
  memoryBest[difficulty] = value;
  return value;
};
