import store from "../store/index.js";

const COMMIT = (STR, DATA) => {
  if (typeof STR === "string") return store.commit(STR, DATA);
  if (typeof STR === "object" && STR !== null && Object.keys(STR).length > 0) {
    for (const key in STR) {
      store.commit(key, STR[key]);
    }
  }
};
const DISPATCH = (STR, DATA) => store.dispatch(STR, DATA);

export {
  COMMIT,
  DISPATCH,
};
