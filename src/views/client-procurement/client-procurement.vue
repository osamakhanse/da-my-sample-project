<template>
    <div>
        <client-procurement-auth
            v-if="!hasToken"
            :uuid="uuid"
            @authenticated="onAuthenticated"
        />

        <div v-else class="min-h-screen bg-[#fafafa] dark:bg-[#060818]">
            <!-- Client portal header (no CRM sidebar / top nav) -->
            <header class="bg-white dark:bg-black border-b border-[#ebedf2] dark:border-[#191e3a]">
                <div class="px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
                    <img src="/assets/images/auth/JN-logo.png" alt="Jessica Nelson" class="h-8 sm:h-10 w-auto" />
                    <button
                        type="button"
                        class="btn btn-outline-secondary btn-sm"
                        @click="logout"
                    >
                        Log Out
                    </button>
                </div>
            </header>

            <div class="p-3 sm:p-6">
                <router-view />
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useMeta } from '@/composables/use-meta';
import { beginAuthSessionLogout, clearAuthSession } from '@/services/request-interceptor';
import { AuthService } from '@/services/auth-service';
import {
    saveClientPortalRedirect,
    consumeClientPortalRedirect,
    saveClientPortalHome,
    clearClientPortalHome,
} from '@/utils/client-portal-redirect';
import ClientProcurementAuth from './client-procurement-auth.vue';

useMeta({ title: 'Client Procurement' });

const route = useRoute();
const uuid = String(route.params.uuid || '');

const hasToken = ref(!!localStorage.getItem('accessToken'));

onMounted(() => {
    // Always pin this sheet as the client's home (sidebar-free portal)
    if (uuid) {
        saveClientPortalHome(uuid);
    }
    // Capture deep-link query (roomId / itemId) before auth so it survives login
    if (!hasToken.value) {
        saveClientPortalRedirect(route.fullPath);
    }
});

const onAuthenticated = () => {
    if (uuid) {
        saveClientPortalHome(uuid);
    }
    const redirect = consumeClientPortalRedirect();
    // Prefer stored deep link; otherwise keep current URL (including ?roomId=&itemId=)
    window.location.assign(redirect || route.fullPath);
};

const logout = async () => {
    // Stop any in-flight refresh from writing the old session back
    beginAuthSessionLogout();
    try {
        await AuthService.logout();
    } catch {
        // Still clear local session even if the logout API fails
    } finally {
        clearAuthSession();
        clearClientPortalHome();
        // Hard navigation so no in-memory auth/refresh state survives; keep query for re-auth deep link
        saveClientPortalRedirect(window.location.pathname + window.location.search);
        window.location.assign(window.location.pathname + window.location.search);
    }
};
</script>
