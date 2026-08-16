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
                        <img src="/assets/images/auth/JN-logo.png" alt="image" class="w-64 h-auto">
                    </div>

                    <div class="mx-auto w-full max-w-[440px]">
                        <div class="mb-10">
                            <h1 class="text-3xl font-extrabold uppercase !leading-snug text-primary md:text-4xl">Sign in</h1>
                            <p class="text-base font-bold leading-normal text-white-dark">Enter your email and password to login</p>
                        </div>
                        <!-- Error Message -->
                        <div v-if="errorMessage" class="mb-4 text-center text-red-500">
                            {{ errorMessage }}
                        </div>
                        <form class="space-y-5 dark:text-white" @submit.prevent="handleLogin">
                            <div>
                                <label for="Email">Email</label>
                                <div class="relative text-white-dark">
                                    <input id="Email" type="email" placeholder="Enter Email" v-model="params.loginForm.email" class="form-input ps-10 placeholder:text-white-dark" />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-mail :fill="true" />
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label for="Password">Password</label>
                                <div class="relative text-white-dark">
                                    <input id="Password" type="password" placeholder="Enter Password" v-model="params.loginForm.password" class="form-input ps-10 placeholder:text-white-dark" />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-lock-dots :fill="true" />
                                    </span>
                                </div>
                            </div>
                            
                            <button type="submit" class="btn btn-gradient !mt-6 w-full border-0 uppercase shadow-[0_10px_20px_-10px_rgba(67,97,238,0.44)]">
                                Sign in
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
    import { computed, reactive, ref } from 'vue';
    import { useI18n } from 'vue-i18n';
    import appSetting from '@/app-setting';
    import { useAppStore } from '@/stores/index';
    import { useRouter } from 'vue-router';
    import { useMeta } from '@/composables/use-meta';

    import IconCaretDown from '@/components/icon/icon-caret-down.vue';
    import IconMail from '@/components/icon/icon-mail.vue';
    import IconLockDots from '@/components/icon/icon-lock-dots.vue';
    import { AuthService } from '../../services/auth-service';
    import { markAuthSessionActive } from '@/services/request-interceptor';
    import { isClientRole } from '@/utils/permissions';
    import { resolveClientPortalDestination } from '@/utils/client-portal-redirect';

    useMeta({ title: 'Login Boxed' });
    const router = useRouter();
    const store = useAppStore();

    // Multi-language setup
    const i18n = reactive(useI18n());
    const changeLanguage = (item: any) => {
        i18n.locale = item.code;
        appSetting.toggleLanguage(item);
    };
    const currentFlag = computed(() => {
        return `/assets/images/flags/${i18n.locale.toUpperCase()}.svg`;
    });

    // Login form and error message
    const params = ref({
        loginForm: {
            email: '',
            password: ''
        }
    });
    const errorMessage = ref('');

    const handleLogin = async () => {
        errorMessage.value = ''; // Reset error message
        try {
            await AuthService.login(params.value.loginForm.email, params.value.loginForm.password)
                .then((res) => {
                    // Allow API calls again after session was invalidated by logout / 401 redirect
                    markAuthSessionActive();
                    localStorage.setItem("accessToken", res.data.token);
                    localStorage.setItem("refreshToken", res.data.refreshToken);

                    // CLIENT users belong in the share-link portal (no employee sidebar)
                    if (isClientRole()) {
                        const portal = resolveClientPortalDestination();
                        if (portal) {
                            window.location.assign(portal);
                            return;
                        }
                        errorMessage.value =
                            'Please open your procurement invitation link to access your workspace.';
                        return;
                    }

                    router.push("/apps/invoice/list");
                })
                .catch((err) => {
                    if (err.response && err.response.status === 401) {
                        errorMessage.value = 'Incorrect Email or Password';
                    } else {
                        errorMessage.value = 'Incorrect Email or Password';
                    }
                });
        } catch (error) {
            errorMessage.value = 'An unexpected error occurred. Please try again.';
        }
    };
</script>
