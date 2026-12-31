/**
 * promo_website/studio3d.js
 * ───────────────────────────────────────────────────────────────────────────
 * Cinema-Grade Three.js WebGL 3D Stark Obsidian Architectural Lab &
 * Volumetric J.A.R.V.I.S. Neural Core (v2026.1.1).
 *
 * Upgrades:
 *  - Procedural Studio IBL Environment Map (PMREMGenerator) for realistic metals
 *  - Procedural Brushed Titanium PBR bump/roughness maps (zero external assets)
 *  - Custom GLSL reflective obsidian floor w/ multi-scale grid & scan pulse wave
 *  - 10 multi-part fluted columns + ribbed overhead oculus dome + volumetric shafts
 *  - 4-tier machined pedestal dais w/ upward holographic projection cone
 *  - Custom GLSL Fresnel + animated displacement obsidian/champagne neural core
 *  - Real 3D synaptic filament graph + soft camera-bokeh particles
 *  - 4 machined gimbal rings w/ InstancedMesh 96 vernier ticks & 24 micro-beacons
 *  - 4 chamfered titanium-framed holographic studio consoles (1024x576 Canvas)
 *
 * Palette: Warm Obsidian (#0A0B0E), Brushed Champagne (#C5A47E), Cobalt-Slate (#6B93D6), Sage (#5BA87A).
 * Strictly zero neon. Graceful fallback to 2D #cortex-canvas if WebGL/motion unavailable.
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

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
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // ── Scene & Atmospheric Fog ──────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0b0e);
    scene.fog = new THREE.FogExp2(0x0a0b0e, 0.024);

    const camera = new THREE.PerspectiveCamera(45, getWidth() / getHeight(), 0.1, 120);
    camera.position.set(0, 1.95, 11.4);

    // ── Post-Processing Optical Bloom (subtle, warm cinema lens glow) ────────
    let composer = null;
    try {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(getWidth(), getHeight()),
            0.36, // subtle physical glow — zero neon blowout
            0.55,
            0.74
        );
        composer.addPass(bloomPass);
    } catch (_bloomErr) {
        composer = null;
    }

    // ── Procedural Studio IBL Environment Map (PMREMGenerator) ───────────────
    try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x090b10);

        const overheadMat = new THREE.MeshBasicMaterial({ color: 0xe8d0ad });
        const overhead = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), overheadMat);
        overhead.position.set(0, 10, 0);
        overhead.rotation.x = Math.PI / 2;
        envScene.add(overhead);

        const warmBox = new THREE.Mesh(
            new THREE.PlaneGeometry(14, 5),
            new THREE.MeshBasicMaterial({ color: 0xc5a47e })
        );
        warmBox.position.set(11, 3, 6);
        warmBox.lookAt(0, 0, 0);
        envScene.add(warmBox);

        const coolBox = new THREE.Mesh(
            new THREE.PlaneGeometry(14, 6),
            new THREE.MeshBasicMaterial({ color: 0x6b93d6 })
        );
        coolBox.position.set(-11, 2.5, -5);
        coolBox.lookAt(0, 0, 0);
        envScene.add(coolBox);

        const rimStrip = new THREE.Mesh(
            new THREE.TorusGeometry(13, 0.45, 8, 64),
            new THREE.MeshBasicMaterial({ color: 0x3b4860 })
        );
        rimStrip.rotation.x = Math.PI / 2;
        rimStrip.position.y = -1;
        envScene.add(rimStrip);

        const envRT = pmrem.fromScene(envScene, 0.045);
        scene.environment = envRT.texture;
        pmrem.dispose();
    } catch (_envErr) {
        // Fallback smoothly to direct studio lights only
    }

    // ── Studio Lighting (Warm Champagne Key + Cobalt-Slate Rim) ──────────────
    const hemiLight = new THREE.HemisphereLight(0x6b93d6, 0x0f1117, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.PointLight(0xd9be98, 72, 46, 1.3);
    keyLight.position.set(7.5, 8.2, 6.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x6b93d6, 62, 42, 1.3);
    rimLight.position.set(-8.5, 4.0, -5.8);
    scene.add(rimLight);

    const backLight = new THREE.PointLight(0x8a9bb8, 30, 34, 1.4);
    backLight.position.set(0, 6.5, -11);
    scene.add(backLight);

    const coreLight = new THREE.PointLight(0xe6cfb0, 38, 26, 1.4);
    coreLight.position.set(0, 0.65, 0);
    scene.add(coreLight);

    // ── Procedural Brushed Titanium PBR Bump & Roughness Map ─────────────────
    function createBrushedMetalMap() {
        const size = 512;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const g = c.getContext('2d');
        g.fillStyle = '#808080';
        g.fillRect(0, 0, size, size);
        for (let y = 0; y < size; y++) {
            const v = 108 + Math.floor(Math.random() * 40);
            g.fillStyle = `rgb(${v},${v},${v})`;
            g.fillRect(0, y, size, 1);
        }
        // Subtle fine vertical architectural seams
        g.fillStyle = 'rgba(40,40,40,0.45)';
        for (let x = 0; x < size; x += 64) {
            g.fillRect(x, 0, 2, size);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 4);
        return tex;
    }

    const brushedMap = createBrushedMetalMap();

    const obsidianMetal = new THREE.MeshStandardMaterial({
        color: 0x151820,
        metalness: 0.78,
        roughness: 0.34,
        bumpMap: brushedMap,
        bumpScale: 0.018,
    });

    const titaniumDark = new THREE.MeshStandardMaterial({
        color: 0x202530,
        metalness: 0.88,
        roughness: 0.24,
        bumpMap: brushedMap,
        bumpScale: 0.012,
    });

    const champagneMetal = new THREE.MeshStandardMaterial({
        color: 0xc5a47e,
        emissive: 0x5c462d,
        emissiveIntensity: 0.45,
        metalness: 0.92,
        roughness: 0.18,
        bumpMap: brushedMap,
        bumpScale: 0.008,
    });

    const slateEmissive = new THREE.MeshStandardMaterial({
        color: 0x6b93d6,
        emissive: 0x3b5f9e,
        emissiveIntensity: 0.85,
        metalness: 0.4,
        roughness: 0.25,
    });

    const champagneStripMat = new THREE.MeshBasicMaterial({
        color: 0xd9be98,
        transparent: true,
        opacity: 0.78,
    });

    // ── Soft Radial Bokeh & Glow Textures ────────────────────────────────────
    function createGlowTexture(innerHex, midHex, edgeHex = 'rgba(10,11,14,0)') {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(128, 128, 2, 128, 128, 128);
        grad.addColorStop(0.0, innerHex);
        grad.addColorStop(0.24, midHex);
        grad.addColorStop(0.62, 'rgba(16, 20, 28, 0.06)');
        grad.addColorStop(1.0, edgeHex);
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(c);
    }

    const bokehTex = createGlowTexture('rgba(255,248,236,1.0)', 'rgba(220,210,196,0.48)', 'rgba(0,0,0,0)');

    // ── 1024×576 High-Resolution Framed Studio Telemetry Textures ────────────
    function createConsoleTexture(tag, title, lines, accent, drawGraphic) {
        const W = 1024;
        const H = 576;
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const g = c.getContext('2d');

        // Translucent smoked obsidian glass
        const bgGrad = g.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, 'rgba(14, 17, 24, 0.90)');
        bgGrad.addColorStop(1, 'rgba(20, 24, 34, 0.84)');
        g.fillStyle = bgGrad;
        g.fillRect(0, 0, W, H);

        // Subtle scanlines
        g.fillStyle = 'rgba(255, 255, 255, 0.016)';
        for (let y = 0; y < H; y += 6) {
            g.fillRect(0, y, W, 1);
        }

        // Outer hairline border + accent header bar
        g.strokeStyle = 'rgba(139, 146, 160, 0.28)';
        g.lineWidth = 2;
        g.strokeRect(18, 18, W - 36, H - 36);

        g.fillStyle = accent;
        g.fillRect(46, 52, 6, 48);

        // Corner calibration brackets
        g.strokeStyle = accent;
        g.lineWidth = 3;
        const tk = 30;
        [[18, 18, 1, 1], [W - 18, 18, -1, 1], [18, H - 18, 1, -1], [W - 18, H - 18, -1, -1]].forEach(([x, y, dx, dy]) => {
            g.beginPath();
            g.moveTo(x + dx * tk, y);
            g.lineTo(x, y);
            g.lineTo(x, y + dy * tk);
            g.stroke();
        });

        g.fillStyle = accent;
        g.font = '600 18px "JetBrains Mono", Consolas, monospace';
        g.fillText(tag, 72, 68);

        g.fillStyle = '#ECEEF2';
        g.font = '700 30px "Inter", "Segoe UI", sans-serif';
        g.fillText(title, 72, 102);

        g.strokeStyle = 'rgba(139, 146, 160, 0.22)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(46, 128);
        g.lineTo(W - 46, 128);
        g.stroke();

        // Left metrics column
        lines.forEach(([k, v], i) => {
            const ry = 186 + i * 74;
            g.fillStyle = 'rgba(139, 146, 160, 0.85)';
            g.font = '600 16px "JetBrains Mono", Consolas, monospace';
            g.fillText(k, 58, ry);
            g.fillStyle = '#F0F2F6';
            g.font = '600 26px "JetBrains Mono", Consolas, monospace';
            g.fillText(v, 58, ry + 30);
            g.strokeStyle = 'rgba(255,255,255,0.06)';
            g.beginPath();
            g.moveTo(58, ry + 48);
            g.lineTo(500, ry + 48);
            g.stroke();
        });

        // Right visual schematic panel
        g.fillStyle = 'rgba(10, 12, 17, 0.65)';
        g.fillRect(548, 160, 424, 356);
        g.strokeStyle = 'rgba(139, 146, 160, 0.18)';
        g.lineWidth = 1.5;
        g.strokeRect(548, 160, 424, 356);

        if (typeof drawGraphic === 'function') {
            drawGraphic(g, 548, 160, 424, 356, accent);
        }

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        return tex;
    }

    // ── 1. Custom GLSL Reflective Obsidian Lab Floor ─────────────────────────
    const labGroup = new THREE.Group();
    scene.add(labGroup);

    const floorUniforms = {
        uTime: { value: 0 },
        uCoreGlow: { value: 1.0 },
        uPulseR: { value: 0.0 },
        uPulseAlpha: { value: 0.0 },
    };

    const floorShaderMat = new THREE.ShaderMaterial({
        uniforms: floorUniforms,
        transparent: false,
        vertexShader: `
            varying vec3 vWorldPos;
            void main() {
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uCoreGlow;
            uniform float uPulseR;
            uniform float uPulseAlpha;
            varying vec3 vWorldPos;

            float gridLine(vec2 p, float spacing, float width) {
                vec2 g = abs(fract(p / spacing - 0.5) - 0.5) / fwidth(p / spacing);
                float line = min(g.x, g.y);
                return 1.0 - smoothstep(0.0, width, line);
            }

            void main() {
                vec2 p = vWorldPos.xz;
                float dist = length(p);

                // Base obsidian mirror surface with subtle core glow bounce
                vec3 base = vec3(0.036, 0.041, 0.055);
                float centerBounce = exp(-dist * 0.18) * 0.12 * uCoreGlow;
                base += vec3(0.77, 0.64, 0.49) * centerBounce * 0.72;
                base += vec3(0.42, 0.58, 0.84) * exp(-dist * 0.11) * 0.055;

                // Dual-scale architectural grid (minor + major bays)
                float minor = gridLine(p, 1.0, 1.2) * 0.055;
                float major = gridLine(p, 4.0, 1.5) * 0.14;
                base += vec3(0.32, 0.42, 0.58) * minor;
                base += vec3(0.48, 0.57, 0.72) * major;

                // Precision concentric calibration rings
                float ring1 = smoothstep(0.05, 0.0, abs(dist - 3.2)) * 0.48;
                float ring2 = smoothstep(0.04, 0.0, abs(dist - 5.6)) * 0.34;
                float ring3 = smoothstep(0.06, 0.0, abs(dist - 9.2)) * 0.25;
                float ring4 = smoothstep(0.05, 0.0, abs(dist - 13.6)) * 0.22;
                base += vec3(0.77, 0.64, 0.49) * (ring1 + ring3);
                base += vec3(0.42, 0.58, 0.84) * (ring2 + ring4);

                // Animated champagne scan wave radiating outward
                float scanR = mod(uTime * 1.45, 18.0);
                float scan = smoothstep(0.45, 0.0, abs(dist - scanR)) * smoothstep(18.0, 2.0, scanR);
                base += vec3(0.77, 0.64, 0.49) * scan * 0.24;

                // Interactive shockwave pulse on CTA hover / pipeline click / Deploy lock
                float shock = smoothstep(0.85, 0.0, abs(dist - uPulseR)) * uPulseAlpha;
                base += vec3(0.92, 0.78, 0.56) * shock * 0.9;

                // Soft fade to room fog color at outer perimeter
                float fade = smoothstep(26.0, 10.5, dist);
                vec3 fogCol = vec3(0.039, 0.043, 0.055);
                vec3 col = mix(fogCol, base, fade);
                gl_FragColor = vec4(col, 1.0);
            }
        `,
    });

    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(30, 96), floorShaderMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -3.45;
    labGroup.add(floorMesh);

    // ── 2. 10 Multi-Part Fluted Obsidian & Titanium Columns ──────────────────
    const colCount = 10;
    const colRadius = 15.2;

    const plinthGeo = new THREE.BoxGeometry(1.55, 0.72, 1.85);
    const shaftGeo = new THREE.BoxGeometry(0.96, 11.4, 1.25);
    const fluteGeo = new THREE.BoxGeometry(0.14, 10.8, 0.16);
    const lightChannelGeo = new THREE.BoxGeometry(0.05, 10.6, 0.06);
    const collarGeo = new THREE.BoxGeometry(1.22, 0.18, 1.52);
    const capitalGeo = new THREE.BoxGeometry(1.55, 0.65, 1.95);

    for (let i = 0; i < colCount; i++) {
        // Phase 0 so +Z (0.5*PI) is a wide-open symmetrical archway facing the camera
        const angle = (i / colCount) * Math.PI * 2;
        const cg = new THREE.Group();
        cg.position.set(Math.cos(angle) * colRadius, -3.45, Math.sin(angle) * colRadius);
        cg.lookAt(0, -3.45, 0);

        const plinth = new THREE.Mesh(plinthGeo, titaniumDark);
        plinth.position.y = 0.36;
        cg.add(plinth);

        const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.04, 1.88), champagneMetal);
        plinthTrim.position.y = 0.72;
        cg.add(plinthTrim);

        const shaft = new THREE.Mesh(shaftGeo, obsidianMetal);
        shaft.position.y = 6.42;
        cg.add(shaft);

        // Vertical architectural flutes on inward face
        [-0.3, 0, 0.3].forEach((fx) => {
            const fl = new THREE.Mesh(fluteGeo, titaniumDark);
            fl.position.set(fx, 6.42, 0.64);
            cg.add(fl);
        });

        // Recessed dual champagne light strips framing the column face
        [-0.48, 0.48].forEach((lx) => {
            const st = new THREE.Mesh(lightChannelGeo, champagneStripMat);
            st.position.set(lx, 6.42, 0.64);
            cg.add(st);
        });

        // 3 horizontal titanium collar rings
        [3.1, 6.4, 9.7].forEach((cy) => {
            const col = new THREE.Mesh(collarGeo, titaniumDark);
            col.position.y = cy;
            cg.add(col);
            const band = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.03, 1.54), champagneMetal);
            band.position.y = cy + 0.09;
            cg.add(band);
        });

        const capital = new THREE.Mesh(capitalGeo, titaniumDark);
        capital.position.y = 12.25;
        cg.add(capital);

        labGroup.add(cg);

        // Overhead curved structural truss linking each column to the Oculus ring
        const startPt = new THREE.Vector3(Math.cos(angle) * (colRadius - 0.55), 8.65, Math.sin(angle) * (colRadius - 0.55));
        const midPt = new THREE.Vector3(Math.cos(angle) * 9.5, 10.6, Math.sin(angle) * 9.5);
        const endPt = new THREE.Vector3(Math.cos(angle) * 5.2, 10.95, Math.sin(angle) * 5.2);
        const trussCurve = new THREE.QuadraticBezierCurve3(startPt, midPt, endPt);
        const trussGeo = new THREE.TubeGeometry(trussCurve, 18, 0.14, 8, false);
        labGroup.add(new THREE.Mesh(trussGeo, titaniumDark));

        // Slim champagne under-rail along each curved truss
        const railCurve = new THREE.QuadraticBezierCurve3(
            startPt.clone().add(new THREE.Vector3(0, -0.17, 0)),
            midPt.clone().add(new THREE.Vector3(0, -0.17, 0)),
            endPt.clone().add(new THREE.Vector3(0, -0.17, 0))
        );
        const railGeo = new THREE.TubeGeometry(railCurve, 16, 0.025, 6, false);
        labGroup.add(new THREE.Mesh(railGeo, champagneStripMat));
    }

    // Double-ring Architectural Overhead Oculus Skylight
    const oculusOuter = new THREE.Mesh(new THREE.TorusGeometry(10.8, 0.22, 16, 128), titaniumDark);
    oculusOuter.rotation.x = Math.PI / 2;
    oculusOuter.position.y = 8.95;
    labGroup.add(oculusOuter);

    const oculusGlow = new THREE.Mesh(new THREE.TorusGeometry(10.55, 0.045, 12, 128), champagneStripMat);
    oculusGlow.rotation.x = Math.PI / 2;
    oculusGlow.position.y = 8.85;
    labGroup.add(oculusGlow);

    const oculusInner = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.18, 16, 128), titaniumDark);
    oculusInner.rotation.x = Math.PI / 2;
    oculusInner.position.y = 10.9;
    labGroup.add(oculusInner);

    const oculusInnerGlow = new THREE.Mesh(
        new THREE.TorusGeometry(5.05, 0.04, 12, 128),
        new THREE.MeshBasicMaterial({ color: 0x6b93d6, transparent: true, opacity: 0.62 })
    );
    oculusInnerGlow.rotation.x = Math.PI / 2;
    oculusInnerGlow.position.y = 10.82;
    labGroup.add(oculusInnerGlow);

    // Subtle Volumetric Downlight Cone from Skylight Oculus
    const downBeamMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(0xc5a47e) } },
        vertexShader: `
            varying vec2 vUv;
            void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            varying vec2 vUv;
            void main() {
                float alpha = pow(vUv.y, 1.8) * (1.0 - smoothstep(0.0, 0.12, abs(vUv.y - 0.98))) * 0.075;
                gl_FragColor = vec4(uColor, alpha);
            }
        `,
    });
    const downBeam = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 8.8, 14.2, 48, 1, true), downBeamMat);
    downBeam.position.y = 3.7;
    labGroup.add(downBeam);

    // ── 3. 4-Tier Machined Pedestal Dais + Upward Projection Cone ────────────
    const daisGroup = new THREE.Group();
    daisGroup.position.y = -3.45;
    const tiers = [
        [3.15, 3.45, 0.18, obsidianMetal],
        [2.55, 2.75, 0.22, titaniumDark],
        [2.02, 2.18, 0.16, obsidianMetal],
        [1.52, 1.62, 0.12, titaniumDark],
    ];
    let curY = 0;
    tiers.forEach(([rt, rb, h, mat], i) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 64), mat);
        m.position.y = curY + h / 2;
        daisGroup.add(m);
        const trim = new THREE.Mesh(
            new THREE.TorusGeometry(rt + 0.01, i === 2 ? 0.028 : 0.018, 10, 96),
            i === 2 ? champagneStripMat : champagneMetal
        );
        trim.rotation.x = Math.PI / 2;
        trim.position.y = curY + h;
        daisGroup.add(trim);
        curY += h;
    });

    // Recessed projector emitter lens ring
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.04, 12, 72), slateEmissive);
    lensRing.rotation.x = Math.PI / 2;
    lensRing.position.y = curY + 0.01;
    daisGroup.add(lensRing);

    const upBeamMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color(0x6b93d6) } },
        vertexShader: `
            varying vec2 vUv;
            void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            varying vec2 vUv;
            void main() {
                float alpha = (1.0 - vUv.y) * 0.095;
                gl_FragColor = vec4(uColor, alpha);
            }
        `,
    });
    const upBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.15, 3.6, 48, 1, true), upBeamMat);
    upBeam.position.y = curY + 1.8;
    daisGroup.add(upBeam);
    labGroup.add(daisGroup);

    // ── 4. Volumetric GLSL Fresnel Neural Core & Machined Gimbals ────────────
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0.65, 0);
    scene.add(coreGroup);

    const coreUniforms = {
        uTime: { value: 0 },
    };
    const coreShaderMat = new THREE.ShaderMaterial({
        uniforms: coreUniforms,
        vertexShader: `
            uniform float uTime;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            varying float vDisp;
            void main() {
                float w1 = sin(position.x * 5.0 + uTime * 1.4) * cos(position.y * 5.0 - uTime * 1.1);
                float w2 = sin(position.z * 6.0 + uTime * 1.7) * 0.5;
                float disp = (w1 + w2) * 0.042;
                vDisp = disp;
                vec3 newPos = position + normal * disp;
                vec4 mvPos = modelViewMatrix * vec4(newPos, 1.0);
                vNormal = normalize(normalMatrix * normal);
                vViewPos = -mvPos.xyz;
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            varying float vDisp;
            void main() {
                vec3 n = normalize(vNormal);
                vec3 v = normalize(vViewPos);
                float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.4);
                vec3 deepObsidian = vec3(0.11, 0.09, 0.07);
                vec3 champagne = vec3(0.84, 0.71, 0.52);
                vec3 slate = vec3(0.42, 0.58, 0.84);
                float shimmer = 0.5 + 0.5 * sin(vDisp * 24.0 + uTime * 2.0);
                vec3 col = mix(deepObsidian, champagne, clamp(fresnel * 1.15 + shimmer * 0.25, 0.0, 1.0));
                col += slate * pow(fresnel, 4.0) * 0.75;
                gl_FragColor = vec4(col, 1.0);
            }
        `,
    });
    const innerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 5), coreShaderMat);
    coreGroup.add(innerCore);

    // Dual precision geodesic cages
    const cageMesh = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.04, 1)),
        new THREE.LineBasicMaterial({ color: 0xd9be98, transparent: true, opacity: 0.58 })
    );
    coreGroup.add(cageMesh);

    const outerCage = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.42, 0)),
        new THREE.LineBasicMaterial({ color: 0x6b93d6, transparent: true, opacity: 0.3 })
    );
    coreGroup.add(outerCage);

    // Soft additive halo sprites
    const goldGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createGlowTexture('rgba(235, 211, 178, 0.48)', 'rgba(197, 164, 126, 0.14)'),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    goldGlow.scale.set(4.8, 4.8, 1);
    coreGroup.add(goldGlow);

    const slateGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: createGlowTexture('rgba(107, 147, 214, 0.28)', 'rgba(107, 147, 214, 0.07)'),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    slateGlow.scale.set(8.2, 8.2, 1);
    coreGroup.add(slateGlow);

    // 4 Machined Metallic Gyroscopic Gimbals w/ Structural Collar Brackets
    const rings = [];
    const ringSpecs = [
        { radius: 1.72, tube: 0.032, mat: champagneMetal, rotX: 0.45, rotY: 0.2, speed: [0.22, -0.34, 0.09] },
        { radius: 2.18, tube: 0.026, mat: titaniumDark,   rotX: -0.68, rotY: 0.55, speed: [-0.18, 0.27, -0.14] },
        { radius: 2.66, tube: 0.022, mat: champagneMetal, rotX: 1.15, rotY: -0.3, speed: [0.11, 0.16, 0.21] },
        { radius: 3.16, tube: 0.02,  mat: titaniumDark,   rotX: -1.32, rotY: 0.78, speed: [-0.08, -0.13, 0.1] },
    ];
    const bracketGeo = new THREE.BoxGeometry(0.16, 0.11, 0.11);

    ringSpecs.forEach((spec, idx) => {
        const rg = new THREE.Group();
        const torus = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, spec.tube, 18, 140), spec.mat);
        rg.add(torus);

        // Slim luminous tracer arc paired with titanium rings
        if (idx % 2 === 1) {
            const tracer = new THREE.Mesh(
                new THREE.TorusGeometry(spec.radius + 0.04, 0.008, 8, 96, Math.PI * 0.65),
                slateEmissive
            );
            rg.add(tracer);
        }

        // 4 machined collar brackets per gimbal
        for (let b = 0; b < 4; b++) {
            const ba = (b / 4) * Math.PI * 2;
            const br = new THREE.Mesh(bracketGeo, idx % 2 === 0 ? titaniumDark : champagneMetal);
            br.position.set(Math.cos(ba) * spec.radius, Math.sin(ba) * spec.radius, 0);
            br.rotation.z = ba;
            rg.add(br);
        }

        rg.rotation.set(spec.rotX, spec.rotY, 0);
        rg.userData = { ...spec, idx };
        coreGroup.add(rg);
        rings.push(rg);
    });

    // InstancedMesh: 96 precision vernier calibration ticks
    const tickCount = 96;
    const tickInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.022, 0.16, 0.018),
        champagneStripMat,
        tickCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2;
        const isMajor = i % 8 === 0;
        const r = isMajor ? 2.94 : 2.90;
        dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        dummy.rotation.set(0, 0, a + Math.PI / 2);
        dummy.scale.set(isMajor ? 1.4 : 0.8, isMajor ? 1.8 : 0.85, 1);
        dummy.updateMatrix();
        tickInst.setMatrixAt(i, dummy.matrix);
    }
    tickInst.instanceMatrix.needsUpdate = true;
    const tickGroup = new THREE.Group();
    tickGroup.add(tickInst);
    coreGroup.add(tickGroup);

    // 24 orbital micro-beacons on outer ring plane
    const beaconInst = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.036, 10, 10),
        slateEmissive,
        24
    );
    for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const r = 3.55;
        dummy.position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.28, Math.sin(a) * r);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(i % 4 === 0 ? 1.45 : 0.85);
        dummy.updateMatrix();
        beaconInst.setMatrixAt(i, dummy.matrix);
    }
    beaconInst.instanceMatrix.needsUpdate = true;
    const beaconGroup = new THREE.Group();
    beaconGroup.add(beaconInst);
    coreGroup.add(beaconGroup);

    // ── 5. Real 3D Synaptic Filament Graph + Bokeh Particle Field ────────────
    const nodeCount = 72;
    const nodes = [];
    const nodePos = new Float32Array(nodeCount * 3);
    for (let i = 0; i < nodeCount; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = 1.6 + Math.random() * 2.9;
        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta);
        const z = r * Math.cos(phi);
        nodes.push(new THREE.Vector3(x, y, z));
        nodePos[i * 3] = x;
        nodePos[i * 3 + 1] = y;
        nodePos[i * 3 + 2] = z;
    }

    const edgeCoords = [];
    const edgeColors = [];
    const edgePairs = [];
    const cGold = new THREE.Color(0xc5a47e);
    const cSlate = new THREE.Color(0x6b93d6);
    for (let i = 0; i < nodeCount; i++) {
        for (let j = i + 1; j < nodeCount; j++) {
            const d = nodes[i].distanceTo(nodes[j]);
            if (d < 1.55) {
                edgeCoords.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
                edgePairs.push([nodes[i], nodes[j]]);
                const c = (i + j) % 3 === 0 ? cGold : cSlate;
                edgeColors.push(c.r, c.g, c.b, c.r, c.g, c.b);
            }
        }
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeCoords, 3));
    edgeGeo.setAttribute('color', new THREE.Float32BufferAttribute(edgeColors, 3));
    const synapticWeb = new THREE.LineSegments(
        edgeGeo,
        new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.24,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    coreGroup.add(synapticWeb);

    // 18 traveling synaptic data-packet spheres gliding along neural edges
    const packets = [];
    const packetGeo = new THREE.SphereGeometry(0.032, 8, 8);
    if (edgePairs.length > 0) {
        const packetCount = Math.min(18, edgePairs.length);
        for (let i = 0; i < packetCount; i++) {
            const pair = edgePairs[Math.floor((i / packetCount) * edgePairs.length)];
            const pm = new THREE.Mesh(
                packetGeo,
                new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe8d0ad : 0x8cb0eb })
            );
            pm.userData = { a: pair[0], b: pair[1], t: Math.random(), speed: 0.28 + Math.random() * 0.45 };
            synapticWeb.add(pm);
            packets.push(pm);
        }
    }

    // Bokeh synaptic orbital cloud (900 soft circular sprites)
    const neuralCount = 900;
    const neuralPos = new Float32Array(neuralCount * 3);
    const neuralCol = new Float32Array(neuralCount * 3);
    for (let i = 0; i < neuralCount; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const radius = 1.45 + Math.pow(Math.random(), 0.72) * 3.8;
        neuralPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        neuralPos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        neuralPos[i * 3 + 2] = radius * Math.cos(phi);
        const mix = cSlate.clone().lerp(cGold, Math.random() * 0.68);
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
            map: bokehTex,
            size: 0.12,
            vertexColors: true,
            transparent: true,
            opacity: 0.68,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    coreGroup.add(neuralCloud);

    // Ambient lab atmospheric bokeh dust motes
    const dustCount = 420;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * 30;
        dustPos[i * 3 + 1] = Math.random() * 13 - 3.3;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustField = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({
            map: bokehTex,
            size: 0.095,
            color: 0xd9be98,
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        })
    );
    labGroup.add(dustField);

    // ── 6. 4 Titanium-Framed Holographic Studio Consoles (1024×576) ──────────
    const holoConsoles = [];
    const consoleSpecs = [
        {
            pos: [-4.25, 1.4, -0.55],
            rotY: 0.46,
            tag: 'SYSTEM // v2026.1.1',
            title: 'NEURAL CORE',
            lines: [
                ['STREAMING', 'LIVE TOKEN'],
                ['INLINE UI', '15 STUDIO CARDS'],
                ['LATENCY', 'SUB-1s LOCAL'],
                ['THEMES', 'THEME-AWARE'],
            ],
            accent: '#6B93D6',
            draw: (g, x, y, w, h, acc) => {
                // Latency sparkline & telemetry grid
                g.strokeStyle = 'rgba(139,146,160,0.16)';
                for (let i = 1; i < 4; i++) {
                    g.beginPath(); g.moveTo(x + 24, y + (h * i) / 4); g.lineTo(x + w - 24, y + (h * i) / 4); g.stroke();
                }
                const pts = [0.68, 0.54, 0.62, 0.42, 0.49, 0.34, 0.28, 0.36, 0.24, 0.19, 0.22, 0.16];
                g.beginPath();
                pts.forEach((p, idx) => {
                    const px = x + 32 + (w - 64) * (idx / (pts.length - 1));
                    const py = y + 48 + (h - 96) * p;
                    if (idx === 0) g.moveTo(px, py); else g.lineTo(px, py);
                });
                g.strokeStyle = acc;
                g.lineWidth = 4;
                g.stroke();
                g.fillStyle = acc;
                g.font = '600 18px "JetBrains Mono", Consolas, monospace';
                g.fillText('LOCAL OLLAMA // 100% PRIVATE', x + 32, y + h - 26);
            },
        },
        {
            pos: [4.25, 1.2, -0.35],
            rotY: -0.48,
            tag: 'MEDIA // INNERTUBE',
            title: 'YOUTUBE & MEDIA',
            lines: [
                ['SUMMARY', '0% -> 100%'],
                ['STORAGE', 'ZERO-DISK RAM'],
                ['CHAPTERS', '6 JUMP LINKS'],
                ['AUDIO', 'ASYNC SAPI TTS'],
            ],
            accent: '#C5A47E',
            draw: (g, x, y, w, h, acc) => {
                // Chapter timeline bars + equalizer
                for (let i = 0; i < 6; i++) {
                    const by = y + 42 + i * 34;
                    g.fillStyle = 'rgba(197,164,126,0.18)';
                    g.fillRect(x + 32, by, w - 64, 18);
                    g.fillStyle = i % 2 === 0 ? acc : '#6B93D6';
                    g.fillRect(x + 32, by, (w - 64) * (0.35 + ((i * 19) % 55) / 100), 18);
                }
                for (let i = 0; i < 16; i++) {
                    const bh = 22 + Math.abs(Math.sin(i * 0.7)) * 64;
                    g.fillStyle = i % 3 === 0 ? acc : 'rgba(236,238,242,0.45)';
                    g.fillRect(x + 36 + i * 22, y + h - 28 - bh, 10, bh);
                }
            },
        },
        {
            pos: [-3.95, -0.82, 1.75],
            rotY: 0.62,
            tag: 'LAN // OPERATOR',
            title: 'WI-FI MESH & CUA',
            lines: [
                ['RADAR', 'LIVE ARP + SSDP'],
                ['CONTROL', 'WOL / KASA / SSH'],
                ['OPERATOR', 'TURBO GAME MODE'],
                ['SAFETY', 'ESC KILL SWITCH'],
            ],
            accent: '#6B93D6',
            draw: (g, x, y, w, h, acc) => {
                const cx = x + w / 2;
                const cy = y + h / 2;
                [46, 92, 136].forEach((r) => {
                    g.strokeStyle = 'rgba(107,147,214,0.32)';
                    g.lineWidth = 2;
                    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
                });
                g.fillStyle = 'rgba(107,147,214,0.18)';
                g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 136, -0.85, -0.15); g.closePath(); g.fill();
                [[45, -55], [-68, 22], [88, 48], [-32, -98]].forEach(([dx, dy], i) => {
                    g.fillStyle = i % 2 === 0 ? '#C5A47E' : acc;
                    g.beginPath(); g.arc(cx + dx, cy + dy, 7, 0, Math.PI * 2); g.fill();
                });
            },
        },
        {
            pos: [3.95, -0.62, 1.85],
            rotY: -0.62,
            tag: 'TRUST // AEGIS',
            title: 'SECURITY CORE',
            lines: [
                ['UPDATES', 'ED25519 SIGNED'],
                ['SECRETS', 'DPAPI VAULT'],
                ['HISTORY', 'CARD PERSISTENCE'],
                ['PALETTE', '100% ZERO NEON'],
            ],
            accent: '#5BA87A',
            draw: (g, x, y, w, h, acc) => {
                const cx = x + w / 2;
                const cy = y + h / 2 - 12;
                g.strokeStyle = acc;
                g.lineWidth = 5;
                g.beginPath();
                g.moveTo(cx, cy - 102);
                g.lineTo(cx + 88, cy - 64);
                g.lineTo(cx + 72, cy + 44);
                g.lineTo(cx, cy + 106);
                g.lineTo(cx - 72, cy + 44);
                g.lineTo(cx - 88, cy - 64);
                g.closePath();
                g.stroke();
                g.fillStyle = 'rgba(91,168,122,0.14)';
                g.fill();
                g.fillStyle = acc;
                g.font = '700 44px "JetBrains Mono", Consolas, monospace';
                g.fillText('OK', cx - 28, cy + 16);
                g.font = '600 16px "JetBrains Mono", Consolas, monospace';
                g.fillStyle = '#ECEEF2';
                g.fillText('VERIFIED // v2026.1.1', cx - 104, y + h - 28);
            },
        },
    ];

    const panelW = 2.6;
    const panelH = 1.46;
    const bezelBarH = 0.048;
    const pinGeo = new THREE.SphereGeometry(0.032, 10, 10);

    consoleSpecs.forEach((spec) => {
        const cg = new THREE.Group();
        cg.position.set(...spec.pos);
        cg.rotation.y = spec.rotY;

        const tex = createConsoleTexture(spec.tag, spec.title, spec.lines, spec.accent, spec.draw);
        tex.userData = { spec, drawCanvas: tex.image };
        const screenMat = new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            opacity: 0.0,
            side: THREE.DoubleSide,
            depthWrite: false,
        });
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), screenMat);
        cg.add(screen);

        // Machined titanium bezel bars (top, bottom, left, right)
        const frameMat = titaniumDark.clone();
        frameMat.transparent = true;
        frameMat.opacity = 0.0;

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.1, bezelBarH, 0.055), frameMat);
        topBar.position.set(0, panelH / 2 + bezelBarH / 2, 0);
        const botBar = topBar.clone();
        botBar.position.y = -(panelH / 2 + bezelBarH / 2);
        const leftBar = new THREE.Mesh(new THREE.BoxGeometry(bezelBarH, panelH, 0.055), frameMat);
        leftBar.position.set(-(panelW / 2 + bezelBarH / 2), 0, 0);
        const rightBar = leftBar.clone();
        rightBar.position.x = panelW / 2 + bezelBarH / 2;
        cg.add(topBar, botBar, leftBar, rightBar);

        // 4 champagne corner anchor pins
        const pinMat = champagneMetal.clone();
        pinMat.transparent = true;
        pinMat.opacity = 0.0;
        [
            [-panelW / 2 - 0.02, panelH / 2 + 0.02],
            [panelW / 2 + 0.02, panelH / 2 + 0.02],
            [-panelW / 2 - 0.02, -panelH / 2 - 0.02],
            [panelW / 2 + 0.02, -panelH / 2 - 0.02],
        ].forEach(([px, py]) => {
            const p = new THREE.Mesh(pinGeo, pinMat);
            p.position.set(px, py, 0.028);
            cg.add(p);
        });

        cg.userData = { baseY: spec.pos[1], screenMat, frameMat, pinMat, title: spec.title, tex, accent: spec.accent };
        coreGroup.add(cg);
        holoConsoles.push(cg);
    });

    function redrawDynamicConsole(cg, elapsed) {
        const c = cg.userData.tex.image;
        if (!c) return;
        const g = c.getContext('2d');
        const x = 548, y = 160, w = 424, h = 356, acc = cg.userData.accent;
        g.fillStyle = 'rgba(10, 12, 17, 0.96)';
        g.fillRect(x + 2, y + 2, w - 4, h - 4);
        if (cg.userData.title === 'WI-FI MESH & CUA') {
            const cx = x + w / 2;
            const cy = y + h / 2;
            [46, 92, 136].forEach((r) => {
                g.strokeStyle = 'rgba(107,147,214,0.32)';
                g.lineWidth = 2;
                g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
            });
            const a = elapsed * 1.15;
            g.fillStyle = 'rgba(107,147,214,0.22)';
            g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 136, a - 0.65, a); g.closePath(); g.fill();
            [[45, -55], [-68, 22], [88, 48], [-32, -98]].forEach(([dx, dy], i) => {
                const p = 5 + 3 * Math.abs(Math.sin(elapsed * 2.2 + i * 1.7));
                g.fillStyle = i % 2 === 0 ? '#C5A47E' : acc;
                g.beginPath(); g.arc(cx + dx, cy + dy, p, 0, Math.PI * 2); g.fill();
            });
            cg.userData.tex.needsUpdate = true;
        } else if (cg.userData.title === 'YOUTUBE & MEDIA') {
            for (let i = 0; i < 6; i++) {
                const by = y + 42 + i * 34;
                g.fillStyle = 'rgba(197,164,126,0.18)';
                g.fillRect(x + 32, by, w - 64, 18);
                const prog = 0.35 + ((i * 19) % 55) / 100;
                g.fillStyle = i % 2 === 0 ? acc : '#6B93D6';
                g.fillRect(x + 32, by, (w - 64) * prog, 18);
            }
            for (let i = 0; i < 16; i++) {
                const bh = 18 + Math.abs(Math.sin(elapsed * 3.1 + i * 0.68)) * 68;
                g.fillStyle = i % 3 === 0 ? acc : 'rgba(236,238,242,0.52)';
                g.fillRect(x + 36 + i * 22, y + h - 28 - bh, 10, bh);
            }
            cg.userData.tex.needsUpdate = true;
        }
    }

    // ── 7. 4-Chapter Cinematic Scroll Camera Spline ──────────────────────────
    const camCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 1.95, 11.4),  // 01 LAB — wide establishing shot inside archway
        new THREE.Vector3(1.5, 1.35, 8.4),   // gliding down gallery toward core
        new THREE.Vector3(0.0, 0.82, 4.35),  // 02 CORE — close-up into expanding machined gimbals
        new THREE.Vector3(5.35, 1.4, 2.9),   // 03 CORTEX — dramatic orbital sweep right
        new THREE.Vector3(-4.8, 0.9, 3.85),  // orbital sweep left past framed consoles
        new THREE.Vector3(0.0, -0.35, 8.8),  // 04 DEPLOY — heroic low-angle lock-in
    ]);

    // Offset initial look target slightly left so the real 3D core frames the right side of Hero
    const lookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.55, 0.55, 0.0),
        new THREE.Vector3(-0.35, 0.6, 0.0),
        new THREE.Vector3(0.0, 0.65, 0.0),
        new THREE.Vector3(0.0, 0.58, 0.0),
        new THREE.Vector3(0.0, 0.48, 0.0),
        new THREE.Vector3(0.0, 0.7, 0.0),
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
        if (composer) composer.setSize(w, h);
    });

    // Interactive champagne-gold shockwave pulse helper
    let shockwaveActive = false;
    let shockwaveR = 0.0;
    let shockwaveAlpha = 0.0;
    let deployLocked = false;
    let lastConsoleTick = 0;

    function triggerShockwave(strength = 1.0) {
        shockwaveActive = true;
        shockwaveR = 0.6;
        shockwaveAlpha = Math.min(1.0, strength);
    }

    document.querySelectorAll('.btn-glowing').forEach((btn) => {
        btn.addEventListener('mouseenter', () => triggerShockwave(0.9));
    });
    document.querySelectorAll('.pipeline-node').forEach((node) => {
        node.addEventListener('click', () => triggerShockwave(0.75));
    });

    document.addEventListener('visibilitychange', () => {
        paused = document.hidden;
    });

    const chapterTargets = [0.0, 0.36, 0.66, 0.96];
    railItems.forEach((item, idx) => {
        item.addEventListener('click', () => {
            const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            window.scrollTo({ top: maxScroll * (chapterTargets[idx] ?? 0), behavior: 'smooth' });
        });
    });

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
        coreUniforms.uTime.value = elapsed;
        floorUniforms.uTime.value = elapsed;

        smoothScroll += (targetScroll - smoothScroll) * 0.062;
        smoothMouseX += (mouseX - smoothMouseX) * 0.05;
        smoothMouseY += (mouseY - smoothMouseY) * 0.05;

        camCurve.getPointAt(smoothScroll, tmpPos);
        lookCurve.getPointAt(smoothScroll, tmpLook);
        camera.position.set(
            tmpPos.x + smoothMouseX * 0.72,
            tmpPos.y - smoothMouseY * 0.45,
            tmpPos.z
        );
        camera.lookAt(tmpLook);

        // Cinema dynamic FOV breathing (45° Hero -> 53° Dive -> 43° Deploy Lock)
        const targetFov = 45 + Math.sin(smoothScroll * Math.PI) * 8 - Math.pow(smoothScroll, 2) * 2.5;
        if (Math.abs(camera.fov - targetFov) > 0.04) {
            camera.fov += (targetFov - camera.fov) * 0.08;
            camera.updateProjectionMatrix();
        }
        // Subtle cinema camera banking roll during orbital turns
        const bankAngle = Math.max(-0.045, Math.min(0.045, -tmpPos.x * 0.0085 - smoothMouseX * 0.012));
        camera.rotation.z += bankAngle;

        const explodeBell = Math.sin(Math.min(1, Math.max(0, (smoothScroll - 0.1) / 0.72)) * Math.PI);
        floorUniforms.uCoreGlow.value = 0.85 + 0.35 * Math.sin(elapsed * 1.4) + explodeBell * 0.35;

        // Fire magnetic lock shockwave once on entering Deploy chapter
        if (smoothScroll > 0.82 && !deployLocked) {
            deployLocked = true;
            triggerShockwave(0.85);
        } else if (smoothScroll < 0.74) {
            deployLocked = false;
        }
        if (shockwaveActive) {
            shockwaveR += 0.28;
            shockwaveAlpha *= 0.94;
            floorUniforms.uPulseR.value = shockwaveR;
            floorUniforms.uPulseAlpha.value = shockwaveAlpha;
            if (shockwaveAlpha < 0.015 || shockwaveR > 22) {
                shockwaveActive = false;
                floorUniforms.uPulseAlpha.value = 0.0;
            }
        }

        // Apple-style mechanical exploded-view ring separation along Z
        rings.forEach((ring) => {
            const { speed, idx } = ring.userData;
            ring.rotation.x += speed[0] * 0.0075;
            ring.rotation.y += speed[1] * 0.0075;
            ring.rotation.z += speed[2] * 0.0075;
            ring.scale.setScalar(1 + explodeBell * (0.12 + idx * 0.085));
            ring.position.z = (idx - 1.5) * explodeBell * 0.85;
        });

        // Animate traveling synaptic data packets along neural edges
        packets.forEach((pm) => {
            const d = pm.userData;
            d.t = (d.t + d.speed * 0.014) % 1.0;
            pm.position.lerpVectors(d.a, d.b, d.t);
        });

        tickGroup.rotation.z = elapsed * 0.08;
        tickGroup.rotation.y = Math.sin(elapsed * 0.22) * 0.18;
        tickGroup.scale.setScalar(1 + explodeBell * 0.22);

        beaconGroup.rotation.y = -elapsed * 0.12;
        beaconGroup.rotation.x = Math.sin(elapsed * 0.18) * 0.14;
        beaconGroup.scale.setScalar(1 + explodeBell * 0.26);

        innerCore.rotation.y = elapsed * 0.35;
        innerCore.rotation.x = elapsed * 0.18;
        cageMesh.rotation.y = -elapsed * 0.22;
        cageMesh.rotation.z = elapsed * 0.13;
        outerCage.rotation.y = elapsed * 0.09;
        outerCage.scale.setScalar(1 + explodeBell * 0.34);

        const pulse = 0.88 + 0.12 * Math.sin(elapsed * 1.8);
        goldGlow.scale.set(4.8 * pulse, 4.8 * pulse, 1);

        synapticWeb.rotation.y = elapsed * 0.055;
        synapticWeb.rotation.x = Math.sin(elapsed * 0.12) * 0.08;
        synapticWeb.scale.setScalar(1 + explodeBell * 0.2);

        neuralCloud.rotation.y = elapsed * 0.045;
        neuralCloud.scale.setScalar(1 + explodeBell * 0.24);
        dustField.rotation.y = elapsed * 0.012;

        const panelAlpha = Math.max(0, Math.min(0.92, (explodeBell - 0.14) * 1.45));
        holoConsoles.forEach((cg, i) => {
            cg.userData.screenMat.opacity = panelAlpha;
            cg.userData.frameMat.opacity = panelAlpha * 0.9;
            cg.userData.pinMat.opacity = panelAlpha;
            cg.position.y = cg.userData.baseY + Math.sin(elapsed * 1.05 + i * 1.4) * 0.12;
        });

        // Throttled ~12fps live animations on Wi-Fi radar & YouTube EQ consoles
        if (panelAlpha > 0.05 && elapsed - lastConsoleTick > 0.08) {
            lastConsoleTick = elapsed;
            holoConsoles.forEach((cg) => {
                if (cg.userData.title === 'WI-FI MESH & CUA' || cg.userData.title === 'YOUTUBE & MEDIA') {
                    redrawDynamicConsole(cg, elapsed);
                }
            });
        }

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

        if (composer) {
            composer.render();
        } else {
            renderer.render(scene, camera);
        }
    }

    animate();
})();
