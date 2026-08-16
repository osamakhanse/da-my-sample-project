<template>
  <div class="flex xl:flex-row flex-col gap-2.5">
    <!-- Main Form Panel -->
    <div class="panel px-0 flex-1 py-6 ltr:xl:mr-6 rtl:xl:ml-6">
      <div class="rounded-lg mb-8 overflow-hidden">
        <!-- Form Header -->
        <div class="bg-[#D1D4D7] p-4">
          <div class="text-lg font-semibold"><b>{{ isEditMode ? 'Update Role' : 'Create New Role' }}</b></div>
        </div>

        <!-- Form Content -->
        <div class="bg-[#f1f2f3] p-6">
          <form class="space-y-4" @submit.prevent="submitForm">
            <!-- Role Name Field -->
            <div class="flex items-center">
              <label for="roleName" class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Role Name</label>
              <div class="flex-1">
                <input
                  id="roleName"
                  type="text"
                  v-model="form.name"
                  placeholder="Enter role name"
                  class="form-input w-full"
                  :class="{ 'border-danger': errors.name }"
                />
                <span v-if="errors.name" class="text-danger text-sm">{{ errors.name }}</span>
              </div>
            </div>

            <!-- Permissions Management -->
            <div class="flex flex-col md:flex-row gap-4 mt-8">
              <!-- Unassigned Permissions -->
              <div class="flex-1 border rounded p-4 bg-white">
                <div class="flex justify-between items-center mb-4">
                  <h3 class="font-semibold">Available Permissions</h3>
                  <div class="flex gap-2">
                    <button 
                      type="button" 
                      class="btn btn-sm btn-outline-primary"
                      @click="selectAllUnassigned"
                      :disabled="unassignedPermissions.length === 0"
                    >
                      Select All
                    </button>
                    <button 
                      type="button" 
                      class="btn btn-sm btn-primary"
                      @click="assignSelected"
                      :disabled="selectedUnassigned.length === 0"
                    >
                      Assign
                    </button>
                  </div>
                </div>
                <div class="space-y-4 max-h-[500px] overflow-y-auto">
                  <div v-for="feature in unassignedFeatures" :key="`unassigned-${feature}`">
                    <div class="font-medium text-gray-700 bg-gray-100 p-2 rounded">
                      {{ feature }}
                    </div>
                    <div class="space-y-2 mt-2 pl-2">
                      <div 
                        v-for="permission in getUnassignedByFeature(feature)" 
                        :key="`unassigned-${permission.id}`"
                        class="flex items-center p-2 hover:bg-gray-50 rounded"
                      >
                        <input
                          type="checkbox"
                          :id="`unassigned-${permission.id}`"
                          v-model="selectedUnassigned"
                          :value="permission.id"
                          class="form-checkbox rounded"
                        />
                        <label 
                          :for="`unassigned-${permission.id}`" 
                          class="ml-2"
                        >
                          {{ permission.name }}
                        </label>
                      </div>
                    </div>
                  </div>
                  <p 
                    v-if="unassignedPermissions.length === 0" 
                    class="text-gray-500 text-center py-4"
                  >
                    No available permissions
                  </p>
                </div>
              </div>

              <!-- Assigned Permissions -->
              <div class="flex-1 border rounded p-4 bg-white">
                <div class="flex justify-between items-center mb-4">
                  <h3 class="font-semibold">Assigned Permissions</h3>
                  <div class="flex gap-2">
                    <button 
                      type="button" 
                      class="btn btn-sm btn-outline-danger"
                      @click="selectAllAssigned"
                      :disabled="form.permissions.length === 0"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      class="btn btn-sm btn-danger"
                      @click="unassignSelected"
                      :disabled="selectedAssigned.length === 0"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div class="space-y-4 max-h-[500px] overflow-y-auto">
                  <div v-for="feature in assignedFeatures" :key="`assigned-${feature}`">
                    <div class="font-medium text-gray-700 bg-gray-100 p-2 rounded">
                      {{ feature }}
                    </div>
                    <div class="space-y-2 mt-2 pl-2">
                      <div 
                        v-for="permission in getAssignedByFeature(feature)" 
                        :key="`assigned-${permission.id}`"
                        class="flex items-center p-2 hover:bg-gray-50 rounded"
                      >
                        <input
                          type="checkbox"
                          :id="`assigned-${permission.id}`"
                          v-model="selectedAssigned"
                          :value="permission.id"
                          class="form-checkbox rounded"
                        />
                        <label 
                          :for="`assigned-${permission.id}`" 
                          class="ml-2"
                        >
                          {{ permission.name }}
                        </label>
                      </div>
                    </div>
                  </div>
                  <p 
                    v-if="form.permissions.length === 0" 
                    class="text-gray-500 text-center py-4"
                  >
                    No assigned permissions
                  </p>
                </div>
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
                <span :class="{ 'opacity-50': isSubmitting }">{{ isEditMode ? 'Update Role' : 'Create Role' }}</span>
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
        <p>Role Summary</p>
        <div class="mt-4">
          <div class="mb-4 p-3 border rounded">
            <div v-if="form.name" class="font-semibold text-lg">{{ form.name }}</div>
            <div v-else class="font-semibold text-lg text-gray-500">No name entered</div>
            <div class="mt-2">
              <p class="font-medium">Permissions:</p>
              <div class="space-y-2 mt-2">
                <div v-for="feature in assignedFeatures" :key="`summary-${feature}`">
                  <div class="font-medium text-sm text-gray-600">{{ feature }}</div>
                  <ul class="list-disc pl-5 mt-1 space-y-1">
                    <li v-for="permission in getAssignedByFeature(feature)" :key="permission.id" class="text-sm">
                      {{ permission.name }}
                    </li>
                  </ul>
                </div>
                <p v-if="form.permissions.length === 0" class="text-gray-500 text-sm">
                  No permissions assigned
                </p>
              </div>
            </div>
          </div>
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

interface ApiResponse {
  messageCode: string;
  description: string;
  createdId?: number;
}

const route = useRoute();
const router = useRouter();
const roleId = ref(route.params.roleId as string);
const allPermissions = ref<Permission[]>([]);
const isLoading = ref(false);

const form = ref({
  id: undefined as number | undefined,
  name: '',
  permissions: [] as Permission[]
});

const selectedUnassigned = ref<number[]>([]);
const selectedAssigned = ref<number[]>([]);
const errors = ref<Record<string, string>>({});
const isSubmitting = ref(false);
const status = ref({
  message: '',
  success: false
});

// Computed properties
const isEditMode = computed(() => {
  return !!roleId.value || !!form.value.id;
});

const unassignedFeatures = computed(() => {
  const features = new Set<string>();
  unassignedPermissions.value.forEach(perm => features.add(perm.feature));
  return Array.from(features).sort();
});

const assignedFeatures = computed(() => {
  const features = new Set<string>();
  form.value.permissions.forEach(perm => features.add(perm.feature));
  return Array.from(features).sort();
});

const unassignedPermissions = computed(() => {
  return allPermissions.value.filter(
    perm => !form.value.permissions.some(p => p.id === perm.id)
  );
});

// Helper methods
const getUnassignedByFeature = (feature: string) => {
  return unassignedPermissions.value
    .filter(perm => perm.feature === feature)
    .sort((a, b) => a.name.localeCompare(b.name));
};

const getAssignedByFeature = (feature: string) => {
  return form.value.permissions
    .filter(perm => perm.feature === feature)
    .sort((a, b) => a.name.localeCompare(b.name));
};

const selectAllUnassigned = () => {
  selectedUnassigned.value = unassignedPermissions.value.map(p => p.id);
};

const selectAllAssigned = () => {
  selectedAssigned.value = form.value.permissions.map(p => p.id);
};

const assignSelected = () => {
  const permissionsToAdd = allPermissions.value.filter(
    perm => selectedUnassigned.value.includes(perm.id)
  );
  form.value.permissions = [...form.value.permissions, ...permissionsToAdd];
  selectedUnassigned.value = [];
};

const unassignSelected = () => {
  form.value.permissions = form.value.permissions.filter(
    perm => !selectedAssigned.value.includes(perm.id)
  );
  selectedAssigned.value = [];
};

const validateForm = (): boolean => {
  errors.value = {};
  let isValid = true;

  if (!form.value.name) {
    errors.value.name = 'Role name is required';
    isValid = false;
  } else if (form.value.name.length < 3) {
    errors.value.name = 'Role name must be at least 3 characters';
    isValid = false;
  }

  return isValid;
};

const resetForm = () => {
  form.value = {
    id: undefined,
    name: '',
    permissions: []
  };
  selectedUnassigned.value = [];
  selectedAssigned.value = [];
  errors.value = {};
  status.value = {
    message: '',
    success: false
  };
};

// API Functions
const fetchAllPermissions = async () => {
  try {
    isLoading.value = true;
    const response = await api.get('/api/v1/permissions');
    allPermissions.value = response.data;
  } catch (error) {
    console.error('Error fetching permissions:', error);
    status.value = {
      message: 'Failed to load permissions. Please try again.',
      success: false
    };
  } finally {
    isLoading.value = false;
  }
};

const fetchRole = async (id: string) => {
  try {
    isLoading.value = true;
    const response = await api.get<Role>(`/api/v1/roles/${id}`);
    const roleData = response.data;
    
    form.value = {
      id: roleData.id,
      name: roleData.name,
      permissions: roleData.permissions
    };
    roleId.value = id; // Update the roleId ref
  } catch (error) {
    console.error('Error fetching role:', error);
    status.value = {
      message: 'Failed to load role data. Please try again.',
      success: false
    };
    router.push({ path: '/apps/permission/add' });
  } finally {
    isLoading.value = false;
  }
};

const createRole = async () => {
  try {
    const payload = {
      name: form.value.name,
      permissionIds: form.value.permissions.map(p => p.id)
    };
    
    const response = await api.post<ApiResponse>('/api/v1/roles', payload);
    const { description, createdId } = response.data;
    
    if (createdId) {
      form.value.id = createdId;
      roleId.value = createdId.toString();
      router.push(`/apps/permission/add/${createdId}`);
      status.value = {
        message: description,
        success: true
      };
    }
  } catch (error: any) {
    throw error;
  }
};

const updateRole = async () => {
  try {
    const idToUpdate = roleId.value || form.value.id?.toString();
    if (!idToUpdate) throw new Error('No ID provided for update');
    
    const payload = {
      name: form.value.name,
      permissionIds: form.value.permissions.map(p => p.id)
    };
    
    const response = await api.put<ApiResponse>(`/api/v1/roles/${idToUpdate}`, payload);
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
      await updateRole();
    } else {
      await createRole();
    }
  } catch (error: any) {
    console.error('Error saving role:', error);
    
    let errorMessage = isEditMode.value 
      ? 'Failed to update role. Please try again.' 
      : 'Failed to create role. Please try again.';
    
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
  await fetchAllPermissions();
  
  if (roleId.value) {
    await fetchRole(roleId.value);
  } else {
    resetForm();
  }
});

// Watch for route changes
watch(
  () => route.params.roleId,
  async (newRoleId) => {
    roleId.value = newRoleId as string;
    if (newRoleId) {
      await fetchRole(newRoleId as string);
    } else if (!form.value.id) {
      // Only reset if we're truly creating a new role (not just during transition)
      resetForm();
    }
  },
  { immediate: true }
);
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