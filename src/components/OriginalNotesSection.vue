<template>
  <div class="notes-container">
    <div v-if="notes.length === 0" class="text-xs text-gray-400 text-center py-2">
      No notes
    </div>
    <div v-else class="space-y-1">
      <div 
        v-for="(note, index) in visibleNotes" 
        :key="index"
        @click="highlightNote(index)"
        :class="[
          'text-xs p-1 rounded cursor-pointer transition-colors',
          highlightedNoteIndex === index ? 'bg-yellow-200 text-yellow-800' : 'bg-gray-100 hover:bg-gray-200'
        ]"
      >
        {{ note }}
      </div>
      <button 
        v-if="notes.length > 3"
        @click="toggleExpanded"
        class="text-xs text-blue-600 hover:text-blue-800 underline"
      >
        {{ isExpanded ? 'Show Less' : '+' + (notes.length - 3) + ' More' }}
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue';

interface Props {
  notes: string[];
}

const props = defineProps<Props>();

const isExpanded = ref(false);
const highlightedNoteIndex = ref(-1);
const highlightedCellId = ref('');

const toggleExpanded = () => {
  isExpanded.value = !isExpanded.value;
};

const highlightNote = (index: number) => {
  highlightedNoteIndex.value = index;
  // Find the associated cell and highlight it
  const cellId = `cell-${index}`;
  highlightedCellId.value = cellId;
  
  // Remove highlight after 2 seconds
  setTimeout(() => {
    highlightedNoteIndex.value = -1;
    highlightedCellId.value = '';
  }, 2000);
};

const visibleNotes = computed(() => {
  if (isExpanded.value || props.notes.length <= 3) {
    return props.notes;
  }
  return props.notes.slice(0, 3);
});
</script>

<style scoped>
.notes-container {
  max-height: 200px;
  overflow-y: auto;
}
</style>
