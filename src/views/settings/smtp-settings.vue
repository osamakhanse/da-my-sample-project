<template>
    <div>
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
            <div>
                <h2 class="text-2xl font-bold">Email Settings</h2>
                <p class="text-white-dark mt-1 max-w-2xl">
                    Connect your SMTP account so CRM emails are sent from your own address.
                </p>
            </div>
        </div>

        <div class="panel border border-[#e0e6ed] dark:border-[#1b2e4b] max-w-2xl">
            <h5 class="font-semibold text-lg mb-1">SMTP Credentials</h5>
            <p class="text-sm text-white-dark mb-5">
                Use a provider app password (for Gmail, create one under Google Account &gt; Security &gt; App passwords).
                Submitting again updates your existing credentials.
            </p>

            <div v-if="loadingCredentials" class="text-white-dark py-2">Loading your email settings...</div>

            <form v-else class="space-y-4" @submit.prevent="submitForm">
                <div>
                    <label for="smtp-email" class="block text-sm font-semibold mb-1">Email</label>
                    <input
                        id="smtp-email"
                        v-model.trim="form.email"
                        type="email"
                        class="form-input"
                        placeholder="user@domain.com"
                        autocomplete="email"
                        :disabled="isSubmitting"
                        @input="emailConflictError = ''"
                    />
                    <p v-if="errors.email" class="text-danger text-xs mt-1">{{ errors.email }}</p>
                    <p v-else-if="emailConflictError" class="text-danger text-xs mt-1">{{ emailConflictError }}</p>
                </div>

                <div>
                    <label for="smtp-app-password" class="block text-sm font-semibold mb-1">App Password</label>
                    <input
                        id="smtp-app-password"
                        v-model="form.appPassword"
                        type="password"
                        class="form-input"
                        :placeholder="hasExistingCredentials ? 'Enter app password to update' : 'Enter your app password'"
                        autocomplete="new-password"
                        :disabled="isSubmitting"
                    />
                    <p v-if="errors.appPassword" class="text-danger text-xs mt-1">{{ errors.appPassword }}</p>
                    <p v-else-if="hasExistingCredentials" class="text-xs text-white-dark mt-1">
                        Your saved password is not shown. Enter it again to update your settings.
                    </p>
                </div>

                <div class="pt-2">
                    <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
                        {{ isSubmitting ? 'Saving...' : 'Save SMTP Settings' }}
                    </button>
                </div>
            </form>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import {
    getApiErrorDescription,
    getApiMessageCode,
    isSmtpCredentialsMissingCode,
    isSmtpEmailAlreadyInUseCode,
    parseSmtpCredentialResponse,
    SmtpSettingsService,
} from '@/services/smtp-settings.service';

useMeta({ title: 'Email Settings' });

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3500,
    customClass: { container: 'toast' },
});

const DEFAULT_HOST = 'smtp.gmail.com';
const DEFAULT_PORT = 587;

const form = reactive({
    email: '',
    appPassword: '',
});

const savedHost = ref(DEFAULT_HOST);
const savedPort = ref(DEFAULT_PORT);
const hasExistingCredentials = ref(false);
const loadingCredentials = ref(true);

const errors = reactive({
    email: '',
    appPassword: '',
});

const isSubmitting = ref(false);
const emailConflictError = ref('');

function resetForm() {
    form.email = '';
    form.appPassword = '';
    savedHost.value = DEFAULT_HOST;
    savedPort.value = DEFAULT_PORT;
    hasExistingCredentials.value = false;
}

function clearErrors() {
    errors.email = '';
    errors.appPassword = '';
    emailConflictError.value = '';
}

function isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validateForm(): boolean {
    clearErrors();
    let valid = true;

    if (!form.email) {
        errors.email = 'Email is required.';
        valid = false;
    } else if (!isValidEmail(form.email)) {
        errors.email = 'Enter a valid email address.';
        valid = false;
    }

    if (!form.appPassword.trim()) {
        errors.appPassword = 'App password is required.';
        valid = false;
    }

    return valid;
}

function getSuccessMessage(data: unknown): string {
    if (data && typeof data === 'object') {
        const record = data as { description?: string; message?: string };
        const message = record.description || record.message;
        if (message?.trim()) return message.trim();
    }
    if (typeof data === 'string' && data.trim()) {
        return data.trim();
    }
    return 'SMTP Credentials saved successfully.';
}

async function loadSavedCredentials() {
    loadingCredentials.value = true;
    try {
        const { data } = await SmtpSettingsService.getCredentials();
        const credentials = parseSmtpCredentialResponse(data);
        if (!credentials) {
            resetForm();
            return;
        }

        form.email = credentials.email;
        form.appPassword = '';
        savedHost.value = credentials.host;
        savedPort.value = credentials.port;
        hasExistingCredentials.value = true;
    } catch (error: unknown) {
        const errorCode = getApiMessageCode(error);
        if (isSmtpCredentialsMissingCode(errorCode)) {
            resetForm();
            return;
        }

        console.error('Error loading SMTP settings:', error);
        toast.fire({
            icon: 'error',
            title: getApiErrorDescription(error) || 'Could not load email settings.',
        });
        resetForm();
    } finally {
        loadingCredentials.value = false;
    }
}

async function submitForm() {
    if (!validateForm()) return;

    isSubmitting.value = true;
    try {
        const response = await SmtpSettingsService.saveCredentials({
            email: form.email,
            appPassword: form.appPassword,
            host: savedHost.value || DEFAULT_HOST,
            port: savedPort.value || DEFAULT_PORT,
        });

        form.appPassword = '';
        hasExistingCredentials.value = true;
        toast.fire({ icon: 'success', title: getSuccessMessage(response.data) });
    } catch (error: unknown) {
        const errorCode = getApiMessageCode(error);

        if (isSmtpEmailAlreadyInUseCode(errorCode)) {
            emailConflictError.value = 'This email is already integrated with another account.';
            return;
        }

        toast.fire({
            icon: 'error',
            title: getApiErrorDescription(error) || 'Could not save SMTP settings. Please try again.',
        });
    } finally {
        isSubmitting.value = false;
    }
}

onMounted(() => {
    void loadSavedCredentials();
});
</script>
