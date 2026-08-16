<template>
    <div>
        <!-- Full-screen overlay with loader -->
        <div v-if="isLoading" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <span
                class="animate-[spin_3s_linear_infinite] border-8 border-r-warning border-l-primary border-t-danger border-b-success rounded-full w-14 h-14 inline-block align-middle m-auto"></span>
        </div>
        <div class="flex xl:flex-row flex-col gap-2.5">
            <div class="panel px-0 flex-1 py-6 ltr:xl:mr-6 rtl:xl:ml-6">
                <div class="panel">
                    <TabGroup as="div" class="mb-5">
                        <TabList
                            class="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:justify-center mt-3 mb-5 sm:space-x-3 rtl:space-x-reverse">
                            <Tab as="template" v-slot="{ selected }">
                                <a href="javascript:;"
                                    class="p-7 py-3 flex flex-col items-center justify-center rounded-lg bg-[#f1f2f3] dark:bg-[#191e3a] hover:!bg-success hover:text-white hover:shadow-[0_5px_15px_0_rgba(0,0,0,0.30)] !outline-none transition duration-300"
                                    :class="{ '!bg-success text-white': selected }">
                                    <b>1. Add Project Detail</b>
                                </a>
                            </Tab>
                            <Tab as="template" v-slot="{ selected }">
                                <a href="javascript:;"
                                    class="p-7 py-3 flex flex-col items-center justify-center rounded-lg bg-[#f1f2f3] dark:bg-[#191e3a] hover:!bg-success hover:text-white hover:shadow-[0_5px_15px_0_rgba(0,0,0,0.30)] !outline-none transition duration-300"
                                    :class="{ '!bg-success text-white': selected }">
                                    <b>2. Apply Rules</b>
                                </a>
                            </Tab>
                            <Tab as="template" v-slot="{ selected }">
                                <a href="javascript:;"
                                    class="p-7 py-3 flex flex-col items-center justify-center rounded-lg bg-[#f1f2f3] dark:bg-[#191e3a] hover:!bg-success hover:text-white hover:shadow-[0_5px_15px_0_rgba(0,0,0,0.30)] !outline-none transition duration-300"
                                    :class="{ '!bg-success text-white': selected }">
                                    <b>3. Allowances</b>
                                </a>
                            </Tab>
                            <Tab as="template" v-slot="{ selected }">
                                <a href="javascript:;"
                                    class="p-7 py-3 flex flex-col items-center justify-center rounded-lg bg-[#f1f2f3] dark:bg-[#191e3a] hover:!bg-success hover:text-white hover:shadow-[0_5px_15px_0_rgba(0,0,0,0.30)] !outline-none transition duration-300"
                                    :class="{ '!bg-success text-white': selected }">
                                    <b>4. Documents</b>
                                </a>
                            </Tab>
                            <Tab as="template" v-slot="{ selected }">
                                <a href="javascript:;"
                                    class="p-7 py-3 flex flex-col items-center justify-center rounded-lg bg-[#f1f2f3] dark:bg-[#191e3a] hover:!bg-success hover:text-white hover:shadow-[0_5px_15px_0_rgba(0,0,0,0.30)] !outline-none transition duration-300"
                                    :class="{ '!bg-success text-white': selected }">
                                    <b>5. Client's Feedback</b>
                                </a>
                            </Tab>
                        </TabList>
                        <TabPanels class="flex-1 text-sm">
                            <TabPanel>
                                <div class="mt-8 px-4">
                                    <!-- Create Project Section -->
                                    <div class="rounded-lg mb-8 overflow-hidden">
                                        <!-- Create Project Header (Grey Background) -->
                                        <div class="bg-[#D1D4D7] p-4">
                                            <div class="text-lg font-semibold"><b>Create Project</b></div>
                                        </div>

                                        <!-- Client Details (Light Grey Background) -->
                                        <div class="bg-[#f1f2f3] p-6">
                                            <div class="space-y-4">
                                                <!-- Project Name -->
                                                <div class="flex items-center">
                                                    <label for="project-name"
                                                        class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Project Name</label>
                                                    <input id="project-name" type="text" name="project-name"
                                                        class="form-input flex-1" v-model="project.client.projectName"
                                                        placeholder="Enter Project Name" />
                                                    <span v-if="errors.projectName" class="text-danger text-sm ml-2">{{
                                                        errors.projectName }}</span>
                                                </div>

                                                <!-- Client 1 Section -->
                                                <div class="border-b pb-4 mb-4">
                                                    <div class="text-md font-semibold mb-2">Primary Client</div>
                                                    <!-- Client Name -->
                                                    <div class="flex items-center">
                                                        <label for="reciever-name"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Name</label>
                                                        <input id="reciever-name" type="text" name="reciever-name"
                                                            class="form-input flex-1" v-model="project.client.name"
                                                            placeholder="Enter Name" />
                                                        <span v-if="errors.clientName"
                                                            class="text-danger text-sm ml-2">{{ errors.clientName
                                                            }}</span>
                                                    </div>
                                                    <!-- Client Email -->
                                                    <div class="flex items-center">
                                                        <label for="reciever-email"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Email</label>
                                                        <input id="reciever-email" type="email" name="reciever-email"
                                                            class="form-input flex-1" v-model="project.client.email"
                                                            placeholder="Enter Email" />
                                                        <span v-if="errors.clientEmail"
                                                            class="text-danger text-sm ml-2">{{ errors.clientEmail
                                                            }}</span>
                                                    </div>
                                                    <!-- Client Phone -->
                                                    <div class="flex items-center">
                                                        <label for="reciever-number"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Phone Number</label>

                                                        <input id="reciever-number" type="tel" name="reciever-number"
                                                            class="form-input flex-1" :value="project.client.phone"
                                                            @input="handlePhoneInput($event, 'phone')"
                                                            placeholder="(xxx) xxx-xxxx" />
                                                        <span v-if="errors.clientPhone"
                                                            class="text-danger text-sm ml-2">{{ errors.clientPhone
                                                            }}</span>
                                                    </div>
                                                </div>

                                                <!-- Client 2 Section -->
                                                <div class="border-b pb-4 mb-4">
                                                    <div class="text-md font-semibold mb-2">Secondary Client (Optional)
                                                    </div>
                                                    <!-- Client Name 2 -->
                                                    <div class="flex items-center">
                                                        <label for="reciever-name2"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Name</label>
                                                        <input id="reciever-name2" type="text" name="reciever-name2"
                                                            class="form-input flex-1" v-model="project.client.name2"
                                                            placeholder="Enter Name" />
                                                    </div>
                                                    <!-- Client Email 2 -->
                                                    <div class="flex items-center">
                                                        <label for="reciever-email2"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Email</label>
                                                        <input id="reciever-email2" type="email" name="reciever-email2"
                                                            class="form-input flex-1" v-model="project.client.email2"
                                                            placeholder="Enter Email" />
                                                    </div>
                                                    <!-- Client Phone 2 -->
                                                    <div class="flex items-center">
                                                        <label for="reciever-number2"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Phone Number</label>

                                                        <input id="reciever-number2" type="tel" name="reciever-number2"
                                                            class="form-input flex-1" :value="project.client.phone2"
                                                            @input="handlePhoneInput($event, 'phone2')"
                                                            placeholder="(xxx) xxx-xxxx" />
                                                    </div>
                                                </div>

                                                <!-- Addresses Section -->
                                                <div class="border-b pb-4 mb-4">
                                                    <div class="text-md font-semibold mb-2">Addresses</div>
                                                    <!-- Home Address -->
                                                    <div class="flex items-center">
                                                        <label for="home-address"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Home Address</label>
                                                        <input id="home-address" type="text" name="home-address"
                                                            class="form-input flex-1" v-model="project.client.address"
                                                            placeholder="Enter Home Address" />
                                                        <span v-if="errors.clientAddress"
                                                            class="text-danger text-sm ml-2">{{ errors.clientAddress
                                                            }}</span>
                                                    </div>
                                                    <!-- Site Address -->
                                                    <div class="flex items-center">
                                                        <label for="site-address"
                                                            class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Site Address</label>
                                                        <input id="site-address" type="text" name="site-address"
                                                            class="form-input flex-1"
                                                            v-model="project.client.siteAddress"
                                                            placeholder="Enter Site Address" />
                                                    </div>
                                                </div>

                                                <!-- Project Hourly Rate -->
                                                <div class="flex items-center">
                                                    <label for="project-hourly-rate"
                                                        class="ltr:mr-2 rtl:ml-2 w-1/3 mb-0">Project Hourly Rate</label>
                                                    <input id="project-hourly-rate" type="number"
                                                        name="project-hourly-rate" class="form-input flex-1"
                                                        v-model.number="project.client.hourlyRate" min="0"
                                                        placeholder="0" />
                                                </div>

                                                <!-- Timeline Notes -->
                                                <div>
                                                    <label for="timeline-notes"
                                                        class="block text-sm font-medium mb-2">Timeline Notes</label>
                                                    <textarea id="timeline-notes" v-model="project.client.notes"
                                                        class="form-textarea w-full" rows="4"
                                                        placeholder="Enter any timeline notes or important dates..."></textarea>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Add Room Button -->
                                    <button @click="addRoom" class="btn btn-primary">Add Room</button>

                                    <!-- Room Categories with Grey Background -->
                                    <div v-for="(room, index) in project.rooms" :key="index"
                                        :ref="(el) => setRoomRef(el as HTMLElement, index)"
                                        class="mt-4 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                        <!-- Room Header with Grey Background -->
                                        <div
                                            class="bg-[#D1D4D7] p-4 flex flex-col sm:flex-row justify-between items-center gap-2">
                                            <div class="flex items-center space-x-2 w-full sm:w-auto">
                                                <input type="number" v-model="room.sequence" class="form-input w-16"
                                                    min="1" @change="sortRoomsBySequence" />
                                                <input type="checkbox" v-model="room.isIncluded"
                                                    class="form-checkbox" />
                                            </div>
                                            <div
                                                class="text-lg font-semibold text-center sm:text-left w-full sm:w-auto">
                                                Room {{ index + 1 }}: {{ room.type || 'No Type' }} - {{ room.roomName ||
                                                    'No Name' }} ({{ room.serviceType || 'No Service' }})
                                            </div>
                                            <div class="flex flex-col sm:flex-row gap-2 w-full sm:w-auto justify-end items-stretch sm:items-center">
                                                <div class="flex items-center justify-end gap-2">
                                                    <span
                                                        class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                    <input :id="`bulk-delta-room-${index}`" type="number" step="0.1"
                                                        class="form-input w-24 h-9 py-1" placeholder="Delta %"
                                                        aria-label="Apply delta percent to all items in this room"
                                                        @change="applyBulkDeltaToRoomItems(room, ($event.target as HTMLInputElement).value)" />
                                                </div>
                                                <div class="flex gap-2 justify-end">
                                                <button @click="room.expanded = !room.expanded"
                                                    class="btn btn-secondary">
                                                    {{ room.expanded ? "Collapse" : "Expand" }}
                                                </button>
                                                <button @click="duplicateRoom(index)" class="btn btn-info">
                                                    Duplicate
                                                </button>
                                                <button @click="removeRoom(index)" type="button"
                                                    class="btn btn-danger">Remove</button>
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Room Content (Expanded) -->
                                        <div v-if="room.expanded" class="p-4 bg-[#f1f2f3]">
                                            <!-- Room Type, Name, and Service Type Inputs -->
                                            <div class="space-y-4">
                                                <div>
                                                    <label>Select Room Type</label>
                                                    <Multiselect v-model="room.type" :options="roomOptions"
                                                        class="custom-multiselect w-full" :searchable="true"
                                                        placeholder="Select Room Category"></Multiselect>
                                                    <span v-if="errors[`roomType${index}`]"
                                                        class="text-danger text-sm">{{ errors[`roomType${index}`]
                                                        }}</span>
                                                </div>
                                                <div>
                                                    <label for="fullName">Room Name</label>
                                                    <input v-model="room.roomName" id="fullName" type="text"
                                                        placeholder="Enter Full Name" class="form-input" />
                                                    <span v-if="errors[`roomName${index}`]"
                                                        class="text-danger text-sm">{{ errors[`roomName${index}`]
                                                        }}</span>
                                                </div>
                                                <div>
                                                    <label>Select Service Type</label>
                                                    <multiselect v-model="room.serviceType"
                                                        :options="serviceTypeOptions" class="custom-multiselect"
                                                        :searchable="false" :preselect-first="true" :allow-empty="false"
                                                        selected-label="" select-label="" deselect-label=""
                                                        @change="(newValue) => handleServiceTypeChange(newValue, room)">
                                                    </multiselect>
                                                </div>
                                            </div>

                                            <!-- Categories with Grey Background -->
                                            <div v-for="(category, catIndex) in room.categories" :key="catIndex"
                                                class="mt-6 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                                <!-- Category Header with Grey Background -->
                                                <div class="bg-[#D1D4D7] p-3 flex flex-wrap justify-between items-center gap-2">
                                                    <div class="text-lg font-semibold">{{ category.name }}</div>
                                                    <div class="flex items-center gap-2 text-sm">
                                                        <span
                                                            class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                        <input :id="`bulk-delta-rcat-${index}-${catIndex}`"
                                                            type="number" step="0.1" class="form-input w-24 h-9 py-1"
                                                            placeholder="Delta %"
                                                            aria-label="Apply delta percent to this category"
                                                            @change="applyBulkDeltaToRoomCategory(room, category, ($event.target as HTMLInputElement).value)" />
                                                    </div>
                                                </div>

                                                <!-- Subcategories and Items with Light Grey Background -->
                                                <div class="p-4 bg-[#f1f2f3]">
                                                    <div v-for="(subcategory, subIndex) in category.subcategories"
                                                        :key="subIndex">
                                                        <div class="mt-4">
                                                            <div class="text-md font-semibold">{{ subcategory.name }}
                                                            </div>
                                                            <div
                                                                class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                                                                <!-- Item div with conditional highlighting -->
                                                                <div v-for="(item, itemIndex) in subcategory.items"
                                                                    :key="itemIndex"
                                                                    class="flex items-start space-x-4 p-3 rounded-lg transition-all duration-200"
                                                                    :class="{
                                                                        'bg-blue-50 border border-blue-200': room.selectedItems[lineItemDetailKey(item.itemId)],
                                                                        'hover:bg-gray-50': !room.selectedItems[lineItemDetailKey(item.itemId)]
                                                                    }">
                                                                    <input type="checkbox" class="form-checkbox mt-1"
                                                                        v-model="room.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                        @change="toggleItem(room, item, category.categoryId, subcategory.subcategoryId)" />
                                                                    <div class="flex-1">
                                                                        <span class="font-medium">{{ item.name }}</span>
                                                                        <span class="text-green-600 ml-1">(${{
                                                                            item.price }})</span>
                                                                        <div v-if="room.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            class="flex flex-col sm:flex-row flex-wrap gap-2 mt-2">
                                                                            <input type="number"
                                                                                v-model="room.itemDetails[lineItemDetailKey(item.itemId)].quantity"
                                                                                class="form-input w-full sm:w-16"
                                                                                placeholder="Qty" min="1"
                                                                                @input="enforceMinValue($event, room.itemDetails[lineItemDetailKey(item.itemId)], 'quantity')" />
                                                                            <input type="number" step="0.1"
                                                                                v-model="room.itemDetails[lineItemDetailKey(item.itemId)].delta"
                                                                                class="form-input w-full sm:w-20"
                                                                                placeholder="Delta %" title="Delta %" />
                                                                            <input type="text"
                                                                                v-model="room.itemDetails[lineItemDetailKey(item.itemId)].notes"
                                                                                class="form-input flex-1 min-w-[8rem]"
                                                                                placeholder="Notes" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <!-- Inside the room content section -->
                                            <div class="mt-4 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                                <!-- Category Header -->
                                                <div class="bg-[#D1D4D7] p-3 flex flex-wrap justify-between items-center gap-2">
                                                    <div class="text-lg font-semibold">Miscellaneous</div>
                                                    <div class="flex flex-wrap items-center gap-2">
                                                        <div class="flex items-center gap-2 text-sm">
                                                            <span
                                                                class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                            <input :id="`bulk-delta-misc-${index}`" type="number"
                                                                step="0.1" class="form-input w-24 h-9 py-1"
                                                                placeholder="Delta %"
                                                                aria-label="Apply delta percent to custom items"
                                                                @change="applyBulkDeltaToRoomMiscItems(room, ($event.target as HTMLInputElement).value)" />
                                                        </div>
                                                    <button @click="addCustomItem(room)" class="btn btn-primary btn-sm">
                                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4"
                                                            fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path stroke-linecap="round" stroke-linejoin="round"
                                                                stroke-width="2" d="M12 4v16m8-8H4" />
                                                        </svg>
                                                        Add Item
                                                    </button>
                                                    </div>
                                                </div>

                                                <!-- Custom Items List -->
                                                <div class="p-4 bg-[#f1f2f3]">
                                                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                        <div v-for="(item, itemId) in getCustomItems(room)"
                                                            :key="itemId"
                                                            class="relative p-3 rounded-lg border border-gray-200 bg-white hover:shadow-md transition-shadow">
                                                            <!-- Remove button (small X in corner) -->
                                                            <button @click="removeCustomItem(room, itemId)"
                                                                class="absolute top-1 right-1 text-gray-400 hover:text-red-500 transition-colors">
                                                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5"
                                                                    fill="none" viewBox="0 0 24 24"
                                                                    stroke="currentColor">
                                                                    <path stroke-linecap="round" stroke-linejoin="round"
                                                                        stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </button>

                                                            <!-- Item Name (always editable) -->
                                                            <div class="mb-2">
                                                                <label
                                                                    class="block text-sm font-medium text-gray-700 mb-1">Item
                                                                    Name</label>
                                                                <input type="text" v-model="item.name"
                                                                    class="form-input w-full p-2 text-sm rounded border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                                                    placeholder="Enter item name">
                                                            </div>

                                                            <!-- Price and Quantity -->
                                                            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-2">
                                                                <div>
                                                                    <label
                                                                        class="block text-sm font-medium text-gray-700 mb-1">Price</label>
                                                                    <input type="number" v-model="item.price" min="0"
                                                                        step="0.01"
                                                                        class="form-input w-full p-2 text-sm rounded border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                                                        placeholder="0.00">
                                                                </div>
                                                                <div>
                                                                    <label
                                                                        class="block text-sm font-medium text-gray-700 mb-1">Qty</label>
                                                                    <input type="number" v-model="item.quantity" min="1"
                                                                        class="form-input w-full p-2 text-sm rounded border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                                                        placeholder="1">
                                                                </div>
                                                                <div>
                                                                    <label
                                                                        class="block text-sm font-medium text-gray-700 mb-1">Δ %</label>
                                                                    <input type="number" v-model="item.delta" step="0.1"
                                                                        class="form-input w-full p-2 text-sm rounded border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                                                        placeholder="0">
                                                                </div>
                                                            </div>

                                                            <!-- Notes -->
                                                            <div>
                                                                <label
                                                                    class="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                                                                <textarea v-model="item.notes" rows="2"
                                                                    class="form-textarea w-full p-2 text-sm rounded border-gray-300 focus:border-primary-500 focus:ring-primary-500"
                                                                    placeholder="Additional notes"></textarea>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <!-- Empty state -->
                                                    <div v-if="Object.keys(getCustomItems(room)).length === 0"
                                                        class="text-center py-4 text-gray-500">
                                                        No custom items added yet
                                                    </div>
                                                </div>
                                            </div>

                                            <!-- Inside the room content section, after the items loop -->
                                            <div class="mt-6">
                                                <label for="room-notes" class="block text-sm font-medium mb-2">Room
                                                    Notes</label>
                                                <textarea id="room-notes" v-model="room.notes"
                                                    class="form-textarea w-full" rows="4"
                                                    placeholder="Enter any additional notes for this room..."></textarea>
                                            </div>

                                            <!-- Rules Confirmations Section -->
                                            <div class="mt-6 border-t pt-6">
                                                <div class="text-lg font-semibold mb-4">Rules Confirmations</div>
                                                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                                    <!-- Always show these checkboxes -->
                                                    <div class="flex items-center">
                                                        <input type="checkbox"
                                                            v-model="room.rulesConfirmation.inspirationBoard"
                                                            class="form-checkbox" />
                                                        <label class="ml-2">Inspiration Board</label>
                                                    </div>
                                                    <div class="flex items-center">
                                                        <input type="checkbox" v-model="room.rulesConfirmation.cadOnly"
                                                            class="form-checkbox" @change="handleCadOnlyChange(room)" />
                                                        <label class="ml-2">CAD Only</label>
                                                    </div>
                                                    <div class="flex items-center">
                                                        <input type="checkbox" v-model="room.rulesConfirmation.noCad"
                                                            class="form-checkbox" @change="handleNoCadChange(room)" />
                                                        <label class="ml-2">No CAD</label>
                                                    </div>

                                                    <!-- Show these only if Construction Service is selected -->
                                                    <template v-if="room.serviceType === 'Construction Service'">
                                                        <div class="flex items-center">
                                                            <input type="checkbox"
                                                                v-model="room.rulesConfirmation.elevations"
                                                                class="form-checkbox"
                                                                :disabled="room.rulesConfirmation.cadOnly" />
                                                            <label class="ml-2">Elevations</label>
                                                        </div>
                                                        <div class="flex items-center">
                                                            <input type="checkbox"
                                                                v-model="room.rulesConfirmation.rcpSwitchPlan"
                                                                class="form-checkbox"
                                                                :disabled="room.rulesConfirmation.cadOnly" />
                                                            <label class="ml-2">RCP + Switchplan</label>
                                                        </div>
                                                    </template>
                                                    <div class="flex items-center">
                                                        <input type="checkbox" v-model="room.rulesConfirmation.ordering"
                                                            class="form-checkbox"
                                                            :disabled="room.rulesConfirmation.cadOnly" />
                                                        <label class="ml-2">Ordering</label>
                                                    </div>
                                                </div>
                                            </div>
                                            <!-- Collapse button at the bottom -->
                                            <div class="mt-6 flex justify-end">
                                                <button @click="() => { room.expanded = false; scrollToRoomTop(index) }"
                                                    class="btn btn-secondary">
                                                    Collapse
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <!-- Finish Details & Miscellaneous Section -->
                                    <div class="mt-8 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                        <!-- <div class="bg-[#D1D4D7] p-4">
                                            <div class="text-lg font-semibold">Finish Details & Miscellaneous</div>
                                        </div> -->
                                        <div class="p-4 bg-[#f1f2f3]">
                                            <div v-if="finishDetailsCategories.length > 0">
                                                <div v-for="(category, catIndex) in finishDetailsCategories"
                                                    :key="catIndex"
                                                    class="mt-4 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                                    <div class="bg-[#D1D4D7] p-3 flex flex-wrap justify-between items-center gap-2">
                                                        <div class="text-lg font-semibold">{{ category.name }}</div>
                                                        <div class="flex items-center gap-2 text-sm">
                                                            <span
                                                                class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                            <input :id="`bulk-delta-fd-${catIndex}`" type="number"
                                                                step="0.1" class="form-input w-24 h-9 py-1"
                                                                placeholder="Delta %"
                                                                aria-label="Apply delta percent to this finish details category"
                                                                @change="applyBulkDeltaToFinishDetailsCategory(category, ($event.target as HTMLInputElement).value)" />
                                                        </div>
                                                    </div>
                                                    <div class="p-4 bg-[#f1f2f3]">
                                                        <div v-for="(subcategory, subIndex) in category.subcategories"
                                                            :key="subIndex">
                                                            <div class="mt-4">
                                                                <div class="text-md font-semibold">{{ subcategory.name
                                                                }}</div>
                                                                <div class="grid grid-cols-2 sm:grid-cols-2 gap-4 mt-4">
                                                                    <div v-for="(item, itemIndex) in subcategory.items"
                                                                        :key="itemIndex"
                                                                        class="flex items-center space-x-4">
                                                                        <input type="checkbox" class="form-checkbox"
                                                                            v-model="project.finishDetails.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            @change="toggleFinishDetailsItem(item, category.categoryId, subcategory.subcategoryId)" />
                                                                        <span>{{ item.name }} ({{ item.price }}
                                                                            $)</span>
                                                                        <div v-if="project.finishDetails.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            class="flex flex-wrap gap-2 items-center">
                                                                            <input type="number"
                                                                                v-model="project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)].quantity"
                                                                                class="form-input w-16"
                                                                                placeholder="Qty" min="1"
                                                                                @input="enforceMinValue($event, project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)], 'quantity')" />
                                                                            <input type="number" step="0.1"
                                                                                v-model="project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)].delta"
                                                                                class="form-input w-20"
                                                                                placeholder="Delta %" title="Delta %" />
                                                                            <input type="text"
                                                                                v-model="project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)].notes"
                                                                                class="form-input flex-1 min-w-[6rem]"
                                                                                placeholder="Notes" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div v-else class="text-gray-500">
                                                Loading finish details...
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Design Project Management Section -->
                                    <div class="mt-8 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                        <!-- <div class="bg-[#D1D4D7] p-4">
                                            <div class="text-lg font-semibold">Design Project Management</div>
                                        </div> -->
                                        <div class="p-4 bg-[#f1f2f3]">
                                            <div v-if="designProjectManagementCategories.length > 0">
                                                <div v-for="(category, catIndex) in designProjectManagementCategories"
                                                    :key="catIndex"
                                                    class="mt-4 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                                    <div class="bg-[#D1D4D7] p-3 flex flex-wrap justify-between items-center gap-2">
                                                        <div class="text-lg font-semibold">{{ category.name }}</div>
                                                        <div class="flex items-center gap-2 text-sm">
                                                            <span
                                                                class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                            <input :id="`bulk-delta-dpm-${catIndex}`" type="number"
                                                                step="0.1" class="form-input w-24 h-9 py-1"
                                                                placeholder="Delta %"
                                                                aria-label="Apply delta percent to this design PM category"
                                                                @change="applyBulkDeltaToDesignPmCategory(category, ($event.target as HTMLInputElement).value)" />
                                                        </div>
                                                    </div>
                                                    <div class="p-4 bg-[#f1f2f3]">
                                                        <div v-for="(subcategory, subIndex) in category.subcategories"
                                                            :key="subIndex">
                                                            <div class="mt-4">
                                                                <div class="text-md font-semibold">{{ subcategory.name
                                                                }}</div>
                                                                <div class="grid grid-cols-2 sm:grid-cols-2 gap-4 mt-4">
                                                                    <div v-for="(item, itemIndex) in subcategory.items"
                                                                        :key="itemIndex"
                                                                        class="flex items-center space-x-4">
                                                                        <input type="checkbox" class="form-checkbox"
                                                                            v-model="project.designProjectManagement.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            @change="toggleDesignProjectManagementItem(item, category.categoryId, subcategory.subcategoryId)" />
                                                                        <span>{{ item.name }} ({{ item.price }}
                                                                            $)</span>
                                                                        <div v-if="project.designProjectManagement.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            class="flex flex-wrap gap-2 items-center">
                                                                            <input type="number"
                                                                                v-model="project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)].quantity"
                                                                                class="form-input w-16"
                                                                                placeholder="Qty" min="1"
                                                                                @input="enforceMinValue($event, project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)], 'quantity')" />
                                                                            <input type="number" step="0.1"
                                                                                v-model="project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)].delta"
                                                                                class="form-input w-20"
                                                                                placeholder="Delta %" title="Delta %" />
                                                                            <input type="text"
                                                                                v-model="project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)].notes"
                                                                                class="form-input flex-1 min-w-[6rem]"
                                                                                placeholder="Notes" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div v-else class="text-gray-500">
                                                Loading design project management...
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </TabPanel>
                            <TabPanel>
                                <div class="mt-8 px-4">
                                    <div v-if="project.rooms.length > 0">
                                        <!-- Loop through each room -->
                                        <div v-for="(room, roomIndex) in project.rooms" :key="roomIndex" class="mb-8">
                                            <!-- Unified background for the entire room rules section -->
                                            <div class="bg-[#f1f2f3] p-4 rounded-lg">
                                                <!-- Highlighted room metadata on top -->
                                                <!-- In the rules section header -->
                                                <div class="text-lg font-semibold mb-4 p-4 bg-[#D1D4D7] rounded-lg">
                                                    Room {{ roomIndex + 1 }}: {{ room.type || 'No Type' }} - {{
                                                        room.roomName || 'No Name' }} ({{ room.serviceType || 'No Service'
                                                    }})
                                                    <div class="text-sm text-gray-600">
                                                        Total Hours: {{ calculateTotalHours(room) }} hr
                                                    </div>
                                                </div>
                                                <!-- Add Hours Delta input here -->
                                                <div class="mb-4 flex items-center">
                                                    <label for="hoursDelta" class="block text-sm font-medium mr-2">Hours
                                                        Delta (+/- Hours):</label>
                                                    <input id="hoursDelta" type="number" v-model="room.hoursDelta"
                                                        class="form-input w-32" placeholder="0" min="-100" max="100" />
                                                </div>

                                                <!-- Construction Service Rules -->
                                                <div v-if="room.serviceType === 'Construction Service'">
                                                    <div
                                                        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                                                        <!-- Construction-related rules -->
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Inspo (hr)</label>
                                                            <input type="text" v-model="room.rules.inspo"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">CAD (hr)</label>
                                                            <input type="text" v-model="room.rules.cad"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">CAD Edits
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.cadEdits"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Design (hr)</label>
                                                            <input type="text" v-model="room.rules.design"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Design Edits
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.designEdits"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Links (hr)</label>
                                                            <input type="text" v-model="room.rules.links"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Custom Quotes
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.customQuotes"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Ordering
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.ordering"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Elevations
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.elevations"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Elevations Edits
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.elevationsEdits"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">RCP + Switchplan
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.rcpSwitchPlan"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Tile Spreadsheet
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.tileSpreadsheet"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Hardware Map
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.hardwareMap"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Paint Map
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.paintMap"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Slab Shopping
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.slabShopping"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Project Management
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.projectManagement"
                                                                class="form-input w-full" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <!-- Furnishing Service Rules -->
                                                <div v-else-if="room.serviceType === 'Furnishing Service'">
                                                    <div
                                                        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                                                        <!-- Furnishing-related rules -->
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Inspo (hr)</label>
                                                            <input type="text" v-model="room.rules.inspo"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">CAD (hr)</label>
                                                            <input type="text" v-model="room.rules.cad"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">CAD Edits
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.cadEdits"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Design (hr)</label>
                                                            <input type="text" v-model="room.rules.design"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Design Edits
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.designEdits"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Links (hr)</label>
                                                            <input type="text" v-model="room.rules.links"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Custom Quotes
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.customQuotes"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Ordering
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.ordering"
                                                                class="form-input w-full" />
                                                        </div>
                                                        <div class="flex flex-col">
                                                            <label class="text-sm font-medium mb-1">Project Management
                                                                (hr)</label>
                                                            <input type="text" v-model="room.rules.projectManagement"
                                                                class="form-input w-full" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div v-else class="text-gray-500">
                                        No rooms added yet.
                                    </div>
                                    <!-- Project Level Rules Section -->
                                    <div class="mt-8">
                                        <h3 class="text-xl font-bold mb-4">Project Level Rules</h3>

                                        <!-- Finish Details Rules -->
                                        <div class="bg-[#f1f2f3] p-4 rounded-lg mb-4">
                                            <div class="text-lg font-semibold mb-4 p-4 bg-[#D1D4D7] rounded-lg">
                                                Finish Details Hours
                                            </div>
                                            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Finish Details (hr)</label>
                                                    <input type="text" v-model="project.projectRules.finishDetails"
                                                        class="form-input w-full" />
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Design Project Management Rules -->
                                        <div class="bg-[#f1f2f3] p-4 rounded-lg mb-4">
                                            <div class="text-lg font-semibold mb-4 p-4 bg-[#D1D4D7] rounded-lg">
                                                Design Project Management Hours
                                            </div>
                                            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Design Project Management
                                                        (hr)</label>
                                                    <input type="text"
                                                        v-model="project.projectRules.designProjectManagement"
                                                        class="form-input w-full" />
                                                </div>
                                                <!-- Add this new input field -->
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Design Project Management
                                                        (%)</label>
                                                    <input type="text"
                                                        v-model="project.designProjectManagementPercentage"
                                                        class="form-input w-full" placeholder="Enter percentage" />
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Project Additional Tasks Rules -->
                                        <div class="bg-[#f1f2f3] p-4 rounded-lg">
                                            <div class="text-lg font-semibold mb-4 p-4 bg-[#D1D4D7] rounded-lg">
                                                Project Additional Tasks Hours
                                            </div>
                                            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Measuring Consultant (hr)</label>
                                                    <input type="text" v-model="project.projectAdditionalTasks.measuringConsultant"
                                                        class="form-input w-full" placeholder="0" />
                                                </div>
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Mid Project Construction Check (hr)</label>
                                                    <input type="text" v-model="project.projectAdditionalTasks.midProjectConstructionCheck"
                                                        class="form-input w-full" placeholder="0" />
                                                </div>
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Electrical Walk Through (hr)</label>
                                                    <input type="text" v-model="project.projectAdditionalTasks.electricalWalkThrough"
                                                        class="form-input w-full" placeholder="0" />
                                                </div>
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Kickoff Meeting (hr)</label>
                                                    <input type="text" v-model="project.projectAdditionalTasks.kickoffMeeting"
                                                        class="form-input w-full" placeholder="0" />
                                                </div>
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Project Close Out (hr)</label>
                                                    <input type="text" v-model="project.projectAdditionalTasks.projectCloseOut"
                                                        class="form-input w-full" placeholder="0" />
                                                </div>
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">2D Layouts (hr)</label>
                                                    <input type="text" v-model="project.projectAdditionalTasks.twoDLayouts"
                                                        class="form-input w-full" placeholder="0" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </TabPanel>
                            <TabPanel>
                                <div class="mt-8 px-4">
                                    <div v-if="project.rooms.length > 0">
                                        <div class="flex justify-center sm:justify-end mb-6">
                                            <div role="group" aria-label="Organize allowance line items"
                                                class="inline-flex p-1 rounded-xl bg-[#e8e9eb] dark:bg-[#121c32] ring-1 ring-black/5 dark:ring-white/10 shadow-inner">
                                                <button type="button"
                                                    class="relative px-5 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 min-w-[6.5rem] sm:min-w-[8rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-success focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#121c32]"
                                                    :class="allowancesViewMode === 'room'
                                                        ? 'bg-white dark:bg-[#191e3a] text-success shadow-sm'
                                                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'"
                                                    @click="allowancesViewMode = 'room'">
                                                    Room view
                                                </button>
                                                <button type="button"
                                                    class="relative px-5 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 min-w-[6.5rem] sm:min-w-[8rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-success focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#121c32]"
                                                    :class="allowancesViewMode === 'category'
                                                        ? 'bg-white dark:bg-[#191e3a] text-success shadow-sm'
                                                        : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'"
                                                    @click="allowancesViewMode = 'category'">
                                                    Category view
                                                </button>
                                            </div>
                                        </div>

                                        <template v-if="allowancesViewMode === 'room'">
                                        <div v-for="(room, roomIndex) in project.rooms" :key="roomIndex" class="mb-8">
                                            <!-- Room Header -->
                                            <div class="bg-[#D1D4D7] p-4 rounded-t-lg">
                                                <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-start sm:justify-between gap-3">
                                                    <div class="text-lg font-semibold">
                                                        Room {{ roomIndex + 1 }}: {{ room.type || 'No Type' }} - {{
                                                            room.roomName || 'No Name' }} ({{
                                                            room.serviceType || 'No Service' }})
                                                        <div class="text-sm">Total: ${{ calculateRoomTotal(room).toFixed(2)
                                                        }}</div>
                                                    </div>
                                                    <div class="flex items-center gap-2 text-sm shrink-0">
                                                        <span
                                                            class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                        <input :id="`bulk-delta-allow-room-${roomIndex}`" type="number"
                                                            step="0.1" class="form-input w-24 h-9 py-1" placeholder="Delta %"
                                                            aria-label="Apply delta percent to all line items in this room"
                                                            @change="applyBulkDeltaToRoomItems(room, ($event.target as HTMLInputElement).value)" />
                                                    </div>
                                                </div>
                                            </div>

                                            <!-- Room Items Table -->
                                            <div class="bg-[#f1f2f3] p-4 rounded-b-lg">
                                                <div class="overflow-x-auto">
                                                    <table class="min-w-full divide-y divide-gray-200">
                                                        <thead class="bg-gray-50">
                                                            <tr>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Item</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Category</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Subcategory</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                                                                    Price</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Qty</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                                                                    Delta %</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Total</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-64">
                                                                    Notes</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody class="bg-white divide-y divide-gray-200">
                                                            <!-- Regular Items -->
                                                            <template v-for="(category, catIndex) in room.categories"
                                                                :key="`cat-${catIndex}`">
                                                                <template
                                                                    v-for="(subcategory, subIndex) in category.subcategories"
                                                                    :key="`sub-${subIndex}`">
                                                                    <template
                                                                        v-for="(item, itemIndex) in subcategory.items"
                                                                        :key="`item-${itemIndex}`">
                                                                        <tr v-if="room.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            class="hover:bg-gray-50">
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                item.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                category.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                subcategory.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="room.itemDetails[lineItemDetailKey(item.itemId)].price"
                                                                                    class="form-input w-full" min="0"
                                                                                    step="0.01"
                                                                                    @change="updateItemTotal(room, item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="room.itemDetails[lineItemDetailKey(item.itemId)].quantity"
                                                                                    class="form-input w-16" min="1"
                                                                                    @change="updateItemTotal(room, item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number" step="0.1"
                                                                                    v-model="room.itemDetails[lineItemDetailKey(item.itemId)].delta"
                                                                                    class="form-input w-full min-w-[4.5rem]"
                                                                                    @change="updateItemTotal(room, item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                ${{ calculateItemTotal(room,
                                                                                    item.itemId).toFixed(2) }}
                                                                            </td>
                                                                            <td class="px-4 py-2">
                                                                                <input type="text"
                                                                                    v-model="room.itemDetails[lineItemDetailKey(item.itemId)].notes"
                                                                                    class="form-input w-full"
                                                                                    placeholder="Notes">
                                                                            </td>
                                                                        </tr>
                                                                    </template>
                                                                </template>
                                                            </template>

                                                            <!-- Custom Items Section -->
                                                            <tr v-if="Object.keys(getCustomItems(room)).length > 0">
                                                                <td colspan="8"
                                                                    class="px-4 py-2 font-semibold bg-gray-100">Custom
                                                                    Items</td>
                                                            </tr>
                                                            <template
                                                                v-for="([itemId, item], index) in Object.entries(getCustomItems(room))"
                                                                :key="`custom-${index}`">
                                                                <tr class="hover:bg-gray-50">
                                                                    <td class="px-4 py-2 whitespace-nowrap">
                                                                        <input type="text" v-model="item.name"
                                                                            class="form-input w-full"
                                                                            placeholder="Item name">
                                                                    </td>
                                                                    <td class="px-4 py-2 whitespace-nowrap">
                                                                        Miscellaneous</td>
                                                                    <td class="px-4 py-2 whitespace-nowrap">Custom</td>
                                                                    <td class="px-4 py-2 whitespace-nowrap">
                                                                        <input type="number" v-model="item.price"
                                                                            class="form-input w-full" min="0"
                                                                            step="0.01">
                                                                    </td>
                                                                    <td class="px-4 py-2 whitespace-nowrap">
                                                                        <input type="number" v-model="item.quantity"
                                                                            class="form-input w-16" min="1">
                                                                    </td>
                                                                    <td class="px-4 py-2 whitespace-nowrap">
                                                                        <input type="number" step="0.1"
                                                                            v-model="item.delta"
                                                                            class="form-input w-full min-w-[4.5rem]">
                                                                    </td>
                                                                    <td class="px-4 py-2 whitespace-nowrap">
                                                                        ${{ lineTotalWithDelta(item).toFixed(2) }}
                                                                    </td>
                                                                    <td class="px-4 py-2">
                                                                        <input type="text" v-model="item.notes"
                                                                            class="form-input w-full"
                                                                            placeholder="Notes">
                                                                    </td>
                                                                </tr>
                                                            </template>

                                                            <tr v-if="!Object.keys(room.selectedItems).length && Object.keys(getCustomItems(room)).length === 0"
                                                                class="text-gray-500">
                                                                <td colspan="8" class="px-4 py-4 text-center">No items
                                                                    selected for this room</td>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>
                                        </template>

                                        <!-- By category: one chunk per category (room line items only) -->
                                        <template v-else>
                                            <template v-for="group in allowancesByCategoryGroups"
                                                :key="`allow-cat-${group.categoryId}`">
                                                <div class="mb-8">
                                                    <div class="bg-[#D1D4D7] p-4 rounded-t-lg">
                                                        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-start sm:justify-between gap-3">
                                                            <div>
                                                                <div class="text-lg font-semibold">{{ group.categoryName }}
                                                                </div>
                                                                <div class="text-sm">Total: ${{
                                                                    calculateAllowancesCategoryChunkTotal(group.rows).toFixed(2)
                                                                    }}</div>
                                                            </div>
                                                            <div class="flex items-center gap-2 text-sm shrink-0">
                                                                <span
                                                                    class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                                <input :id="`bulk-delta-allow-cat-${group.categoryId}`"
                                                                    type="number" step="0.1"
                                                                    class="form-input w-24 h-9 py-1" placeholder="Delta %"
                                                                    aria-label="Apply delta percent to all rows in this category"
                                                                    @change="applyBulkDeltaToAllowancesCategoryGroup(group, ($event.target as HTMLInputElement).value)" />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div class="bg-[#f1f2f3] p-4 rounded-b-lg">
                                                        <div class="overflow-x-auto">
                                                            <table class="min-w-full divide-y divide-gray-200">
                                                                <thead class="bg-gray-50">
                                                                    <tr>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                            Item</th>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                            Room</th>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                            Subcategory</th>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                                                                            Price</th>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                            Qty</th>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                                                                            Delta %</th>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                            Total</th>
                                                                        <th
                                                                            class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-64">
                                                                            Notes</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody class="bg-white divide-y divide-gray-200">
                                                                    <template v-for="(row, rIdx) in group.rows"
                                                                        :key="`acr-${group.categoryId}-${row.roomIndex}-${row.itemKey}-${rIdx}`">
                                                                        <tr v-if="!row.isCustom"
                                                                            class="hover:bg-gray-50">
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                row.catalogItemName }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">Room
                                                                                {{ row.roomIndex + 1 }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                row.subcategoryName }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="row.room.itemDetails[row.itemKey].price"
                                                                                    class="form-input w-full" min="0"
                                                                                    step="0.01"
                                                                                    @change="updateItemTotal(row.room, row.itemKey)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="row.room.itemDetails[row.itemKey].quantity"
                                                                                    class="form-input w-16" min="1"
                                                                                    @change="updateItemTotal(row.room, row.itemKey)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number" step="0.1"
                                                                                    v-model="row.room.itemDetails[row.itemKey].delta"
                                                                                    class="form-input w-full min-w-[4.5rem]"
                                                                                    @change="updateItemTotal(row.room, row.itemKey)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                ${{ calculateItemTotal(row.room,
                                                                                    row.itemKey).toFixed(2) }}
                                                                            </td>
                                                                            <td class="px-4 py-2">
                                                                                <input type="text"
                                                                                    v-model="row.room.itemDetails[row.itemKey].notes"
                                                                                    class="form-input w-full"
                                                                                    placeholder="Notes">
                                                                            </td>
                                                                        </tr>
                                                                        <tr v-else class="hover:bg-gray-50">
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="text"
                                                                                    v-model="row.room.itemDetails[row.itemKey].name"
                                                                                    class="form-input w-full"
                                                                                    placeholder="Item name">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">Room
                                                                                {{ row.roomIndex + 1 }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                row.subcategoryName }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="row.room.itemDetails[row.itemKey].price"
                                                                                    class="form-input w-full" min="0"
                                                                                    step="0.01">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="row.room.itemDetails[row.itemKey].quantity"
                                                                                    class="form-input w-16" min="1">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number" step="0.1"
                                                                                    v-model="row.room.itemDetails[row.itemKey].delta"
                                                                                    class="form-input w-full min-w-[4.5rem]">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                ${{ lineTotalWithDelta(row.room.itemDetails[row.itemKey]).toFixed(2)
                                                                                }}
                                                                            </td>
                                                                            <td class="px-4 py-2">
                                                                                <input type="text"
                                                                                    v-model="row.room.itemDetails[row.itemKey].notes"
                                                                                    class="form-input w-full"
                                                                                    placeholder="Notes">
                                                                            </td>
                                                                        </tr>
                                                                    </template>
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                </div>
                                            </template>
                                            <div v-if="allowancesByCategoryGroups.length === 0"
                                                class="text-gray-500 py-6 text-center mb-8">
                                                No line items selected across rooms.
                                            </div>
                                        </template>

                                        <!-- Finish Details Table -->
                                        <div v-if="Object.keys(project.finishDetails.selectedItems).length > 0"
                                            class="mb-8">
                                            <div class="bg-[#D1D4D7] p-4 rounded-t-lg">
                                                <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-start sm:justify-between gap-3">
                                                    <div class="text-lg font-semibold">Finish Details</div>
                                                    <div class="flex items-center gap-2 text-sm shrink-0">
                                                        <span
                                                            class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                        <input id="bulk-delta-allow-fd-all" type="number" step="0.1"
                                                            class="form-input w-24 h-9 py-1" placeholder="Delta %"
                                                            aria-label="Apply delta percent to all finish details lines"
                                                            @change="applyBulkDeltaToFinishDetailsAll(($event.target as HTMLInputElement).value)" />
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="bg-[#f1f2f3] p-4 rounded-b-lg">
                                                <div class="overflow-x-auto">
                                                    <table class="min-w-full divide-y divide-gray-200">
                                                        <thead class="bg-gray-50">
                                                            <tr>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Item</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Category</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Subcategory</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                                                                    Price</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Qty</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                                                                    Delta %</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Total</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-64">
                                                                    Notes</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody class="bg-white divide-y divide-gray-200">
                                                            <template
                                                                v-for="(category, catIndex) in finishDetailsCategories"
                                                                :key="`fd-cat-${catIndex}`">
                                                                <template
                                                                    v-for="(subcategory, subIndex) in category.subcategories"
                                                                    :key="`fd-sub-${subIndex}`">
                                                                    <template
                                                                        v-for="(item, itemIndex) in subcategory.items"
                                                                        :key="`fd-item-${itemIndex}`">
                                                                        <tr v-if="project.finishDetails.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            class="hover:bg-gray-50">
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                item.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                category.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                subcategory.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)].price"
                                                                                    class="form-input w-full" min="0"
                                                                                    step="0.01"
                                                                                    @change="updateFinishDetailsItemTotal(item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)].quantity"
                                                                                    class="form-input w-16" min="1"
                                                                                    @change="updateFinishDetailsItemTotal(item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number" step="0.1"
                                                                                    v-model="project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)].delta"
                                                                                    class="form-input w-full min-w-[4.5rem]"
                                                                                    @change="updateFinishDetailsItemTotal(item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                ${{
                                                                                    calculateFinishDetailsItemTotal(item.itemId).toFixed(2)
                                                                                }}
                                                                            </td>
                                                                            <td class="px-4 py-2">
                                                                                <input type="text"
                                                                                    v-model="project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)].notes"
                                                                                    class="form-input w-full"
                                                                                    placeholder="Notes">
                                                                            </td>
                                                                        </tr>
                                                                    </template>
                                                                </template>
                                                            </template>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Design Project Management Table -->
                                        <div v-if="Object.keys(project.designProjectManagement.selectedItems).length > 0"
                                            class="mb-8">
                                            <div class="bg-[#D1D4D7] p-4 rounded-t-lg">
                                                <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-start sm:justify-between gap-3">
                                                    <div class="text-lg font-semibold">Design Project Management</div>
                                                    <div class="flex items-center gap-2 text-sm shrink-0">
                                                        <span
                                                            class="text-xs sm:text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">Enter</span>
                                                        <input id="bulk-delta-allow-dpm-all" type="number" step="0.1"
                                                            class="form-input w-24 h-9 py-1" placeholder="Delta %"
                                                            aria-label="Apply delta percent to all design PM lines"
                                                            @change="applyBulkDeltaToDesignPmAll(($event.target as HTMLInputElement).value)" />
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="bg-[#f1f2f3] p-4 rounded-b-lg">
                                                <div class="overflow-x-auto">
                                                    <table class="min-w-full divide-y divide-gray-200">
                                                        <thead class="bg-gray-50">
                                                            <tr>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Item</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Category</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Subcategory</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                                                                    Price</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Qty</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-28">
                                                                    Delta %</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                    Total</th>
                                                                <th
                                                                    class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-64">
                                                                    Notes</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody class="bg-white divide-y divide-gray-200">
                                                            <template
                                                                v-for="(category, catIndex) in designProjectManagementCategories"
                                                                :key="`dpm-cat-${catIndex}`">
                                                                <template
                                                                    v-for="(subcategory, subIndex) in category.subcategories"
                                                                    :key="`dpm-sub-${subIndex}`">
                                                                    <template
                                                                        v-for="(item, itemIndex) in subcategory.items"
                                                                        :key="`dpm-item-${itemIndex}`">
                                                                        <tr v-if="project.designProjectManagement.selectedItems[lineItemDetailKey(item.itemId)]"
                                                                            class="hover:bg-gray-50">
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                item.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                category.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">{{
                                                                                subcategory.name }}</td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)].price"
                                                                                    class="form-input w-full" min="0"
                                                                                    step="0.01"
                                                                                    @change="updateDesignProjectManagementItemTotal(item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number"
                                                                                    v-model="project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)].quantity"
                                                                                    class="form-input w-16" min="1"
                                                                                    @change="updateDesignProjectManagementItemTotal(item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                <input type="number" step="0.1"
                                                                                    v-model="project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)].delta"
                                                                                    class="form-input w-full min-w-[4.5rem]"
                                                                                    @change="updateDesignProjectManagementItemTotal(item.itemId)">
                                                                            </td>
                                                                            <td class="px-4 py-2 whitespace-nowrap">
                                                                                ${{
                                                                                    calculateDesignProjectManagementItemTotal(item.itemId).toFixed(2)
                                                                                }}
                                                                            </td>
                                                                            <td class="px-4 py-2">
                                                                                <input type="text"
                                                                                    v-model="project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)].notes"
                                                                                    class="form-input w-full"
                                                                                    placeholder="Notes">
                                                                            </td>
                                                                        </tr>
                                                                    </template>
                                                                </template>
                                                            </template>
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Total Summary -->
                                        <div class="mt-6 bg-white p-4 rounded-lg border">
                                            <div class="text-lg font-semibold mb-4">Allowances Summary</div>

                                            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <!-- Rooms Total -->
                                                <div class="border rounded p-4">
                                                    <div class="text-md font-medium mb-2">Rooms</div>
                                                    <div v-for="(room, index) in project.rooms"
                                                        :key="`summary-room-${index}`"
                                                        class="flex justify-between py-1 border-b">
                                                        <span>Room {{ index + 1 }}: {{ room.roomName }}</span>
                                                        <span>${{ calculateRoomTotal(room).toFixed(2) }}</span>
                                                    </div>
                                                    <div class="flex justify-between font-medium mt-2 pt-2 border-t">
                                                        <span>Subtotal</span>
                                                        <span>${{ calculateRoomsSubtotal().toFixed(2) }}</span>
                                                    </div>
                                                </div>

                                                <!-- Additional Services -->
                                                <div class="border rounded p-4">
                                                    <div class="text-md font-medium mb-2">Additional Services</div>
                                                    <div class="flex justify-between py-1 border-b">
                                                        <span>Finish Details</span>
                                                        <span>${{ calculateFinishDetailsTotal().toFixed(2) }}</span>
                                                    </div>
                                                    <div class="flex justify-between py-1 border-b">
                                                        <span>Design Project Management</span>
                                                        <span>${{ calculateDesignProjectManagementTotal().toFixed(2)
                                                        }}</span>
                                                    </div>
                                                    <div class="flex justify-between font-medium mt-2 pt-2 border-t">
                                                        <span>Subtotal</span>
                                                        <span>${{ (calculateFinishDetailsTotal() +
                                                            calculateDesignProjectManagementTotal()).toFixed(2)
                                                        }}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <!-- Grand Total -->
                                            <div class="mt-6 p-4 bg-gray-50 rounded border">
                                                <div class="flex justify-between text-lg font-bold">
                                                    <span>Grand Total</span>
                                                    <span>${{ calculateGrandTotal().toFixed(2) }}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div v-else class="text-gray-500 py-8 text-center">
                                        No rooms added yet. Please add rooms in the "Add Project Detail" tab.
                                    </div>
                                </div>
                            </TabPanel>
                            <!-- Inside the TabPanels section, within TabPanel for Documents (3rd tab) -->
                            <TabPanel>
                                <div class="mt-8 px-4">
                                    <div class="flex flex-col space-y-4">
                                        <!-- Checkboxes for Notes and Quantity -->
                                        <div class="flex items-center space-x-4">
                                            <input type="checkbox" id="showNotes" v-model="addNotes"
                                                class="form-checkbox" />
                                            <label for="showNotes" class="text-sm font-medium">Show Notes</label>
                                        </div>
                                        <div class="flex items-center space-x-4">
                                            <input type="checkbox" id="showQuantity" v-model="addQuantity"
                                                class="form-checkbox" />
                                            <label for="showQuantity" class="text-sm font-medium">Show Quantity</label>
                                        </div>
                                        <div class="flex items-center space-x-4">
                                            <input type="checkbox" id="addHours" v-model="addHours"
                                                class="form-checkbox" />
                                            <label for="addHours" class="text-sm font-medium">Add Hours</label>
                                        </div>
                                        <div class="flex items-center space-x-4">
                                            <input type="checkbox" id="addPricing" v-model="addPricing"
                                                class="form-checkbox" />
                                            <label for="addPricing" class="text-sm font-medium">Add Allowances</label>
                                        </div>


                                        <!-- Generate Invoice Button -->
                                        <button type="button" class="btn btn-success w-full gap-2"
                                            @click="generateInvoiceForProject" :disabled="isGeneratingInvoice">
                                            <icon-save class="ltr:mr-2 rtl:ml-2 shrink-0" />
                                            {{ isGeneratingInvoice ? 'Generating...' : 'Generate Proposal' }}
                                        </button>

                                        <!-- Inside the Documents TabPanel -->
                                        <div class="mt-8 border border-[#D1D4D7] rounded-lg overflow-hidden">
                                            <div class="bg-[#D1D4D7] p-4">
                                                <div class="text-lg font-semibold">Send Proposal via Email</div>
                                            </div>

                                            <div class="p-4 bg-[#f1f2f3] space-y-4">
                                                <!-- Email Options -->
                                                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <div class="flex items-center space-x-2">
                                                        <input type="checkbox" id="emailAddNotes"
                                                            v-model="emailOptions.addNotes" class="form-checkbox" />
                                                        <label for="emailAddNotes" class="text-sm font-medium">Add
                                                            Notes</label>
                                                    </div>
                                                    <div class="flex items-center space-x-2">
                                                        <input type="checkbox" id="emailAddQuantity"
                                                            v-model="emailOptions.addQuantity" class="form-checkbox" />
                                                        <label for="emailAddQuantity" class="text-sm font-medium">Add
                                                            Quantities</label>
                                                    </div>
                                                    <div class="flex items-center space-x-2">
                                                        <input type="checkbox" id="emailAddHours"
                                                            v-model="emailOptions.addHours" class="form-checkbox" />
                                                        <label for="emailAddHours" class="text-sm font-medium">Add
                                                            Hours</label>
                                                    </div>
                                                    <div class="flex items-center space-x-2">
                                                        <input type="checkbox" id="emailAddPricing"
                                                            v-model="emailOptions.addPricing" class="form-checkbox" />
                                                        <label for="emailAddPricing" class="text-sm font-medium">Add
                                                            Allowances</label>
                                                    </div>
                                                </div>

                                                <!-- Recipient and Content -->
                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Recipient Email</label>
                                                    <input type="email" v-model="emailData.to" class="form-input"
                                                        placeholder="Enter recipient email" required />
                                                </div>

                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Subject</label>
                                                    <input type="text" v-model="emailData.subject" class="form-input"
                                                        placeholder="Email subject" required />
                                                </div>

                                                <div class="flex flex-col">
                                                    <label class="text-sm font-medium mb-1">Message</label>
                                                    <textarea v-model="emailData.body"
                                                        class="form-textarea min-h-[120px]"
                                                        placeholder="Enter your email message" required></textarea>
                                                </div>

                                                <!-- Send Button and Status Message -->
                                                <div class="flex items-center justify-between">
                                                    <button type="button" class="btn btn-primary gap-2"
                                                        @click="sendProjectEmail" :disabled="isSendingEmail">
                                                        <icon-send class="ltr:mr-2 rtl:ml-2 shrink-0" />
                                                        {{ isSendingEmail ? 'Sending...' : 'Send Email' }}
                                                    </button>

                                                    <div v-if="emailStatus.message"
                                                        :class="['text-sm', emailStatus.success ? 'text-success' : 'text-danger']">
                                                        {{ emailStatus.message }}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </TabPanel>
                            <TabPanel>
                                <div class="mt-8 px-4">
                                    <div class="panel">
                                        <div class="flex items-center justify-between mb-5">
                                            <h5 class="font-semibold text-lg">Client Responses</h5>
                                        </div>
                                        <div class="table-responsive">
                                            <table class="table-striped">
                                                <thead>
                                                    <tr>
                                                        <th>Date & Time</th>
                                                        <th>Email</th>
                                                        <th>Status</th>
                                                        <th>Notes</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <template v-if="clientResponses.length > 0">
                                                        <tr v-for="(response, index) in clientResponses" :key="index">
                                                            <td>{{ formatDateTime(response.createdAt) }}</td>
                                                            <td>{{ response.email }}</td>
                                                            <td>
                                                                <span
                                                                    :class="['badge', response.status === 'accepted' ? 'badge-outline-success' : 'badge-outline-danger']">
                                                                    {{ response.status }}
                                                                </span>
                                                            </td>
                                                            <td>{{ response.notes || 'No notes provided' }}</td>
                                                        </tr>
                                                    </template>
                                                    <tr v-else>
                                                        <td colspan="4" class="text-center py-4">No client responses yet
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </TabPanel>
                        </TabPanels>
                    </TabGroup>
                </div>
            </div>
            <!-- Right sidebar column -->
            <div class="xl:w-64 w-full xl:mt-0 mt-6 relative">
                <!-- Inside the right sidebar panel where the save button is located -->
                <div class="panel sticky top-[4.5rem] z-10 bg-white shadow-md mb-2">
                    <div class="grid xl:grid-cols-1 lg:grid-cols-4 sm:grid-cols-2 grid-cols-1 gap-4">
                        <button v-if="canEditProjects()" type="button" class="btn btn-success w-full gap-2"
                            @click="submitForm" :disabled="isSaving">
                            <icon-save class="ltr:mr-2 rtl:ml-2 shrink-0" />
                            {{ isSaving ? 'Saving...' : 'Save' }}
                        </button>

                        <!-- Add this new button for creating tasks -->
                        <button v-if="canEditProjects() && canCreateTasks() && !isTaskCreated" type="button"
                            class="btn btn-primary w-full gap-2" @click="createTasks" :disabled="isCreatingTasks">
                            <icon-save class="ltr:mr-2 rtl:ml-2 shrink-0" />
                            {{ isCreatingTasks ? 'Creating...' : 'Create Tasks' }}
                        </button>
                    </div>
                    <div v-if="saveStatus.message"
                        :class="['text-sm', saveStatus.success ? 'text-success' : 'text-danger']">
                        {{ saveStatus.message }}
                    </div>
                    <!-- Add status message for tasks creation -->
                    <div v-if="taskStatus.message"
                        :class="['text-sm', taskStatus.success ? 'text-success' : 'text-danger']">
                        {{ taskStatus.message }}
                    </div>
                </div>

                <!-- Scrollable project summary content below -->
                <div class="panel mb-5 overflow-y-auto" :style="{ 'max-height': 'calc(100vh - 180px)' }">
                    <!-- Adjusted height -->
                    <p>Project Summary</p>
                    <div v-if="roomSummary.length > 0" class="mt-4">
                        <div v-for="(room, index) in roomSummary" :key="index"
                            class="mb-3 p-3 border rounded cursor-pointer hover:bg-gray-100"
                            @click="scrollToRoom(index)">
                            <div class="flex justify-between items-center">
                                <div>
                                    <p class="font-semibold">Room {{ index + 1 }}</p>
                                    <p><b>Type: </b>{{ room.type }}</p>
                                    <p><b>Name: </b>{{ room.roomName }}</p>
                                    <p><b>Service Type: </b>{{ room.serviceType }}</p>
                                </div>
                                <button @click.stop="removeRoom(index)" class="btn btn-danger btn-sm">
                                    Remove
                                </button>
                            </div>
                        </div>
                    </div>
                    <div v-else class="mt-4 text-gray-500">
                        No rooms added yet.
                    </div>
                </div>
            </div>
        </div>
    </div>
    <!-- Confirmation Modal -->
    <TransitionRoot appear :show="isConfirmModalOpen" as="template">
        <Dialog as="div" @close="isConfirmModalOpen = false" class="relative z-[51]">
            <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0" enter-to="opacity-100"
                leave="duration-200 ease-in" leave-from="opacity-100" leave-to="opacity-0">
                <div class="fixed inset-0 bg-black bg-opacity-50" />
            </TransitionChild>

            <div class="fixed inset-0 overflow-y-auto">
                <div class="flex min-h-full items-center justify-center p-4 text-center">
                    <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0 scale-95"
                        enter-to="opacity-100 scale-100" leave="duration-200 ease-in" leave-from="opacity-100 scale-100"
                        leave-to="opacity-0 scale-95">
                        <DialogPanel
                            class="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 text-left align-middle shadow-xl transition-all dark:bg-gray-700">
                            <DialogTitle as="h3" class="text-lg font-medium leading-6 text-gray-900 dark:text-white">
                                Confirm Task Creation
                            </DialogTitle>
                            <div class="mt-4">
                                <p class="text-sm text-gray-500 dark:text-gray-300">
                                    Once tasks are created, you won't be able to create them again and this button will
                                    disappear.
                                    Are you sure you want to proceed?
                                </p>
                            </div>

                            <div class="mt-6 flex justify-end space-x-3">
                                <button type="button" class="btn btn-outline-danger"
                                    @click="isConfirmModalOpen = false">
                                    Cancel
                                </button>
                                <button type="button" class="btn btn-primary" @click="confirmCreateTasks">
                                    Yes, Create Tasks
                                </button>
                            </div>
                        </DialogPanel>
                    </TransitionChild>
                </div>
            </div>
        </Dialog>
    </TransitionRoot>
</template>


<script lang="ts" setup>
import api from '@/services/request-interceptor';
import { ref, onMounted, watch, nextTick, computed } from 'vue';
import { useMeta } from '@/composables/use-meta';
import { TabGroup, TabList, Tab, TabPanels, TabPanel } from '@headlessui/vue';
import { useRoute } from 'vue-router';
import IconX from '@/components/icon/icon-x.vue';
import IconSave from '@/components/icon/icon-save.vue';
import IconSend from '@/components/icon/icon-send.vue';
import IconEye from '@/components/icon/icon-eye.vue';
import IconDownload from '@/components/icon/icon-download.vue';
import { reactive } from "vue";
import Multiselect from "@suadelabs/vue3-multiselect";
import "@suadelabs/vue3-multiselect/dist/vue3-multiselect.css";
import { useRouter } from 'vue-router';
import { canEditProjects, canCreateTasks } from '@/utils/permissions';
import {
    TransitionRoot,
    TransitionChild,
    Dialog,
    DialogPanel,
    DialogTitle,
} from '@headlessui/vue';

const MISC_CATEGORY_ID = '79';
const MISC_SUBCATEGORY_ID = '80';
// Define types (unchanged)
interface Client {
    name: string;
    email: string;
    name2: string;
    email2: string;
    address: string;
    siteAddress: string;
    phone: string;
    phone2: string;
    notes: string;
    projectName: string;
    hourlyRate: number;
}

interface ItemDetails {
    id?: number; // Add this line
    itemId: string;
    categoryId: string;
    subcategoryId: string;
    name: string;
    price: number;
    quantity: number;
    notes: string;
    /** Percentage adjustment: +2 = +2%, -5 = -5%, 0 = none */
    delta: number;
}

interface RulesConfirmation {
    inspirationBoard: boolean;
    cadOnly: boolean;
    noCad: boolean;
    elevations: boolean;
    rcpSwitchPlan: boolean;
    ordering: boolean;
}

interface Rules {
    inspo: string;
    cad: string;
    cadEdits: string;
    design: string;
    designEdits: string;
    links: string;
    customQuotes: string;
    ordering: string;
    elevations: string;
    elevationsEdits: string;
    rcpSwitchPlan: string;
    tileSpreadsheet: string;
    hardwareMap: string;
    paintMap: string;
    slabShopping: string;
    projectManagement: string;
}

interface Room {
    id?: string;
    sequence: number;
    type: string | null;
    roomName: string | null;
    serviceType: string | null;
    expanded: boolean;
    expandedCategories: number[];
    selectedItems: Record<string, boolean>;
    itemDetails: Record<string, ItemDetails>;
    rulesConfirmation: RulesConfirmation;
    rules: Rules;
    categories: Category[];
    notes: string;
    hoursDelta: number;
    isIncluded: boolean; // Add this line
}


interface ProjectRules {
    finishDetails: string;
    designProjectManagement: string;
}

interface ProjectAdditionalTasks {
    measuringConsultant: string;
    midProjectConstructionCheck: string;
    electricalWalkThrough: string;
    kickoffMeeting: string;
    projectCloseOut: string;
    twoDLayouts: string;
}


interface Project {
    client: Client;
    rooms: Room[];
    finishDetails: {
        selectedItems: Record<string, boolean>;
        itemDetails: Record<string, ItemDetails>;
    };
    designProjectManagement: {
        selectedItems: Record<string, boolean>;
        itemDetails: Record<string, ItemDetails>;
    };
    projectRules: ProjectRules;
    projectAdditionalTasks: ProjectAdditionalTasks;
    designProjectManagementPercentage: number;
}
interface Category {
    categoryId: string;
    name: string;
    subcategories: Subcategory[];
}

interface Subcategory {
    subcategoryId: string;
    name: string;
    items: Item[];
}

interface Item {
    itemId: string;
    name: string;
    price: number;
    delta?: number | null;
}

const deltaFromApi = (v: unknown): number => {
    if (v === null || v === undefined || v === '') return 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

/** Stable key for itemDetails / selectedItems (catalog + API may mix number/string itemId) */
const lineItemDetailKey = (itemId: string | number | null | undefined): string => {
    if (itemId === null || itemId === undefined || itemId === '') return '';
    return String(itemId);
};

/** Line subtotal before delta */
const lineBaseAmount = (price: number, quantity: number): number =>
    (Number(price) || 0) * (Number(quantity) || 1);

/** (price × qty) + percentage adjustment */
const lineTotalWithDelta = (item: Pick<ItemDetails, 'price' | 'quantity' | 'delta'>): number => {
    const base = lineBaseAmount(item.price, item.quantity);
    const d = item.delta == null || item.delta === ('' as unknown as number) ? 0 : Number(item.delta);
    const deltaPct = Number.isFinite(d) ? d : 0;
    return base + base * (deltaPct / 100);
};

const parseBulkDeltaPercent = (raw: string): number => {
    if (raw === '' || raw == null) return 0;
    const n = parseFloat(String(raw));
    return Number.isFinite(n) ? n : 0;
};

// Add to your interfaces
interface ClientResponse {
    id: number;
    email: string;
    status: 'accepted' | 'rejected';
    notes: string;
    createdAt: string;
    updatedAt: string | null;
    projectId: number;
}
// Add to your reactive state
const clientResponses = ref<ClientResponse[]>([]);

const currentProjectId = computed(() => route.params.projectId as string | undefined);
const isConfirmModalOpen = ref(false);

// Add this method to fetch client responses
const fetchClientResponses = async () => {
    try {
        const response = await api.get(`/api/v1/projects/${projectId}/responses`);
        clientResponses.value = response.data; // Assuming the response is an array of responses
    } catch (error) {
        console.error('Error fetching client responses:', error);
    }
};



const formatDateTime = (dateString: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

// Add this method to view response details
const viewResponseDetails = (response: ClientResponse) => {
    // You can implement a modal or redirect to a details page
    alert(`Response Details:\nStatus: ${response.status}\nDate: ${formatDateTime(response.createdAt)}\nNotes: ${response.notes || 'None'}`);
};

const project = reactive<Project>({
    client: {
        projectName: '',
        name: '',
        email: '',
        name2: '',
        email2: '',
        address: '',
        siteAddress: '',
        phone: '',
        phone2: '',
        notes: '',
        hourlyRate: 0
    },
    rooms: [],
    finishDetails: {
        selectedItems: {},
        itemDetails: {}
    },
    designProjectManagement: {
        selectedItems: {},
        itemDetails: {}
    },
    projectRules: {
        finishDetails: "",
        designProjectManagement: ""
    },
    projectAdditionalTasks: {
        measuringConsultant: "",
        midProjectConstructionCheck: "",
        electricalWalkThrough: "",
        kickoffMeeting: "",
        projectCloseOut: "",
        twoDLayouts: ""
    },
    designProjectManagementPercentage: 7 // Initialize to 0
});

const isLoading = ref(false); // Controls loader visibility
const isSaving = ref(false); // Controls save button state
const roomSummary = ref<Room[]>([]);
const categories = reactive<Category[]>([]); // Ensure categories is always an array
const roomOptions = ref<string[]>([]);
const serviceTypeOptions = ref<string[]>(["Construction Service", "Furnishing Service"]);

const router = useRouter();
const route = useRoute();
let projectId = route.params.projectId as string;

const addNotes = ref(false); // Controls whether to include notes in the invoice
const addQuantity = ref(false); // Controls whether to include quantity in the invoice
const addHours = ref(false);
const addPricing = ref(false);
/** Allowances tab: line-item table grouping (UI only; does not change save/API) */
const allowancesViewMode = ref<'room' | 'category'>('room');

interface AllowanceCategoryRow {
    room: Room;
    roomIndex: number;
    itemKey: string;
    isCustom: boolean;
    catalogItemName: string;
    subcategoryName: string;
}

interface AllowanceCategoryGroup {
    categoryId: string;
    categoryName: string;
    rows: AllowanceCategoryRow[];
}

const allowancesByCategoryGroups = computed((): AllowanceCategoryGroup[] => {
    const map = new Map<string, { categoryName: string; rows: AllowanceCategoryRow[] }>();

    const pushRow = (categoryId: string, categoryName: string, row: AllowanceCategoryRow) => {
        let g = map.get(categoryId);
        if (!g) {
            g = { categoryName, rows: [] };
            map.set(categoryId, g);
        }
        g.rows.push(row);
    };

    project.rooms.forEach((room, roomIndex) => {
        for (const category of room.categories || []) {
            const cid = String(category.categoryId);
            const cname = category.name;
            for (const subcategory of category.subcategories || []) {
                for (const item of subcategory.items || []) {
                    const id = item.itemId;
                    if (!room.selectedItems[id] && !room.selectedItems[String(id)]) {
                        continue;
                    }
                    const itemKey = String(id);
                    if (!room.itemDetails[itemKey]) {
                        continue;
                    }
                    pushRow(cid, cname, {
                        room,
                        roomIndex,
                        itemKey,
                        isCustom: false,
                        catalogItemName: item.name,
                        subcategoryName: subcategory.name,
                    });
                }
            }
        }

        const customEntries = Object.entries(getCustomItems(room));
        for (const [itemKey] of customEntries) {
            pushRow(MISC_CATEGORY_ID, 'Miscellaneous', {
                room,
                roomIndex,
                itemKey,
                isCustom: true,
                catalogItemName: '',
                subcategoryName: 'Custom',
            });
        }
    });

    return Array.from(map.entries())
        .map(([categoryId, v]) => ({
            categoryId,
            categoryName: v.categoryName,
            rows: v.rows,
        }))
        .sort((a, b) => a.categoryName.localeCompare(b.categoryName));
});

const applyBulkDeltaToRoomItems = (room: Room, raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const key of Object.keys(room.itemDetails)) {
        const det = room.itemDetails[key];
        if (det) det.delta = d;
    }
};

/** Section-wide delta % apply for Miscellaneous / custom lines only (same room) */
const applyBulkDeltaToRoomMiscItems = (room: Room, raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const key of Object.keys(room.itemDetails)) {
        const det = room.itemDetails[key];
        if (det && det.categoryId == MISC_CATEGORY_ID && det.subcategoryId == MISC_SUBCATEGORY_ID) {
            det.delta = d;
        }
    }
};

const applyBulkDeltaToRoomCategory = (room: Room, category: Category, raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const sub of category.subcategories || []) {
        for (const it of sub.items || []) {
            const k = lineItemDetailKey(it.itemId);
            if (room.selectedItems[k] && room.itemDetails[k]) {
                room.itemDetails[k].delta = d;
            }
        }
    }
};

const applyBulkDeltaToFinishDetailsCategory = (category: Category, raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const sub of category.subcategories || []) {
        for (const it of sub.items || []) {
            const k = lineItemDetailKey(it.itemId);
            if (project.finishDetails.selectedItems[k] && project.finishDetails.itemDetails[k]) {
                project.finishDetails.itemDetails[k].delta = d;
            }
        }
    }
};

const applyBulkDeltaToDesignPmCategory = (category: Category, raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const sub of category.subcategories || []) {
        for (const it of sub.items || []) {
            const k = lineItemDetailKey(it.itemId);
            if (project.designProjectManagement.selectedItems[k] && project.designProjectManagement.itemDetails[k]) {
                project.designProjectManagement.itemDetails[k].delta = d;
            }
        }
    }
};

const applyBulkDeltaToAllowancesCategoryGroup = (group: AllowanceCategoryGroup, raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const row of group.rows) {
        const det = row.room.itemDetails[row.itemKey];
        if (det) det.delta = d;
    }
};

const applyBulkDeltaToFinishDetailsAll = (raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const id of Object.keys(project.finishDetails.itemDetails)) {
        if (project.finishDetails.selectedItems[id] && project.finishDetails.itemDetails[id]) {
            project.finishDetails.itemDetails[id].delta = d;
        }
    }
};

const applyBulkDeltaToDesignPmAll = (raw: string) => {
    const d = parseBulkDeltaPercent(raw);
    for (const id of Object.keys(project.designProjectManagement.itemDetails)) {
        if (project.designProjectManagement.selectedItems[id] && project.designProjectManagement.itemDetails[id]) {
            project.designProjectManagement.itemDetails[id].delta = d;
        }
    }
};

const isGeneratingInvoice = ref(false); // Controls the loading state of the generate invoice button
const errors = reactive<Record<string, string>>({});
const finishDetailsCategories = reactive<Category[]>([]);
const designProjectManagementCategories = reactive<Category[]>([]);

onMounted(() => {
    fetchRoomOptions();
    fetchFinishDetailsCategories();
    fetchDesignProjectManagementCategories();
    // Project + client responses: loaded by watch(route.params.projectId, { immediate: true }) to avoid duplicate GET races
});

const calculateTotalHours = (room: Room) => {
    const rules = room.rules;
    let total = 0;
    Object.values(rules).forEach((value) => {
        const hours = parseFloat(value);
        if (!isNaN(hours)) {
            total += hours;
        }
    });
    // Add the hoursDelta to the total
    total += room.hoursDelta || 0;
    return total.toFixed(2);
};

// Function to toggle all categories for a room
const toggleAllCategories = (room: Room) => {
    if (room.expandedCategories.length === categories.length) {
        room.expandedCategories = []; // Collapse all
    } else {
        room.expandedCategories = categories.map((_, index) => index); // Expand all
    }
};

// Function to check if all categories are expanded
const areAllCategoriesExpanded = (room: Room) => {
    if (!categories || !Array.isArray(categories)) {
        return false; // Return false if categories is not defined or not an array
    }
    return room.expandedCategories.length === categories.length;
};

// Function to toggle a specific category
const toggleCategory = (room: Room, catIndex: number) => {
    const index = room.expandedCategories.indexOf(catIndex);
    if (index === -1) {
        room.expandedCategories.push(catIndex); // Expand
    } else {
        room.expandedCategories.splice(index, 1); // Collapse
    }
};

const generateInvoiceForProject = async () => {
    if (isGeneratingInvoice.value) return; // Prevent multiple clicks

    isGeneratingInvoice.value = true; // Show loading state

    try {
        // Pass addNotes, addQuantity, and hoursDelta from each room to the API
        await generateInvoice(projectId, addNotes.value, addQuantity.value, addHours.value, addPricing.value);
    } catch (error) {
        console.error('Error generating invoice:', error);
        alert('Failed to generate invoice. Please try again.');
    } finally {
        isGeneratingInvoice.value = false; // Hide loading state
    }
};

const generateInvoice = async (
    projectId: string,
    addNotes: boolean,
    addQuantity: boolean,
    addHours: boolean,
    addPricing: boolean
) => {
    try {
        const response = await api.get(
            `/api/v1/projects/${projectId}/generate-invoice?addNotes=${addNotes}&addQuantity=${addQuantity}&addHours=${addHours}&addPricing=${addPricing}`,
            { responseType: 'blob' }
        );
        const blob = new Blob([response.data], { type: response.headers['content-type'] });
        const fileURL = URL.createObjectURL(blob);
        window.open(fileURL, "_blank");
    } catch (error) {
        console.error('Error generating invoice:', error);
        throw error; // Re-throw the error to handle it in the calling function
    }
};

const fetchRoomOptions = async () => {
    try {
        const response = await api.get('/api/v1/room-data');
        roomOptions.value = response.data.map((room: { roomType: string }) => room.roomType);
    } catch (error) {
        console.error('Error fetching room options:', error);
    }
};
const resetFormState = () => {
    // Reset project data
    project.client = {
        projectName: '',
        name: '',
        email: '',
        name2: '',
        email2: '',
        address: '',
        siteAddress: '',
        phone: '',
        phone2: '',
        notes: '',
        hourlyRate: 0
    };

    project.rooms = [];
    project.finishDetails = { selectedItems: {}, itemDetails: {} };
    project.designProjectManagement = { selectedItems: {}, itemDetails: {} };
    project.projectRules = {
        finishDetails: "",
        designProjectManagement: ""
    };
    project.projectAdditionalTasks = {
        measuringConsultant: "",
        midProjectConstructionCheck: "",
        electricalWalkThrough: "",
        kickoffMeeting: "",
        projectCloseOut: "",
        twoDLayouts: ""
    };
    project.designProjectManagementPercentage = 0;

    // Reset other reactive states
    roomSummary.value = [];
    Object.keys(errors).forEach(key => delete errors[key]);
};

const fetchProject = async (id: string) => {
    projectId = id;
    isLoading.value = true; // Show loader
    resetFormState();
    try {
        const response = await api.get(`/api/v1/projects/${id}`);
        const data = response.data;
        console.log('API Response:', data); // Log the API response
        isTaskCreated.value = data.isTaskCreated || false;
        // Map the API response to the project object
        project.client = {
            projectName: data.projectName || '',
            name: data.clientName || '',
            email: data.clientEmail || '',
            name2: data.clientName2 || '',
            email2: data.clientEmail2 || '',
            address: data.clientAddress || '',
            siteAddress: data.siteAddress || '',
            phone: data.clientPhone || '',
            phone2: data.clientPhone2 || '',
            notes: data.notes || '',
            hourlyRate: Number(data.hourlyRate) || 0
        };

        if (data.finishDetails) {
            project.finishDetails.selectedItems = data.finishDetails.items?.reduce((acc: Record<string, boolean>, item: any) => {
                acc[lineItemDetailKey(item.itemId)] = true;
                return acc;
            }, {}) || {};

            project.finishDetails.itemDetails = data.finishDetails.items?.reduce((acc: Record<string, ItemDetails>, item: any) => {
                acc[lineItemDetailKey(item.itemId)] = {
                    id: item.id, // Include item ID
                    itemId: item.itemId,
                    categoryId: item.categoryId,
                    subcategoryId: item.subcategoryId,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    notes: item.notes,
                    delta: deltaFromApi(item.delta),
                };
                return acc;
            }, {}) || {};
        }

        if (data.designProjectManagement) {
            project.designProjectManagement.selectedItems = data.designProjectManagement.items?.reduce((acc: Record<string, boolean>, item: any) => {
                acc[lineItemDetailKey(item.itemId)] = true;
                return acc;
            }, {}) || {};

            project.designProjectManagement.itemDetails = data.designProjectManagement.items?.reduce((acc: Record<string, ItemDetails>, item: any) => {
                acc[lineItemDetailKey(item.itemId)] = {
                    id: item.id, // Include item ID
                    itemId: item.itemId,
                    categoryId: item.categoryId,
                    subcategoryId: item.subcategoryId,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    notes: item.notes,
                    delta: deltaFromApi(item.delta),
                };
                return acc;
            }, {}) || {};
        }
        let customItemCounter = 0;

        project.rooms = data.rooms.map((room: any) => {
            const itemDetails = (room.roomItems || room.items || []).reduce((acc: Record<string, ItemDetails>, item: any) => {
                const key =
                    item.itemId !== null && item.itemId !== undefined && item.itemId !== ''
                        ? lineItemDetailKey(item.itemId)
                        : `custom_${customItemCounter++}`;
                acc[key] = {
                    id: item.id,
                    itemId: item.itemId,
                    categoryId: item.categoryId,
                    subcategoryId: item.subcategoryId,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    notes: item.notes,
                    delta: deltaFromApi(item.delta),
                };
                return acc;
            }, {});
            console.log("item Detail : ", itemDetails);
            const selectedItems = (room.roomItems || room.items || []).reduce((acc: Record<string, boolean>, item: any) => {
                const key =
                    item.itemId !== null && item.itemId !== undefined && item.itemId !== ''
                        ? lineItemDetailKey(item.itemId)
                        : `custom_${customItemCounter++}`;
                acc[key] = true;
                return acc;
            }, {});

            return {
                id: room.id,
                sequence: room.sequence || 1,
                type: room.roomType,
                roomName: room.roomName,
                serviceType: room.serviceType,
                expanded: room.expanded !== undefined ? room.expanded : true,
                selectedItems,
                itemDetails,
                rulesConfirmation: {
                    inspirationBoard: room.rulesConfirmation?.inspirationBoard || false,
                    cadOnly: room.rulesConfirmation?.cadOnly || false,
                    noCad: room.rulesConfirmation?.noCad || false,
                    elevations: room.rulesConfirmation?.elevations || false,
                    rcpSwitchPlan: room.rulesConfirmation?.rcpSwitchPlan || false,
                    ordering: room.rulesConfirmation?.ordering || false,
                },
                rules: room.serviceType === "Construction Service"
                    ? room.constructionHours
                    : room.furnishingHour,
                categories: [],
                notes: room.notes || "",
                hoursDelta: room.hoursDelta || 0,
                isIncluded: room.isIncluded !== false
            };
        });

        // Update room summary
        roomSummary.value = project.rooms.map((room) => ({
            ...room,
        }));

        if (data.projectRules) {
            project.projectRules.finishDetails = data.projectRules.finishDetails || "";
            project.projectRules.designProjectManagement = data.projectRules.designProjectManagement || "";
        }
        if (data.projectAdditionalTasks) {
            project.projectAdditionalTasks.measuringConsultant = data.projectAdditionalTasks.measuringConsultant || "";
            project.projectAdditionalTasks.midProjectConstructionCheck = data.projectAdditionalTasks.midProjectConstructionCheck || "";
            project.projectAdditionalTasks.electricalWalkThrough = data.projectAdditionalTasks.electricalWalkThrough || "";
            project.projectAdditionalTasks.kickoffMeeting = data.projectAdditionalTasks.kickoffMeeting || "";
            project.projectAdditionalTasks.projectCloseOut = data.projectAdditionalTasks.projectCloseOut || "";
            project.projectAdditionalTasks.twoDLayouts = data.projectAdditionalTasks.twoDLayouts || "";
        }
        project.designProjectManagementPercentage = data.designProjectManagementPercentage || "";
        sortRoomsBySequence();

        // Fetch categories for each room
        project.rooms.forEach((room) => {
            if (room.serviceType && room.type) {
                fetchCategories(room, room.serviceType, room.type);
            }
        });

        // After loading data, update the email recipient if empty
        if (data.clientEmail && !emailData.to) {
            emailData.to = data.clientEmail;
            emailData.subject = `Project Proposal: ${data.projectName || 'New Project'}`;
        }
    } catch (error) {
        console.error('Error fetching project:', error);
    } finally {
        isLoading.value = false; // Hide loader
    }
};

const fetchCategories = async (room: Room, serviceType: string, roomType: string) => {
    isLoading.value = true; // Show loader
    try {
        const response = await api.get(
            `/api/v1/service-category?serviceType=${encodeURIComponent(serviceType)}&roomType=${encodeURIComponent(roomType)}`
        );
        room.categories = response.data; // Store categories in the room object
    } catch (error) {
        console.error('Error fetching categories:', error);
    } finally {
        isLoading.value = false;
    }
};

watch(
    () => project.rooms.map(room => ({ serviceType: room.serviceType, type: room.type })),
    (newRoomDetails, oldRoomDetails) => {
        newRoomDetails.forEach((roomDetails, index) => {
            if (
                roomDetails.serviceType && roomDetails.type &&
                (roomDetails.serviceType !== oldRoomDetails[index]?.serviceType ||
                    roomDetails.type !== oldRoomDetails[index]?.type)
            ) {
                fetchCategories(project.rooms[index], roomDetails.serviceType, roomDetails.type);
            }
        });
    },
    { deep: true }
);

const addRoom = () => {
    const newRoom: Room = {
        sequence: project.rooms.length > 0 ?
            Math.max(...project.rooms.map(r => r.sequence)) + 1 : 1, // Auto-increment sequence
        type: null,
        roomName: null,
        serviceType: null,
        expanded: true,
        selectedItems: {},
        itemDetails: {},
        rulesConfirmation: {
            inspirationBoard: false,
            cadOnly: false,
            noCad: false,
            elevations: false,
            rcpSwitchPlan: false,
            ordering: false,
        },
        rules: {
            inspo: "",
            cad: "",
            cadEdits: "",
            design: "",
            designEdits: "",
            links: "",
            customQuotes: "",
            ordering: "",
            elevations: "",
            elevationsEdits: "",
            rcpSwitchPlan: "",
            tileSpreadsheet: "",
            hardwareMap: "",
            paintMap: "",
            slabShopping: "",
            projectManagement: "",
        },
        categories: [],
        expandedCategories: [],
        notes: "",
        hoursDelta: 1,
        isIncluded: true, // Add this line
    };
    project.rooms.push(newRoom);
    roomSummary.value.push(newRoom);
};

// Add this new method to enforce minimum values
const enforceMinValue = (event: Event, obj: any, property: string) => {
    if (obj && obj[property] < 1) {
        obj[property] = 1;
        // Force UI update by triggering a change event
        const input = event.target as HTMLInputElement;
        input.value = '1';
    }
};

const removeRoom = (index: number) => {
    project.rooms.splice(index, 1);
    roomSummary.value.splice(index, 1);
};

const toggleItem = (room: Room, item: Item, categoryId: string, subcategoryId: string) => {
    const k = lineItemDetailKey(item.itemId);
    if (room.selectedItems[k]) {
        if (!room.itemDetails[k]) {
            room.itemDetails[k] = {
                itemId: item.itemId,
                categoryId: categoryId,
                subcategoryId: subcategoryId,
                name: item.name,
                price: item.price,
                quantity: 1,
                notes: "",
                delta: deltaFromApi(item.delta),
            };
        }
    } else {
        delete room.itemDetails[k];
    }
};

const handleCadOnlyChange = (room: Room) => {
    if (room.rulesConfirmation.cadOnly) {
        room.rulesConfirmation.noCad = false;
        room.rulesConfirmation.elevations = false;
        room.rulesConfirmation.rcpSwitchPlan = false;
        room.rulesConfirmation.ordering = false;
    }
};

const handleNoCadChange = (room: Room) => {
    if (room.rulesConfirmation.noCad) {
        room.rulesConfirmation.cadOnly = false;
    }
};

const validateFields = () => {
    let isValid = true;

    // Reset errors
    Object.keys(errors).forEach(key => delete errors[key]);

    // Validate Project Name
    if (!project.client.projectName.trim()) {
        errors.projectName = "Project Name is required.";
        isValid = false;
    }

    // // Validate Primary Client Details
    // if (!project.client.name.trim()) {
    //     errors.clientName = "Client Name is required.";
    //     isValid = false;
    // }
    // if (!project.client.email.trim()) {
    //     errors.clientEmail = "Client Email is required.";
    //     isValid = false;
    // }
    // if (!project.client.address.trim()) {
    //     errors.clientAddress = "Home Address is required.";
    //     isValid = false;
    // }
    // if (!project.client.phone.trim()) {
    //     errors.clientPhone = "Client Phone is required.";
    //     isValid = false;
    // }

    // Validate Room Details
    project.rooms.forEach((room, index) => {
        if (!room.type) {
            errors[`roomType${index}`] = "Room Type is required.";
            isValid = false;
        }
        if (!room.roomName?.trim()) {
            errors[`roomName${index}`] = "Room Name is required.";
            isValid = false;
        }
    });

    return isValid;
};


// Add these methods
const toggleFinishDetailsItem = (item: Item, categoryId: string, subcategoryId: string) => {
    if (project.finishDetails.selectedItems[lineItemDetailKey(item.itemId)]) {
        if (!project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)]) {
            project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)] = {
                itemId: item.itemId,
                categoryId: categoryId,
                subcategoryId: subcategoryId,
                name: item.name,
                price: item.price,
                quantity: 1,
                notes: "",
                delta: deltaFromApi(item.delta),
            };
        }
    } else {
        delete project.finishDetails.itemDetails[lineItemDetailKey(item.itemId)];
    }
};

const toggleDesignProjectManagementItem = (item: Item, categoryId: string, subcategoryId: string) => {
    if (project.designProjectManagement.selectedItems[lineItemDetailKey(item.itemId)]) {
        if (!project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)]) {
            project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)] = {
                itemId: item.itemId,
                categoryId: categoryId,
                subcategoryId: subcategoryId,
                name: item.name,
                price: item.price,
                quantity: 1,
                notes: "",
                delta: deltaFromApi(item.delta),
            };
        }
    } else {
        delete project.designProjectManagement.itemDetails[lineItemDetailKey(item.itemId)];
    }
};

const fetchFinishDetailsCategories = async () => {
    try {
        const response = await api.get('/api/v1/service-category?serviceType=Finish Details');
        finishDetailsCategories.splice(0, finishDetailsCategories.length, ...response.data);
    } catch (error) {
        console.error('Error fetching finish details categories:', error);
    }
};

const fetchDesignProjectManagementCategories = async () => {
    try {
        const response = await api.get('/api/v1/service-category?serviceType=Design Project Management');
        designProjectManagementCategories.splice(0, designProjectManagementCategories.length, ...response.data);
    } catch (error) {
        console.error('Error fetching design project management categories:', error);
    }
};
const saveProject = async () => {
    isLoading.value = true; // Show loader
    try {
        const formattedProject = {
            projectName: project.client.projectName,
            clientName: project.client.name,
            clientEmail: project.client.email,
            clientName2: project.client.name2,
            clientEmail2: project.client.email2,
            clientAddress: project.client.address,
            siteAddress: project.client.siteAddress,
            clientPhone: project.client.phone,
            clientPhone2: project.client.phone2,
            notes: project.client.notes,
            hourlyRate: project.client.hourlyRate,
            designProjectManagementPercentage: project.designProjectManagementPercentage,
            rooms: project.rooms.map((room) => {
                // Filter items to only include those that match the current service type
                const filteredItems = Object.values(room.itemDetails)
                    .filter(item => {
                        // Custom items should always be included
                        if (item.categoryId == MISC_CATEGORY_ID &&
                            item.subcategoryId == MISC_SUBCATEGORY_ID) {
                            return true;
                        }

                        // Regular items need to match service type
                        const category = room.categories.find(cat =>
                            cat.categoryId === item.categoryId
                        );
                        return category &&
                            category.subcategories.some(sub =>
                                sub.subcategoryId === item.subcategoryId
                            );
                    })
                    .map((item) => ({
                        id: item.id,
                        categoryId: item.categoryId,
                        subcategoryId: item.subcategoryId,
                        itemId: item.itemId,
                        name: item.name,
                        price: item.price,
                        quantity: item.quantity,
                        notes: item.notes,
                        unit: "each",
                        delta: deltaFromApi(item.delta),
                    }));

                // Base room object
                const roomObj: any = {
                    sequence: room.sequence,
                    roomType: room.type,
                    roomName: room.roomName,
                    serviceType: room.serviceType,
                    rulesConfirmation: room.rulesConfirmation,
                    hoursDelta: room.hoursDelta,
                    notes: room.notes,
                    isIncluded: room.isIncluded,
                    expanded: room.expanded, // Preserve the expanded state
                    items: filteredItems
                };

                // Add construction or furnishing hours based on service type
                if (room.serviceType === 'Construction Service') {
                    roomObj.constructionHours = {
                        inspo: parseFloat(room.rules.inspo) || 0,
                        cad: parseFloat(room.rules.cad) || 0,
                        cadEdits: parseFloat(room.rules.cadEdits) || 0,
                        design: parseFloat(room.rules.design) || 0,
                        designEdits: parseFloat(room.rules.designEdits) || 0,
                        links: parseFloat(room.rules.links) || 0,
                        customQuotes: parseFloat(room.rules.customQuotes) || 0,
                        ordering: parseFloat(room.rules.ordering) || 0,
                        elevations: parseFloat(room.rules.elevations) || 0,
                        elevationsEdits: parseFloat(room.rules.elevationsEdits) || 0,
                        rcpSwitchPlan: parseFloat(room.rules.rcpSwitchPlan) || 0,
                        tileSpreadsheet: parseFloat(room.rules.tileSpreadsheet) || 0,
                        hardwareMap: parseFloat(room.rules.hardwareMap) || 0,
                        paintMap: parseFloat(room.rules.paintMap) || 0,
                        slabShopping: parseFloat(room.rules.slabShopping) || 0,
                        projectManagement: parseFloat(room.rules.projectManagement) || 0
                    };
                } else if (room.serviceType === 'Furnishing Service') {
                    roomObj.furnishingHour = {
                        inspo: parseFloat(room.rules.inspo) || 0,
                        cad: parseFloat(room.rules.cad) || 0,
                        cadEdits: parseFloat(room.rules.cadEdits) || 0,
                        design: parseFloat(room.rules.design) || 0,
                        designEdits: parseFloat(room.rules.designEdits) || 0,
                        links: parseFloat(room.rules.links) || 0,
                        customQuotes: parseFloat(room.rules.customQuotes) || 0,
                        ordering: parseFloat(room.rules.ordering) || 0,
                        projectManagement: parseFloat(room.rules.projectManagement) || 0
                    };
                }

                // Include room ID if it exists
                if (room.id) {
                    roomObj.id = room.id;
                }

                return roomObj;
            }),
            finishDetails: {
                items: Object.values(project.finishDetails.itemDetails).map((item) => ({
                    id: item.id, // Include item ID if it exists
                    categoryId: item.categoryId,
                    subcategoryId: item.subcategoryId,
                    itemId: item.itemId,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    notes: item.notes,
                    unit: "each", // Assuming default unit
                    delta: deltaFromApi(item.delta),
                }))
            },
            designProjectManagement: {
                items: Object.values(project.designProjectManagement.itemDetails).map((item) => ({
                    id: item.id, // Include item ID if it exists
                    categoryId: item.categoryId,
                    subcategoryId: item.subcategoryId,
                    itemId: item.itemId,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    notes: item.notes,
                    unit: "each", // Assuming default unit
                    delta: deltaFromApi(item.delta),
                }))
            },
            projectRules: {
                finishDetails: parseFloat(project.projectRules.finishDetails) || 0,
                designProjectManagement: parseFloat(project.projectRules.designProjectManagement) || 0,
            },
            projectAdditionalTasks: {
                measuringConsultant: parseFloat(project.projectAdditionalTasks.measuringConsultant) || 0,
                midProjectConstructionCheck: parseFloat(project.projectAdditionalTasks.midProjectConstructionCheck) || 0,
                electricalWalkThrough: parseFloat(project.projectAdditionalTasks.electricalWalkThrough) || 0,
                kickoffMeeting: parseFloat(project.projectAdditionalTasks.kickoffMeeting) || 0,
                projectCloseOut: parseFloat(project.projectAdditionalTasks.projectCloseOut) || 0,
                twoDLayouts: parseFloat(project.projectAdditionalTasks.twoDLayouts) || 0,
            }
        };

        // Determine if we're creating or updating
        const isNewProject = !currentProjectId.value;
        const url = isNewProject
            ? '/api/v1/projects'
            : `/api/v1/projects/${currentProjectId.value}`;
        const method = isNewProject ? 'post' : 'put';

        const response = await api[method](url, formattedProject);

        saveStatus.message = isNewProject
            ? 'Project created successfully!'
            : 'Project updated successfully!';
        saveStatus.success = true;
        setTimeout(() => { saveStatus.message = ''; }, 5000);

        // If this was a new project, navigate to its edit page
        if (isNewProject && response.data.id) {
            await router.replace(`/apps/invoice/add/${response.data.id}`);
            // Explicitly set the project ID and fetch data
            projectId = response.data.id;
            await fetchProject(response.data.id);
        }

        // For existing projects, just refresh the data
        if (!isNewProject) {
            await fetchProject(currentProjectId.value);
        }

        fetchClientResponses();
        isLoading.value = false;
    } catch (error) {
        console.error('Error saving project:', error);
        setTimeout(() => {
            isLoading.value = false;
            saveStatus.message = 'Error occurred and data not saved.';
            saveStatus.success = false;
            setTimeout(() => { saveStatus.message = ''; }, 5000);
        }, 5000);
    }
};


const saveStatus = reactive({
    message: '',
    success: false
});

// In the success case:
saveStatus.message = 'Project saved successfully!';
saveStatus.success = true;

// In the error case:
saveStatus.message = 'Failed to save project. Please try again.';
saveStatus.success = false;

// After setting the success message
setTimeout(() => {
    saveStatus.message = '';
}, 5000);

const submitForm = async () => {
    if (isSaving.value) return; // Prevent multiple clicks

    // Validate fields
    if (!validateFields()) {
        return; // Stop if validation fails
    }

    isSaving.value = true; // Disable the save button
    try {
        await saveProject(); // Call the save function
    } catch (error) {
        console.error('Error saving project:', error);
    } finally {
        isSaving.value = false; // Re-enable the save button
    }
};

// Add to your reactive state
const emailOptions = reactive({
    addNotes: false,
    addQuantity: false,
    addHours: false,
    addPricing: false
});

const emailData = reactive({
    to: project.client.email || '',
    subject: ``,
    body: ``
});

const emailStatus = reactive({
    message: '',
    success: false
});

const isSendingEmail = ref(false);

// Add this method to send the project email
const sendProjectEmail = async () => {
    if (isSendingEmail.value) return;

    // Validate email fields
    if (!emailData.to) {
        emailStatus.message = 'Recipient email is required';
        emailStatus.success = false;
        return;
    }

    if (!emailData.subject) {
        emailStatus.message = 'Subject is required';
        emailStatus.success = false;
        return;
    }

    if (!emailData.body) {
        emailStatus.message = 'Message is required';
        emailStatus.success = false;
        return;
    }

    isSendingEmail.value = true;
    emailStatus.message = '';

    try {
        const response = await api.post(`/api/v1/projects/${projectId}/send-email`, {
            addNotes: emailOptions.addNotes,
            addQuantity: emailOptions.addQuantity,
            addHours: emailOptions.addHours,
            addPricing: emailOptions.addPricing,
            receiverEmail: emailData.to,
            subject: emailData.subject,
            body: emailData.body
        });

        emailStatus.message = 'Email sent successfully!';
        emailStatus.success = true;
    } catch (error: any) {
        console.error('Error sending email:', error);
        emailStatus.message = error.response?.data?.message || 'Failed to send email. Please try again.';
        emailStatus.success = false;
    } finally {
        isSendingEmail.value = false;

        // Clear status message after 5 seconds
        setTimeout(() => {
            emailStatus.message = '';
        }, 5000);
    }
};

// Watch for client email changes to update the recipient field
watch(() => project.client.email, (newEmail) => {
    if (newEmail && !emailData.to) {
        emailData.to = newEmail;
    }
});
const roomElements = ref<(HTMLElement | null)[]>([]);
const setRoomRef = (el: HTMLElement | null, index: number) => {
    roomElements.value[index] = el;
};



const scrollToRoom = (index: number) => {
    nextTick(() => {
        const element = roomElements.value[index];
        if (!element) return;

        const headerHeight = 100;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerHeight;

        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
    });
};
const duplicateRoom = (index: number) => {
    const originalRoom = project.rooms[index];

    // Create a deep copy of the room
    const newRoom: Room = JSON.parse(JSON.stringify(originalRoom));

    // Set sequence to be after the original room
    newRoom.sequence = originalRoom.sequence + 1;

    // Update sequences of subsequent rooms
    project.rooms.forEach(room => {
        if (room.sequence >= newRoom.sequence) {
            room.sequence += 1;
        }
    });

    // Reset the ID if it exists (since it should be a new room)
    if (newRoom.id) {
        delete newRoom.id;
    }

    // Add "(Copy)" to the room name if it exists
    if (newRoom.roomName) {
        newRoom.roomName = `${newRoom.roomName} (Copy)`;
    }

    // Reset any item IDs if they exist in itemDetails
    Object.keys(newRoom.itemDetails).forEach(itemId => {
        if (newRoom.itemDetails[itemId].id) {
            delete newRoom.itemDetails[itemId].id;
        }
    });

    // Reset the rules (constructionHours/furnishingHour) to default values
    newRoom.rules = {
        inspo: "",
        cad: "",
        cadEdits: "",
        design: "",
        designEdits: "",
        links: "",
        customQuotes: "",
        ordering: "",
        elevations: "",
        elevationsEdits: "",
        rcpSwitchPlan: "",
        tileSpreadsheet: "",
        hardwareMap: "",
        paintMap: "",
        slabShopping: "",
        projectManagement: ""
    };
    newRoom.isIncluded = true;
    // Insert the new room right after the original
    project.rooms.splice(index + 1, 0, newRoom);

    // Update the room summary
    roomSummary.value.splice(index + 1, 0, { ...newRoom });

    sortRoomsBySequence();

    // Scroll to the new room
    nextTick(() => {
        const newIndex = index + 1;
        if (roomElements.value[newIndex]) {
            roomElements.value[newIndex].scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
};

// watch(() => project.rooms.map(r => r.sequence), () => {
//     sortRoomsBySequence();
// }, { deep: true });

const formatPhoneInput = (value: string): string => {
    const cleaned = ('' + value).replace(/\D/g, '');
    if (!cleaned) return '';

    const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);
    if (!match) return value;

    let formatted = '';
    if (match[1]) formatted += `(${match[1]}`;
    if (match[2]) formatted += `) ${match[2]}`;
    if (match[3]) formatted += `-${match[3]}`;

    return formatted;
};

const handlePhoneInput = (event: Event, field: 'phone' | 'phone2') => {
    const target = event.target as HTMLInputElement;
    project.client[field] = formatPhoneInput(target.value);
};

const sortRoomsBySequence = () => {
    project.rooms.sort((a, b) => a.sequence - b.sequence);
    roomSummary.value = [...project.rooms]; // Update the summary view
};

const scrollToRoomTop = (index: number) => {
    nextTick(() => {
        if (roomElements.value[index]) {
            const element = roomElements.value[index];
            const headerHeight = 100; // Adjust this value to match your header height in pixels
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerHeight;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
    });
};

const handleServiceTypeChange = (newServiceType: string, room: Room) => {
    // Only clear if the service type actually changed
    if (newServiceType !== room.serviceType) {
        // Clear selections
        room.selectedItems = {};
        room.itemDetails = {};

        // Reset rules confirmation
        room.rulesConfirmation = {
            inspirationBoard: false,
            cadOnly: false,
            noCad: false,
            elevations: false,
            rcpSwitchPlan: false,
            ordering: false,
        };

        // Reset rules hours
        room.rules = {
            inspo: "",
            cad: "",
            cadEdits: "",
            design: "",
            designEdits: "",
            links: "",
            customQuotes: "",
            ordering: "",
            elevations: "",
            elevationsEdits: "",
            rcpSwitchPlan: "",
            tileSpreadsheet: "",
            hardwareMap: "",
            paintMap: "",
            slabShopping: "",
            projectManagement: "",
        };

        // Fetch new categories if we have a valid room type
        if (room.type) {
            fetchCategories(room, newServiceType, room.type);
        }
    }

    // Update the service type (this happens automatically via v-model)
};

// Add this watch in your script setup
watch(
    () => route.params.projectId,
    (newId) => {
        if (newId) {
            resetFormState();
            fetchProject(newId as string);
            fetchClientResponses();
        }
    },
    { immediate: true }
);

const calculateItemTotal = (room: Room, itemId: string): number => {
    const item = room.itemDetails[itemId];
    if (!item) return 0;
    return lineTotalWithDelta(item);
};

const calculateAllowancesCategoryChunkTotal = (rows: AllowanceCategoryRow[]): number => {
    return rows.reduce((sum, r) => sum + calculateItemTotal(r.room, r.itemKey), 0);
};

const calculateRoomTotal = (room: Room): number => {
    let total = 0;

    // Calculate regular selected items
    for (const itemId in room.selectedItems) {
        if (room.selectedItems[itemId] && room.itemDetails[itemId]) {
            const item = room.itemDetails[itemId];
            total += lineTotalWithDelta(item);
        }
    }

    // Calculate custom items (categoryId 79 and subcategoryId 80)
    for (const [itemId, item] of Object.entries(room.itemDetails)) {
        if (item.categoryId == MISC_CATEGORY_ID && item.subcategoryId == MISC_SUBCATEGORY_ID) {
            total += lineTotalWithDelta(item);
        }
    }

    return total;
};

// Calculate subtotal for all rooms (only includes selected items)
const calculateRoomsSubtotal = (): number => {
    return project.rooms.reduce((sum, room) => sum + calculateRoomTotal(room), 0);
};

// Calculate finish details total (only includes selected items)
const calculateFinishDetailsTotal = (): number => {
    let total = 0;
    if (!project.finishDetails.selectedItems || !project.finishDetails.itemDetails) return total;

    for (const itemId in project.finishDetails.selectedItems) {
        if (project.finishDetails.selectedItems[itemId] && project.finishDetails.itemDetails[itemId]) {
            const item = project.finishDetails.itemDetails[itemId];
            total += lineTotalWithDelta(item);
        }
    }
    return total;
};
const calculateFinishDetailsItemTotal = (itemId: string): number => {
    const item = project.finishDetails.itemDetails[itemId];
    if (!item) return 0;
    return lineTotalWithDelta(item);
};
const calculateDesignProjectManagementItemTotal = (itemId: string): number => {
    const item = project.designProjectManagement.itemDetails[itemId];
    if (!item) return 0;
    return lineTotalWithDelta(item);
};


// Calculate design project management total (only includes selected items)
const calculateDesignProjectManagementTotal = (): number => {
    let total = 0;
    if (!project.designProjectManagement.selectedItems || !project.designProjectManagement.itemDetails) return total;

    for (const itemId in project.designProjectManagement.selectedItems) {
        if (project.designProjectManagement.selectedItems[itemId] && project.designProjectManagement.itemDetails[itemId]) {
            const item = project.designProjectManagement.itemDetails[itemId];
            total += lineTotalWithDelta(item);
        }
    }
    return total;
};

// Calculate grand total (sum of all selected items)
const calculateGrandTotal = (): number => {
    return calculateRoomsSubtotal() + calculateFinishDetailsTotal() + calculateDesignProjectManagementTotal();
};

// Add these methods inside your script setup
const updateItemTotal = (room: Room, itemId: string) => {
    // This method is just a placeholder to trigger reactivity
    // The actual calculation is done in calculateItemTotal
    console.log(`Updated item ${itemId} in room ${room.roomName}`);
};

const updateFinishDetailsItemTotal = (itemId: string) => {
    // This method is just a placeholder to trigger reactivity
    console.log(`Updated finish details item ${itemId}`);
};

const updateDesignProjectManagementItemTotal = (itemId: string) => {
    // This method is just a placeholder to trigger reactivity
    console.log(`Updated design project management item ${itemId}`);
};

// Helper to get custom items for a room
const getCustomItems = (room: Room): Record<string, ItemDetails> => {
    console.log("Custom Items : ", room.itemDetails);

    // Filter the items
    const selectedEntries = Object.entries(room.itemDetails).filter(
        ([_, item]) =>
            item.categoryId == MISC_CATEGORY_ID &&
            item.subcategoryId == MISC_SUBCATEGORY_ID
    );

    // Print the filtered list
    console.log("Selected Custom Items : ", selectedEntries);

    // Convert back to object and return
    return Object.fromEntries(selectedEntries);
};


// Add a new custom item
const addCustomItem = (room: Room) => {
    const newItemId = `custom-${Date.now()}`;
    console.log("Date : ", newItemId);
    room.itemDetails[newItemId] = {
        itemId: '',
        categoryId: MISC_CATEGORY_ID,
        subcategoryId: MISC_SUBCATEGORY_ID,
        name: '',
        price: 0,
        quantity: 1,
        notes: '',
        delta: 0,
    };
    room.selectedItems[newItemId] = true;
};

// Remove a custom item
const removeCustomItem = (room: Room, itemId: string) => {
    delete room.itemDetails[itemId];
    delete room.selectedItems[itemId];
};

const isTaskCreated = ref(false);
const isCreatingTasks = ref(false);
const taskStatus = reactive({
    message: '',
    success: false
});

const createTasks = () => {
    // Show confirmation modal instead of creating directly
    isConfirmModalOpen.value = true;
};

const confirmCreateTasks = async () => {
    isConfirmModalOpen.value = false;

    if (isCreatingTasks.value || !projectId) return;

    isCreatingTasks.value = true;
    taskStatus.message = '';

    try {
        const response = await api.post(`/api/v1/projects/${projectId}/tasks`);

        taskStatus.message = 'Tasks created successfully!';
        taskStatus.success = true;
        isTaskCreated.value = true;
    } catch (error) {
        console.error('Error creating tasks:', error);
        taskStatus.message = 'Failed to create tasks. Please try again.';
        taskStatus.success = false;
    } finally {
        isCreatingTasks.value = false;

        // Clear status message after 5 seconds
        setTimeout(() => {
            taskStatus.message = '';
        }, 5000);
    }
};

useMeta({ title: projectId ? 'Edit Project' : 'Add Project' });
</script>

<style scoped>
.form-input,
.form-textarea {
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form-input:focus,
.form-textarea:focus {
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* Ensure inputs don't show number spinner */
input[type='number']::-webkit-outer-spin-button,
input[type='number']::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
}

input[type='number'] {
    -moz-appearance: textfield;
}
</style>