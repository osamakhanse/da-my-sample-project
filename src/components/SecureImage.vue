<template>
    <img v-if="objectUrl" :src="objectUrl" v-bind="$attrs" />
    <div v-else-if="loading" class="flex items-center justify-center bg-gray-100" v-bind="$attrs">
        <span class="animate-spin border-2 border-primary border-t-transparent rounded-full w-5 h-5"></span>
    </div>
    <div v-else class="flex items-center justify-center bg-gray-100 text-gray-400" v-bind="$attrs">
        <icon-camera class="w-6 h-6" />
    </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';
import api from '@/services/request-interceptor';
import IconCamera from '@/components/icon/icon-camera.vue';
import { isApiProxiedFileUrl, toApiFileRequestUrl } from '@/utils/file-url';

const props = defineProps<{
    src?: string;
}>();

const objectUrl = ref<string | null>(null);
const loading = ref(false);
let abortController: AbortController | null = null;

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const loadImage = async (url: string | undefined) => {
    if (objectUrl.value && objectUrl.value.startsWith('blob:')) {
        URL.revokeObjectURL(objectUrl.value);
        objectUrl.value = null;
    }
    if (abortController) {
        abortController.abort();
        abortController = null;
    }

    if (!url) return;

    if (url.startsWith('data:')) {
        objectUrl.value = url;
        return;
    }

    // Object paths / legacy GCS signed URLs → stable API proxy.
    const requestUrl = toApiFileRequestUrl(url) || url;
    if ((url.startsWith('http://') || url.startsWith('https://')) && !isApiProxiedFileUrl(requestUrl)) {
        // External non-GCS URL
        objectUrl.value = url;
        return;
    }

    // If no auth token is present (e.g. contractor portal), fall back to direct src.
    // For relative /api/... URLs we must prefix with the backend origin so the browser
    // doesn't resolve against the Vite dev server (different port).
    const token = localStorage.getItem('accessToken');
    if (!token) {
        if (requestUrl.startsWith('/')) {
            objectUrl.value = API_BASE + requestUrl;
        } else {
            objectUrl.value = requestUrl;
        }
        return;
    }

    loading.value = true;
    abortController = new AbortController();

    try {
        const response = await api.get(requestUrl, {
            responseType: 'blob',
            signal: abortController.signal,
        });
        const blob = new Blob([response.data], { type: response.headers['content-type'] || 'image/jpeg' });
        objectUrl.value = URL.createObjectURL(blob);
    } catch (e: any) {
        if (e.name !== 'CanceledError') {
            console.error('Failed to load secure image', e);
        }
    } finally {
        loading.value = false;
        abortController = null;
    }
};

watch(() => props.src, (newSrc) => {
    loadImage(newSrc);
});

onMounted(() => {
    loadImage(props.src);
});

onUnmounted(() => {
    if (abortController) {
        abortController.abort();
    }
    if (objectUrl.value && objectUrl.value.startsWith('blob:')) {
        URL.revokeObjectURL(objectUrl.value);
    }
});
</script>
