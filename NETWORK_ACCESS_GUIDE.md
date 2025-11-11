# Network Access Guide 🌐

How to access your Project Management App from a different laptop on the same network.

## Prerequisites

✅ Both laptops must be on the **same network** (same WiFi or LAN)
✅ Firewall must allow incoming connections on ports 3000 and 8000

---

## Step 1: Find Your Host Machine's IP Address

The "host machine" is the laptop running the servers.

### On Windows

**Method 1: Command Prompt**
```bash
ipconfig
```
Look for **IPv4 Address** under your active network adapter (usually starts with `192.168.x.x` or `10.x.x.x`)

**Method 2: PowerShell**
```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -like "192.168.*"}
```

**Method 3: Settings**
1. Open Settings → Network & Internet
2. Click on your connection (WiFi or Ethernet)
3. Look for IPv4 address

### On macOS

**Method 1: Terminal**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**Method 2: System Preferences**
1. System Preferences → Network
2. Select your connection
3. Look for IP Address

### On Linux

```bash
hostname -I
```
or
```bash
ip addr show | grep "inet " | grep -v 127.0.0.1
```

**Example IP addresses you might see:**
- `192.168.1.100`
- `192.168.0.45`
- `10.0.0.25`

---

## Step 2: Configure and Start the Backend

The backend is already configured to listen on all network interfaces (0.0.0.0).

### Start Backend Server

```bash
cd backend
python main.py
```

You should see output like:
```
INFO:     Uvicorn running on http://0.0.0.0:8000
```

**Test it works:** On the host machine, open `http://localhost:8000` - you should see the API response.

---

## Step 3: Configure and Start the Frontend

The frontend has been updated to accept external connections.

### Option A: Using Environment Variable (Recommended)

1. Create a `.env` file in the `frontend` directory:

```bash
cd frontend
# Create .env file
```

2. Add your host machine's IP address to `.env`:

```env
VITE_API_URL=http://YOUR_HOST_IP:8000
```

**Example:**
```env
VITE_API_URL=http://192.168.1.100:8000
```

3. Start the frontend:

```bash
npm run dev
```

### Option B: Direct Code Change (Quick & Simple)

Edit `frontend/src/App.jsx` and change line 14:

**Before:**
```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
```

**After:** (replace with your actual IP)
```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://192.168.1.100:8000';
```

Then start:
```bash
npm run dev
```

---

## Step 4: Access from Another Laptop

On the **other laptop** (not the host), open a web browser and navigate to:

```
http://YOUR_HOST_IP:3000
```

**Example:**
```
http://192.168.1.100:3000
```

🎉 You should now see the Project Management App!

---

## Quick Reference

Replace `192.168.1.100` with your actual host machine IP:

| Service | URL on Host Machine | URL from Other Laptop |
|---------|-------------------|----------------------|
| Frontend | http://localhost:3000 | http://192.168.1.100:3000 |
| Backend API | http://localhost:8000 | http://192.168.1.100:8000 |
| API Docs | http://localhost:8000/docs | http://192.168.1.100:8000/docs |

---

## Troubleshooting

### Problem: "Cannot connect" or "Connection refused"

**Solution 1: Check Firewall**

**Windows:**
1. Open Windows Defender Firewall
2. Click "Allow an app through firewall"
3. Click "Change settings"
4. Click "Allow another app"
5. Add Python (python.exe) and allow for Private networks
6. Add Node.js if needed

**Quick Command (Windows PowerShell as Admin):**
```powershell
# Allow port 8000 for backend
New-NetFirewallRule -DisplayName "FastAPI Backend" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow

# Allow port 3000 for frontend
New-NetFirewallRule -DisplayName "React Frontend" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```

**macOS:**
```bash
# Usually no issues on macOS, but if blocked:
# System Preferences → Security & Privacy → Firewall → Firewall Options
# Add Python and Node to allowed apps
```

**Linux:**
```bash
# Ubuntu/Debian with ufw
sudo ufw allow 3000/tcp
sudo ufw allow 8000/tcp

# CentOS/RHEL with firewalld
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --permanent --add-port=8000/tcp
sudo firewall-cmd --reload
```

**Solution 2: Verify Both Laptops on Same Network**
- Check WiFi/network name on both devices
- Make sure both are on the same network (not guest network)

**Solution 3: Test Backend Connectivity**

From the other laptop, try accessing just the backend:
```
http://YOUR_HOST_IP:8000
```

If this works but frontend doesn't, the issue is with the frontend configuration.

**Solution 4: Restart Servers**

Stop both servers (Ctrl+C) and restart them after making configuration changes.

### Problem: Frontend loads but shows "Error fetching tasks"

**Cause:** The frontend can't reach the backend API.

**Solution:**
1. Verify the backend is running on the host machine
2. Check the API URL in the frontend:
   - Open browser DevTools (F12)
   - Go to Console tab
   - Look for the API URL being called
   - Make sure it's using your IP address, not "localhost"

3. Create/update `frontend/.env`:
```env
VITE_API_URL=http://YOUR_HOST_IP:8000
```

4. Restart the frontend server (Ctrl+C then `npm run dev`)

### Problem: Can access on host machine but not from other laptop

**Cause:** Vite dev server only listening on localhost.

**Solution:** Already fixed! The `vite.config.js` has been updated with `host: '0.0.0.0'`

Verify by checking the terminal output when starting frontend:
```
  ➜  Local:   http://localhost:3000/
  ➜  Network: http://192.168.1.100:3000/
```

If you don't see "Network:" line, make sure `vite.config.js` has:
```javascript
server: {
  port: 3000,
  host: '0.0.0.0',
}
```

### Problem: IP address keeps changing

**Cause:** DHCP assigns dynamic IPs.

**Solution:** Set a static IP for your host machine

**Windows:**
1. Settings → Network & Internet → your connection → Properties
2. IP settings → Edit → Manual
3. Set static IP, subnet mask, and gateway

**macOS:**
1. System Preferences → Network
2. Select connection → Advanced → TCP/IP
3. Configure IPv4: Manually
4. Enter IP address, subnet mask, and router

**Linux:**
```bash
# Edit network configuration
sudo nano /etc/netplan/01-netcfg.yaml
# Set static IP configuration
```

---

## Security Notes

⚠️ **For Development Only**

The current configuration allows connections from any origin (`allow_origins=["*"]`).

**For Production:**
1. Update backend CORS to specific origins:
```python
allow_origins=[
    "http://192.168.1.100:3000",
    "http://yourdomain.com"
]
```

2. Use HTTPS instead of HTTP
3. Implement authentication
4. Use environment variables for sensitive data
5. Add rate limiting

---

## Testing Checklist

On **host machine**:
- [ ] Backend running at http://localhost:8000
- [ ] Frontend running at http://localhost:3000
- [ ] Can access app at http://localhost:3000
- [ ] Know your IP address (e.g., 192.168.1.100)

On **other laptop**:
- [ ] Connected to same network as host
- [ ] Can access http://YOUR_HOST_IP:8000 (API)
- [ ] Can access http://YOUR_HOST_IP:3000 (App)
- [ ] App loads and shows tasks

---

## Alternative: Using ngrok (Internet Access)

If you want to share your app over the internet (not just local network):

1. Install ngrok: https://ngrok.com/download

2. Start your servers normally

3. Open two terminals and run:

**Terminal 1 (Backend):**
```bash
ngrok http 8000
```
You'll get a URL like: `https://abc123.ngrok.io`

**Terminal 2 (Frontend):**
```bash
ngrok http 3000
```
You'll get a URL like: `https://xyz789.ngrok.io`

4. Update frontend `.env`:
```env
VITE_API_URL=https://abc123.ngrok.io
```

5. Share the frontend URL with anyone: `https://xyz789.ngrok.io`

**Note:** Free ngrok URLs change each time. Paid plans offer static URLs.

---

## Summary

**Quick Setup:**
1. Find host IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
2. Update frontend `.env` with: `VITE_API_URL=http://YOUR_IP:8000`
3. Start backend: `cd backend && python main.py`
4. Start frontend: `cd frontend && npm run dev`
5. Access from other laptop: `http://YOUR_IP:3000`

**Need Help?**
- Check firewall settings
- Verify same network
- Test backend URL first
- Check browser console for errors

---

Happy remote accessing! 🚀

