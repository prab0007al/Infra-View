# Network Device Management Dashboard

A complete full-stack application for managing and monitoring network devices in real-time. Built with vanilla HTML, CSS, JavaScript frontend and Node.js/Express backend with WebSocket support.

## Features

- ✅ **Real-time device monitoring** with WebSocket connections
- ✅ **CRUD operations** for device management (Create, Read, Update, Delete)
- ✅ **Live status updates** - devices are pinged every 10 seconds
- ✅ **Search and filter** devices by name or IP address
- ✅ **Configuration management** with side-by-side diff view
- ✅ **Responsive design** using Tailwind CSS
- ✅ **File-based storage** using JSON files
- ✅ **Cross-platform network utilities** (Windows, Linux, macOS)

## Technology Stack

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Styling with Tailwind CSS via CDN
- **Vanilla JavaScript** - No frameworks, pure ES6+
- **WebSockets** - Real-time communication

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **WebSocket (ws)** - Real-time communication
- **File System** - JSON-based storage

### Network Utilities
- **Python 3** - Network operations (ping)
- **Cross-platform** - Supports Windows, Linux, macOS

## Project Structure

```
network-device-dashboard/
├── server.js              # Express.js backend server
├── network_util.py        # Python network utilities
├── package.json           # Node.js dependencies
├── devices.json           # Device data storage (auto-created)
├── public/
│   ├── index.html         # Main HTML page
│   └── script.js          # Frontend JavaScript
└── README.md              # This file
```

## Prerequisites

Before running the application, ensure you have:

1. **Node.js** (version 14 or higher)
2. **Python 3** (for network utilities)
3. **npm** (comes with Node.js)

## Installation & Setup

### 1. Create Project Directory
```bash
mkdir network-device-dashboard
cd network-device-dashboard
```

### 2. Save the Files
Copy each file to its respective location:

- `server.js` → Root directory
- `network_util.py` → Root directory  
- `package.json` → Root directory
- `public/index.html` → Create `public/` directory
- `public/script.js` → In the `public/` directory

### 3. Install Dependencies
```bash
npm install
```

### 4. Make Python Script Executable (Linux/macOS)
```bash
chmod +x network_util.py
```

### 5. Test Python Script
```bash
# Test the network utility
python3 network_util.py ping 8.8.8.8
# Should output: "up" or "down"
```

## Running the Application

### Start the Server
```bash
npm start
```

Or for development with auto-restart:
```bash
npm run dev
```

### Access the Dashboard
Open your web browser and navigate to:
```
http://localhost:3000
```

## Usage Guide

### Adding Devices
1. Click the **"Add Device"** button
2. Enter device name, IP address, and optional configuration
3. Click **"Save"** to add the device

### Managing Devices
- **Edit**: Modify device details
- **Delete**: Remove devices (with confirmation)
- **View Config**: See configuration with side-by-side editor

### Real-time Monitoring
- Devices are automatically pinged every 10 seconds
- Status updates appear in real-time without page refresh
- Status indicators: 🟢 Up, 🔴 Down, ⚪ Unknown

### Search & Filter
Use the search box to filter devices by name or IP address.

## API Endpoints

The application exposes the following REST API endpoints:

### Device Management
- `GET /api/devices` - Get all devices
- `POST /api/devices` - Create new device
- `PUT /api/devices/:id` - Update device
- `DELETE /api/devices/:id` - Delete device

### Example API Usage
```javascript
// Get all devices
fetch('/api/devices')
  .then(response => response.json())
  .then(devices => console.log(devices));

// Add new device
fetch('/api/devices', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Router 1',
    ip: '192.168.1.1',
    config: 'Basic router configuration'
  })
});
```

## WebSocket Events

The application uses WebSocket for real-time updates:

### Status Update Format
```json
{
  "deviceId": "1234567890",
  "status": "up",
  "lastChecked": "2025-01-15T10:30:00.000Z"
}
```

## Network Utility Details

The `network_util.py` script supports:

### Commands
- `ping` - Check if device is reachable

### Usage
```bash
python3 network_util.py ping <ip_address>
```

### Output
- `"up"` - Device is reachable
- `"down"` - Device is unreachable

## Troubleshooting

### Common Issues

**1. Python script not found**
```bash
# Ensure Python 3 is installed
python3 --version

# Make script executable (Linux/macOS)
chmod +x network_util.py
```

**2. Port already in use**
```bash
# Change port in server.js or kill process using port 3000
lsof -ti:3000 | xargs kill -9
```

**3. WebSocket connection fails**
- Check firewall settings
- Ensure server is running
- Try refreshing the browser

**4. Ping not working**
- Ensure proper network permissions
- Check if ICMP is allowed
- Test manual ping: `ping 8.8.8.8`

### Development Tips

**1. Enable Debug Logs**
Add console.log statements to track issues:
```javascript
// In server.js
console.log('Device status:', device.status);

// In script.js  
console.log('WebSocket message:', data);
```

**2. Monitor Network Requests**
Use browser Developer Tools → Network tab to monitor API calls.

**3. Check File Permissions**
Ensure the application can write to `devices.json`:
```bash
ls -la devices.json
```

## Customization

### Ping Interval
Change monitoring frequency in `server.js`:
```javascript
// Current: every 10 seconds
setInterval(monitorDevices, 10000);

// Change to 30 seconds
setInterval(monitorDevices, 30000);
```

### Styling
Modify `public/index.html` to customize the appearance using Tailwind CSS classes.

### Additional Network Commands
Extend `network_util.py` to support more network operations:
```python
def traceroute_host(ip_address):
    # Add traceroute functionality
    pass

def port_scan(ip_address, port):
    # Add port scanning
    pass
```

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Test thoroughly
5. Submit pull request

## License

This project is licensed under the MIT License.

## Support

For issues and questions:
1. Check this README
2. Review console logs
3. Test individual components
4. Check network connectivity

---

**Happy Monitoring! 🚀**