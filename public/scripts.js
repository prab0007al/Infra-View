class DeviceManager {
    constructor() {
        this.devices = [];
        this.currentEditDevice = null;
        this.ws = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.connectWebSocket();
        this.loadDevices();
        this.updateLastUpdateTime();
    }

    setupEventListeners() {
        // Add device button
        document.getElementById('addDeviceBtn').addEventListener('click', () => this.openAddModal());
        
        // Device form submission
        document.getElementById('deviceForm').addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Search functionality
        document.getElementById('searchInput').addEventListener('input', (e) => this.filterDevices(e.target.value));
        
        // Modal close on background click
        document.getElementById('deviceModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('deviceModal')) {
                this.closeModal();
            }
        });
        
        document.getElementById('configModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('configModal')) {
                this.closeConfigModal();
            }
        });
    }

    connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
            console.log('WebSocket connected');
        };
        
        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleStatusUpdate(data);
        };
        
        this.ws.onclose = () => {
            console.log('WebSocket disconnected');
            // Attempt to reconnect after 5 seconds
            setTimeout(() => this.connectWebSocket(), 5000);
        };
        
        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    async loadDevices() {
        try {
            const response = await fetch('/api/devices');
            this.devices = await response.json();
            this.renderDevices();
        } catch (error) {
            console.error('Error loading devices:', error);
            this.showError('Failed to load devices');
        }
    }

    renderDevices() {
        const tbody = document.getElementById('deviceTable');
        const emptyState = document.getElementById('emptyState');
        
        if (this.devices.length === 0) {
            tbody.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }
        
        emptyState.classList.add('hidden');
        
        tbody.innerHTML = this.devices.map(device => `
            <tr data-device-id="${device.id}">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm font-medium text-gray-900">${this.escapeHtml(device.name)}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900">${device.ip}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full status-${device.status}">
                        ${device.status}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ${this.formatDate(device.lastChecked)}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button onclick="deviceManager.editDevice('${device.id}')" 
                            class="text-blue-600 hover:text-blue-900">Edit</button>
                    <button onclick="deviceManager.viewConfig('${device.id}')" 
                            class="text-green-600 hover:text-green-900">View Config</button>
                    <button onclick="deviceManager.deleteDevice('${device.id}')" 
                            class="text-red-600 hover:text-red-900">Delete</button>
                </td>
            </tr>
        `).join('');
    }

    filterDevices(searchTerm) {
        const rows = document.querySelectorAll('#deviceTable tr');
        const term = searchTerm.toLowerCase();
        
        rows.forEach(row => {
            const name = row.querySelector('td:first-child').textContent.toLowerCase();
            const ip = row.querySelector('td:nth-child(2)').textContent.toLowerCase();
            
            if (name.includes(term) || ip.includes(term)) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    }

    openAddModal() {
        this.currentEditDevice = null;
        document.getElementById('modalTitle').textContent = 'Add Device';
        document.getElementById('deviceName').value = '';
        document.getElementById('deviceIp').value = '';
        document.getElementById('deviceConfig').value = '';
        document.getElementById('deviceModal').classList.add('show');
    }

    editDevice(deviceId) {
        const device = this.devices.find(d => d.id === deviceId);
        if (!device) return;
        
        this.currentEditDevice = device;
        document.getElementById('modalTitle').textContent = 'Edit Device';
        document.getElementById('deviceName').value = device.name;
        document.getElementById('deviceIp').value = device.ip;
        document.getElementById('deviceConfig').value = device.config || '';
        document.getElementById('deviceModal').classList.add('show');
    }

    async deleteDevice(deviceId) {
        if (!confirm('Are you sure you want to delete this device?')) {
            return;
        }
        
        try {
            const response = await fetch(`/api/devices/${deviceId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                this.devices = this.devices.filter(d => d.id !== deviceId);
                this.renderDevices();
                this.showSuccess('Device deleted successfully');
            } else {
                this.showError('Failed to delete device');
            }
        } catch (error) {
            console.error('Error deleting device:', error);
            this.showError('Failed to delete device');
        }
    }

    viewConfig(deviceId) {
        const device = this.devices.find(d => d.id === deviceId);
        if (!device) return;
        
        document.getElementById('currentConfig').textContent = device.config || 'No configuration available';
        document.getElementById('editedConfig').value = device.config || '';
        document.getElementById('configModal').setAttribute('data-device-id', deviceId);
        document.getElementById('configModal').classList.add('show');
    }

    async applyConfigChanges() {
        const deviceId = document.getElementById('configModal').getAttribute('data-device-id');
        const newConfig = document.getElementById('editedConfig').value;
        
        try {
            const response = await fetch(`/api/devices/${deviceId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ config: newConfig })
            });
            
            if (response.ok) {
                const updatedDevice = await response.json();
                const deviceIndex = this.devices.findIndex(d => d.id === deviceId);
                if (deviceIndex !== -1) {
                    this.devices[deviceIndex] = updatedDevice;
                }
                this.closeConfigModal();
                this.showSuccess('Configuration updated successfully');
            } else {
                this.showError('Failed to update configuration');
            }
        } catch (error) {
            console.error('Error updating configuration:', error);
            this.showError('Failed to update configuration');
        }
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const name = document.getElementById('deviceName').value;
        const ip = document.getElementById('deviceIp').value;
        const config = document.getElementById('deviceConfig').value;
        
        try {
            let response;
            
            if (this.currentEditDevice) {
                // Update existing device
                response = await fetch(`/api/devices/${this.currentEditDevice.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ name, ip, config })
                });
            } else {
                // Create new device
                response = await fetch('/api/devices', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ name, ip, config })
                });
            }
            
            if (response.ok) {
                const device = await response.json();
                
                if (this.currentEditDevice) {
                    // Update existing device in array
                    const index = this.devices.findIndex(d => d.id === this.currentEditDevice.id);
                    if (index !== -1) {
                        this.devices[index] = device;
                    }
                } else {
                    // Add new device to array
                    this.devices.push(device);
                }
                
                this.renderDevices();
                this.closeModal();
                this.showSuccess(this.currentEditDevice ? 'Device updated successfully' : 'Device added successfully');
            } else {
                const error = await response.json();
                this.showError(error.error || 'Failed to save device');
            }
        } catch (error) {
            console.error('Error saving device:', error);
            this.showError('Failed to save device');
        }
    }

    closeModal() {
        document.getElementById('deviceModal').classList.remove('show');
    }

    closeConfigModal() {
        document.getElementById('configModal').classList.remove('show');
    }

    handleStatusUpdate(data) {
        const { deviceId, status, lastChecked } = data;
        
        // Update device in memory
        const device = this.devices.find(d => d.id === deviceId);
        if (device) {
            device.status = status;
            device.lastChecked = lastChecked;
        }
        
        // Update UI
        const row = document.querySelector(`tr[data-device-id="${deviceId}"]`);
        if (row) {
            const statusCell = row.querySelector('td:nth-child(3) span');
            const lastCheckedCell = row.querySelector('td:nth-child(4)');
            
            if (statusCell) {
                statusCell.className = `inline-flex px-2 py-1 text-xs font-semibold rounded-full status-${status}`;
                statusCell.textContent = status;
            }
            
            if (lastCheckedCell) {
                lastCheckedCell.textContent = this.formatDate(lastChecked);
            }
        }
        
        this.updateLastUpdateTime();
    }

    updateLastUpdateTime() {
        const now = new Date();
        document.getElementById('lastUpdate').textContent = now.toLocaleTimeString();
    }

    formatDate(dateString) {
        if (!dateString) return 'Never';
        const date = new Date(dateString);
        return date.toLocaleString();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 px-4 py-2 rounded-md text-white z-50 ${
            type === 'success' ? 'bg-green-600' : 'bg-red-600'
        }`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}

// Global functions for onclick handlers
window.openAddModal = () => deviceManager.openAddModal();
window.closeModal = () => deviceManager.closeModal();
window.closeConfigModal = () => deviceManager.closeConfigModal();
window.applyConfigChanges = () => deviceManager.applyConfigChanges();

// Initialize the device manager when the page loads
let deviceManager;
document.addEventListener('DOMContentLoaded', () => {
    deviceManager = new DeviceManager();
});