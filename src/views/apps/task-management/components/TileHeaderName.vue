<template>
  <div class="w-full text-left font-semibold whitespace-normal break-words" :style="{ fontSize: size + 'px' }">
    {{ title }}
  </div>
</template>

<script lang="ts">
export default {
  props: {
    title: { type: String, required: true },
    size: { type: Number, default: 14 },
  },
};
</script>

<style scoped>
</style>


