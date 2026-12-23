/**
 * promo_website/studio3d.js
 * ───────────────────────────────────────────────────────────────────────────
 * Cinematic Three.js WebGL 3D Stark-style Obsidian Lab & Volumetric
 * J.A.R.V.I.S. Neural Core driven by a 4-chapter scroll camera spline.
 * Palette: Warm Obsidian (#0A0B0E), Brushed Champagne (#C5A47E), Cobalt-Slate (#6B93D6).
 * Strictly zero neon. Graceful fallback to 2D #cortex-canvas if WebGL/motion unavailable.
 */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';

(function initStark3DLab() {
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = document.getElementById('stark-3d-canvas');
    if (!canvas) return;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
        });
    } catch (_err) {
        return; // Keep 2D #cortex-canvas fallback alive
    }

    const getWidth = () => window.innerWidth || 1280;
    const getHeight = () => window.innerHeight || 720;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(getWidth(), getHeight(), false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // ── Scene & Atmospheric Fog ──────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0b0e);
    scene.fog = new THREE.FogExp2(0x0a0b0e, 0.042);

    const camera = new THREE.PerspectiveCamera(46, getWidth() / getHeight(), 0.1, 100);
    camera.position.set(0, 2.2, 14.5);

    // ── Studio Lighting (Warm Champagne Key + Cobalt-Slate Rim, ZERO Neon) ───
    const hemiLight = new THREE.HemisphereLight(0x6b93d6, 0x111216, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.PointLight(0xc5a47e, 48, 36, 1.4);
    keyLight.position.set(6, 7.5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x6b93d6, 42, 34, 1.4);
    rimLight.position.set(-7, 3.5, -5);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(0xe6cfb0, 22, 18, 1.6);
    coreLight.position.set(0, 0.6, 0);
    scene.add(coreLight);

    // ── Helper: Canvas Radial Glow Texture (Zero External Assets) ────────────
    function createGlowTexture(innerHex, midHex) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(128, 128, 4, 128, 128, 128);
        grad.addColorStop(0.0, innerHex);
        grad.addColorStop(0.28, midHex);
        grad.addColorStop(1.0, 'rgba(10, 11, 14, 0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(c);
    }

    // ── Helper: Architectural Glass Telemetry Texture ────────────────────────
    function createTelemetryTexture(title, lines, accent) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 288;
        const g = c.getContext('2d');

        g.fillStyle = 'rgba(16, 18, 24, 0.82)';
        g.fillRect(0, 0, 512, 288);

        g.strokeStyle = accent;
        g.lineWidth = 2;
        g.strokeRect(10, 10, 492, 268);

        // Corner ticks
        g.strokeStyle = 'rgba(236, 238, 242, 0.55)';
        g.lineWidth = 3;
        const tk = 22;
        [[10, 10, 1, 1], [502, 10, -1, 1], [10, 278, 1, -1], [502, 278, -1, -1]].forEach(([x, y, dx, dy]) => {
            g.beginPath();
            g.moveTo(x + dx * tk, y);
            g.lineTo(x, y);
            g.lineTo(x, y + dy * tk);
            g.stroke();
        });

        g.fillStyle = accent;
        g.font = '600 20px "JetBrains Mono", Consolas, monospace';
        g.fillText(title, 34, 54);

        g.strokeStyle = 'rgba(139, 146, 160, 0.25)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(34, 72);
        g.lineTo(478, 72);
        g.stroke();

        g.fillStyle = '#DCE1EA';
        g.font = '400 20px "JetBrains Mono", Consolas, monospace';
        lines.forEach((line, i) => {
            g.fillText(line, 34, 118 + i * 38);
        });

        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        return tex;
    }

    // ── 1. Architectural Obsidian Lab Room ───────────────────────────────────
    const labGroup = new THREE.Group();
    scene.add(labGroup);

    // Reflective dark floor
    const floorGeo = new THREE.CircleGeometry(28, 64);
    const floorMat = new THREE.MeshStandardMaterial({
        color: 0x0d0f14,
        metalness: 0.72,
        roughness: 0.28,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.4;
    labGroup.add(floor);

    // Precision architectural grid
    const grid = new THREE.GridHelper(44, 44, 0x2a3244, 0x181c26);
    grid.position.y = -3.38;
    grid.material.transparent = true;
    grid.material.opacity = 0.52;
    labGroup.add(grid);

    // Subtle concentric floor halo rings under the core
    [2.6, 4.4, 7.2].forEach((radius, idx) => {
        const ringGeo = new THREE.RingGeometry(radius - 0.03, radius + 0.03, 96);
        const ringMat = new THREE.MeshBasicMaterial({
            color: idx === 1 ? 0xc5a47e : 0x6b93d6,
            transparent: true,
            opacity: idx === 1 ? 0.34 : 0.18,
            side: THREE.DoubleSide,
        });
        const rMesh = new THREE.Mesh(ringGeo, ringMat);
        rMesh.rotation.x = -Math.PI / 2;
        rMesh.position.y = -3.36;
        labGroup.add(rMesh);
    });

    // 8 monolithic obsidian architectural pillars in a curved gallery
    const pillarGeo = new THREE.BoxGeometry(0.95, 13.5, 1.35);
    const pillarMat = new THREE.MeshStandardMaterial({
        color: 0x12141a,
        metalness: 0.45,
        roughness: 0.55,
    });
    const trimGeo = new THREE.BoxGeometry(0.055, 12.8, 0.055);
    const trimMat = new THREE.MeshBasicMaterial({
        color: 0xc5a47e,
        transparent: true,
        opacity: 0.5,
    });

    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const dist = 12.8;
        const pillarGroup = new THREE.Group();
        pillarGroup.position.set(Math.cos(angle) * dist, 3.2, Math.sin(angle) * dist);
        pillarGroup.lookAt(0, 3.2, 0);

        const pMesh = new THREE.Mesh(pillarGeo, pillarMat);
        pillarGroup.add(pMesh);

        const tLeft = new THREE.Mesh(trimGeo, trimMat);
        tLeft.position.set(-0.49, 0, 0.68);
        pillarGroup.add(tLeft);

        const tRight = new THREE.Mesh(trimGeo, trimMat);
        tRight.position.set(0.49, 0, 0.68);
        pillarGroup.add(tRight);

        labGroup.add(pillarGroup);
    }

    // Overhead circular architectural skylight halo ring
    const skylightGeo = new THREE.TorusGeometry(9.6, 0.09, 16, 120);
    const skylightMat = new THREE.MeshBasicMaterial({
        color: 0xc5a47e,
        transparent: true,
        opacity: 0.36,
    });
    const skylight = new THREE.Mesh(skylightGeo, skylightMat);
    skylight.rotation.x = Math.PI / 2;
    skylight.position.y = 8.4;
    labGroup.add(skylight);

    const skylightInner = new THREE.Mesh(
        new THREE.TorusGeometry(5.8, 0.04, 12, 96),
        new THREE.MeshBasicMaterial({ color: 0x6b93d6, transparent: true, opacity: 0.25 })
    );
    skylightInner.rotation.x = Math.PI / 2;
    skylightInner.position.y = 8.2;
    labGroup.add(skylightInner);

    // Pedestal beneath the neural core
    const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 2.35, 0.38, 48),
        new THREE.MeshStandardMaterial({ color: 0x161922, metalness: 0.65, roughness: 0.3 })
    );
    pedestal.position.y = -3.19;
    labGroup.add(pedestal);

    // ── 2. Volumetric 3D J.A.R.V.I.S. Neural Core ────────────────────────────
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0.6, 0);
    scene.add(coreGroup);

    // Inner faceted icosahedron + champagne wireframe cage
    const innerCoreMat = new THREE.MeshStandardMaterial({
        color: 0xc5a47e,
        emissive: 0x8d6e48,
        emissiveIntensity: 0.9,
        metalness: 0.35,
        roughness: 0.2,
    });
    const innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), innerCoreMat);
    coreGroup.add(innerCore);

    const cageMesh = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.92, 1)),
        new THREE.LineBasicMaterial({ color: 0xc5a47e, transparent: true, opacity: 0.62 })
    );
    coreGroup.add(cageMesh);

    const outerCage = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.32, 0)),
        new THREE.LineBasicMaterial({ color: 0x6b93d6, transparent: true, opacity: 0.28 })
    );
    coreGroup.add(outerCage);

    // Soft radial glow sprites
    const goldGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createGlowTexture('rgba(230, 207, 176, 0.52)', 'rgba(197, 164, 126, 0.16)'),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    goldGlow.scale.set(4.6, 4.6, 1);
    coreGroup.add(goldGlow);

    const slateGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createGlowTexture('rgba(107, 147, 214, 0.30)', 'rgba(107, 147, 214, 0.08)'),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    slateGlow.scale.set(7.4, 7.4, 1);
    coreGroup.add(slateGlow);

    // 4 nested gyroscopic precision rings that EXPAND / EXPLODE on zoom
    const rings = [];
    const ringSpecs = [
        { radius: 1.65, tube: 0.022, color: 0xc5a47e, opacity: 0.85, rotX: 0.42, rotY: 0.2, speed: [0.22, -0.35, 0.08], baseZ: 0.0 },
        { radius: 2.08, tube: 0.018, color: 0x6b93d6, opacity: 0.72, rotX: -0.68, rotY: 0.55, speed: [-0.18, 0.28, -0.14], baseZ: 0.0 },
        { radius: 2.52, tube: 0.015, color: 0x8b92a0, opacity: 0.52, rotX: 1.15, rotY: -0.3, speed: [0.12, 0.16, 0.21], baseZ: 0.0 },
        { radius: 3.0,  tube: 0.012, color: 0xc5a47e, opacity: 0.34, rotX: -1.35, rotY: 0.8, speed: [-0.08, -0.14, 0.11], baseZ: 0.0 },
    ];

    ringSpecs.forEach((spec, idx) => {
        const mesh = new THREE.Mesh(
            new THREE.TorusGeometry(spec.radius, spec.tube, 14, 128),
            new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: spec.opacity })
        );
        mesh.rotation.set(spec.rotX, spec.rotY, 0);
        mesh.userData = { ...spec, idx };
        coreGroup.add(mesh);
        rings.push(mesh);
    });

    // Segmented precision tick ring
    const tickGroup = new THREE.Group();
    const tickMat = new THREE.MeshBasicMaterial({ color: 0xc5a47e, transparent: true, opacity: 0.58 });
    const tickGeo = new THREE.BoxGeometry(0.025, 0.14, 0.015);
    for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const tick = new THREE.Mesh(tickGeo, tickMat);
        const r = i % 4 === 0 ? 2.74 : 2.70;
        tick.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        tick.rotation.z = a + Math.PI / 2;
        if (i % 4 === 0) tick.scale.y = 1.65;
        tickGroup.add(tick);
    }
    coreGroup.add(tickGroup);

    // ── 3. Synaptic Neural Lattice (850 orbital particles + filaments) ───────
    const neuralCount = 850;
    const neuralPos = new Float32Array(neuralCount * 3);
    const neuralCol = new Float32Array(neuralCount * 3);
    const cGold = new THREE.Color(0xc5a47e);
    const cSlate = new THREE.Color(0x6b93d6);

    for (let i = 0; i < neuralCount; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const radius = 1.35 + Math.pow(Math.random(), 0.75) * 3.4;
        neuralPos[i * 3]     = radius * Math.sin(phi) * Math.cos(theta);
        neuralPos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        neuralPos[i * 3 + 2] = radius * Math.cos(phi);
        const mix = cSlate.clone().lerp(cGold, Math.random() * 0.65);
        neuralCol[i * 3] = mix.r;
        neuralCol[i * 3 + 1] = mix.g;
        neuralCol[i * 3 + 2] = mix.b;
    }

    const neuralGeo = new THREE.BufferGeometry();
    neuralGeo.setAttribute('position', new THREE.BufferAttribute(neuralPos, 3));
    neuralGeo.setAttribute('color', new THREE.BufferAttribute(neuralCol, 3));
    const neuralCloud = new THREE.Points(
        neuralGeo,
        new THREE.PointsMaterial({
            size: 0.048,
            vertexColors: true,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    coreGroup.add(neuralCloud);

    // Atmospheric drifting dust motes across the lab
    const dustCount = 320;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3]     = (Math.random() - 0.5) * 26;
        dustPos[i * 3 + 1] = Math.random() * 12 - 3.2;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustField = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({
            size: 0.04,
            color: 0xc5a47e,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
        })
    );
    labGroup.add(dustField);

    // ── 4. Floating Glass Holographic Telemetry Planes ───────────────────────
    const holoPanels = [];
    const panelSpecs = [
        {
            pos: [-3.9, 1.35, -0.6],
            rotY: 0.45,
            title: 'NEURAL CORE // v3.1.0',
            lines: ['LOCAL: OLLAMA READY', 'HYBRID: BYOK ENCRYPTED', 'LATENCY: SUB-100ms'],
            accent: '#6B93D6',
        },
        {
            pos: [3.9, 1.15, -0.4],
            rotY: -0.48,
            title: 'MEMORY CORTEX',
            lines: ['STORE: SQLITE3 VECTOR', 'EMBED: NOMIC-TEXT', 'SYNC: LOCAL-FIRST'],
            accent: '#C5A47E',
        },
        {
            pos: [-3.6, -0.75, 1.6],
            rotY: 0.62,
            title: 'AEGIS SECURITY',
            lines: ['SIGN: ED25519 VERIFIED', 'VAULT: DPAPI ENCRYPTED', 'POLICY: 3-TIER GATE'],
            accent: '#5BA87A',
        },
        {
            pos: [3.6, -0.55, 1.7],
            rotY: -0.62,
            title: 'MOBILE UPLINK',
            lines: ['PAIR: 1-SCAN QR AUTH', 'BIND: LIVE LAN REBIND', 'TOKEN: PIN PROTECTED'],
            accent: '#6B93D6',
        },
    ];

    panelSpecs.forEach((spec) => {
        const tex = createTelemetryTexture(spec.title, spec.lines, spec.accent);
        const mat = new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            opacity: 0.0,
            side: THREE.DoubleSide,
            depthWrite: false,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.32), mat);
        mesh.position.set(...spec.pos);
        mesh.rotation.y = spec.rotY;
        mesh.userData = { baseY: spec.pos[1] };
        coreGroup.add(mesh);
        holoPanels.push(mesh);
    });

    // ── 5. 4-Chapter Cinematic Scroll Camera Spline ──────────────────────────
    const camCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 2.3, 14.5),   // 01 LAB — wide establishing shot
        new THREE.Vector3(1.1, 1.5, 10.6),   // gliding down gallery
        new THREE.Vector3(0.0, 0.85, 4.35),  // 02 CORE — dramatic zoom into expanding rings
        new THREE.Vector3(5.2, 1.4, 2.9),    // 03 CORTEX — orbital sweep right
        new THREE.Vector3(-4.6, 0.9, 3.8),   // orbital sweep left past glass telemetry
        new THREE.Vector3(0.0, -0.35, 9.2),  // 04 DEPLOY — heroic low-angle lock-in
    ]);

    const lookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.5, 0.0),
        new THREE.Vector3(0.0, 0.6, 0.0),
        new THREE.Vector3(0.0, 0.6, 0.0),
        new THREE.Vector3(0.0, 0.55, 0.0),
        new THREE.Vector3(0.0, 0.45, 0.0),
        new THREE.Vector3(0.0, 0.65, 0.0),
    ]);

    const railItems = Array.from(document.querySelectorAll('.cinema-rail-item'));
    const camZLabel = document.getElementById('cinema-cam-z');

    let targetScroll = 0;
    let smoothScroll = 0;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let paused = false;

    function computeScrollProgress() {
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        return Math.max(0, Math.min(1, (window.scrollY || window.pageYOffset || 0) / maxScroll));
    }

    window.addEventListener('scroll', () => {
        targetScroll = computeScrollProgress();
    }, { passive: true });

    window.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX / getWidth()) * 2 - 1;
        mouseY = (e.clientY / getHeight()) * 2 - 1;
    }, { passive: true });

    window.addEventListener('resize', () => {
        const w = getWidth();
        const h = getHeight();
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
    });

    document.addEventListener('visibilitychange', () => {
        paused = document.hidden;
    });

    // Click chapter rail items to smoothly scroll to that cinematic chapter
    const chapterTargets = [0.0, 0.36, 0.66, 0.96];
    railItems.forEach((item, idx) => {
        item.addEventListener('click', () => {
            const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            window.scrollTo({ top: maxScroll * (chapterTargets[idx] ?? 0), behavior: 'smooth' });
        });
    });

    // Fade in WebGL canvas & disable 2D fallback canvas smoothly
    document.body.classList.add('webgl-active');
    targetScroll = computeScrollProgress();
    smoothScroll = targetScroll;

    const clock = new THREE.Clock();
    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();

    function animate() {
        requestAnimationFrame(animate);
        if (paused) return;

        const elapsed = clock.getElapsedTime();

        // Buttery damping
        smoothScroll += (targetScroll - smoothScroll) * 0.065;
        smoothMouseX += (mouseX - smoothMouseX) * 0.05;
        smoothMouseY += (mouseY - smoothMouseY) * 0.05;

        // Camera along spline + subtle mouse parallax
        camCurve.getPointAt(smoothScroll, tmpPos);
        lookCurve.getPointAt(smoothScroll, tmpLook);
        camera.position.set(
            tmpPos.x + smoothMouseX * 0.65,
            tmpPos.y - smoothMouseY * 0.42,
            tmpPos.z
        );
        camera.lookAt(tmpLook);

        // Ring expansion ("explode" on zoom into Chapter 2, re-lock in Chapter 4)
        const explodeBell = Math.sin(Math.min(1, Math.max(0, (smoothScroll - 0.12) / 0.68)) * Math.PI);
        rings.forEach((ring) => {
            const { speed, idx } = ring.userData;
            ring.rotation.x += speed[0] * 0.008;
            ring.rotation.y += speed[1] * 0.008;
            ring.rotation.z += speed[2] * 0.008;
            const scaleBoost = 1 + explodeBell * (0.12 + idx * 0.09);
            ring.scale.setScalar(scaleBoost);
        });

        tickGroup.rotation.z = elapsed * 0.09;
        tickGroup.rotation.y = Math.sin(elapsed * 0.25) * 0.22;
        tickGroup.scale.setScalar(1 + explodeBell * 0.24);

        innerCore.rotation.y = elapsed * 0.42;
        innerCore.rotation.x = elapsed * 0.21;
        cageMesh.rotation.y = -elapsed * 0.24;
        cageMesh.rotation.z = elapsed * 0.14;
        outerCage.rotation.y = elapsed * 0.1;
        outerCage.scale.setScalar(1 + explodeBell * 0.35);

        // Subtle breathing pulse on inner core glow
        const pulse = 0.85 + 0.15 * Math.sin(elapsed * 1.9);
        goldGlow.scale.set(4.5 * pulse, 4.5 * pulse, 1);

        neuralCloud.rotation.y = elapsed * 0.06;
        neuralCloud.scale.setScalar(1 + explodeBell * 0.22);
        dustField.rotation.y = elapsed * 0.015;

        // Floating glass telemetry panels fade in during Chapter 2-3 sweep
        const panelAlpha = Math.max(0, Math.min(0.82, (explodeBell - 0.18) * 1.35));
        holoPanels.forEach((panel, i) => {
            panel.material.opacity = panelAlpha;
            panel.position.y = panel.userData.baseY + Math.sin(elapsed * 1.1 + i * 1.3) * 0.14;
        });

        // Update chapter rail HUD
        const activeChapter =
            smoothScroll < 0.25 ? 0 :
            smoothScroll < 0.52 ? 1 :
            smoothScroll < 0.78 ? 2 : 3;
        railItems.forEach((el, idx) => {
            el.classList.toggle('active', idx === activeChapter);
        });
        if (camZLabel) {
            camZLabel.textContent = `Z ${camera.position.z.toFixed(1)}M`;
        }

        renderer.render(scene, camera);
    }

    animate();
})();
