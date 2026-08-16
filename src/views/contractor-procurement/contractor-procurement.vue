<template>
    <div>
        <!-- Loading state -->
        <div v-if="loading" class="min-h-screen flex items-center justify-center bg-[#fafafa] dark:bg-[#060818]">
            <div class="text-center">
                <div class="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p class="text-gray-500 dark:text-gray-400 text-sm">Loading workspace...</p>
            </div>
        </div>

        <!-- Error state (expired / invalid link) -->
        <div v-else-if="error" class="min-h-screen flex items-center justify-center p-6 bg-[#fafafa] dark:bg-[#060818]">
            <div class="max-w-md w-full text-center">
                <img src="/assets/images/auth/JN-logo.png" alt="Jessica Nelson" class="h-10 w-auto mx-auto mb-8" />
                <div class="w-20 h-20 bg-danger/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg class="w-10 h-10 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                    </svg>
                </div>
                <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-3">{{ errorTitle }}</h1>
                <p class="text-gray-500 dark:text-gray-400 mb-6">{{ errorMessage }}</p>
                <div class="inline-flex items-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg px-4 py-2">
                    <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                    </svg>
                    <span class="text-sm text-gray-500 dark:text-gray-400">Contact the person who shared this link to request a new one.</span>
                </div>
            </div>
        </div>

        <!-- Contractor portal — same layout as client portal -->
        <div v-else class="min-h-screen bg-[#fafafa] dark:bg-[#060818]">
            <!-- Header: same structure as client-procurement.vue -->
            <header class="bg-white dark:bg-black border-b border-[#ebedf2] dark:border-[#191e3a]">
                <div class="px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
                    <img src="/assets/images/auth/JN-logo.png" alt="Jessica Nelson" class="h-8 sm:h-10 w-auto" />
                    <span class="inline-flex items-center gap-1.5 bg-warning/10 text-warning text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-full whitespace-nowrap">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                        </svg>
                        View Only
                    </span>
                </div>
            </header>

            <!-- Same padding as client portal -->
            <div class="p-3 sm:p-6">
                <router-view />
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, provide, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';

useMeta({ title: 'Procurement — View Only' });

const route = useRoute();
const token = String(route.params.token || '');

const loading = ref(true);
const error = ref(false);
const errorTitle = ref('This link is no longer valid');
const errorMessage = ref('The share link you followed has either expired or does not exist.');

const contractorData = ref<any>(null);

// Provide contractor context to all child views (workspace, room, line)
provide('contractorData', contractorData);

onMounted(async () => {
    if (!token) {
        error.value = true;
        loading.value = false;
        return;
    }

    try {
        // No Authorization header — this endpoint is public
        const { data } = await api.get(`/api/v1/contractor/procurements/public/${token}`);
        contractorData.value = data;
        loading.value = false;
    } catch (err: any) {
        loading.value = false;
        error.value = true;

        const status = err?.response?.status;
        if (status === 403) {
            errorTitle.value = 'This link has expired';
            errorMessage.value = 'This procurement share link expired after 30 days. Please ask for a new link.';
        } else if (status === 404) {
            errorTitle.value = 'Link not found';
            errorMessage.value = 'This share link does not exist. It may have been created incorrectly.';
        } else {
            errorTitle.value = 'Something went wrong';
            errorMessage.value = 'We could not load the procurement data. Please try again later.';
        }
    }
});
</script>
