<template>
  <div class="flex xl:flex-row flex-col gap-2.5">
    <!-- Main Form Panel -->
    <div class="panel px-0 flex-1 py-6 ltr:xl:mr-6 rtl:xl:ml-6">
      <div class="rounded-lg mb-8 overflow-hidden">
        <!-- Form Header -->
        <div class="bg-[#D1D4D7] p-4">
          <div class="text-lg font-semibold"><b>{{ isEditMode ? 'Update User' : 'Create New User' }}</b></div>
        </div>

        <!-- Form Content -->
        <div class="bg-[#f1f2f3] p-6">
          <form class="space-y-4" @submit.prevent="submitForm">
            <!-- Email Field -->
            <div class="flex items-center">
              <label for="email" class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Email</label>
              <div class="flex-1">
                <input
                  id="email"
                  type="email"
                  v-model="form.email"
                  placeholder="Enter user email"
                  class="form-input w-full"
                  :class="{ 'border-danger': errors.email }"
                  :disabled="isEditMode"
                />
                <span v-if="errors.email" class="text-danger text-sm">{{ errors.email }}</span>
              </div>
            </div>

            <!-- Name Field -->
            <div class="flex items-center">
              <label for="name" class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Full Name</label>
              <div class="flex-1">
                <input
                  id="name"
                  type="text"
                  v-model="form.name"
                  placeholder="Enter user's full name"
                  class="form-input w-full"
                  :class="{ 'border-danger': errors.name }"
                />
                <span v-if="errors.name" class="text-danger text-sm">{{ errors.name }}</span>
              </div>
            </div>

            <!-- Working Hours Field -->
            <div class="flex items-center">
              <label for="workingHours" class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Working Hours</label>
              <div class="flex-1">
                <input
                  id="workingHours"
                  type="number"
                  v-model="form.workingHours"
                  min="0"
                  placeholder="Enter weekly working hours"
                  class="form-input w-full"
                  :class="{ 'border-danger': errors.workingHours }"
                  @input="validateWorkingHours"
                />
                <span v-if="errors.workingHours" class="text-danger text-sm">{{ errors.workingHours }}</span>
              </div>
            </div>

            <!-- Password Fields (only shown for create) -->
            <template v-if="!isEditMode">
              <!-- Password Field -->
              <div class="flex items-center">
                <label for="password" class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Password</label>
                <div class="flex-1">
                  <input
                    id="password"
                    type="password"
                    v-model="form.password"
                    placeholder="Enter password"
                    class="form-input w-full"
                    :class="{ 'border-danger': errors.password }"
                  />
                  <span v-if="errors.password" class="text-danger text-sm">{{ errors.password }}</span>
                </div>
              </div>

              <!-- Confirm Password Field -->
              <div class="flex items-center">
                <label for="confirmPassword" class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Confirm Password</label>
                <div class="flex-1">
                  <input
                    id="confirmPassword"
                    type="password"
                    v-model="form.confirmPassword"
                    placeholder="Confirm password"
                    class="form-input w-full"
                    :class="{ 'border-danger': errors.confirmPassword }"
                  />
                  <span v-if="errors.confirmPassword" class="text-danger text-sm">{{ errors.confirmPassword }}</span>
                </div>
              </div>
            </template>

            <!-- Role Dropdown -->
            <div class="flex items-center">
              <label for="roleId" class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Role</label>
              <div class="flex-1">
                <select
                  id="roleId"
                  v-model="form.roleId"
                  class="form-select w-full"
                  :class="{ 'border-danger': errors.roleId }"
                  @change="updateSelectedRole"
                >
                  <option value="" disabled>Select a role</option>
                  <option v-for="role in roles" :key="role.id" :value="role.id">
                    {{ role.name }}
                  </option>
                </select>
                <span v-if="errors.roleId" class="text-danger text-sm">{{ errors.roleId }}</span>
              </div>
            </div>

            <!-- Skills Selection -->
            <div class="flex items-center">
              <label class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Skills</label>
              <div class="flex-1">
                <div class="flex flex-wrap gap-2">
                  <div v-for="skill in allSkills" :key="skill.id" class="flex items-center">
                    <input
                      type="checkbox"
                      :id="`skill-${skill.id}`"
                      v-model="form.skills"
                      :value="skill.id"
                      class="form-checkbox rounded"
                    />
                    <label :for="`skill-${skill.id}`" class="ml-2">{{ skill.name }}</label>
                  </div>
                </div>
                <span v-if="errors.skills" class="text-danger text-sm">{{ errors.skills }}</span>
              </div>
            </div>

            <!-- Form Actions -->
            <div class="flex items-center justify-end gap-4 mt-6">
              <button
                type="button"
                class="btn btn-outline-danger"
                @click="resetForm"
                :disabled="isSubmitting"
              >
                Reset
              </button>
              <button
                type="submit"
                class="btn btn-primary"
                :disabled="isSubmitting"
              >
                <span v-if="isSubmitting" class="animate-spin border-2 border-white border-l-transparent rounded-full w-5 h-5 ltr:mr-4 rtl:ml-4 inline-block align-middle"></span>
                <span :class="{ 'opacity-50': isSubmitting }">{{ isEditMode ? 'Update User' : 'Create User' }}</span>
              </button>
            </div>

            <!-- Status Message -->
            <div v-if="status.message" class="mt-4">
              <div
                class="alert"
                :class="{
                  'alert-success': status.success,
                  'alert-danger': !status.success
                }"
              >
                {{ status.message }}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Role Summary Panel -->
<div class="xl:w-64 w-full xl:mt-0 mt-6">
  <div class="panel mb-5">
    <p>Role Permissions Summary</p>
    <div v-if="selectedRole" class="mt-4">
      <div class="mb-4 p-3 border rounded">
        <div class="font-semibold text-lg">{{ selectedRole.name }}</div>
        <div class="mt-2">
          <p class="font-medium">
            Permissions: 
            <span class="text-primary">{{ selectedRole.permissions.length }}</span>
          </p>
          <div class="space-y-2 mt-2">
            <div v-for="feature in getRoleFeatures(selectedRole)" :key="`summary-${feature}`">
              <div class="font-medium text-sm text-gray-600">{{ feature }}</div>
              <ul class="list-disc pl-5 mt-1 space-y-1">
                <li 
                  v-for="permission in getPermissionsByFeature(selectedRole, feature)" 
                  :key="permission.id" 
                  class="text-sm"
                >
                  {{ permission.name }}
                </li>
              </ul>
            </div>
            <p v-if="selectedRole.permissions.length === 0" class="text-gray-500 text-sm">
              No permissions assigned
            </p>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="mt-4 text-gray-500">
      No role selected
    </div>
  </div>
</div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '@/services/request-interceptor';

interface Permission {
  id: number;
  name: string;
  feature: string;
}

interface Role {
  id: number;
  name: string;
  permissions: Permission[];
}

interface Skill {
  id: number;
  name: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  workingHours: number;
  roleId: number;
  roleName: string;
  skills: Skill[];
}

interface ApiResponse {
  messageCode: string;
  description: string;
  createdId?: number;
}

const route = useRoute();
const router = useRouter();
const userId = ref(route.params.userId as string);
const isLoading = ref(false);

const form = ref({
  id: undefined as number | undefined,
  email: '',
  name: '',
  workingHours: 40,
  password: '',
  confirmPassword: '',
  roleId: null as number | null,
  skills: [] as number[]
});

const allSkills = ref<Skill[]>([]);
const roles = ref<Role[]>([]);
const selectedRole = ref<Role | null>(null);
const errors = ref<Record<string, string>>({});
const isSubmitting = ref(false);
const status = ref({
  message: '',
  success: false
});

// Computed properties
const isEditMode = computed(() => {
  return !!userId.value || !!form.value.id;
});

// Helper methods
const getSkillName = (skillId: number): string => {
  const skill = allSkills.value.find(s => s.id === skillId);
  return skill ? skill.name : 'Unknown skill';
};

const updateSelectedRole = () => {
  if (!form.value.roleId) {
    selectedRole.value = null;
    return;
  }
  const role = roles.value.find(r => r.id === form.value.roleId);
  selectedRole.value = role || null;
};

const validateEmail = (email: string): boolean => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

const validateWorkingHours = () => {
  if (form.value.workingHours < 0) {
    form.value.workingHours = 0;
  }
};

const validateForm = (): boolean => {
  errors.value = {};
  let isValid = true;

  if (!form.value.email) {
    errors.value.email = 'Email is required';
    isValid = false;
  } else if (!validateEmail(form.value.email)) {
    errors.value.email = 'Please enter a valid email address';
    isValid = false;
  }

  if (!form.value.name) {
    errors.value.name = 'Full name is required';
    isValid = false;
  }

  if (form.value.workingHours < 0) {
    errors.value.workingHours = 'Working hours cannot be negative';
    isValid = false;
  }

  if (!isEditMode.value) {
    if (!form.value.password) {
      errors.value.password = 'Password is required';
      isValid = false;
    } else if (form.value.password.length < 6) {
      errors.value.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    if (form.value.password !== form.value.confirmPassword) {
      errors.value.confirmPassword = 'Passwords do not match';
      isValid = false;
    }
  }

  if (!form.value.roleId) {
    errors.value.roleId = 'Please select a role';
    isValid = false;
  }

  return isValid;
};

const resetForm = () => {
  form.value = {
    id: undefined,
    email: '',
    name: '',
    workingHours: 40,
    password: '',
    confirmPassword: '',
    roleId: null,
    skills: []
  };
  selectedRole.value = null;
  errors.value = {};
  status.value = {
    message: '',
    success: false
  };
};

// API Functions
const fetchAllRoles = async () => {
  try {
    isLoading.value = true;
    const response = await api.get('/api/v1/roles');
    roles.value = response.data;
  } catch (error) {
    console.error('Error fetching roles:', error);
    status.value = {
      message: 'Failed to load roles. Please try again later.',
      success: false
    };
  } finally {
    isLoading.value = false;
  }
};

const fetchAllSkills = async () => {
  try {
    isLoading.value = true;
    const response = await api.get('/api/v1/skills');
    allSkills.value = response.data;
  } catch (error) {
    console.error('Error fetching skills:', error);
    status.value = {
      message: 'Failed to load skills. Please try again later.',
      success: false
    };
  } finally {
    isLoading.value = false;
  }
};

const fetchUser = async (id: string) => {
  try {
    isLoading.value = true;
    const response = await api.get<User>(`/api/v1/users/${id}`);
    const userData = response.data;
    
    form.value = {
      id: userData.id,
      email: userData.email,
      name: userData.name,
      workingHours: userData.workingHours,
      password: '',
      confirmPassword: '',
      roleId: userData.roleId,
      skills: userData.skills.map(s => s.id)
    };
    
    // Update selected role
    updateSelectedRole();
    userId.value = id; // Update the userId ref
  } catch (error) {
    console.error('Error fetching user:', error);
    status.value = {
      message: 'Failed to load user data. Please try again.',
      success: false
    };
    router.push({ path: '/apps/user-management/add' });
  } finally {
    isLoading.value = false;
  }
};

const createUser = async () => {
  try {
    const payload = {
      email: form.value.email,
      name: form.value.name,
      workingHours: form.value.workingHours,
      password: form.value.password,
      roleId: form.value.roleId,
      skills: form.value.skills
    };
    
    const response = await api.post<ApiResponse>('/api/v1/users', payload);
    const { description, createdId } = response.data;
    
    if (createdId) {
      form.value.id = createdId;
      userId.value = createdId.toString();
      router.push(`/apps/user-management/add/${createdId}`);
      status.value = {
        message: description,
        success: true
      };
    }
  } catch (error: any) {
    throw error;
  }
};

const updateUser = async () => {
  try {
    const idToUpdate = userId.value || form.value.id?.toString();
    if (!idToUpdate) throw new Error('No ID provided for update');
    
    const payload = {
      name: form.value.name,
      workingHours: form.value.workingHours,
      roleId: form.value.roleId,
      skills: form.value.skills
    };
    
    const response = await api.put<ApiResponse>(`/api/v1/users/${idToUpdate}`, payload);
    status.value = {
      message: response.data.description,
      success: true
    };
  } catch (error: any) {
    throw error;
  }
};

const submitForm = async () => {
  if (!validateForm()) return;

  isSubmitting.value = true;
  status.value = {
    message: '',
    success: false
  };

  try {
    if (isEditMode.value) {
      await updateUser();
    } else {
      await createUser();
    }
  } catch (error: any) {
    console.error('Error saving user:', error);
    
    let errorMessage = isEditMode.value 
      ? 'Failed to update user. Please try again.' 
      : 'Failed to create user. Please try again.';
    
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.response?.data?.errors) {
      const serverErrors = error.response.data.errors;
      for (const key in serverErrors) {
        if (serverErrors[key]) {
          errors.value[key] = serverErrors[key][0];
        }
      }
      errorMessage = 'Please correct the errors in the form.';
    }

    status.value = {
      message: errorMessage,
      success: false
    };
  } finally {
    isSubmitting.value = false;
  }
};

// Initialize component
onMounted(async () => {
  await fetchAllRoles();
  await fetchAllSkills();
  
  if (userId.value) {
    await fetchUser(userId.value);
  } else {
    resetForm();
  }
});

// Watch for route changes
watch(
  () => route.params.userId,
  async (newUserId) => {
    userId.value = newUserId as string;
    if (newUserId) {
      await fetchUser(newUserId as string);
    } else if (!form.value.id) {
      // Only reset if we're truly creating a new user (not just during transition)
      resetForm();
    }
  },
  { immediate: true }
);
// Helper methods for permissions display
const getRoleFeatures = (role: Role): string[] => {
  const features = new Set<string>();
  role.permissions.forEach(perm => features.add(perm.feature));
  return Array.from(features).sort();
};

const getPermissionsByFeature = (role: Role, feature: string): Permission[] => {
  return role.permissions
    .filter(perm => perm.feature === feature)
    .sort((a, b) => a.name.localeCompare(b.name));
};
</script>

<style scoped>
.form-input, .form-select {
  @apply w-full mt-1;
}
.alert {
  @apply p-4 rounded;
}
.alert-success {
  @apply bg-success-light text-success;
}
.alert-danger {
  @apply bg-danger-light text-danger;
}
</style>