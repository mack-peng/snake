import { CAP_AI } from "../constants/capabilities.js";

const AI_ENABLED = typeof __CAP_AI__ !== "undefined" ? __CAP_AI__ : CAP_AI;

const readBuildVersion = launchOptions => {
  const miniToolEnv = launchOptions && launchOptions.miniToolEnv;
  const value = miniToolEnv && miniToolEnv.buildVersion;
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (!/^[1-9]\d{6,}$/.test(String(value))) return null;
  const version = Number(value);
  return Number.isSafeInteger(version) ? version : null;
};

const readSyncBuildVersion = () => {
  const xhs = window.xhs;
  return readBuildVersion(xhs && xhs.launchOptions);
};

export const getMiniTool = () => (window.xhs && window.xhs.miniTool) || null;

let buildVersionPromise = null;

const loadBuildVersion = async () => {
  const syncVersion = readSyncBuildVersion();
  if (syncVersion !== null) return syncVersion;
  const miniTool = getMiniTool();
  if (!miniTool || typeof miniTool.getLaunchOptions !== "function") return null;
  try {
    return readBuildVersion(await miniTool.getLaunchOptions());
  } catch (error) {
    return null;
  }
};

export const getBuildVersion = () => {
  if (!buildVersionPromise) {
    buildVersionPromise = loadBuildVersion();
  }
  return buildVersionPromise;
};

export const getClientVersion = buildVersion =>
  Number.isSafeInteger(buildVersion) && buildVersion > 0
    ? Math.floor(buildVersion / 1000)
    : null;

export const isClientAtLeast = (buildVersion, minimumVersion) => {
  const clientVersion = getClientVersion(buildVersion);
  return clientVersion !== null && clientVersion >= minimumVersion;
};

export const hasVersion = async minimumVersion => {
  if (!minimumVersion) return true;
  return isClientAtLeast(await getBuildVersion(), minimumVersion);
};

export const hasApi = name => {
  const miniTool = getMiniTool();
  return !!(miniTool && typeof miniTool[name] === "function");
};

export const call = async (name, options) => {
  const miniTool = getMiniTool();
  if (!miniTool || typeof miniTool[name] !== "function") {
    return { ok: false, reason: "unsupported" };
  }
  try {
    const data = options === undefined
      ? await miniTool[name]()
      : await miniTool[name](options);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, reason: "error", error };
  }
};

export const errorCode = result => {
  const error = result && result.error;
  if (!error) return null;
  return error.errCode || error.code || null;
};

export const hasErrorCode = (result, codes) => {
  const code = errorCode(result);
  return code !== null && codes.indexOf(code) !== -1;
};

export const vibrateShort = type => call("vibrateShort", { type: type || "light" });
export const vibrateLong = () => call("vibrateLong");
export const share = options => call("share", options);
export const postNote = options => call("postNote", options);
export const saveImageToPhotosAlbum = filePath =>
  call("saveImageToPhotosAlbum", { filePath });
export const saveMediaToPhotosAlbum = items =>
  call("saveMediaToPhotosAlbum", { items });
export const writeTempFile = data => call("writeTempFile", { data });
export const openComment = (payload, saveToAlbum) =>
  call("interactionOpenApi", { payload, saveToAlbum });
export const setKeepScreenOn = keepScreenOn =>
  call("setKeepScreenOn", { keepScreenOn: !!keepScreenOn });
export const getStorage = key => call("getStorage", { key });
export const setStorage = (key, data) => call("setStorage", { key, data });
export const submitScore = (score, board) =>
  call("submitScore", { board, score });
export const getRankList = (board, period) =>
  call("getRankList", { board, period });
export const getMyRank = (board, period) =>
  call("getMyRank", { board, period });

export const hasAi = () => {
  if (!AI_ENABLED) return false;
  const xhs = window.xhs;
  return !!(xhs && xhs.AI && typeof xhs.AI.createModel === "function");
};
