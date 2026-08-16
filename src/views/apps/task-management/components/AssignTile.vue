<template>
  <div class="rounded-md border shadow-sm cursor-pointer" :class="containerClass" @click="$emit('open-edit', { taskId, userId, weekIndex, title, hours, rooms })" role="button">
    <div class="px-3 py-2 rounded-t-md" :class="headerClass">
      <TileHeaderName :title="title" :size="headerSize" />
      <TileHeaderHours :hours="hours" />
      <div class="mt-1 flex items-center justify-between">
        <span class="text-[10px] opacity-70 whitespace-nowrap">{{ rooms.length }} rooms</span>
      </div>
    </div>
    <ul v-if="!collapsed" class="px-3 py-2 space-y-1">
      <li v-for="(r, i) in rooms" :key="i" class="flex items-start gap-2">
        <span class="mt-1 h-1.5 w-1.5 rounded-full" :class="dotClass"></span>
        <span class="text-xs leading-5 whitespace-normal break-words">{{ r.roomName || 'Room' }} — {{ r.hours }}h</span>
      </li>
    </ul>
  </div>
  
</template>

<script lang="ts">
import TileHeaderName from './TileHeaderName.vue';
import TileHeaderHours from './TileHeaderHours.vue';

export default {
  components: { TileHeaderName, TileHeaderHours },
  props: {
    title: { type: String, required: true },
    hours: { type: Number, required: true },
    rooms: { type: Array as () => { roomName?: string; hours: number }[], default: () => [] },
    tone: { type: String, default: 'emerald' }, // emerald | blue | amber | pink | indigo | purple | slate
    headerSize: { type: Number, default: 14 },
    collapsed: { type: Boolean, default: false },
    taskId: { type: [Number, null], default: null },
    userId: { type: Number, required: false, default: 0 },
    weekIndex: { type: Number, required: false, default: 0 },
  },
  computed: {
    containerClass(): string {
      return `bg-${this.tone}-50 border-${this.tone}-200`;
    },
    headerClass(): string {
      return `bg-${this.tone}-100 text-${this.tone}-900`;
    },
    dotClass(): string {
      return `bg-${this.tone}-500`;
    },
  },
};
</script>

<style scoped>
</style>


