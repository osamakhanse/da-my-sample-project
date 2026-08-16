<template>
  <div class="panel px-0 flex-1 py-4 bg-gray-50">
    <!-- Form Header -->
    <div class="flex items-center justify-between mb-6 bg-white p-4 rounded-lg shadow-sm">
      <div>
        <h1 class="text-2xl font-semibold text-gray-800">
          Upload Project Excel
        </h1>
        <div class="text-sm text-gray-500 mt-1">
          Upload Excel file with project data
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <div class="max-w-3xl mx-auto">
      <!-- Upload Form Card -->
      <div class="bg-white rounded-lg shadow-sm p-6 border border-gray-100">
        <form @submit.prevent="submitForm">
          <div class="space-y-6">
            <!-- Project Name -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Project Name*</label>
              <input
                v-model="form.projectName"
                type="text"
                class="form-input w-full"
                placeholder="Enter project name"
                required
              />
            </div>

            <!-- Client Name -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Client Name</label>
              <input
                v-model="form.clientName"
                type="text"
                class="form-input w-full"
                placeholder="Enter client name"
              />
            </div>

            <!-- File Upload -->
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Excel File*</label>
              <div class="mt-1 flex items-center">
                <label
                  for="file-upload"
                  class="cursor-pointer bg-white py-2 px-3 border border-gray-300 rounded-md shadow-sm text-sm leading-4 font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                >
                  <span>Select file</span>
                  <input
                    id="file-upload"
                    name="file-upload"
                    type="file"
                    class="sr-only"
                    accept=".xlsx,.xls"
                    @change="handleFileChange"
                    required
                  />
                </label>
                <span class="ml-3 text-sm text-gray-500" v-if="selectedFile">
                  {{ selectedFile.name }}
                </span>
                <span class="ml-3 text-sm text-gray-500" v-else>
                  No file selected
                </span>
              </div>
              <p class="mt-1 text-xs text-gray-500">
                Only Excel files (.xlsx, .xls) are accepted
              </p>
            </div>

            <!-- Form Actions -->
            <div class="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                class="btn btn-outline-secondary"
                @click="resetForm"
              >
                Reset
              </button>
              <button
                type="submit"
                class="btn btn-primary"
                :disabled="isSubmitting"
              >
                <span v-if="isSubmitting" class="flex items-center">
                  <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
                <span v-else>
                  Upload & Process
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>

      <!-- Success Message -->
      <div v-if="successMessage" class="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <svg class="h-5 w-5 text-green-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
          </div>
          <div class="ml-3">
            <p class="text-sm font-medium text-green-800">
              {{ successMessage }}
            </p>
          </div>
        </div>
      </div>

      <!-- Error Message -->
      <div v-if="errorMessage" class="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <svg class="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
            </svg>
          </div>
          <div class="ml-3">
            <p class="text-sm font-medium text-red-800">
              {{ errorMessage }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import api from '@/services/request-interceptor';

interface FormData {
  projectName: string;
  clientName: string;
  file: File | null;
}

const form = ref<FormData>({
  projectName: '',
  clientName: '',
  file: null
});

const selectedFile = ref<File | null>(null);
const isSubmitting = ref(false);
const successMessage = ref('');
const errorMessage = ref('');

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    selectedFile.value = target.files[0];
    form.value.file = target.files[0];
  }
};

const resetForm = () => {
  form.value = {
    projectName: '',
    clientName: '',
    file: null
  };
  selectedFile.value = null;
  successMessage.value = '';
  errorMessage.value = '';
};

const submitForm = async () => {
  if (!form.value.projectName || !form.value.file) {
    errorMessage.value = 'Project name and file are required';
    return;
  }

  isSubmitting.value = true;
  successMessage.value = '';
  errorMessage.value = '';

  try {
    const formData = new FormData();
    formData.append('file', form.value.file);
    formData.append('projectName', form.value.projectName);
    if (form.value.clientName) {
      formData.append('clientName', form.value.clientName);
    }

    const response = await api.post('/api/v1/excel/process', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    if (response.data && response.data.messageCode) {
      successMessage.value = response.data.description || 'File processed successfully';
      resetForm();
    } else {
      errorMessage.value = 'Unexpected response from server';
    }
  } catch (error: any) {
    if (error.response && error.response.data) {
      errorMessage.value = error.response.data.description || 'Failed to process file';
    } else {
      errorMessage.value = error.message || 'An error occurred while processing the file';
    }
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<style scoped>
.form-input {
  @apply border-gray-300 rounded-md shadow-sm focus:border-primary focus:ring-primary transition-colors;
}

.btn {
  @apply px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center;
}

.btn-primary {
  @apply bg-primary text-white hover:bg-primary/90 shadow-sm;
}

.btn-outline-secondary {
  @apply border border-gray-300 text-gray-700 hover:bg-gray-50 shadow-sm;
}

.panel {
  background-color: #f9fafb;
}
</style>