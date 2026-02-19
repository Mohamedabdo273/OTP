require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const qrcode = require("qrcode");
const { Client, LocalAuth } = require("whatsapp-web.js");
const crypto = require("crypto");

const app = express();
app.use(express.json());
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"]
    }
  }
}));
app.use(express.static('.')); // Serve static files from current directory

// Logger بسيط
const log = (level, msg) => console.log(`[${new Date().toISOString()}] ${level}: ${msg}`);

// Rate limit عام
app.use(rateLimit({ windowMs: 60_000, max: 120 }));

// Memory storage for OTP
const memoryStore = {};

let currentQrDataUrl = null;
let isReady = false;
let initializationError = null;

// Configure Puppeteer for different environments
async function getPuppeteerConfig() {
  // Try to find Chrome/Chromium in different locations
  const possiblePaths = [
    process.env.CHROME_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);

  const config = {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-software-rasterizer',
      '--no-first-run',
      '--no-default-browser-check',
    ],
    timeout: 120000,
  };

  // Only set executablePath if we have a specific path
  if (process.env.CHROME_PATH) {
    config.executablePath = process.env.CHROME_PATH;
    log("INFO", `Using custom Chrome path: ${process.env.CHROME_PATH}`);
  } else if (process.env.NODE_ENV === 'production') {
    // In production, let Puppeteer find Chrome automatically
    log("INFO", "Production mode: Puppeteer will auto-discover Chrome/Chromium");
  }

  return config;
}

let puppeteerConfig = null;

const wa = new Client({
  authStrategy: new LocalAuth({ clientId: "otp-wa-session" }),
  puppeteer: null,  // Will be set dynamically
});

wa.on("qr", async (qr) => {
  try {
    currentQrDataUrl = await qrcode.toDataURL(qr);
    isReady = false;
    initializationError = null;
    log("INFO", "QR code generated - waiting for scan");
  } catch (err) {
    log("ERROR", `QR generation failed: ${err.message}`);
  }
});

wa.on("ready", () => {
  isReady = true;
  currentQrDataUrl = null;
  initializationError = null;
  log("INFO", "WhatsApp session READY");
});

wa.on("disconnected", (reason) => {
  isReady = false;
  currentQrDataUrl = null;
  log("WARN", `WhatsApp disconnected: ${reason}`);
});

wa.on("auth_failure", (message) => {
  initializationError = message;
  log("ERROR", `WhatsApp auth failed: ${message}`);
});

// Note: wa.initialize() is called in startServer() function after Puppeteer config is ready
// Don't call it here to avoid issues with dynamic Puppeteer configuration

// Helpers
function normalizePhone(phone) {
  // مطلوب يكون +20...
  if (!phone || typeof phone !== "string" || !phone.startsWith("+")) return null;
  return phone.replace(/\s+/g, "");
}

function genOtp() {
  // 4 digits
  const n = crypto.randomInt(1000, 10000);
  return String(n);
}

function otpKey(phone) { return `otp:${phone}`; }

async function setOtp(phone, otp) {
  const payload = { otp, attempts: 0, createdAt: Date.now(), expiresAt: Date.now() + 180000 };
  memoryStore[otpKey(phone)] = payload;
  // Clean up expired entries periodically
  if (Object.keys(memoryStore).length % 10 === 0) {
    const now = Date.now();
    for (const key in memoryStore) {
      if (memoryStore[key].expiresAt < now) {
        delete memoryStore[key];
      }
    }
  }

  log("INFO", `OTP set for ${phone} (Memory)`);
}

async function getOtp(phone) {
  const key = otpKey(phone);
  const entry = memoryStore[key];
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    delete memoryStore[key];
    return null;
  }
  return entry;
}

async function updateOtp(phone, obj) {
  const key = otpKey(phone);
  const entry = memoryStore[key];
  if (entry) {
    memoryStore[key] = { ...obj, expiresAt: entry.expiresAt };
  }

  log("INFO", `OTP updated for ${phone}`);
}

async function delOtp(phone) {
  const key = otpKey(phone);

  delete memoryStore[key];

  log("INFO", `OTP deleted for ${phone}`);
}

async function sendWhatsApp(phone, text) {
  if (!isReady) throw new Error("WA_NOT_CONNECTED");
  const chatId = phone.replace("+", "") + "@c.us";
  await wa.sendMessage(chatId, text);
  log("INFO", `WhatsApp message sent to ${phone}`);
}

// Health Check Endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    whatsapp: isReady ? "connected" : "disconnected",
    storage: "Memory (temporary - restart loses data)",
    memoryUsage: Object.keys(memoryStore).length
  });
});

// 1) GET /qr - Serve QR HTML page
app.get("/qr", (req, res) => {
  // Check if requesting JSON (for API calls)
  if (req.accepts('json') && !req.accepts('html')) {
    return res.json({
      connected: isReady,
      qr: currentQrDataUrl || null,
      timestamp: new Date(),
      message: isReady ? "Connected" : "Scan QR code to connect"
    });
  }
  
  // Serve HTML page
  res.sendFile(__dirname + '/qr.html');
});

// Serve simple QR page
app.get("/qr-simple", (req, res) => {
  res.sendFile(__dirname + '/qr-simple.html');
});

// API endpoint for QR data (JSON only)
app.get("/qr-api", async (req, res) => {
  try {
    log("DEBUG", `QR API called - isReady: ${isReady}, hasQR: ${!!currentQrDataUrl}`);
    
    if (isReady) {
      return res.json({ 
        connected: true, 
        timestamp: new Date(),
        message: "WhatsApp connected"
      });
    }

    if (!currentQrDataUrl) {
      return res.status(503).json({ 
        connected: false,
        qr: null,
        message: "QR not ready yet. Initializing WhatsApp...",
        error: initializationError || "Waiting for WhatsApp to generate QR",
        status: "initializing"
      });
    }

    res.json({ 
      connected: false, 
      qr: currentQrDataUrl, 
      timestamp: new Date(),
      message: "Scan QR code to connect",
      status: "waiting_for_scan"
    });
  } catch (err) {
    log("ERROR", `GET /qr-api failed: ${err.message}`);
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// 2) POST /sendotp
app.post("/sendotp", rateLimit({ windowMs: 60_000, max: 5 }), async (req, res) => {
  try {
    const phone = normalizePhone(req.body?.phone);
    if (!phone) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid phone format. Use +20XXXXXXXXXX format" 
      });
    }

    if (!isReady) {
      return res.status(503).json({ 
        success: false, 
        message: "WhatsApp not ready. Visit /qr to link device" 
      });
    }

    const otp = genOtp();
    await setOtp(phone, otp);

    const msg = `رمز التحقق الخاص بك هو: ${otp}\nصالح لمدة 3 دقائق.`;
    try {
      await sendWhatsApp(phone, msg);
      const storage = "Memory (temporary)";
      return res.json({ 
        success: true, 
        message: "OTP sent successfully",
        storage: storage
      });
    } catch (e) {
      log("ERROR", `Failed to send WhatsApp message to ${phone}: ${e.message}`);
      return res.status(400).json({ 
        success: false, 
        message: "Failed to send message. Check WhatsApp connection." 
      });
    }
  } catch (err) {
    log("ERROR", `POST /sendotp failed: ${err.message}`);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// 3) POST /verifyotp
app.post("/verifyotp", async (req, res) => {
  try {
    const phone = normalizePhone(req.body?.phone);
    const otp = String(req.body?.otp || "").trim();

    if (!phone || !otp) {
      return res.status(400).json({ 
        success: false, 
        message: "Phone and OTP are required" 
      });
    }

    const entry = await getOtp(phone);
    if (!entry) {
      return res.status(400).json({ 
        success: false, 
        message: "OTP not found or expired" 
      });
    }

    if (entry.attempts >= 5) {
      await delOtp(phone);
      log("WARN", `Too many attempts for ${phone}`);
      return res.status(429).json({ 
        success: false, 
        message: "Too many incorrect attempts. OTP expired" 
      });
    }

    if (entry.otp !== otp) {
      entry.attempts += 1;
      await updateOtp(phone, entry);
      log("WARN", `Invalid OTP attempt for ${phone} - ${entry.attempts}/5`);
      return res.status(400).json({ 
        success: false, 
        message: `Invalid OTP. Attempts: ${entry.attempts}/5` 
      });
    }

    await delOtp(phone);
    log("INFO", `OTP verified successfully for ${phone}`);
    return res.json({ success: true, message: "Verified successfully" });
  } catch (err) {
    log("ERROR", `POST /verifyotp failed: ${err.message}`);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  log("ERROR", `Unhandled error: ${err.message}`);
  res.status(500).json({ success: false, message: "Internal server error" });
});

// Graceful shutdown
process.on("SIGINT", async () => {
  log("INFO", "Received SIGINT - shutting down gracefully...");
  if (wa) {
    await wa.destroy();
  }
  process.exit(0);
});

// Server startup
async function startServer() {
  try {
    // Initialize Puppeteer config and WhatsApp client
    log("INFO", "Initializing WhatsApp client with Puppeteer...");
    puppeteerConfig = await getPuppeteerConfig();
    wa.options.puppeteer = puppeteerConfig;
    
    // Initialize WhatsApp
    wa.initialize().catch(err => {
      initializationError = err.message;
      log("ERROR", `WhatsApp initialization failed: ${err.message}`);
    });
    
    const port = process.env.PORT || 3001;
    app.listen(port, () => {
      log("INFO", `OTP WhatsApp Service running on port ${port}`);
      log("INFO", "Storage mode: Memory (restart loses data)");
      log("INFO", "Waiting for WhatsApp connection...");
    });
  } catch (err) {
    log("ERROR", `Failed to start server: ${err.message}`);
    // Don't exit - continue running so Azure can restart if needed
    // process.exit(1);
  }
}

startServer();
