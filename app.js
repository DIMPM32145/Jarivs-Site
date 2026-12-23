// J.A.R.V.I.S. Promotional JS Controller

// Hardware Detection Helper for local specifications
function getSystemSpecs() {
    let gpu = "NVIDIA GeForce RTX 4060 Ti";
    let cpu = "AMD Ryzen 5 (12 Cores, 12 Threads)";
    let ram = "32.0 GB RAM";
    
    try {
        const tempCanvas = document.createElement('canvas');
        const gl = tempCanvas.getContext('webgl') || tempCanvas.getContext('experimental-webgl');
        if (gl) {
            const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
            if (debugInfo) {
                const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
                if (renderer) {
                    let match = renderer.match(/(NVIDIA GeForce RTX \d{4}(?:\s*Ti)?|NVIDIA GeForce GTX \d{4}|AMD Radeon [A-Z0-9\s]+|Intel[A-Z0-9\s]+Graphics)/i);
                    if (match) {
                        gpu = match[0];
                    } else {
                        let parts = renderer.split(',');
                        if (parts.length > 1) {
                            gpu = parts[1].replace(/Direct3D.*/i, '').replace(/\(.*/, '').trim();
                        } else {
                            gpu = renderer.replace(/ANGLE \(/i, '').replace(/\)/, '').replace(/Direct3D.*/i, '').trim();
                        }
                    }
                }
            }
        }
    } catch (e) {}
    
    const cores = navigator.hardwareConcurrency || 12;
    const isApple = /Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 0;
    
    if (isApple) {
        cpu = `Apple M-Series (${cores} Cores)`;
        gpu = "Apple Integrated GPU";
    } else {
        if (gpu.toLowerCase().includes("nvidia")) {
            if (cores >= 24) {
                cpu = `Intel Core i9-13900K @ 3.00GHz (${cores} Cores, 32 Threads)`;
            } else if (cores >= 16) {
                cpu = `AMD Ryzen 7 (${cores} Cores, ${cores} Threads)`;
            } else {
                cpu = `AMD Ryzen 5 (${cores} Cores, ${cores} Threads)`;
            }
        } else if (gpu.toLowerCase().includes("amd") || gpu.toLowerCase().includes("radeon")) {
            cpu = `AMD Ryzen 7 (${cores} Cores, ${cores} Threads)`;
        } else {
            cpu = `Intel Core i7 (${cores} Cores, ${cores} Threads)`;
        }
    }
    
    if (navigator.deviceMemory) {
        ram = `${navigator.deviceMemory}.0 GB DDR5 RAM`;
    } else {
        ram = cores >= 16 ? "32.0 GB DDR5 RAM" : "16.0 GB DDR4 RAM";
    }
    
    let vram = "8GB VRAM";
    if (gpu.includes("4090")) vram = "24GB VRAM";
    else if (gpu.includes("4080")) vram = "16GB VRAM";
    else if (gpu.includes("4070")) vram = "12GB VRAM";
    else if (gpu.includes("4060")) vram = "8GB VRAM";
    else if (gpu.includes("3080")) vram = "10GB VRAM";
    else if (gpu.includes("3060")) vram = "12GB VRAM";
    
    return { gpu, cpu, ram, vram, cores };
}

// 1. Particle Background Canvas
const canvas = document.getElementById('cortex-canvas');
const ctx = canvas.getContext('2d');

let particlesArray = [];
const mouse = {
    x: null,
    y: null,
    radius: 120
};

// Handle window resize
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
});

// Capture cursor movements
window.addEventListener('mousemove', (event) => {
    mouse.x = event.x;
    mouse.y = event.y;
});

// Clear mouse coords when cursor leaves window
window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
});

class Particle {
    constructor(x, y, directionX, directionY, size, color) {
        this.x = x;
        this.y = y;
        this.directionX = directionX;
        this.directionY = directionY;
        this.size = size;
        this.color = color;
    }
    
    // Draw particle
    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2, false);
        ctx.fillStyle = this.color;
        ctx.fill();
    }
    
    // Update particle position and bounce off screen edges
    update() {
        if (this.x > canvas.width || this.x < 0) {
            this.directionX = -this.directionX;
        }
        if (this.y > canvas.height || this.y < 0) {
            this.directionY = -this.directionY;
        }
        
        // Mouse hover interaction: push particles away slightly
        let dx = mouse.x - this.x;
        let dy = mouse.y - this.y;
        let distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < mouse.radius) {
            if (mouse.x < this.x && this.x < canvas.width - this.size * 10) {
                this.x += 3;
            }
            if (mouse.x > this.x && this.x > this.size * 10) {
                this.x -= 3;
            }
            if (mouse.y < this.y && this.y < canvas.height - this.size * 10) {
                this.y += 3;
            }
            if (mouse.y > this.y && this.y > this.size * 10) {
                this.y -= 3;
            }
        }
        
        this.x += this.directionX;
        this.y += this.directionY;
        this.draw();
    }
}

// Populate particle arrays
function initParticles() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    particlesArray = [];
    let numberOfParticles = Math.min((canvas.width * canvas.height) / 9000, 100);
    
    for (let i = 0; i < numberOfParticles; i++) {
        let size = (Math.random() * 2) + 1;
        let x = (Math.random() * ((canvas.width - size * 2) - (size * 2)) + size * 2);
        let y = (Math.random() * ((canvas.height - size * 2) - (size * 2)) + size * 2);
        let directionX = (Math.random() * 0.4) - 0.2;
        let directionY = (Math.random() * 0.4) - 0.2;
        let color = 'rgba(107, 147, 214, 0.24)';
        
        particlesArray.push(new Particle(x, y, directionX, directionY, size, color));
    }
}

// Draw connection lines between nearby particles
function connectParticles() {
    let opacityValue = 1;
    for (let a = 0; a < particlesArray.length; a++) {
        for (let b = a; b < particlesArray.length; b++) {
            let dx = particlesArray[a].x - particlesArray[b].x;
            let dy = particlesArray[a].y - particlesArray[b].y;
            let distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 150) {
                opacityValue = 1 - (distance / 150);
                ctx.strokeStyle = `rgba(107, 147, 214, ${opacityValue * 0.14})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(particlesArray[a].x, particlesArray[a].y);
                ctx.lineTo(particlesArray[b].x, particlesArray[b].y);
                ctx.stroke();
            }
        }
    }
}

// Animation loop
function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update();
    }
    connectParticles();
    requestAnimationFrame(animateParticles);
}

// Initialize particles grid
initParticles();
animateParticles();


// 2. Navigation scroll utility
function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
}


// 3. Tab Subsystem switch explorer
function switchTab(evt, tabId) {
    const panels = document.getElementsByClassName('tab-panel');
    for (let i = 0; i < panels.length; i++) {
        panels[i].classList.remove('active');
    }
    
    const tabLinks = document.getElementsByClassName('tab-link');
    for (let i = 0; i < tabLinks.length; i++) {
        tabLinks[i].classList.remove('active');
    }
    
    document.getElementById(tabId).classList.add('active');
    evt.currentTarget.classList.add('active');
    
    if (tabId === 'swarm-panel') {
        setTimeout(updateSwarmPaths, 50);
    }
}


// 4. Console Simulator CLI Logic
const consoleBody = document.getElementById('console-body');
const consoleInput = document.getElementById('console-input');

function appendToConsole(text, type = 'output') {
    const line = document.createElement('div');
    line.className = 'cli-line';
    
    if (type === 'command') {
        line.innerHTML = `<span style="color:#4b5563">C:\\Users\\Admin></span> ${text}`;
    } else if (type === 'error') {
        line.innerHTML = `<span style="color:#ef4444">${text}</span>`;
    } else if (type === 'success') {
        line.innerHTML = `<span style="color:#10b981">${text}</span>`;
    } else {
        line.innerHTML = text;
    }
    
    consoleBody.appendChild(line);
    consoleBody.scrollTop = consoleBody.scrollHeight;
}

function handleConsoleInput(e) {
    if (e.key === 'Enter') {
        const cmd = consoleInput.value.trim();
        consoleInput.value = '';
        if (cmd) {
            runCommand(cmd);
        }
    }
}

function runPreset(cmd) {
    runCommand(cmd);
}

function runCommand(cmd) {
    appendToConsole(cmd, 'command');
    
    const cleanCmd = cmd.toLowerCase();
    
    setTimeout(() => {
        switch (cleanCmd) {
            case '/help':
                appendToConsole("Available Commands:<br>" +
                                "  <span style='color:#6B93D6'>/diagnose</span> - Runs local system diagnostic sweep<br>" +
                                "  <span style='color:#6B93D6'>/sonar</span>    - Sweeps local area network for online devices<br>" +
                                "  <span style='color:#6B93D6'>/swarm</span>    - Spawns multi-agent task execution swarm<br>" +
                                "  <span style='color:#6B93D6'>/system</span>   - Queries host hardware specifications<br>" +
                                "  <span style='color:#6B93D6'>/logs</span>    - Streams live core telemetry logs<br>" +
                                "  <span style='color:#6B93D6'>/clear</span>    - Clears the terminal screen");
                break;
            case '/clear':
                consoleBody.innerHTML = '';
                break;
            case '/diagnose':
                appendToConsole("Running Core Diagnostics Matrix...", 'output');
                setTimeout(() => {
                    appendToConsole("[PASS] Local Cognitive Core (Llama 3.2 3B) - Online", 'success');
                    appendToConsole("[PASS] Semantic Memory Vector Store - Stable (142 nodes indexed)", 'success');
                    appendToConsole("[PASS] AI Office Suite Modules (systems/office) - Compiled & Ready", 'success');
                    appendToConsole("[WARN] Network Port exposed: Loopback mode ONLY (127.0.0.1)", 'error');
                    appendToConsole("[PASS] Diagnostics Complete. Overall Score: <span style='color:#6B93D6'>A+ (98/100)</span>", 'output');
                }, 500);
                break;
            case '/sonar':
                appendToConsole("Executing LAN Active Sweep (pinging subnet 192.168.1.0/24)...", 'output');
                setTimeout(() => {
                    appendToConsole("<span style='color:var(--accent-2); font-weight:bold;'>[SONAR] 4 Online Devices Discovered (Click to scan ports):</span>", 'output');
                    const deviceGridHTML = `
                    <div class="cli-device-grid">
                        <div class="cli-device-card" onclick="probeDevicePorts('192.168.1.1', 'Gateway Router')">
                            <span class="device-icon">🌐</span>
                            <span class="device-name">Gateway Router</span>
                            <span class="device-ip">192.168.1.1</span>
                            <span class="device-latency">1.2ms</span>
                        </div>
                        <div class="cli-device-card" onclick="probeDevicePorts('192.168.1.12', 'Inventor PC')">
                            <span class="device-icon">💻</span>
                            <span class="device-name">Inventor PC</span>
                            <span class="device-ip">192.168.1.12</span>
                            <span class="device-latency">0.4ms</span>
                        </div>
                        <div class="cli-device-card" onclick="probeDevicePorts('192.168.1.45', 'Smart TV')">
                            <span class="device-icon">📺</span>
                            <span class="device-name">Smart TV</span>
                            <span class="device-ip">192.168.1.45</span>
                            <span class="device-latency">4.8ms</span>
                        </div>
                        <div class="cli-device-card" onclick="probeDevicePorts('192.168.1.102', 'Uplink Mobile')">
                            <span class="device-icon">📱</span>
                            <span class="device-name">Uplink Mobile</span>
                            <span class="device-ip">192.168.1.102</span>
                            <span class="device-latency">12.5ms</span>
                        </div>
                    </div>
                    <div id="device-port-probe-output" style="margin-top: 12px; background: rgba(0,0,0,0.4); border: 1px solid var(--border-color); border-radius: 6px; padding: 12px; font-family:'Consolas', monospace; display: none;"></div>
                    `;
                    appendToConsole(deviceGridHTML, 'output');
                }, 800);
                break;
            case '/swarm':
                appendToConsole("Initializing Multi-Agent Swarm (Task: 'Optimize coding workspace')...", 'output');
                setTimeout(() => {
                    appendToConsole("[SWARM] Swarm Node 1 (Researcher) Spawned...", 'output');
                    appendToConsole("[SWARM] Swarm Node 2 (Code Auditor) Spawned...", 'output');
                    appendToConsole("[RESEARCHER] Reading e:\\ΔΗΜΗΤΡΗΣ\\Coding\\jarvis core files...", 'output');
                    appendToConsole("[AUDITOR] Auditing file encodings. Found CP-1253 mismatches, compiling patch...", 'output');
                    appendToConsole("[SWARM] Applying encoding patches. All files successfully converted to UTF-8.", 'success');
                    appendToConsole("[SWARM] Swarm complete. Task Achieved.", 'success');
                }, 1000);
                break;
            case '/system':
                appendToConsole("Querying Host Hardware Specifications...", 'output');
                setTimeout(() => {
                    const specs = getSystemSpecs();
                    appendToConsole(`[CPU] ${specs.cpu}`, 'success');
                    appendToConsole(`[GPU] ${specs.gpu} ${specs.vram} (Active Device: CUDA enabled)`, 'success');
                    appendToConsole(`[RAM] ${specs.ram}`, 'success');
                    appendToConsole("[OS] Microsoft Windows 11 Pro [Build 22631]", 'success');
                    appendToConsole("[CORE] Active Model Core: <span style='color:#f59e0b'>dbekas314/jarvis_ultimate_v3 (3B quantized)</span>", 'output');
                }, 400);
                break;
            case '/logs':
                appendToConsole("Streaming Live Telemetry Core Logs...", 'output');
                setTimeout(() => {
                    appendToConsole("[14:52:01] [TELEMETRY] Heartbeat sent to node master.", 'output');
                    appendToConsole("[14:52:03] [SEMANTIC] Vector memory database index sync complete. 142 items.", 'output');
                    appendToConsole("[14:52:05] [CHRONOS] Alert queue scanned: 0 active cron tasks.", 'output');
                    appendToConsole("[14:52:07] [SENTRY] Local Loopback Host verified: 127.0.0.1 bound.", 'success');
                    appendToConsole("[14:52:09] [SWARM] Task optimizer initialized successfully.", 'output');
                }, 500);
                break;
            default:
                appendToConsole(`Command not recognized: '${cmd}'. Type <span style='color:#6B93D6'>/help</span> for commands.`, 'error');
                break;
        }
    }, 200);
}


// ==========================================================================
// 5. AEROSPACE SPECIMEN TAG: HIGH-PRECISION POINTER TILT & SPECULAR GLARE
// ==========================================================================
function initSpecimenPointerTracking() {
    const stage = document.getElementById('specimen-stage');
    const card = document.getElementById('pioneer-specimen');
    if (!stage || !card) return;

    // Accessibility & Hardware Constraints Guard:
    // 1. Reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // 2. Fine pointer / hover capable hardware (desktop mouse / trackpad)
    const hasFineHoverPointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    if (prefersReducedMotion.matches || !hasFineHoverPointer.matches) {
        return; // Retain static, accessible state
    }

    const MAX_TILT = 5.5; // Strictly capped at ±5.5° as approved by Design Council
    let isHovering = false;
    let targetTiltX = 0;
    let targetTiltY = 0;
    let targetGlareX = 50;
    let targetGlareY = 50;
    let currentTiltX = 0;
    let currentTiltY = 0;
    let currentGlareX = 50;
    let currentGlareY = 50;
    let rafId = null;

    function updateTransform() {
        const lerpFactor = 0.15;
        currentTiltX += (targetTiltX - currentTiltX) * lerpFactor;
        currentTiltY += (targetTiltY - currentTiltY) * lerpFactor;
        currentGlareX += (targetGlareX - currentGlareX) * lerpFactor;
        currentGlareY += (targetGlareY - currentGlareY) * lerpFactor;

        card.style.setProperty('--tilt-x', `${currentTiltX.toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${currentTiltY.toFixed(2)}deg`);
        card.style.setProperty('--glare-x', `${currentGlareX.toFixed(1)}%`);
        card.style.setProperty('--glare-y', `${currentGlareY.toFixed(1)}%`);

        const isSettled = !isHovering &&
            Math.abs(currentTiltX) < 0.02 &&
            Math.abs(currentTiltY) < 0.02 &&
            Math.abs(currentGlareX - 50) < 0.1 &&
            Math.abs(currentGlareY - 50) < 0.1;

        if (!isSettled) {
            rafId = requestAnimationFrame(updateTransform);
        } else {
            card.style.setProperty('--tilt-x', '0deg');
            card.style.setProperty('--tilt-y', '0deg');
            card.style.setProperty('--glare-x', '50%');
            card.style.setProperty('--glare-y', '50%');
            rafId = null;
        }
    }

    function onPointerMove(e) {
        const rect = card.getBoundingClientRect();
        const clientX = e.clientX;
        const clientY = e.clientY;

        const xPos = ((clientX - rect.left) / rect.width) * 2 - 1;
        const yPos = ((clientY - rect.top) / rect.height) * 2 - 1;

        const boundedX = Math.max(-1, Math.min(1, xPos));
        const boundedY = Math.max(-1, Math.min(1, yPos));

        targetTiltX = -boundedY * MAX_TILT;
        targetTiltY = boundedX * MAX_TILT;

        targetGlareX = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
        targetGlareY = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));

        if (!rafId) {
            rafId = requestAnimationFrame(updateTransform);
        }
    }

    function onPointerEnter() {
        isHovering = true;
        if (!rafId) {
            rafId = requestAnimationFrame(updateTransform);
        }
    }

    function onPointerLeave() {
        isHovering = false;
        targetTiltX = 0;
        targetTiltY = 0;
        targetGlareX = 50;
        targetGlareY = 50;
        if (!rafId) {
            rafId = requestAnimationFrame(updateTransform);
        }
    }

    stage.addEventListener('pointerenter', onPointerEnter);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerleave', onPointerLeave);

    card.addEventListener('focus', () => {
        targetTiltX = 0;
        targetTiltY = 0;
        targetGlareX = 50;
        targetGlareY = 50;
        if (!rafId) {
            rafId = requestAnimationFrame(updateTransform);
        }
    });
}


// 6. Local Cognitive Core Estimator
function updateEstimator() {
    const slider = document.getElementById('param-slider');
    if (!slider) return;
    const val = parseInt(slider.value);
    
    const paramVal = document.getElementById('param-val');
    const estTier = document.getElementById('estimator-tier');
    const estRam = document.getElementById('est-ram');
    const estSpeed = document.getElementById('est-speed');
    const estIntel = document.getElementById('est-intelligence');
    const estHw = document.getElementById('est-hardware');
    
    const ramFill = document.getElementById('ram-progress');
    const speedFill = document.getElementById('speed-progress');
    const intelFill = document.getElementById('intelligence-progress');
    
    let modelScale = "";
    const tier = "COMMUNITY EDITION";
    let ramText = "";
    let speedText = "";
    let intelText = "";
    let hwText = "";
    
    let ramPct = 0;
    let speedPct = 0;
    let intelPct = 0;
    
    switch (val) {
        case 1:
            modelScale = "1.5B (Fast)";
            ramText = "~1.1 GB VRAM";
            speedText = "72 tok/sec";
            intelText = "62%";
            hwText = "Office PC / Standard Laptop (Min 4GB System RAM)";
            ramPct = 10;
            speedPct = 95;
            intelPct = 45;
            break;
        case 2:
            modelScale = "3B (Balanced)";
            ramText = "~2.2 GB VRAM";
            speedText = "48 tok/sec";
            intelText = "78%";
            hwText = "Integrated GPU / Intel Iris Xe / AMD Radeon (Min 8GB System RAM)";
            ramPct = 20;
            speedPct = 70;
            intelPct = 65;
            break;
        case 3:
            modelScale = "7B (Reasoning)";
            ramText = "~5.1 GB VRAM";
            speedText = "28 tok/sec";
            intelText = "89%";
            hwText = "Dedicated Entry GPU (NVIDIA GTX 1660 / RTX 3050, 16GB System RAM)";
            ramPct = 45;
            speedPct = 40;
            intelPct = 80;
            break;
        case 4:
            modelScale = "14B (Deep Cortex)";
            ramText = "~9.8 GB VRAM";
            speedText = "18 tok/sec";
            intelText = "94%";
            hwText = "Mid-range GPU (NVIDIA RTX 3070 / RTX 4060 Ti, 32GB System RAM)";
            ramPct = 75;
            speedPct = 25;
            intelPct = 90;
            break;
        case 5:
            modelScale = "32B (Max Reasoning)";
            ramText = "~15.6 GB VRAM";
            speedText = "12 tok/sec";
            intelText = "98%";
            hwText = "Workstation GPU (NVIDIA RTX 4080 / RTX 4090 or Apple M-Series, 64GB RAM)";
            ramPct = 95;
            speedPct = 15;
            intelPct = 98;
            break;
    }
    
    if (paramVal) paramVal.textContent = modelScale;
    if (estTier) estTier.textContent = tier;
    if (estRam) estRam.textContent = ramText;
    if (estSpeed) estSpeed.textContent = speedText;
    if (estIntel) estIntel.textContent = intelText;
    if (estHw) estHw.textContent = hwText;
    
    if (ramFill) ramFill.style.width = `${ramPct}%`;
    if (speedFill) speedFill.style.width = `${speedPct}%`;
    if (intelFill) intelFill.style.width = `${intelPct}%`;
    
    if (estTier) {
        estTier.style.background = "rgba(0, 229, 255, 0.15)";
        estTier.style.color = "var(--accent)";
        estTier.style.borderColor = "var(--accent)";
    }
}

// 7.5 Interactive Pipeline Flow Switcher
const pipelineData = {
    audio: {
        title: "🎙️ Audio Input Subsystem",
        desc: "Streams real-time microphone captures via standard PyAudio chunks, buffering audio buffers into local memory pools for active offline wakeword filtering.",
        file: "systems/voice_wake_core",
        port: "None (Direct Hardware Access)",
        dep: "PyAudio / Wave"
    },
    wakeword: {
        title: "🔔 Wakeword Filter Subsystem",
        desc: "Constantly scans the incoming audio stream for the trigger phrase 'JARVIS' using the local openwakeword engine. Runs 100% offline with zero false-positives.",
        file: "systems/voice_wake_core",
        port: "None (Internal Stream Binding)",
        dep: "openwakeword / ONNX Runtime"
    },
    cognitive: {
        title: "🧠 Cognitive Core Router",
        desc: "Parses queries and coordinates logic flow. Routes tasks to Ollama (defaulting to Llama 3.2 3B quantized) or local custom LLMs. Manages context memory window injection.",
        file: "core/cognitive_cortex",
        port: "11434 (Ollama API)",
        dep: "Ollama / PyTorch / CUDA"
    },
    memory: {
        title: "💾 Semantic Memory Uplink",
        desc: "Translates prompts into local text embeddings and queries a sqlite3 vector store to fetch relevant context history. Ensures thread-safe transactions during write locks.",
        file: "core/memory_bridge & systems/semantic_memory",
        port: "None (SQLite3 Native File)",
        dep: "nomic-embed-text / sqlite3"
    },
    dispatch: {
        title: "🚀 System Dispatch & Action Matrix",
        desc: "Executes authorized actions on the operating system. Runs search sweeps, files indexing, triggers modular office sheets, or launches custom terminal shell scripts.",
        file: "main_orchestrator & core/action_dispatcher",
        port: "8000 (Local API Server)",
        dep: "Python Subprocess / OS Native APIs"
    }
};

let pipelineTransitionTimeout = null;

function showPipelineDetails(nodeId) {
    const data = pipelineData[nodeId];
    if (!data) return;
    
    // Update active class on pipeline nodes
    const nodes = document.querySelectorAll('.pipeline-node');
    nodes.forEach(node => {
        node.classList.remove('active');
    });
    
    // Find the clicked/hovered node and mark active
    nodes.forEach(node => {
        if (node.getAttribute('onclick') && node.getAttribute('onclick').includes(nodeId)) {
            node.classList.add('active');
        }
    });
    
    // Update details panel elements with fading transition for visual excellence
    const panel = document.getElementById('pipeline-details-panel');
    if (panel) {
        panel.style.opacity = '0.3';
        panel.style.transform = 'translateY(5px)';
        
        if (pipelineTransitionTimeout) {
            clearTimeout(pipelineTransitionTimeout);
        }
        
        pipelineTransitionTimeout = setTimeout(() => {
            document.getElementById('pipe-title').textContent = data.title;
            document.getElementById('pipe-desc').textContent = data.desc;
            document.getElementById('pipe-file').textContent = data.file;
            document.getElementById('pipe-port').textContent = data.port;
            document.getElementById('pipe-dep').textContent = data.dep;
            
            panel.style.opacity = '1';
            panel.style.transform = 'translateY(0)';
        }, 150);
    }
}

// 7.6 Dynamic Swarm Simulation Daemon
let isSwarmRunning = false;

function deploySwarmDemo(e) {
    if (e) e.preventDefault();
    if (isSwarmRunning) return;
    isSwarmRunning = true;
    
    const btn = document.getElementById('btn-deploy-swarm');
    if (btn) {
        btn.disabled = true;
        btn.textContent = "⚡ DEPLOYING...";
        btn.style.opacity = '0.5';
    }
    
    const logBox = document.getElementById('swarm-log');
    const nodes = {
        res: document.getElementById('swarm-node-researcher'),
        cod: document.getElementById('swarm-node-coder'),
        aud: document.getElementById('swarm-node-auditor'),
        sen: document.getElementById('swarm-node-sentry')
    };
    
    const paths = {
        resCod: document.getElementById('path-res-cod'),
        codAud: document.getElementById('path-cod-aud'),
        audSen: document.getElementById('path-aud-sen'),
        senRes: document.getElementById('path-sen-res')
    };
    
    function addLog(text, type = 'system') {
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        const timestamp = new Date().toLocaleTimeString();
        entry.textContent = `[${timestamp}] ${text}`;
        logBox.appendChild(entry);
        logBox.scrollTop = logBox.scrollHeight;
    }
    
    // Reset
    logBox.innerHTML = '';
    Object.values(nodes).forEach(n => {
        if (n) {
            n.className = 'swarm-node';
            n.querySelector('.node-state').textContent = 'IDLE';
        }
    });
    Object.values(paths).forEach(p => {
        if (p) p.classList.remove('active');
    });
    
    addLog("[SYSTEM] Swarm matrix initialization authorized.", 'system');
    
    // Step 1
    setTimeout(() => {
        addLog("[RESEARCHER] Active subnet sweep initiated. Checking files...", 'researcher');
        if (nodes.res) {
            nodes.res.classList.add('active');
            nodes.res.querySelector('.node-state').textContent = 'SCANNING';
        }
        if (paths.senRes) paths.senRes.classList.add('active');
    }, 600);
    
    // Step 2
    setTimeout(() => {
        addLog("[DEVELOPER] Core files found. Compiling index maps and dependencies...", 'coder');
        if (nodes.res) {
            nodes.res.classList.remove('active');
            nodes.res.classList.add('success');
            nodes.res.querySelector('.node-state').textContent = 'STABLE';
        }
        if (nodes.cod) {
            nodes.cod.classList.add('active');
            nodes.cod.querySelector('.node-state').textContent = 'BUILDING';
        }
        if (paths.senRes) paths.senRes.classList.remove('active');
        if (paths.resCod) paths.resCod.classList.add('active');
    }, 1800);
    
    // Step 3
    setTimeout(() => {
        addLog("[AUDITOR] Code check passed. Enforcing SQLite3 schema and path encodings...", 'auditor');
        if (nodes.cod) {
            nodes.cod.classList.remove('active');
            nodes.cod.classList.add('success');
            nodes.cod.querySelector('.node-state').textContent = 'STABLE';
        }
        if (nodes.aud) {
            nodes.aud.classList.add('active');
            nodes.aud.querySelector('.node-state').textContent = 'AUDITING';
        }
        if (paths.resCod) paths.resCod.classList.remove('active');
        if (paths.codAud) paths.codAud.classList.add('active');
    }, 3200);
    
    // Step 4
    setTimeout(() => {
        addLog("[SENTRY] DB checks passed. Restricting loopback binds (127.0.0.1)...", 'sentry');
        if (nodes.aud) {
            nodes.aud.classList.remove('active');
            nodes.aud.classList.add('success');
            nodes.aud.querySelector('.node-state').textContent = 'STABLE';
        }
        if (nodes.sen) {
            nodes.sen.classList.add('active');
            nodes.sen.querySelector('.node-state').textContent = 'SECURING';
        }
        if (paths.codAud) paths.codAud.classList.remove('active');
        if (paths.audSen) paths.audSen.classList.add('active');
    }, 4500);
    
    // Step 5
    setTimeout(() => {
        addLog("[SYSTEM] Swarm sweeps complete. Matrix state: STABLE.", 'success');
        if (nodes.sen) {
            nodes.sen.classList.remove('active');
            nodes.sen.classList.add('success');
            nodes.sen.querySelector('.node-state').textContent = 'STABLE';
        }
        if (paths.audSen) paths.audSen.classList.remove('active');
        
        setTimeout(() => {
            isSwarmRunning = false;
            if (btn) {
                btn.disabled = false;
                btn.textContent = "⚡ DEPLOY LOCAL SWARM";
                btn.style.opacity = '1';
            }
        }, 1000);
    }, 5800);
}

// 7.7 Hardware Calibration Benchmark Simulator
let isBenchmarkRunning = false;

function runCalibrationBenchmark() {
    if (isBenchmarkRunning) return;
    isBenchmarkRunning = true;
    
    const term = document.getElementById('benchmark-terminal');
    const log = document.getElementById('benchmark-log');
    const slider = document.getElementById('param-slider');
    
    if (!term || !log) return;
    
    term.style.display = 'block';
    term.style.opacity = '0';
    term.style.transition = 'opacity 0.3s ease';
    setTimeout(() => { term.style.opacity = '1'; }, 50);
    
    log.innerHTML = '';
    
    function logLine(text, delay) {
        return new Promise(resolve => {
            setTimeout(() => {
                const div = document.createElement('div');
                div.textContent = `>> ${text}`;
                log.appendChild(div);
                term.scrollTop = term.scrollHeight;
                resolve();
            }, delay);
        });
    }
    
    async function runSweep() {
        const specs = getSystemSpecs();
        await logLine("Initializing benchmark core sweep...", 100);
        await logLine("Checking CPU architecture... x86_64 CPU family detected", 300);
        await logLine(`Active cores: ${specs.cores} logical processors`, 300);
        await logLine("Checking CUDA runtime... Active (Device index 0)", 300);
        await logLine(`GPU detected: ${specs.gpu} (${specs.vram})`, 300);
        await logLine(`Sweeping system memory bandwidth... ${specs.ram}`, 300);
        await logLine("Running FP16 matrix multiplier validation tests...", 450);
        await logLine("Testing batch size latency: 1.45 ms/token", 300);
        await logLine("Speed estimation: 28 tokens/sec calculated on 7B parameters", 300);
        await logLine("Calibration Target: 7B Parameter Model", 300);
        await logLine("Finalizing calibration configurations...", 200);
        
        setTimeout(() => {
            if (slider) {
                slider.value = 3;
                updateEstimator();
            }
        }, 500);
        
        setTimeout(() => {
            term.style.opacity = '0';
            setTimeout(() => {
                term.style.display = 'none';
                isBenchmarkRunning = false;
            }, 300);
        }, 1500);
    }
    
    runSweep();
}

// 7.8 Dynamic Swarm Node Connector SVG Paths
function updateSwarmPaths() {
    const container = document.querySelector('.swarm-visualization');
    const res = document.getElementById('swarm-node-researcher');
    const cod = document.getElementById('swarm-node-coder');
    const aud = document.getElementById('swarm-node-auditor');
    const sen = document.getElementById('swarm-node-sentry');
    
    if (!container || !res || !cod || !aud || !sen) return;
    
    const containerRect = container.getBoundingClientRect();
    
    function getNodeCenter(node) {
        const rect = node.getBoundingClientRect();
        return {
            x: (rect.left + rect.width / 2) - containerRect.left,
            y: (rect.top + rect.height / 2) - containerRect.top
        };
    }
    
    const pRes = getNodeCenter(res);
    const pCod = getNodeCenter(cod);
    const pAud = getNodeCenter(aud);
    const pSen = getNodeCenter(sen);
    
    const pathResCod = document.getElementById('path-res-cod');
    const pathCodAud = document.getElementById('path-cod-aud');
    const pathAudSen = document.getElementById('path-aud-sen');
    const pathSenRes = document.getElementById('path-sen-res');
    
    if (pathResCod) pathResCod.setAttribute('d', `M ${pRes.x} ${pRes.y} L ${pCod.x} ${pCod.y}`);
    if (pathCodAud) pathCodAud.setAttribute('d', `M ${pCod.x} ${pCod.y} L ${pAud.x} ${pAud.y}`);
    if (pathAudSen) pathAudSen.setAttribute('d', `M ${pAud.x} ${pAud.y} L ${pSen.x} ${pSen.y}`);
    if (pathSenRes) pathSenRes.setAttribute('d', `M ${pSen.x} ${pSen.y} L ${pRes.x} ${pRes.y}`);
}

// 7.9 Interactive LAN Device Port Prober
let isProbingPorts = false;

function probeDevicePorts(ip, name) {
    if (isProbingPorts) return;
    isProbingPorts = true;
    
    // Highlight selected card visually
    const cards = document.querySelectorAll('.cli-device-card');
    cards.forEach(card => {
        card.classList.remove('probing');
        const cardIp = card.querySelector('.device-ip');
        if (cardIp && cardIp.textContent === ip) {
            card.classList.add('probing');
        }
    });
    
    const outputDiv = document.getElementById('device-port-probe-output');
    if (!outputDiv) {
        isProbingPorts = false;
        return;
    }
    
    outputDiv.style.display = 'block';
    outputDiv.innerHTML = `<div style="color:var(--accent); font-weight:bold; margin-bottom: 8px;">>> INITIATING TCP PORT PROBE [Target: ${name} (${ip})]...</div>`;
    
    const portData = {
        '192.168.1.1': [
            { port: '80/HTTP', status: 'OPEN', service: 'Router Web UI' },
            { port: '443/HTTPS', status: 'OPEN', service: 'Secure Admin console' },
            { port: '53/DNS', status: 'OPEN', service: 'Local Subnet Resolver' }
        ],
        '192.168.1.12': [
            { port: '22/SSH', status: 'OPEN', service: 'Secure Command Shell' },
            { port: '8000/HTTP', status: 'OPEN', service: 'J.A.R.V.I.S. Cloud Sync API' },
            { port: '11434/HTTP', status: 'OPEN', service: 'Ollama Cognitive Engine' },
            { port: '3389/MS-RDP', status: 'CLOSED', service: 'Remote Desktop access' }
        ],
        '192.168.1.45': [
            { port: '80/HTTP', status: 'OPEN', service: 'Smart Control Web Dashboard' },
            { port: '554/RTSP', status: 'OPEN', service: 'H.264 Live Media Stream' }
        ],
        '192.168.1.102': [
            { port: '8080/HTTP', status: 'OPEN', service: 'Sync Workstation Handshake' },
            { port: '22/SSH', status: 'CLOSED', service: 'Admin shell access' }
        ]
    };
    
    const targetPorts = portData[ip] || [];
    let currentIdx = 0;
    
    function probeNext() {
        if (currentIdx < targetPorts.length) {
            const entry = targetPorts[currentIdx];
            const div = document.createElement('div');
            div.style.paddingLeft = '15px';
            div.style.fontSize = '0.8rem';
            div.style.marginBottom = '4px';
            
            if (entry.status === 'OPEN') {
                div.innerHTML = `<span style="color:#10b981; font-weight:bold;">[OPEN]</span> Port ${entry.port} - <span style="color:var(--text-muted);">${entry.service}</span>`;
            } else {
                div.innerHTML = `<span style="color:#ef4444; font-weight:bold;">[BLOCKED]</span> Port ${entry.port} - <span style="color:#4b5563; font-style:italic;">Connection refused</span>`;
            }
            
            outputDiv.appendChild(div);
            currentIdx++;
            
            // Auto scroll console
            const consoleBody = document.getElementById('console-body');
            if (consoleBody) consoleBody.scrollTop = consoleBody.scrollHeight;
            
            setTimeout(probeNext, 250);
        } else {
            const finish = document.createElement('div');
            finish.style.marginTop = '6px';
            finish.innerHTML = `<span style="color:#10b981; font-weight:bold;">>> PROBE COMPLETED. Handshake registry logs synchronized.</span>`;
            outputDiv.appendChild(finish);
            
            // Remove highlighting
            cards.forEach(card => card.classList.remove('probing'));
            
            const consoleBody = document.getElementById('console-body');
            if (consoleBody) consoleBody.scrollTop = consoleBody.scrollHeight;
            
            isProbingPorts = false;
        }
    }
    
    setTimeout(probeNext, 300);
}

// 7.10 Dynamic Office Action Controller
let officeScaleMode = 'default';

function runOfficeAction(action) {
    const page = document.getElementById('office-canvas-page');
    const sidebar = document.getElementById('office-headings-sidebar');
    
    const btnScale = document.getElementById('ribbon-btn-scale');
    const btnBib = document.getElementById('ribbon-btn-bib');
    const btnMath = document.getElementById('ribbon-btn-math');
    const btnNav = document.getElementById('ribbon-btn-nav');
    
    if (!page) return;
    
    switch (action) {
        case 'scale':
            if (officeScaleMode === 'default') {
                officeScaleMode = 'landscape';
                page.className = 'canvas-page landscape';
                if (btnScale) btnScale.textContent = "Scaling: A4 Landscape";
            } else if (officeScaleMode === 'landscape') {
                officeScaleMode = 'a5';
                page.className = 'canvas-page a5';
                if (btnScale) btnScale.textContent = "Scaling: A5 Portrait";
            } else {
                officeScaleMode = 'default';
                page.className = 'canvas-page';
                if (btnScale) btnScale.textContent = "Scaling: Letter Portrait";
            }
            // Trigger GPU-accelerated scale pop animation
            page.classList.remove('scale-pop');
            void page.offsetWidth; // Force reflow
            page.classList.add('scale-pop');
            break;
            
        case 'bib':
            const bibSlot = document.getElementById('office-bib-slot');
            if (bibSlot) {
                if (bibSlot.innerHTML === '') {
                    bibSlot.innerHTML = `
                    <div class="bibliography-list" style="margin-top: 20px; border-top: 1px dashed rgba(0, 229, 255, 0.15); padding-top: 15px; animation: fadeIn 0.4s ease;">
                        <h4 style="color:#6B93D6; font-size:12px; font-family:'Orbitron',sans-serif; margin-bottom:8px; font-weight:700;">◆ REFERENCES BIBLIOGRAPHY</h4>
                        <div style="font-size:10px; color:var(--text-muted); margin-bottom:4px;">[1] Stark, A. (2026). "OS-Level Local Cognitive Networks". Cortex Journal, 42(1), 12-28.</div>
                        <div style="font-size:10px; color:var(--text-muted);">[2] Jarvis System Engineering. "Overwatch Telemetry Diagnostics Loop" (v3.4.0-Build).</div>
                    </div>
                    `;
                    if (btnBib) btnBib.classList.add('active');
                } else {
                    bibSlot.innerHTML = '';
                    if (btnBib) btnBib.classList.remove('active');
                }
            }
            break;
            
        case 'math':
            const mathSlot = document.getElementById('office-math-slot');
            if (mathSlot) {
                if (mathSlot.innerHTML === '') {
                    mathSlot.innerHTML = `
                    <div class="math-formula-render" style="margin-top: 15px; background: rgba(0, 229, 255, 0.04); padding: 12px; border-radius: 6px; border: 1px solid rgba(0, 229, 255, 0.15); text-align: center; font-family: 'Consolas', monospace; color: var(--accent); font-size: 11px; animation: fadeIn 0.4s ease;">
                        E_{cognitive} = m_{models} \\cdot c_{cores}^2 \\cdot \\kappa_{quantized}
                    </div>
                    `;
                    if (btnMath) btnMath.classList.add('active');
                } else {
                    mathSlot.innerHTML = '';
                    if (btnMath) btnMath.classList.remove('active');
                }
            }
            break;
            
        case 'nav':
            if (sidebar) {
                if (sidebar.style.display === 'none') {
                    sidebar.style.display = 'block';
                    if (btnNav) btnNav.classList.add('active');
                } else {
                    sidebar.style.display = 'none';
                    if (btnNav) btnNav.classList.remove('active');
                }
                // Recalculate layout paths since the UI size changed
                setTimeout(updateSwarmPaths, 50);
            }
            break;
    }
}




// 8. Scroll-linked Animations & Reveal logic
document.addEventListener('DOMContentLoaded', () => {
    const scrollIndicator = document.getElementById('scroll-indicator');
    const holoCore = document.getElementById('hero-holo-core');

    // Pipeline Hover Event Binding
    const pipelineNodes = document.querySelectorAll('.pipeline-node');
    pipelineNodes.forEach(node => {
        node.addEventListener('mouseenter', () => {
            const onclickAttr = node.getAttribute('onclick');
            if (onclickAttr) {
                const match = onclickAttr.match(/showPipelineDetails\('([^']+)'\)/);
                if (match && match[1]) {
                    showPipelineDetails(match[1]);
                }
            }
        });
    });

    // 1. Core 3D Scroll tilt calculations
    const cards = document.querySelectorAll('.scroll-3d');
    
    function update3dScrollEffects() {
        cards.forEach(card => {
            const rect = card.getBoundingClientRect();
            const cardCenterY = rect.top + rect.height / 2;
            const viewportCenterY = window.innerHeight / 2;
            const distFromCenter = cardCenterY - viewportCenterY;
            
            // Normalize distance relative to viewport bounds
            const maxDist = window.innerHeight / 2 + rect.height / 2;
            const normalizedDist = Math.max(-1, Math.min(1, distFromCenter / maxDist));
            
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                // Calculate perspective tilt
                const rotX = normalizedDist * -18; // tilt up/down
                
                // Add a side-to-side rotation factor based on horizontal alignment
                const cardCenterX = rect.left + rect.width / 2;
                const viewportCenterX = window.innerWidth / 2;
                const normalizedX = (cardCenterX - viewportCenterX) / (window.innerWidth / 2);
                const rotY = normalizedX * 12; // tilt left/right
                
                // Translate in Z-space to pull cards back near margins
                const transZ = -Math.abs(normalizedDist) * 110;
                
                // Fade and dim cards near margins
                const brightness = 1 - Math.min(0.4, Math.abs(normalizedDist) * 0.45);
                const opacity = 1 - Math.max(0, Math.abs(normalizedDist) - 0.75) * 4;
                
                card.style.setProperty('--tilt-x', `${rotX}deg`);
                card.style.setProperty('--tilt-y', `${rotY}deg`);
                card.style.setProperty('--tilt-z', `${transZ}px`);
                card.style.setProperty('--brightness', brightness);
                card.style.opacity = Math.max(0.1, opacity);
            }
        });
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                // Update Scroll Progress bar
                const totalScrollHeight = document.documentElement.scrollHeight - window.innerHeight;
                if (totalScrollHeight > 0) {
                    const scrollPercentage = (window.scrollY / totalScrollHeight) * 100;
                    scrollIndicator.style.width = scrollPercentage + '%';
                }
                
                // Scroll-linked Core Rotation: Rotate rings as user scrolls
                if (holoCore) {
                    const rotationOffset = window.scrollY * 0.15;
                    const rings = holoCore.querySelectorAll('.ring');
                    if (rings.length >= 3) {
                        rings[0].style.transform = `rotate(${rotationOffset}deg)`;
                        rings[1].style.transform = `rotate(${-rotationOffset * 0.8}deg)`;
                        rings[2].style.transform = `rotate(${rotationOffset * 1.5}deg)`;
                    }
                }
                
                update3dScrollEffects();
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });

    // Run once at start to position elements visible on screen load
    update3dScrollEffects();

    // 2. IntersectionObserver for revealing sections & cards
    const reveals = document.querySelectorAll('.scroll-reveal');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { 
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
    });
    
    reveals.forEach(reveal => {
        observer.observe(reveal);
    });

    // 3. Auto-Triggering CLI Command Console Diagnostics Observer
    let autoDiagTriggered = false;
    const termCard = document.getElementById('console-terminal-card');
    
    if (termCard) {
        const terminalObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !autoDiagTriggered) {
                    autoDiagTriggered = true;
                    setTimeout(() => {
                        const inputEl = document.getElementById('console-input');
                        if (inputEl) {
                            const textToType = '/diagnose';
                            let charIndex = 0;
                            inputEl.value = '';
                            inputEl.focus();
                            inputEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            
                            function typeChar() {
                                if (charIndex < textToType.length) {
                                    inputEl.value += textToType.charAt(charIndex);
                                    charIndex++;
                                    setTimeout(typeChar, 80 + Math.random() * 50);
                                } else {
                                    setTimeout(() => {
                                        runCommand('/diagnose');
                                        inputEl.value = '';
                                        inputEl.blur();
                                    }, 400);
                                }
                            }
                            typeChar();
                        }
                    }, 800);
                    terminalObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });
        
        terminalObserver.observe(termCard);
    }

    // 4. Radial Glow Follower (Linear Style)
    const glow = document.createElement('div');
    glow.className = 'radial-glow';
    document.body.appendChild(glow);
    setTimeout(() => {
        glow.style.opacity = '1';
    }, 100);

    window.addEventListener('mousemove', (e) => {
        glow.style.left = `${e.clientX}px`;
        glow.style.top = `${e.clientY}px`;
    }, { passive: true });

    // Swarm layout resize observer
    window.addEventListener('resize', updateSwarmPaths);

    // Initialize Local AI Cognitive Estimator
    updateEstimator();

    // Initialize Aerospace Specimen Tag pointer tracking & specular glare
    initSpecimenPointerTracking();

    // -------------------------------------------------------------
    // PRIVACY & COOKIE CONSENT ENGINE (GDPR / ePrivacy Directive)
    // -------------------------------------------------------------
    const COOKIE_CONSENT_KEY = 'jarvis_cookie_consent_v2';

    window.initCookieConsent = function() {
        const consent = getStoredConsent();
        const banner = document.getElementById('cookie-banner');
        const reopenBtn = document.getElementById('cookie-reopen-btn');

        if (!consent) {
            if (banner) banner.style.display = 'block';
        } else {
            if (banner) banner.style.display = 'none';
            if (reopenBtn) reopenBtn.style.display = 'block';
            if (consent.analytics) {
                loadCloudflareAnalytics();
            }
        }
    };

    function getStoredConsent() {
        try {
            const val = localStorage.getItem(COOKIE_CONSENT_KEY);
            return val ? JSON.parse(val) : null;
        } catch (e) {
            return null;
        }
    }

    window.saveConsent = function(preferences) {
        const record = {
            necessary: true,
            analytics: Boolean(preferences.analytics),
            timestamp: new Date().toISOString(),
            version: '2.0.0'
        };
        try {
            localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(record));
        } catch (e) {}

        const banner = document.getElementById('cookie-banner');
        if (banner) banner.style.display = 'none';
        closeCookieModal();

        const reopenBtn = document.getElementById('cookie-reopen-btn');
        if (reopenBtn) reopenBtn.style.display = 'block';

        if (record.analytics) {
            loadCloudflareAnalytics();
        }
    };

    window.handleCookieChoice = function(choice) {
        if (choice === 'accept_all') {
            window.saveConsent({ analytics: true });
        } else if (choice === 'reject') {
            window.saveConsent({ analytics: false });
        }
    };

    window.openCookieModal = function() {
        const modal = document.getElementById('cookie-modal');
        if (!modal) return;
        const consent = getStoredConsent();
        const analyticsBox = document.getElementById('cookie-cat-analytics');
        if (analyticsBox) {
            analyticsBox.checked = consent ? Boolean(consent.analytics) : false;
        }
        modal.style.display = 'flex';
    };

    window.closeCookieModal = function() {
        const modal = document.getElementById('cookie-modal');
        if (modal) modal.style.display = 'none';
    };

    window.saveCustomCookiePreferences = function() {
        const analyticsBox = document.getElementById('cookie-cat-analytics');
        const allowsAnalytics = analyticsBox ? analyticsBox.checked : false;
        window.saveConsent({ analytics: allowsAnalytics });
    };

    let cloudflareLoaded = false;
    function loadCloudflareAnalytics() {
        if (cloudflareLoaded) return;
        cloudflareLoaded = true;
        // Optional Cloudflare Web Analytics is currently inactive as no production token is configured.
        // Zero third-party analytics scripts or tracking beacons are injected.
        console.log('[Privacy] Analytics consent recorded; third-party beacon currently inactive.');
    }

    // Initialize consent banner check on page load
    window.initCookieConsent();

    // 3. FAQ Accordion Click Handlers
    function initFaqAccordion() {
        const faqItems = document.querySelectorAll('.faq-item');
        faqItems.forEach(item => {
            const questionBtn = item.querySelector('.faq-question');
            if (questionBtn) {
                questionBtn.addEventListener('click', () => {
                    const isOpen = item.classList.contains('open');
                    
                    // Collapse all other FAQ items first
                    faqItems.forEach(otherItem => {
                        otherItem.classList.remove('open');
                    });

                    // Toggle open class on clicked item
                    if (!isOpen) {
                        item.classList.add('open');
                    }
                });
            }
        });
    }
    initFaqAccordion();

    // 4. Keyboard Accessibility: Close active modals on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Esc') {
            if (typeof closeCookieModal === 'function') closeCookieModal();
        }
    });

    // 5. Studio 3D Scroll & Interactive Tilt Engine + Changelog Filter
    initStudio3DScrollEngine();
});

function initStudio3DScrollEngine() {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scroll3dCards = Array.from(document.querySelectorAll('.scroll-3d, .changelog-card'));
    const tiltTargets = Array.from(document.querySelectorAll('.card, .changelog-card, #pioneer-specimen'));
    const holoCore = document.getElementById('hero-holo-core');

    // Interactive Changelog Filter Pills
    const filterBtns = document.querySelectorAll('.changelog-filter-btn');
    const clCards = document.querySelectorAll('.changelog-card');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const filter = btn.getAttribute('data-filter') || 'all';
            let visibleIdx = 0;
            clCards.forEach(card => {
                const match = filter === 'all' || card.getAttribute('data-category') === filter;
                if (match) {
                    card.classList.remove('is-hidden');
                    if (!prefersReduced) {
                        card.style.opacity = '0';
                        card.style.transform = 'perspective(1100px) rotateX(12deg) translateY(22px) scale(0.97)';
                        setTimeout(() => {
                            card.style.opacity = '1';
                            card.style.transform = 'perspective(1100px) rotateX(0deg) translateY(0px) scale(1)';
                        }, visibleIdx * 55 + 20);
                    }
                    visibleIdx++;
                } else {
                    card.classList.add('is-hidden');
                }
            });
        });
    });

    if (prefersReduced) return;

    // Continuous 3D mouse-tilt + specular sheen on cards
    tiltTargets.forEach(el => {
        el.addEventListener('mousemove', (e) => {
            const rect = el.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width;
            const py = (e.clientY - rect.top) / rect.height;
            const rotY = (px - 0.5) * 11;
            const rotX = (0.5 - py) * 9;
            el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
            el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
            el.dataset.hovering = '1';
            el.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(10px)`;
        });
        el.addEventListener('mouseleave', () => {
            delete el.dataset.hovering;
            el.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
        });
    });

    // Scroll-linked 3D perspective depth driver
    let ticking = false;
    function update3DScroll() {
        ticking = false;
        const vh = window.innerHeight || 800;
        const scrollY = window.scrollY || window.pageYOffset || 0;

        if (holoCore) {
            const heroProgress = Math.min(1, scrollY / (vh * 0.9));
            const rotX = heroProgress * 28;
            const rotY = heroProgress * -18;
            const scale = 1 - heroProgress * 0.14;
            const ty = heroProgress * 54;
            holoCore.style.transform = `perspective(1100px) translateY(${ty.toFixed(1)}px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
            holoCore.style.opacity = `${Math.max(0.2, 1 - heroProgress * 0.65).toFixed(2)}`;
        }

        scroll3dCards.forEach(el => {
            if (el.classList.contains('is-hidden') || el.dataset.hovering === '1') return;
            const rect = el.getBoundingClientRect();
            const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh * 0.62)));
            const eased = 1 - Math.pow(1 - progress, 3);
            const rotX = (1 - eased) * 14;
            const ty = (1 - eased) * 28;
            const scale = 0.95 + eased * 0.05;
            el.style.opacity = `${Math.min(1, eased * 1.15).toFixed(2)}`;
            el.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) translateY(${ty.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        });
    }

    function requestScrollFrame() {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(update3DScroll);
        }
    }

    window.addEventListener('scroll', requestScrollFrame, { passive: true });
    window.addEventListener('resize', requestScrollFrame, { passive: true });
    update3DScroll();
}


