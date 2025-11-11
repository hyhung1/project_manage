# 🌐 Access App from Another Laptop - Simple Steps

## Quick 5-Step Guide

### Step 1: Find Your IP Address (on the laptop running the servers)

**Windows:**
Open Command Prompt and type:
```bash
ipconfig
```
Look for "IPv4 Address" - it will look like: `192.168.1.100` or `10.0.0.25`

**Mac/Linux:**
Open Terminal and type:
```bash
hostname -I
```
or
```bash
ifconfig | grep "inet "
```

**Write down this IP address!** Example: `192.168.1.100`

---

### Step 2: Update Frontend Configuration

In the `frontend` folder, create a file named `.env`:

**Windows:**
```bash
cd frontend
echo VITE_API_URL=http://YOUR_IP_HERE:8000 > .env
```

**Mac/Linux:**
```bash
cd frontend
echo "VITE_API_URL=http://YOUR_IP_HERE:8000" > .env
```

Replace `YOUR_IP_HERE` with your actual IP address from Step 1.

**Example:**
```
VITE_API_URL=http://192.168.1.100:8000
```

---

### Step 3: Start Backend Server

```bash
cd backend
python main.py
```

Keep this terminal window open.

---

### Step 4: Start Frontend Server

Open a **NEW** terminal:

```bash
cd frontend
npm run dev
```

You should see output like:
```
➜  Local:   http://localhost:3000/
➜  Network: http://192.168.1.100:3000/
```

The "Network" URL is what you'll use from the other laptop!

---

### Step 5: Access from Other Laptop

On your **other laptop** (must be on the same WiFi network), open a web browser and go to:

```
http://YOUR_IP_ADDRESS:3000
```

**Example:**
```
http://192.168.1.100:3000
```

🎉 **Done!** You should see the Project Management App!

---

## Troubleshooting

### Issue: "This site can't be reached"

**Fix 1: Check Firewall (Windows)**

Run PowerShell as Administrator and type:
```powershell
New-NetFirewallRule -DisplayName "Backend" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow
New-NetFirewallRule -DisplayName "Frontend" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```

**Fix 2: Make Sure Both Laptops Are on Same WiFi**

Both devices must be connected to the **same** WiFi network.

**Fix 3: Restart Servers**

Press `Ctrl+C` in both terminals to stop the servers, then start them again (Steps 3 & 4).

---

### Issue: Page loads but shows "Loading..." forever

The frontend can't connect to the backend.

**Fix:**
1. Make sure the `.env` file has the correct IP address
2. Restart the frontend server (Ctrl+C, then `npm run dev` again)
3. Check browser console (press F12) for error messages

---

## Visual Summary

```
[Laptop A - Host]                    [Laptop B - Remote]
Running servers                      Just browser
192.168.1.100                        Same WiFi network
    ↓                                    ↓
Backend: :8000         ←────────────────────
Frontend: :3000        ←────────────────────
```

---

## Need More Help?

See the full guide: [NETWORK_ACCESS_GUIDE.md](NETWORK_ACCESS_GUIDE.md)

---

**That's it! Enjoy your remote access! 🚀**

