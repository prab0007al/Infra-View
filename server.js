const express = require('express');
const WebSocket = require('ws');
const { spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const http = require('http');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Create HTTP server and WebSocket server
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Store connected clients
const clients = new Set();

// WebSocket connection handling
wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('Client connected');
    
    ws.on('close', () => {
        clients.delete(ws);
        console.log('Client disconnected');
    });
});

// Broadcast to all connected clients
function broadcast(message) {
    const data = JSON.stringify(message);
    clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });
}

// File operations
const DEVICES_FILE = 'devices.json';

async function readDevices() {
    try {
        const data = await fs.readFile(DEVICES_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        // If file doesn't exist, return empty array
        return [];
    }
}

async function writeDevices(devices) {
    await fs.writeFile(DEVICES_FILE, JSON.stringify(devices, null, 2));
}

// API Routes
app.get('/api/devices', async (req, res) => {
    try {
        const devices = await readDevices();
        res.json(devices);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read devices' });
    }
});

app.post('/api/devices', async (req, res) => {
    try {
        const { name, ip, config } = req.body;
        
        if (!name || !ip) {
            return res.status(400).json({ error: 'Name and IP are required' });
        }
        
        const devices = await readDevices();
        const newDevice = {
            id: Date.now().toString(),
            name,
            ip,
            config: config || '',
            status: 'unknown',
            lastChecked: new Date().toISOString()
        };
        
        devices.push(newDevice);
        await writeDevices(devices);
        res.status(201).json(newDevice);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create device' });
    }
});

app.put('/api/devices/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, ip, config } = req.body;
        
        const devices = await readDevices();
        const deviceIndex = devices.findIndex(d => d.id === id);
        
        if (deviceIndex === -1) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        devices[deviceIndex] = {
            ...devices[deviceIndex],
            name: name || devices[deviceIndex].name,
            ip: ip || devices[deviceIndex].ip,
            config: config !== undefined ? config : devices[deviceIndex].config
        };
        
        await writeDevices(devices);
        res.json(devices[deviceIndex]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update device' });
    }
});

app.delete('/api/devices/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const devices = await readDevices();
        const filteredDevices = devices.filter(d => d.id !== id);
        
        if (devices.length === filteredDevices.length) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        await writeDevices(filteredDevices);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete device' });
    }
});

// Function to check device status
async function checkDeviceStatus(device) {
    return new Promise((resolve, reject) => {
        const pythonProcess = spawn('python', ['network_util.py', device.ip]);
        let output = '';
        let error = '';

        pythonProcess.stdout.on('data', (data) => {
            output += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            error += data.toString();
        });

        pythonProcess.on('close', async (code) => {
            if (code !== 0) {
                console.error(`Python process error: ${error}`);
                resolve(false);
                return;
            }

            const status = output.trim() === 'up' ? 'up' : 'down';
            if (device.status !== status) {
                device.status = status;
                device.lastChecked = new Date().toISOString();

                try {
                    // Read current devices to get latest state
                    const devices = await readDevices();
                    const deviceIndex = devices.findIndex(d => d.id === device.id);
                    if (deviceIndex !== -1) {
                        devices[deviceIndex].status = status;
                        devices[deviceIndex].lastChecked = device.lastChecked;
                        await writeDevices(devices);
                        
                        // Broadcast status update
                        broadcast({
                            deviceId: device.id,
                            status: status,
                            lastChecked: device.lastChecked
                        });
                    }
                } catch (err) {
                    console.error('Error updating device status:', err);
                }
            }
            resolve(true);
        });

        pythonProcess.on('error', (err) => {
            console.error('Error executing Python script:', err);
            reject(err);
        });
    });
}

// Periodic device status checking
async function monitorDevices() {
    try {
        const devices = await readDevices();
        
        for (const device of devices) {
            checkDeviceStatus(device);
        }
        
        // Save updated devices
        await writeDevices(devices);
    } catch (error) {
        console.error('Error monitoring devices:', error);
    }
}

// Start monitoring devices every 10 seconds
setInterval(monitorDevices, 10000);

// Start server
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});