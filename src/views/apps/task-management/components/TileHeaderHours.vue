<template>
  <div class="w-full text-left text-xs opacity-80">
    {{ hours }}h total
  </div>
</template>

<script lang="ts">
export default {
  props: {
    hours: { type: Number, required: true },
  },
};
</script>

<style scoped>
</style>


