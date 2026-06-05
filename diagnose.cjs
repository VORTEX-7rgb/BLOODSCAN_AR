const fs = require('fs');
const path = require('path');

async function runDiagnostics() {
  console.log("==================================================");
  console.log("          BLOODSCAN AI DIAGNOSTIC CHECK           ");
  console.log("==================================================");

  // 1. Check file structure
  console.log("\n[1] Checking local project files...");
  const criticalFiles = [
    'index.html',
    'package.json',
    'src/main.tsx',
    'src/App.tsx',
    'src/index.css',
    'src/services/db.ts',
    'src/services/multiAgent.ts',
    'src/services/supabaseClient.ts',
    'src/pages/Assistant.tsx',
    'src/pages/Scanner.tsx',
    'src/pages/Dashboard.tsx'
  ];

  let filesOk = true;
  for (const file of criticalFiles) {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      console.log(`  ✓ ${file} found.`);
    } else {
      console.error(`  ✗ ${file} is missing!`);
      filesOk = false;
    }
  }

  // 2. Read .env.local
  console.log("\n[2] Checking environment configuration (.env.local)...");
  const envPath = path.join(__dirname, '.env.local');
  let geminiKey = '';
  
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/VITE_GEMINI_API_KEY\s*=\s*(.+)/);
    if (match && match[1]) {
      geminiKey = match[1].trim();
      console.log(`  ✓ VITE_GEMINI_API_KEY found: ${geminiKey.substring(0, 8)}... (redacted)`);
    } else {
      console.warn("  ✗ VITE_GEMINI_API_KEY is not defined in .env.local.");
    }
  } else {
    console.warn("  ✗ .env.local file not found. App will run in SIMULATION mode.");
  }

  // 3. Test Gemini API connection if key exists
  if (geminiKey) {
    console.log("\n[3] Testing Google Gemini API connectivity...");
    try {
      const prompt = "Say 'Diagnostics Active' and nothing else.";
      const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent?key=${geminiKey}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      const data = await response.json();
      if (response.ok && data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        console.log(`  ✓ Gemini API response: "${data.candidates[0].content.parts[0].text.trim()}"`);
        console.log("  ★ GEMINI CONNECTION STATUS: SUCCESS & ACTIVE!");
      } else {
        console.error("  ✗ Gemini API returned an error:", data.error || data);
        console.error("  ★ GEMINI CONNECTION STATUS: FAILED. Check if API Key is correct.");
      }
    } catch (err) {
      console.error("  ✗ Request failed:", err.message);
      console.error("  ★ GEMINI CONNECTION STATUS: FAILED.");
    }
  } else {
    console.log("\n[3] Gemini API test skipped (running in local simulation mode).");
  }

  console.log("\n==================================================");
  console.log("Diagnostics complete.");
  console.log("==================================================");
}

runDiagnostics();
