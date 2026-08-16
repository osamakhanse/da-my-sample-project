<template>
    <div>
        <div class="absolute inset-0">
            <img src="/assets/images/auth/bg-gradient.jpg" alt="image" class="h-full w-full object-cover" />
        </div>

        <div
            class="relative flex min-h-screen items-center justify-center bg-[url(/assets/images/auth/map.png)] bg-cover bg-center bg-no-repeat px-6 py-10 dark:bg-[#060818] sm:px-16"
        >
            <img src="/assets/images/auth/coming-soon-object1.png" alt="image" class="absolute left-0 top-1/2 h-full max-h-[893px] -translate-y-1/2" />
            <img src="/assets/images/auth/coming-soon-object2.png" alt="image" class="absolute left-24 top-0 h-40 md:left-[30%]" />
            <img src="/assets/images/auth/coming-soon-object3.png" alt="image" class="absolute right-0 top-0 h-[300px]" />
            <img src="/assets/images/auth/polygon-object.svg" alt="image" class="absolute bottom-0 end-[28%]" />
            <div
                class="relative w-full max-w-[870px] rounded-md bg-[linear-gradient(45deg,#fff9f9_0%,rgba(255,255,255,0)_25%,rgba(255,255,255,0)_75%,_#fff9f9_100%)] p-2 dark:bg-[linear-gradient(52.22deg,#0E1726_0%,rgba(14,23,38,0)_18.66%,rgba(14,23,38,0)_51.04%,rgba(14,23,38,0)_80.07%,#0E1726_100%)]"
            >
                <div class="relative flex flex-col justify-center items-center rounded-md bg-white/60 backdrop-blur-lg dark:bg-black/50 px-6 lg:min-h-[758px] py-20">
                    <div class="flex justify-center items-center gap-3.5 md:mb-[50px]">
                        <img src="/assets/images/auth/JN-logo.png" alt="image" class="w-64 h-auto" />
                    </div>

                    <div class="mx-auto w-full max-w-[440px]">
                        <div class="mb-10">
                            <h1 class="text-3xl font-extrabold uppercase !leading-snug text-primary md:text-4xl">
                                {{ stepTitle }}
                            </h1>
                            <p class="text-base font-bold leading-normal text-white-dark">{{ stepSubtitle }}</p>
                        </div>

                        <div v-if="errorMessage" class="mb-4 text-center text-red-500">
                            {{ errorMessage }}
                        </div>

                        <!-- Step 1: Verify Email -->
                        <form v-if="currentStep === 1" class="space-y-5 dark:text-white" @submit.prevent="handleVerifyEmail">
                            <div>
                                <label for="ClientEmail">Email</label>
                                <div class="relative text-white-dark">
                                    <input
                                        id="ClientEmail"
                                        type="email"
                                        placeholder="Enter Email"
                                        v-model="email"
                                        required
                                        class="form-input ps-10 placeholder:text-white-dark"
                                    />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-mail :fill="true" />
                                    </span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                class="btn btn-gradient !mt-6 w-full border-0 uppercase shadow-[0_10px_20px_-10px_rgba(67,97,238,0.44)]"
                                :disabled="submitting"
                            >
                                {{ submitting ? 'Sending...' : 'Send OTP' }}
                            </button>

                            <button
                                type="button"
                                class="block w-full text-center text-sm font-semibold text-primary hover:underline"
                                @click="goToLoginStep"
                            >
                                Already have an account? Log in here
                            </button>
                        </form>

                        <!-- Step 2: Verify OTP -->
                        <form v-else-if="currentStep === 2" class="space-y-5 dark:text-white" @submit.prevent="handleVerifyOtp">
                            <div>
                                <label for="ClientOtp">OTP</label>
                                <div class="relative text-white-dark">
                                    <input
                                        id="ClientOtp"
                                        type="text"
                                        placeholder="Enter OTP"
                                        v-model="otp"
                                        required
                                        class="form-input ps-10 placeholder:text-white-dark"
                                    />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-lock-dots :fill="true" />
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    class="mt-2 text-sm font-medium"
                                    :class="canResendOtp ? 'text-primary hover:underline' : 'text-white-dark cursor-not-allowed'"
                                    :disabled="!canResendOtp || resendingOtp"
                                    @click="handleResendOtp"
                                >
                                    {{ resendOtpLabel }}
                                </button>
                            </div>

                            <button
                                type="submit"
                                class="btn btn-gradient !mt-6 w-full border-0 uppercase shadow-[0_10px_20px_-10px_rgba(67,97,238,0.44)]"
                                :disabled="submitting"
                            >
                                {{ submitting ? 'Verifying...' : 'Verify' }}
                            </button>

                            <button
                                type="button"
                                class="block w-full text-center text-sm font-semibold text-primary hover:underline"
                                @click="goToLoginStep"
                            >
                                Already have an account? Log in here
                            </button>
                        </form>

                        <!-- Step 3: Set Password -->
                        <form v-else-if="currentStep === 3" class="space-y-5 dark:text-white" @submit.prevent="handleSetupAccount">
                            <div>
                                <label for="ClientNewPassword">New Password</label>
                                <div class="relative text-white-dark">
                                    <input
                                        id="ClientNewPassword"
                                        type="password"
                                        placeholder="Enter New Password"
                                        v-model="password"
                                        required
                                        class="form-input ps-10 placeholder:text-white-dark"
                                    />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-lock-dots :fill="true" />
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label for="ClientConfirmPassword">Confirm Password</label>
                                <div class="relative text-white-dark">
                                    <input
                                        id="ClientConfirmPassword"
                                        type="password"
                                        placeholder="Confirm New Password"
                                        v-model="confirmPassword"
                                        required
                                        class="form-input ps-10 placeholder:text-white-dark"
                                    />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-lock-dots :fill="true" />
                                    </span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                class="btn btn-gradient !mt-6 w-full border-0 uppercase shadow-[0_10px_20px_-10px_rgba(67,97,238,0.44)]"
                                :disabled="submitting"
                            >
                                {{ submitting ? 'Setting up...' : 'Set Up Account' }}
                            </button>
                        </form>

                        <!-- Existing account login (reached via toggle or JN-073) -->
                        <form v-else-if="currentStep === 'login'" class="space-y-5 dark:text-white" @submit.prevent="handleLogin">
                            <div>
                                <label for="LoginEmail">Email</label>
                                <div class="relative text-white-dark">
                                    <input
                                        id="LoginEmail"
                                        type="email"
                                        placeholder="Enter Email"
                                        v-model="email"
                                        required
                                        class="form-input ps-10 placeholder:text-white-dark"
                                    />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-mail :fill="true" />
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label for="LoginPassword">Password</label>
                                <div class="relative text-white-dark">
                                    <input
                                        id="LoginPassword"
                                        type="password"
                                        placeholder="Enter Password"
                                        v-model="password"
                                        required
                                        class="form-input ps-10 placeholder:text-white-dark"
                                    />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-lock-dots :fill="true" />
                                    </span>
                                </div>
                            </div>

                            <button
                                type="submit"
                                class="btn btn-gradient !mt-6 w-full border-0 uppercase shadow-[0_10px_20px_-10px_rgba(67,97,238,0.44)]"
                                :disabled="submitting"
                            >
                                {{ submitting ? 'Signing in...' : 'Sign in' }}
                            </button>

                            <button
                                type="button"
                                class="block w-full text-center text-sm font-semibold text-primary hover:underline"
                                @click="goToEmailStep"
                            >
                                Need to set up your account? Verify email
                            </button>
                        </form>

                        <div class="relative my-7 text-center md:mb-9">
                            <span class="absolute inset-x-0 top-1/2 h-px w-full -translate-y-1/2 bg-white-light dark:bg-white-dark"></span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onUnmounted, ref, watch } from 'vue';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import IconMail from '@/components/icon/icon-mail.vue';
import IconLockDots from '@/components/icon/icon-lock-dots.vue';
import api, { markAuthSessionActive } from '@/services/request-interceptor';
import { AuthService } from '@/services/auth-service';

const props = defineProps<{
    uuid: string;
}>();

const emit = defineEmits<{
    authenticated: [];
}>();

useMeta({ title: 'Client Procurement Login' });

const RESEND_OTP_COOLDOWN_SECONDS = 60;

type AuthStep = 1 | 2 | 3 | 'login';

const currentStep = ref<AuthStep>(1);
const email = ref('');
const otp = ref('');
const password = ref('');
const confirmPassword = ref('');
const errorMessage = ref('');
const submitting = ref(false);
const resendingOtp = ref(false);
const resendCooldown = ref(0);
let resendTimerId: ReturnType<typeof setInterval> | null = null;

const authToast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3000,
    customClass: { container: 'toast' },
});

const CLIENT_AUTH_ERROR_MESSAGES: Record<string, string> = {
    'JN-070': 'Invalid OTP. Please try again.',
    'JN-073': 'An account with this email already exists. Please log in instead.',
    'JN-074': 'We encountered an issue sending the email. Please try again later.',
};

const getApiErrorMeta = (err: any) => {
    const data = err?.response?.data || {};
    const status = err?.response?.status;
    const messageCode = String(data.messageCode ?? data.code ?? data.errorCode ?? '');
    const description = String(data.message ?? data.description ?? data.error ?? '');
    return { status, messageCode, description };
};

const resolveClientAuthError = (
    err: any
): { code: 'JN-070' | 'JN-073' | 'JN-074' | null; message: string | null } => {
    const { status, messageCode, description } = getApiErrorMeta(err);

    if (messageCode === 'JN-070' || /invalid\s+otp/i.test(description)) {
        return { code: 'JN-070', message: CLIENT_AUTH_ERROR_MESSAGES['JN-070'] };
    }

    if (
        messageCode === 'JN-073' ||
        description.includes('User already exists.') ||
        description.includes('USER_ALREADY_EXISTS')
    ) {
        return { code: 'JN-073', message: CLIENT_AUTH_ERROR_MESSAGES['JN-073'] };
    }

    if (messageCode === 'JN-074' || description.includes('Issue while sending the email.')) {
        return { code: 'JN-074', message: CLIENT_AUTH_ERROR_MESSAGES['JN-074'] };
    }

    if ((status === 400 || status === 500) && CLIENT_AUTH_ERROR_MESSAGES[messageCode]) {
        return {
            code: messageCode as 'JN-070' | 'JN-073' | 'JN-074',
            message: CLIENT_AUTH_ERROR_MESSAGES[messageCode],
        };
    }

    return { code: null, message: null };
};

const stepTitle = computed(() => {
    if (currentStep.value === 1) return 'Verify Email';
    if (currentStep.value === 2) return 'Verify OTP';
    if (currentStep.value === 3) return 'Set Password';
    return 'Sign in';
});

const stepSubtitle = computed(() => {
    if (currentStep.value === 1) return 'Enter your email to receive a one-time code';
    if (currentStep.value === 2) return 'Enter the one-time code sent to your email';
    if (currentStep.value === 3) return 'Create a password for your account';
    return 'Enter your email and password to login';
});

const canResendOtp = computed(() => resendCooldown.value <= 0 && !resendingOtp.value);

const resendOtpLabel = computed(() => {
    if (resendingOtp.value) return 'Sending...';
    if (resendCooldown.value > 0) return `Resend OTP in ${resendCooldown.value}s`;
    return 'Resend OTP';
});

const clearResendTimer = () => {
    if (resendTimerId != null) {
        clearInterval(resendTimerId);
        resendTimerId = null;
    }
};

const startResendCooldown = () => {
    clearResendTimer();
    resendCooldown.value = RESEND_OTP_COOLDOWN_SECONDS;
    resendTimerId = setInterval(() => {
        if (resendCooldown.value <= 1) {
            resendCooldown.value = 0;
            clearResendTimer();
            return;
        }
        resendCooldown.value -= 1;
    }, 1000);
};

watch(currentStep, (next) => {
    if (next === 2) {
        startResendCooldown();
    } else {
        clearResendTimer();
        resendCooldown.value = 0;
    }
});

onUnmounted(() => {
    clearResendTimer();
});

const storeTokensAndContinue = (token: string, refreshToken: string) => {
    if (!token) {
        errorMessage.value = 'Login succeeded but no token was returned. Please try again.';
        return;
    }
    markAuthSessionActive();
    localStorage.setItem('accessToken', token);
    if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
    } else {
        localStorage.removeItem('refreshToken');
    }
    emit('authenticated');
};

const goToLoginStep = () => {
    errorMessage.value = '';
    currentStep.value = 'login';
};

const goToEmailStep = () => {
    errorMessage.value = '';
    password.value = '';
    confirmPassword.value = '';
    otp.value = '';
    currentStep.value = 1;
};

const handleVerifyEmailError = (err: any) => {
    const mapped = resolveClientAuthError(err);

    if (mapped.code === 'JN-073') {
        errorMessage.value = '';
        authToast.fire({
            icon: 'warning',
            title: mapped.message!,
            padding: '10px 20px',
        });
        currentStep.value = 'login';
        return true;
    }

    if (mapped.code === 'JN-074') {
        errorMessage.value = '';
        authToast.fire({
            icon: 'error',
            title: mapped.message!,
            padding: '10px 20px',
        });
        return true;
    }

    errorMessage.value = err?.response?.data?.message || 'Unable to verify email. Please try again.';
    return false;
};

const handleVerifyEmail = async () => {
    errorMessage.value = '';
    submitting.value = true;
    try {
        await api.post(`/api/v1/clients/procurements/${props.uuid}/verify-email`, {
            email: email.value,
        });
        currentStep.value = 2;
    } catch (err: any) {
        handleVerifyEmailError(err);
    } finally {
        submitting.value = false;
    }
};

const handleResendOtp = async () => {
    if (!canResendOtp.value || !email.value) return;

    errorMessage.value = '';
    resendingOtp.value = true;
    try {
        await api.post(`/api/v1/clients/procurements/${props.uuid}/verify-email`, {
            email: email.value,
        });
        authToast.fire({
            icon: 'success',
            title: 'A new OTP has been sent to your email',
            padding: '10px 20px',
        });
        startResendCooldown();
    } catch (err: any) {
        handleVerifyEmailError(err);
    } finally {
        resendingOtp.value = false;
    }
};

const handleVerifyOtp = async () => {
    errorMessage.value = '';
    submitting.value = true;
    try {
        await api.post(`/api/v1/clients/procurements/${props.uuid}/verify-otp`, {
            email: email.value,
            otp: otp.value,
        });
        currentStep.value = 3;
    } catch (err: any) {
        const mapped = resolveClientAuthError(err);
        if (mapped.code === 'JN-070') {
            errorMessage.value = '';
            authToast.fire({
                icon: 'error',
                title: mapped.message!,
                padding: '10px 20px',
            });
        } else {
            errorMessage.value = err?.response?.data?.message || 'Unable to verify OTP. Please try again.';
        }
    } finally {
        submitting.value = false;
    }
};

const handleSetupAccount = async () => {
    errorMessage.value = '';

    if (password.value !== confirmPassword.value) {
        errorMessage.value = 'Passwords do not match.';
        return;
    }

    submitting.value = true;
    try {
        await api.post(`/api/v1/clients/procurements/${props.uuid}/setup-account`, {
            email: email.value,
            otp: otp.value,
            password: password.value,
        });
        const res = await AuthService.login(email.value, password.value);
        storeTokensAndContinue(res.data.token, res.data.refreshToken);
    } catch (err: any) {
        if (err?.response?.status === 401) {
            errorMessage.value = 'Incorrect Email or Password';
        } else {
            errorMessage.value = err?.response?.data?.message || 'Unable to set up account. Please try again.';
        }
    } finally {
        submitting.value = false;
    }
};

const handleLogin = async () => {
    errorMessage.value = '';
    submitting.value = true;
    try {
        const res = await AuthService.login(email.value, password.value);
        storeTokensAndContinue(res.data.token, res.data.refreshToken);
    } catch (err: any) {
        errorMessage.value = 'Incorrect Email or Password';
    } finally {
        submitting.value = false;
    }
};
</script>
