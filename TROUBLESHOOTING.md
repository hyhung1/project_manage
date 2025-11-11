# Troubleshooting: No Data on Remote Laptop 🔧

## Problem: App loads but shows 0 tasks and empty table

This means the frontend is working, but it can't connect to the backend API.

---

## Solution Steps

### Step 1: Check Browser Console for Errors

On the **other laptop** where you see no data:

1. Press **F12** to open Developer Tools
2. Click the **Console** tab
3. Look for error messages (usually in red)

**Common errors you might see:**
- `Failed to fetch`
- `Network Error`
- `ERR_CONNECTION_REFUSED`
- `CORS error`

Take a screenshot or note the error message.

---

### Step 2: Verify Backend API is Accessible

On the **other laptop**, open a new browser tab and try to access the backend directly:

```
http://YOUR_HOST_IP:8000/api/tasks
```

**Example:**
```
http://192.168.1.100:8000/api/tasks
```

**Expected result:** You should see JSON data with tasks:
```json
[
  {
    "id": 1,
    "title": "Project Setup",
    "status": "done",
    ...
  },
  ...
]
```

**If you see this JSON data:** Backend is accessible ✅ - Problem is in frontend configuration
**If you get an error:** Backend is not accessible ❌ - See Step 3

---

### Step 3: Check .env File Configuration

On the **host laptop** (the one running the servers):

1. Navigate to the `frontend` folder
2. Check if `.env` file exists
3. Open `.env` and verify it has the correct IP address

**The .env file should contain:**
```
VITE_API_URL=http://YOUR_ACTUAL_IP:8000
```

**To create/update .env file:**

**Windows (Command Prompt):**
```bash
cd frontend
echo VITE_API_URL=http://192.168.1.100:8000 > .env
```

**Windows (PowerShell):**
```powershell
cd frontend
Set-Content -Path .env -Value "VITE_API_URL=http://192.168.1.100:8000"
```

**Mac/Linux:**
```bash
cd frontend
echo "VITE_API_URL=http://192.168.1.100:8000" > .env
```

**Replace `192.168.1.100` with YOUR actual IP address!**

---

### Step 4: Restart Frontend Server

**This is crucial!** Environment variables are only loaded when the server starts.

1. Go to the terminal running the frontend
2. Press **Ctrl+C** to stop it
3. Start it again:
```bash
npm run dev
```

4. Check the output - it should show:
```
➜  Local:   http://localhost:3000/
➜  Network: http://192.168.1.100:3000/
```

---

### Step 5: Test Again

On the **other laptop**, refresh the browser (Ctrl+F5 or Cmd+Shift+R for hard refresh)

You should now see the 10 sample tasks!

---

## Still Not Working? Advanced Troubleshooting

### Check 1: Verify IP Address

On **host laptop**, make sure you're using the correct IP:

**Windows:**
```bash
ipconfig
```
Look for **IPv4 Address** under your WiFi adapter (not Ethernet, not VirtualBox)

**Mac/Linux:**
```bash
ifconfig
```
or
```bash
ip addr show
```

The IP should start with:
- `192.168.x.x` (most common for home WiFi)
- `10.x.x.x` (some networks)
- NOT `127.0.0.1` (that's localhost only!)
- NOT `169.254.x.x` (that's an auto-assigned invalid IP)

### Check 2: Test Backend from Host Laptop First

On the **host laptop**, open browser and test:
```
http://localhost:8000/api/tasks
```

If this doesn't work, the backend isn't running properly. Restart it:
```bash
cd backend
python main.py
```

### Check 3: Firewall Settings

**Windows - Allow ports through firewall:**

Run PowerShell as Administrator:
```powershell
# Allow Backend
New-NetFirewallRule -DisplayName "FastAPI Backend" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow

# Allow Frontend  
New-NetFirewallRule -DisplayName "React Frontend" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```

**Or manually:**
1. Search "Windows Defender Firewall"
2. Click "Allow an app through firewall"
3. Look for Python and Node.js
4. Make sure "Private" is checked for both

**Mac:**
Usually no firewall issues, but if enabled:
1. System Preferences → Security & Privacy → Firewall
2. Click "Firewall Options"
3. Add Python and Node to allowed apps

**Linux:**
```bash
sudo ufw allow 8000/tcp
sudo ufw allow 3000/tcp
```

### Check 4: Network Configuration

Both laptops MUST be on the same network:

**Host laptop:**
- WiFi: Check WiFi name/SSID
- IP: Note the IP address

**Other laptop:**
- WiFi: Connect to THE SAME WiFi name
- Don't use "Guest Network" - use the main network
- Disable VPN if running

### Check 5: Test with curl (Advanced)

On the **other laptop**, if you have curl installed:

```bash
curl http://YOUR_HOST_IP:8000/api/tasks
```

This will show if the backend is accessible at the network level.

---

## Quick Diagnostic Checklist

On **HOST laptop** (running servers):

- [ ] Backend is running (`python main.py` shows no errors)
- [ ] Frontend is running (`npm run dev` shows no errors)
- [ ] I know my IP address (from `ipconfig` or `ifconfig`)
- [ ] `.env` file exists in `frontend` folder
- [ ] `.env` contains `VITE_API_URL=http://MY_IP:8000`
- [ ] Restarted frontend AFTER creating .env
- [ ] Can access `http://localhost:8000/api/tasks` in browser
- [ ] Can access `http://MY_IP:8000/api/tasks` in browser
- [ ] Firewall allows ports 3000 and 8000

On **OTHER laptop**:

- [ ] Connected to same WiFi as host laptop
- [ ] Can access `http://HOST_IP:8000/api/tasks` (shows JSON)
- [ ] Can access `http://HOST_IP:3000` (shows app UI)
- [ ] Checked browser console (F12) for errors
- [ ] Tried hard refresh (Ctrl+F5)

---

## Common Mistakes

❌ **Forgot to create .env file**
✅ Create `frontend/.env` with your IP

❌ **Created .env but didn't restart frontend**
✅ Press Ctrl+C and run `npm run dev` again

❌ **Used localhost in .env**
✅ Use your actual IP address (192.168.x.x)

❌ **Wrong IP address in .env**
✅ Double-check with `ipconfig` or `ifconfig`

❌ **Different WiFi networks**
✅ Both laptops on the SAME WiFi

❌ **Firewall blocking connections**
✅ Allow ports 3000 and 8000

---

## Working Example

Here's what a working setup looks like:

**Host laptop IP:** `192.168.1.100`

**File: `frontend/.env`**
```
VITE_API_URL=http://192.168.1.100:8000
```

**Terminal 1 - Backend:**
```bash
cd backend
python main.py
# Output: Uvicorn running on http://0.0.0.0:8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# Output: 
#   ➜  Local:   http://localhost:3000/
#   ➜  Network: http://192.168.1.100:3000/
```

**Other laptop browser:**
- Open: `http://192.168.1.100:3000`
- Should see 10 tasks loaded!

---

## Need More Help?

If you're still having issues, tell me:
1. What error do you see in browser console? (F12 → Console)
2. Can you access `http://YOUR_IP:8000/api/tasks` from the other laptop?
3. Does the `.env` file exist in the frontend folder?
4. What's your host laptop's IP address?

This will help me give you a specific solution!

