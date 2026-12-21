<template>
  <div id="app">
    <Rain />
    <GamePage />
    <Alert />
    <Awesome />
  </div>
</template>

<script>
import Rain from "./components/rain/index.vue";
import Alert from "./components/alert/index.vue";
import Awesome from "./components/awesome/index.vue";
import GamePage from "./page/snake/index.vue";

export default {
  name: "App",
  components: {
    Rain,
    Alert,
    Awesome,
    GamePage,
  },
};
</script>

<style></style>
