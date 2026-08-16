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
                <div class="relative flex flex-col justify-center rounded-md bg-white/60 backdrop-blur-lg dark:bg-black/50 px-6 lg:min-h-[758px] py-20">
                    <div class="flex justify-center items-center gap-3.5 md:mb-[50px]">
                        <img src="/assets/images/auth/JN-logo.png" alt="image" class="w-64 h-auto">
                    </div>

                    <div class="mx-auto w-full max-w-[440px]">
                        <div class="mb-10 text-center">
                            <h1 class="text-3xl font-extrabold uppercase !leading-snug text-primary md:text-4xl">Project Feedback</h1>
                            <p class="text-base font-bold leading-normal text-white-dark">Submit your response</p>
                        </div>
                        <!-- Success/Error Message -->
                        <div v-if="message" class="mb-4 text-center" :class="messageType === 'success' ? 'text-green-500' : 'text-red-500'">
                            {{ message }}
                        </div>
                        <form class="space-y-5 dark:text-white" @submit.prevent="handleSubmit">
                            <div>
                                <label for="Email">Email</label>
                                <div class="relative text-white-dark">
                                    <input id="Email" type="email" placeholder="Enter Your Email" v-model="form.email" class="form-input ps-10 placeholder:text-white-dark" required />
                                    <span class="absolute start-4 top-1/2 -translate-y-1/2">
                                        <icon-mail :fill="true" />
                                    </span>
                                </div>
                            </div>
                            
                            <div>
                                <label>Your Decision</label>
                                <div class="flex space-x-4 mt-2">
                                    <label class="inline-flex items-center">
                                        <input type="radio" v-model="form.status" value="accepted" class="form-radio" required />
                                        <span class="ml-2">Approve</span>
                                    </label>
                                    <label class="inline-flex items-center">
                                        <input type="radio" v-model="form.status" value="rejected" class="form-radio" />
                                        <span class="ml-2">Request Changes</span>
                                    </label>
                                </div>
                            </div>
                            
                            <div>
                                <label for="Notes">Feedback</label>
                                <textarea id="Notes" v-model="form.notes" placeholder="Please provide any additional feedback or comments" class="form-textarea min-h-[120px]" required></textarea>
                            </div>
                            
                            <div class="flex justify-center gap-4">
                                <button type="submit" class="btn btn-gradient !mt-6 w-full border-0 uppercase shadow-[0_10px_20px_-10px_rgba(67,97,238,0.44)]" :disabled="isSubmitting">
                                    {{ isSubmitting ? 'Submitting...' : 'Submit Feedback' }}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
    import { ref, onMounted } from 'vue';
    import { useRoute, useRouter } from 'vue-router';
    import { useMeta } from '@/composables/use-meta';
    import IconMail from '@/components/icon/icon-mail.vue';
    import api from '@/services/request-interceptor';

    useMeta({ title: 'Project Feedback' });
    const route = useRoute();
    const router = useRouter();

    const projectId = ref(route.params.projectId as string);
    const form = ref({
        email: '',
        status: '',
        notes: ''
    });

    const isSubmitting = ref(false);
    const message = ref('');
    const messageType = ref(''); // 'success' or 'error'

    // Check if project exists when component mounts
    onMounted(async () => {
        if (!projectId.value) {
            messageType.value = 'error';
            message.value = 'No project specified. Please use the correct link.';
            return;
        }

        try {
            // Optional: Verify project exists before showing form
            // await api.get(`/projects/${projectId.value}/verify`);
        } catch (error) {
            messageType.value = 'error';
            message.value = 'Invalid project or the link has expired.';
        }
    });

    const handleSubmit = async () => {
        if (!projectId.value) {
            messageType.value = 'error';
            message.value = 'Project reference is missing.';
            return;
        }

        isSubmitting.value = true;
        message.value = '';
        
        try {
            const response = await api.post(`/api/v1/projects/${projectId.value}/responses`, {
                email: form.value.email,
                status: form.value.status,
                notes: form.value.notes
            });
            
            messageType.value = 'success';
            message.value = 'Thank you! Your feedback has been submitted successfully.';
            
            // Reset form after successful submission
            form.value = {
                email: '',
                status: '',
                notes: ''
            };
            
            // // Redirect to thank you page after 3 seconds
            // setTimeout(() => {
            //     router.push(`/projects/${projectId.value}/thank-you`);
            // }, 3000);
            
        } catch (error: any) {
            messageType.value = 'error';
            if (error.response && error.response.data && error.response.data.message) {
                message.value = error.response.data.message;
            } else {
                message.value = 'An error occurred while submitting your feedback. Please try again.';
            }
            console.error('Error submitting response:', error);
        } finally {
            isSubmitting.value = false;
        }
    };
</script>