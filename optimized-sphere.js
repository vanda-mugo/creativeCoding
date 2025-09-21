// Optimized 3D Interactive Particle Sphere with Advanced Features
class OptimizedParticleSphere {
    constructor() {
        // Core Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.composer = null; // Post-processing
        
        // Particle system
        this.particles = null;
        this.particleSystem = null;
        this.instancedMesh = null;
        
        // Performance monitoring
        this.clock = new THREE.Clock();
        this.stats = {
            fps: 0,
            frameCount: 0,
            lastTime: 0,
            renderTime: 0,
            physicsTime: 0
        };
        
        // Physics and particles
        this.particleCount = 25000;
        this.sphereRadius = 180;
        this.positions = [];
        this.velocities = [];
        this.accelerations = [];
        this.forces = [];
        this.originalPositions = [];
        
        // GPU compute shader support
        this.gpuCompute = null;
        this.positionVariable = null;
        this.velocityVariable = null;
        this.gpuComputeEnabled = false;
        
        // Physics settings
        this.interParticleForce = 20;
        this.gravityStrength = 50;
        this.collisionEnabled = false;
        this.collisionDamping = 0.8;
        
        // Visual settings
        this.renderModes = ['particles', 'instances', 'sprites', 'trails'];
        this.currentRenderMode = 0;
        this.colorModes = ['rainbow', 'energy', 'depth', 'velocity', 'noise', 'audio', 'temperature'];
        this.currentColorMode = 0;
        this.bloomEnabled = false;
        this.motionBlurEnabled = false;
        this.trailsEnabled = false;
        
        // Interaction
        this.mouse = new THREE.Vector2();
        this.mouseWorld = new THREE.Vector3();
        this.mouseInfluence = 80;
        this.touchSupported = true;
        this.spawnMode = false;
        this.raycaster = new THREE.Raycaster();
        
        // Force fields
        this.forceFields = [];
        this.maxForceFields = 5;
        
        // Audio reactive
        this.audioContext = null;
        this.audioAnalyser = null;
        this.audioData = null;
        this.audioReactive = false;
        this.audioSensitivity = 50;
        
        // Animation
        this.time = 0;
        this.animationSpeed = 1.0;
        this.autoRotate = true;
        this.paused = false;
        
        // LOD (Level of Detail)
        this.lodEnabled = false;
        this.lodLevels = [
            { distance: 0, particles: 1.0 },
            { distance: 500, particles: 0.7 },
            { distance: 800, particles: 0.4 },
            { distance: 1200, particles: 0.2 }
        ];
        
        this.init();
        this.setupControls();
        this.setupEventListeners();
        this.animate();
    }
    
    init() {
        try {
            // Create scene with enhanced settings
            this.scene = new THREE.Scene();
            this.scene.fog = new THREE.Fog(0x000011, 400, 2000);
            
            // Setup camera with better defaults
            this.camera = new THREE.PerspectiveCamera(
                60,
                window.innerWidth / window.innerHeight,
                1,
                3000
            );
            this.camera.position.set(0, 0, 500);
            
            // Enhanced renderer with optimization
            this.renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true,
                powerPreference: "high-performance",
                stencil: false,
                depth: true
            });
            
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            this.renderer.setClearColor(0x000011, 1);
            this.renderer.outputEncoding = THREE.sRGBEncoding;
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
            this.renderer.toneMappingExposure = 1.0;
            
            // Enable shadow mapping for better lighting
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            
            document.getElementById('container').appendChild(this.renderer.domElement);
            
            // Initialize GPU compute if supported
            this.initGPUCompute();
            
            // Create particle system
            this.createParticleSystem();
            
            // Setup lighting
            this.setupLighting();
            
            // Setup post-processing
            this.setupPostProcessing();
            
            this.logInfo('Sphere initialized successfully');
            
        } catch (error) {
            this.logError('Failed to initialize sphere: ' + error.message);
        }
    }
    
    initGPUCompute() {
        try {
            // Check if GPU Compute is supported
            if (!this.renderer.capabilities.isWebGL2) {
                this.logError('GPU Compute requires WebGL2');
                return;
            }
            
            // This would require GPUComputationRenderer from Three.js examples
            // For now, we'll simulate GPU compute benefits with optimized CPU code
            this.gpuComputeEnabled = false;
            this.logInfo('GPU Compute simulation ready');
            
        } catch (error) {
            this.logError('GPU Compute initialization failed: ' + error.message);
        }
    }
    
    createParticleSystem() {
        // Initialize physics arrays
        this.positions = [];
        this.velocities = [];
        this.accelerations = [];
        this.forces = [];
        this.originalPositions = [];
        
        // Create geometry with optimized attributes
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        const velocities = new Float32Array(this.particleCount * 3);
        const life = new Float32Array(this.particleCount);
        const indices = new Uint32Array(this.particleCount);
        
        // Fibonacci sphere distribution for optimal particle spacing
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        
        for (let i = 0; i < this.particleCount; i++) {
            // Fibonacci sphere
            const y = 1 - (i / (this.particleCount - 1)) * 2;
            const radius = Math.sqrt(1 - y * y);
            const theta = goldenAngle * i;
            
            const x = Math.cos(theta) * radius * this.sphereRadius;
            const z = Math.sin(theta) * radius * this.sphereRadius;
            const finalY = y * this.sphereRadius;
            
            // Set positions
            positions[i * 3] = x;
            positions[i * 3 + 1] = finalY;
            positions[i * 3 + 2] = z;
            
            // Store for physics
            this.positions.push(new THREE.Vector3(x, finalY, z));
            this.velocities.push(new THREE.Vector3(0, 0, 0));
            this.accelerations.push(new THREE.Vector3(0, 0, 0));
            this.forces.push(new THREE.Vector3(0, 0, 0));
            this.originalPositions.push(new THREE.Vector3(x, finalY, z));
            
            // Enhanced color calculation
            const hue = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
            const saturation = 0.8 + Math.random() * 0.2;
            const lightness = 0.4 + (finalY / this.sphereRadius + 1) * 0.3;
            
            const color = new THREE.Color().setHSL(hue, saturation, lightness);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            // Varied sizes
            sizes[i] = 1 + Math.random() * 3;
            
            // Random initial velocities
            velocities[i * 3] = (Math.random() - 0.5) * 0.5;
            velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
            velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
            
            // Life/energy
            life[i] = Math.random();
            indices[i] = i;
        }
        
        // Set attributes
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
        geometry.setAttribute('life', new THREE.BufferAttribute(life, 1));
        geometry.setAttribute('particleIndex', new THREE.BufferAttribute(indices, 1));
        
        // Enhanced shader material
        const material = this.createParticleMaterial();
        
        // Create particle system
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        
        this.particles = geometry;
        
        // Create instanced mesh for alternative rendering
        this.createInstancedParticles();
        
        this.logInfo(`Created particle system with ${this.particleCount} particles`);
    }
    
    createParticleMaterial() {
        return new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                colorMode: { value: this.currentColorMode },
                mousePos: { value: new THREE.Vector3() },
                cameraPos: { value: this.camera.position },
                sphereRadius: { value: this.sphereRadius },
                audioData: { value: null },
                audioFrequency: { value: 0 },
                resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
                forceFields: { value: [] },
                particleScale: { value: 1.0 }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 velocity;
                attribute float life;
                attribute float particleIndex;
                
                varying vec3 vColor;
                varying float vLife;
                varying vec3 vPosition;
                varying vec3 vVelocity;
                varying float vParticleIndex;
                
                uniform float time;
                uniform float colorMode;
                uniform vec3 mousePos;
                uniform vec3 cameraPos;
                uniform float sphereRadius;
                uniform float audioFrequency;
                uniform float particleScale;
                
                // Advanced noise functions
                vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
                vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
                
                float snoise(vec3 v) {
                    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
                    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
                    
                    vec3 i = floor(v + dot(v, C.yyy));
                    vec3 x0 = v - i + dot(i, C.xxx);
                    
                    vec3 g = step(x0.yzx, x0.xyz);
                    vec3 l = 1.0 - g;
                    vec3 i1 = min(g.xyz, l.zxy);
                    vec3 i2 = max(g.xyz, l.zxy);
                    
                    vec3 x1 = x0 - i1 + C.xxx;
                    vec3 x2 = x0 - i2 + C.yyy;
                    vec3 x3 = x0 - D.yyy;
                    
                    i = mod289(i);
                    vec4 p = permute(permute(permute(
                        i.z + vec4(0.0, i1.z, i2.z, 1.0))
                        + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                        + i.x + vec4(0.0, i1.x, i2.x, 1.0));
                        
                    float n_ = 0.142857142857;
                    vec3 ns = n_ * D.wyz - D.xzx;
                    
                    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
                    vec4 x_ = floor(j * ns.z);
                    vec4 y_ = floor(j - 7.0 * x_);
                    
                    vec4 x = x_ * ns.x + ns.yyyy;
                    vec4 y = y_ * ns.x + ns.yyyy;
                    vec4 h = 1.0 - abs(x) - abs(y);
                    
                    vec4 b0 = vec4(x.xy, y.xy);
                    vec4 b1 = vec4(x.zw, y.zw);
                    
                    vec4 s0 = floor(b0) * 2.0 + 1.0;
                    vec4 s1 = floor(b1) * 2.0 + 1.0;
                    vec4 sh = -step(h, vec4(0.0));
                    
                    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
                    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
                    
                    vec3 p0 = vec3(a0.xy, h.x);
                    vec3 p1 = vec3(a0.zw, h.y);
                    vec3 p2 = vec3(a1.xy, h.z);
                    vec3 p3 = vec3(a1.zw, h.w);
                    
                    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
                    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
                    
                    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
                    m = m * m;
                    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
                }
                
                void main() {
                    vLife = life;
                    vPosition = position;
                    vVelocity = velocity;
                    vParticleIndex = particleIndex;
                    
                    vec3 baseColor = color;
                    
                    // Enhanced color modes
                    if (colorMode == 0.0) {
                        // Rainbow wave
                        float wave = sin(time * 2.0 + particleIndex * 0.1);
                        baseColor = vec3(
                            0.5 + 0.5 * sin(time + position.x * 0.01 + wave),
                            0.5 + 0.5 * sin(time + position.y * 0.01 + 2.094 + wave),
                            0.5 + 0.5 * sin(time + position.z * 0.01 + 4.188 + wave)
                        );
                    } else if (colorMode == 1.0) {
                        // Energy based on velocity
                        float energy = length(velocity) * 10.0 + life;
                        baseColor = mix(
                            vec3(0.0, 0.2, 0.8),
                            vec3(1.0, 0.8, 0.0),
                            clamp(energy, 0.0, 1.0)
                        );
                    } else if (colorMode == 2.0) {
                        // Depth-based
                        float depth = (position.z + sphereRadius) / (sphereRadius * 2.0);
                        baseColor = mix(vec3(0.1, 0.1, 0.8), vec3(0.8, 0.1, 0.1), depth);
                    } else if (colorMode == 3.0) {
                        // Velocity-based
                        vec3 velNorm = normalize(velocity + 0.001);
                        baseColor = abs(velNorm);
                    } else if (colorMode == 4.0) {
                        // Noise-based
                        float noise1 = snoise(position * 0.01 + time * 0.1);
                        float noise2 = snoise(position * 0.02 + time * 0.05);
                        baseColor = vec3(
                            0.5 + 0.5 * noise1,
                            0.5 + 0.5 * noise2,
                            0.5 + 0.5 * sin(noise1 + noise2)
                        );
                    } else if (colorMode == 5.0) {
                        // Audio reactive
                        float audioInfluence = audioFrequency * sin(particleIndex * 0.1 + time);
                        baseColor = mix(color, vec3(1.0, 0.5, 0.0), audioInfluence);
                    } else if (colorMode == 6.0) {
                        // Temperature-based
                        float temp = life + sin(time + particleIndex * 0.05) * 0.5;
                        if (temp < 0.3) {
                            baseColor = mix(vec3(0.0, 0.0, 1.0), vec3(0.0, 1.0, 1.0), temp / 0.3);
                        } else if (temp < 0.7) {
                            baseColor = mix(vec3(0.0, 1.0, 1.0), vec3(1.0, 1.0, 0.0), (temp - 0.3) / 0.4);
                        } else {
                            baseColor = mix(vec3(1.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0), (temp - 0.7) / 0.3);
                        }
                    }
                    
                    vColor = baseColor;
                    
                    // Apply noise displacement
                    vec3 noisePos = position;
                    float noiseScale = 0.005;
                    vec3 noiseOffset = vec3(
                        snoise(position * noiseScale + time * 0.1),
                        snoise(position * noiseScale + time * 0.1 + 100.0),
                        snoise(position * noiseScale + time * 0.1 + 200.0)
                    ) * 5.0;
                    
                    noisePos += noiseOffset;
                    
                    // Audio reactive displacement
                    if (audioFrequency > 0.1) {
                        float audioDisp = audioFrequency * sin(particleIndex * 0.1 + time * 5.0);
                        noisePos += normalize(position) * audioDisp * 20.0;
                    }
                    
                    vec4 mvPosition = modelViewMatrix * vec4(noisePos, 1.0);
                    
                    // Enhanced size calculation
                    float distanceScale = 400.0 / -mvPosition.z;
                    float pulse = 0.8 + 0.4 * sin(time * 3.0 + life * 6.28);
                    float energyScale = 1.0 + length(velocity) * 2.0;
                    
                    gl_PointSize = size * pulse * energyScale * distanceScale * particleScale;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vLife;
                varying vec3 vPosition;
                varying vec3 vVelocity;
                varying float vParticleIndex;
                
                uniform float time;
                uniform vec3 cameraPos;
                
                void main() {
                    vec2 center = gl_PointCoord - vec2(0.5);
                    float dist = length(center);
                    
                    if (dist > 0.5) discard;
                    
                    // Multi-layer particle rendering
                    float core = 1.0 - smoothstep(0.0, 0.1, dist);
                    float mid = 1.0 - smoothstep(0.1, 0.3, dist);
                    float outer = 1.0 - smoothstep(0.3, 0.5, dist);
                    
                    // Energy rings
                    float ring1 = smoothstep(0.15, 0.2, dist) * smoothstep(0.25, 0.2, dist);
                    float ring2 = smoothstep(0.35, 0.4, dist) * smoothstep(0.45, 0.4, dist);
                    
                    // Combine layers
                    float alpha = core * 0.9 + mid * 0.6 + outer * 0.3 + ring1 * 0.8 + ring2 * 0.4;
                    
                    // Energy glow
                    float energy = length(vVelocity) * 5.0 + vLife;
                    float glow = sin(time * 3.0 + vParticleIndex * 0.1) * 0.3 + 0.7;
                    
                    // Distance fading
                    float distanceFade = 1.0 / (1.0 + length(vPosition - cameraPos) * 0.0005);
                    
                    vec3 finalColor = vColor * glow * (1.0 + energy * 0.5);
                    alpha *= distanceFade * (0.7 + energy * 0.3);
                    
                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            vertexColors: true,
            depthWrite: false
        });
    }
    
    createInstancedParticles() {
        // Create instanced mesh for alternative high-performance rendering
        const geometry = new THREE.SphereGeometry(1, 8, 6);
        const material = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        
        this.instancedMesh = new THREE.InstancedMesh(geometry, material, this.particleCount);
        this.instancedMesh.visible = false; // Start with particle rendering
        this.scene.add(this.instancedMesh);
    }
    
    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);
        
        // Dynamic point lights
        this.lights = [];
        const lightColors = [0xff4444, 0x44ff44, 0x4444ff, 0xffff44, 0xff44ff];
        
        for (let i = 0; i < lightColors.length; i++) {
            const light = new THREE.PointLight(lightColors[i], 1, 800);
            light.position.set(
                Math.cos(i * Math.PI * 2 / lightColors.length) * 300,
                Math.sin(i * Math.PI * 2 / lightColors.length) * 300,
                Math.sin(i) * 150
            );
            light.castShadow = true;
            light.shadow.mapSize.width = 512;
            light.shadow.mapSize.height = 512;
            
            this.lights.push(light);
            this.scene.add(light);
        }
        
        // Directional light for global illumination
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.5);
        dirLight.position.set(100, 100, 50);
        dirLight.castShadow = true;
        this.scene.add(dirLight);
    }
    
    setupPostProcessing() {
        try {
            // Basic post-processing setup
            // Note: This requires proper imports for EffectComposer, etc.
            // For now, we'll prepare the structure
            
            this.composer = null; // Would be initialized with proper imports
            this.bloomEnabled = false;
            
            this.logInfo('Post-processing prepared (requires additional imports)');
        } catch (error) {
            this.logError('Post-processing setup failed: ' + error.message);
        }
    }
    
    updatePhysics(deltaTime) {
        const startTime = performance.now();
        
        if (this.gpuComputeEnabled) {
            this.updatePhysicsGPU(deltaTime);
        } else {
            this.updatePhysicsCPU(deltaTime);
        }
        
        this.stats.physicsTime = performance.now() - startTime;
    }
    
    updatePhysicsCPU(deltaTime) {
        const positions = this.particles.attributes.position.array;
        const velocityAttr = this.particles.attributes.velocity.array;
        
        // Apply LOD if enabled
        const particleStep = this.lodEnabled ? Math.max(1, Math.floor(this.particleCount / this.getCurrentLODParticleCount())) : 1;
        
        for (let i = 0; i < this.particleCount; i += particleStep) {
            const i3 = i * 3;
            
            // Reset forces
            this.forces[i].set(0, 0, 0);
            
            // Current position and velocity
            const currentPos = this.positions[i];
            currentPos.set(positions[i3], positions[i3 + 1], positions[i3 + 2]);
            
            // Mouse/touch interaction
            this.applyMouseForce(i);
            
            // Force fields
            this.applyForceFields(i);
            
            // Inter-particle forces (expensive, use sparingly)
            if (this.interParticleForce > 0) {
                this.applyInterParticleForces(i);
            }
            
            // Spring force back to original position
            const springForce = this.originalPositions[i].clone().sub(currentPos);
            springForce.multiplyScalar(0.02);
            this.forces[i].add(springForce);
            
            // Gravity toward center
            if (this.gravityStrength > 0) {
                const gravityForce = currentPos.clone().normalize().multiplyScalar(-this.gravityStrength * 0.001);
                this.forces[i].add(gravityForce);
            }
            
            // Damping
            const damping = this.velocities[i].clone().multiplyScalar(-0.05);
            this.forces[i].add(damping);
            
            // Audio reactive forces
            if (this.audioReactive && this.audioData) {
                this.applyAudioForces(i);
            }
            
            // Update physics
            this.accelerations[i].copy(this.forces[i]);
            this.velocities[i].add(this.accelerations[i].clone().multiplyScalar(deltaTime));
            
            // Collision detection
            if (this.collisionEnabled) {
                this.handleCollisions(i);
            }
            
            // Update positions
            positions[i3] += this.velocities[i].x * deltaTime;
            positions[i3 + 1] += this.velocities[i].y * deltaTime;
            positions[i3 + 2] += this.velocities[i].z * deltaTime;
            
            // Update velocity attribute
            velocityAttr[i3] = this.velocities[i].x;
            velocityAttr[i3 + 1] = this.velocities[i].y;
            velocityAttr[i3 + 2] = this.velocities[i].z;
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.particles.attributes.velocity.needsUpdate = true;
    }
    
    applyMouseForce(particleIndex) {
        if (this.mouseInfluence === 0) return;
        
        const currentPos = this.positions[particleIndex];
        const mouseForce = this.mouseWorld.clone().sub(currentPos);
        const distance = mouseForce.length();
        
        if (distance < 200) {
            mouseForce.normalize();
            const strength = (200 - distance) / 200 * this.mouseInfluence * 0.001;
            this.forces[particleIndex].add(mouseForce.multiplyScalar(strength));
        }
    }
    
    applyForceFields(particleIndex) {
        const currentPos = this.positions[particleIndex];
        
        for (const field of this.forceFields) {
            if (!field.active) continue;
            
            const fieldForce = field.position.clone().sub(currentPos);
            const distance = fieldForce.length();
            
            if (distance < field.radius) {
                fieldForce.normalize();
                const strength = (field.radius - distance) / field.radius * field.strength * 0.001;
                
                if (field.type === 'attract') {
                    this.forces[particleIndex].add(fieldForce.multiplyScalar(strength));
                } else if (field.type === 'repel') {
                    this.forces[particleIndex].sub(fieldForce.multiplyScalar(strength));
                }
            }
        }
    }
    
    applyInterParticleForces(particleIndex) {
        // Simplified inter-particle forces (very expensive for large counts)
        const currentPos = this.positions[particleIndex];
        const checkRadius = 50;
        const maxChecks = 10; // Limit checks for performance
        
        let checks = 0;
        for (let j = 0; j < this.particleCount && checks < maxChecks; j++) {
            if (j === particleIndex) continue;
            
            const otherPos = this.positions[j];
            const force = currentPos.clone().sub(otherPos);
            const distance = force.length();
            
            if (distance < checkRadius && distance > 0) {
                force.normalize();
                const strength = (checkRadius - distance) / checkRadius * this.interParticleForce * 0.0001;
                this.forces[particleIndex].add(force.multiplyScalar(strength));
                checks++;
            }
        }
    }
    
    applyAudioForces(particleIndex) {
        if (!this.audioData) return;
        
        // Use audio frequency data to influence particles
        const freqIndex = Math.floor((particleIndex / this.particleCount) * this.audioData.length);
        const audioValue = this.audioData[freqIndex] / 255.0;
        
        if (audioValue > 0.1) {
            const audioForce = this.positions[particleIndex].clone().normalize();
            audioForce.multiplyScalar(audioValue * this.audioSensitivity * 0.001);
            this.forces[particleIndex].add(audioForce);
        }
    }
    
    handleCollisions(particleIndex) {
        const pos = this.positions[particleIndex];
        const vel = this.velocities[particleIndex];
        
        // Sphere boundary collision
        const distanceFromCenter = pos.length();
        if (distanceFromCenter > this.sphereRadius) {
            const normal = pos.clone().normalize();
            const reflection = vel.clone().reflect(normal);
            this.velocities[particleIndex].copy(reflection.multiplyScalar(this.collisionDamping));
            
            // Push back inside sphere
            pos.normalize().multiplyScalar(this.sphereRadius);
        }
    }
    
    getCurrentLODParticleCount() {
        const distance = this.camera.position.length();
        
        for (let i = this.lodLevels.length - 1; i >= 0; i--) {
            if (distance >= this.lodLevels[i].distance) {
                return Math.floor(this.particleCount * this.lodLevels[i].particles);
            }
        }
        
        return this.particleCount;
    }
    
    setupAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.audioAnalyser = this.audioContext.createAnalyser();
            this.audioAnalyser.fftSize = 256;
            this.audioData = new Uint8Array(this.audioAnalyser.frequencyBinCount);
            
            this.logInfo('Audio context initialized');
        } catch (error) {
            this.logError('Audio setup failed: ' + error.message);
        }
    }
    
    loadAudioFile(file) {
        if (!this.audioContext) {
            this.setupAudio();
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            this.audioContext.decodeAudioData(e.target.result)
                .then(buffer => {
                    const source = this.audioContext.createBufferSource();
                    source.buffer = buffer;
                    source.connect(this.audioAnalyser);
                    this.audioAnalyser.connect(this.audioContext.destination);
                    source.start();
                    source.loop = true;
                    
                    this.logInfo('Audio file loaded and playing');
                })
                .catch(error => {
                    this.logError('Audio decoding failed: ' + error.message);
                });
        };
        reader.readAsArrayBuffer(file);
    }
    
    addForceField(position, type = 'attract', strength = 50, radius = 100) {
        if (this.forceFields.length >= this.maxForceFields) {
            this.forceFields.shift(); // Remove oldest
        }
        
        const field = {
            id: Date.now(),
            position: position.clone(),
            type: type,
            strength: strength,
            radius: radius,
            active: true,
            createdAt: Date.now()
        };
        
        this.forceFields.push(field);
        this.updateForceFieldUI();
        
        return field;
    }
    
    removeForceField(id) {
        this.forceFields = this.forceFields.filter(field => field.id !== id);
        this.updateForceFieldUI();
    }
    
    updateForceFieldUI() {
        const container = document.getElementById('forceFieldList');
        container.innerHTML = '';
        
        this.forceFields.forEach(field => {
            const item = document.createElement('div');
            item.className = 'force-field-item';
            item.innerHTML = `
                <div>Field ${field.id % 1000} (${field.type})</div>
                <div>Strength: ${field.strength}, Radius: ${field.radius}</div>
                <button onclick="sphere.removeForceField(${field.id})">Remove</button>
            `;
            container.appendChild(item);
        });
    }
    
    setupControls() {
        // Performance controls
        this.setupSliderControl('particleCount', (value) => {
            this.particleCount = parseInt(value);
            this.recreateParticleSystem();
        });
        
        this.setupSliderControl('sphereRadius', (value) => {
            this.sphereRadius = parseInt(value);
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.sphereRadius.value = this.sphereRadius;
            }
        });
        
        this.setupSliderControl('interParticle', (value) => {
            this.interParticleForce = parseInt(value);
        });
        
        this.setupSliderControl('gravityStrength', (value) => {
            this.gravityStrength = parseInt(value);
        });
        
        this.setupSliderControl('mouseInfluence', (value) => {
            this.mouseInfluence = parseInt(value);
        });
        
        this.setupSliderControl('animSpeed', (value) => {
            this.animationSpeed = parseFloat(value);
        });
        
        this.setupSliderControl('audioSensitivity', (value) => {
            this.audioSensitivity = parseInt(value);
        });
        
        // Toggle controls
        this.setupToggleControl('gpuCompute', (enabled) => {
            this.gpuComputeEnabled = enabled;
            this.logInfo(`GPU Compute ${enabled ? 'enabled' : 'disabled'}`);
        });
        
        this.setupToggleControl('lodSystem', (enabled) => {
            this.lodEnabled = enabled;
            this.logInfo(`LOD System ${enabled ? 'enabled' : 'disabled'}`);
        });
        
        this.setupToggleControl('collisionToggle', (enabled) => {
            this.collisionEnabled = enabled;
        });
        
        this.setupToggleControl('bloomToggle', (enabled) => {
            this.bloomEnabled = enabled;
            // Would toggle bloom pass if post-processing is set up
        });
        
        this.setupToggleControl('motionBlur', (enabled) => {
            this.motionBlurEnabled = enabled;
        });
        
        this.setupToggleControl('particleTrails', (enabled) => {
            this.trailsEnabled = enabled;
        });
        
        this.setupToggleControl('audioReactive', (enabled) => {
            this.audioReactive = enabled;
            if (enabled && !this.audioContext) {
                this.setupAudio();
            }
        });
        
        this.setupToggleControl('touchSupport', (enabled) => {
            this.touchSupported = enabled;
        });
        
        this.setupToggleControl('spawnMode', (enabled) => {
            this.spawnMode = enabled;
        });
        
        this.setupToggleControl('autoRotate', (enabled) => {
            this.autoRotate = enabled;
        });
        
        // Button controls
        document.getElementById('renderMode').addEventListener('click', () => {
            this.currentRenderMode = (this.currentRenderMode + 1) % this.renderModes.length;
            const mode = this.renderModes[this.currentRenderMode];
            document.getElementById('renderMode').textContent = mode;
            this.switchRenderMode(mode);
        });
        
        document.getElementById('colorMode').addEventListener('click', () => {
            this.currentColorMode = (this.currentColorMode + 1) % this.colorModes.length;
            const mode = this.colorModes[this.currentColorMode];
            document.getElementById('colorMode').textContent = mode;
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.colorMode.value = this.currentColorMode;
            }
        });
        
        document.getElementById('resetSphere').addEventListener('click', () => {
            this.resetParticles();
        });
        
        document.getElementById('randomize').addEventListener('click', () => {
            this.randomizeParticles();
        });
        
        document.getElementById('addForceField').addEventListener('click', () => {
            const pos = new THREE.Vector3(
                (Math.random() - 0.5) * 200,
                (Math.random() - 0.5) * 200,
                (Math.random() - 0.5) * 200
            );
            this.addForceField(pos);
        });
        
        document.getElementById('clearForceFields').addEventListener('click', () => {
            this.forceFields = [];
            this.updateForceFieldUI();
        });
        
        // Audio file input
        document.getElementById('audioFile').addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (file) {
                this.loadAudioFile(file);
            }
        });
    }
    
    setupSliderControl(id, callback) {
        const slider = document.getElementById(id);
        const valueDisplay = document.getElementById(id + 'Value');
        
        if (slider && valueDisplay) {
            slider.addEventListener('input', (event) => {
                const value = event.target.value;
                valueDisplay.textContent = value;
                callback(value);
            });
        }
    }
    
    setupToggleControl(id, callback) {
        const button = document.getElementById(id);
        if (button) {
            button.addEventListener('click', () => {
                const isActive = button.classList.toggle('active');
                button.textContent = isActive ? 'Enabled' : 'Disabled';
                callback(isActive);
            });
        }
    }
    
    switchRenderMode(mode) {
        switch (mode) {
            case 'particles':
                this.particleSystem.visible = true;
                this.instancedMesh.visible = false;
                break;
            case 'instances':
                this.particleSystem.visible = false;
                this.instancedMesh.visible = true;
                break;
            case 'sprites':
                // Would switch to sprite-based rendering
                break;
            case 'trails':
                // Would enable trail rendering
                break;
        }
    }
    
    setupEventListeners() {
        // Mouse and touch events
        const canvas = this.renderer.domElement;
        
        // Mouse movement
        canvas.addEventListener('mousemove', (event) => {
            this.updateMousePosition(event.clientX, event.clientY);
        });
        
        // Touch events
        if (this.touchSupported) {
            canvas.addEventListener('touchmove', (event) => {
                event.preventDefault();
                const touch = event.touches[0];
                this.updateMousePosition(touch.clientX, touch.clientY);
            });
            
            canvas.addEventListener('touchstart', (event) => {
                event.preventDefault();
                const touch = event.touches[0];
                this.handleClick(touch.clientX, touch.clientY);
            });
        }
        
        // Click events
        canvas.addEventListener('click', (event) => {
            this.handleClick(event.clientX, event.clientY);
        });
        
        // Wheel/pinch zoom
        canvas.addEventListener('wheel', (event) => {
            event.preventDefault();
            this.camera.position.z += event.deltaY * 0.5;
            this.camera.position.z = Math.max(200, Math.min(1000, this.camera.position.z));
        });
        
        // Keyboard events
        document.addEventListener('keydown', (event) => {
            switch (event.code) {
                case 'Space':
                    event.preventDefault();
                    this.paused = !this.paused;
                    this.logInfo(`Animation ${this.paused ? 'paused' : 'resumed'}`);
                    break;
                case 'KeyR':
                    this.resetParticles();
                    break;
                case 'KeyF':
                    this.addForceField(this.mouseWorld.clone());
                    break;
            }
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.resolution.value.set(
                    window.innerWidth,
                    window.innerHeight
                );
            }
        });
        
        // Visibility change (pause when tab is hidden)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.clock.stop();
            } else {
                this.clock.start();
            }
        });
    }
    
    updateMousePosition(clientX, clientY) {
        this.mouse.x = (clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(clientY / window.innerHeight) * 2 + 1;
        
        // Convert to 3D world coordinates
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const distance = this.camera.position.z - 200;
        this.mouseWorld.copy(this.raycaster.ray.at(distance, new THREE.Vector3()));
        
        // Update shader uniform
        if (this.particleSystem) {
            this.particleSystem.material.uniforms.mousePos.value.copy(this.mouseWorld);
        }
    }
    
    handleClick(clientX, clientY) {
        this.updateMousePosition(clientX, clientY);
        
        if (this.spawnMode) {
            // Spawn new particles at click location
            this.spawnParticlesAt(this.mouseWorld.clone());
        } else {
            // Add force field at click location
            this.addForceField(this.mouseWorld.clone());
        }
    }
    
    spawnParticlesAt(position) {
        // Add logic to spawn particles at a specific position
        // This would require dynamic particle system modification
        this.logInfo(`Spawning particles at ${position.x.toFixed(1)}, ${position.y.toFixed(1)}, ${position.z.toFixed(1)}`);
    }
    
    resetParticles() {
        const positions = this.particles.attributes.position.array;
        
        for (let i = 0; i < this.particleCount; i++) {
            const original = this.originalPositions[i];
            positions[i * 3] = original.x;
            positions[i * 3 + 1] = original.y;
            positions[i * 3 + 2] = original.z;
            
            this.velocities[i].set(0, 0, 0);
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.logInfo('Particles reset to original positions');
    }
    
    randomizeParticles() {
        const positions = this.particles.attributes.position.array;
        
        for (let i = 0; i < this.particleCount; i++) {
            positions[i * 3] += (Math.random() - 0.5) * 100;
            positions[i * 3 + 1] += (Math.random() - 0.5) * 100;
            positions[i * 3 + 2] += (Math.random() - 0.5) * 100;
            
            this.velocities[i].set(
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10
            );
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.logInfo('Particles randomized');
    }
    
    recreateParticleSystem() {
        this.scene.remove(this.particleSystem);
        this.scene.remove(this.instancedMesh);
        this.createParticleSystem();
        this.logInfo(`Recreated particle system with ${this.particleCount} particles`);
    }
    
    updatePerformanceStats() {
        this.stats.frameCount++;
        const currentTime = performance.now();
        
        if (currentTime - this.stats.lastTime >= 1000) {
            this.stats.fps = Math.round(this.stats.frameCount * 1000 / (currentTime - this.stats.lastTime));
            this.stats.frameCount = 0;
            this.stats.lastTime = currentTime;
            
            // Update UI
            document.getElementById('fps').textContent = this.stats.fps;
            document.getElementById('particleStats').textContent = this.lodEnabled ? 
                `${this.getCurrentLODParticleCount()}/${this.particleCount}` : this.particleCount;
            document.getElementById('renderTime').textContent = this.stats.renderTime.toFixed(1);
            document.getElementById('physicsTime').textContent = this.stats.physicsTime.toFixed(1);
            
            // GPU memory estimation
            const gpuMemory = (this.particleCount * 4 * 12 / 1024 / 1024).toFixed(1); // Rough estimation
            document.getElementById('gpuMemory').textContent = gpuMemory + 'MB';
        }
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        if (this.paused) return;
        
        const deltaTime = this.clock.getDelta();
        this.time += deltaTime;
        
        // Update audio data
        if (this.audioReactive && this.audioAnalyser) {
            this.audioAnalyser.getByteFrequencyData(this.audioData);
            const avgFrequency = this.audioData.reduce((a, b) => a + b) / this.audioData.length / 255;
            
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.audioFrequency.value = avgFrequency;
            }
        }
        
        // Update physics
        this.updatePhysics(deltaTime * this.animationSpeed);
        
        // Animate lights
        if (this.lights) {
            this.lights.forEach((light, index) => {
                const angle = this.time * 0.5 + index * Math.PI * 2 / this.lights.length;
                light.position.x = Math.cos(angle) * 300;
                light.position.y = Math.sin(angle * 1.3) * 200;
                light.position.z = Math.sin(angle * 0.7) * 150;
            });
        }
        
        // Update shader uniforms
        if (this.particleSystem && this.particleSystem.material.uniforms) {
            this.particleSystem.material.uniforms.time.value = this.time;
            this.particleSystem.material.uniforms.cameraPos.value.copy(this.camera.position);
        }
        
        // Auto rotation
        if (this.autoRotate && this.particleSystem) {
            this.particleSystem.rotation.y += 0.001 * this.animationSpeed;
        }
        
        // Render
        const renderStart = performance.now();
        
        if (this.composer && this.bloomEnabled) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
        
        this.stats.renderTime = performance.now() - renderStart;
        
        // Update performance stats
        this.updatePerformanceStats();
    }
    
    logInfo(message) {
        console.log(`[ParticleSphere] ${message}`);
    }
    
    logError(message) {
        console.error(`[ParticleSphere ERROR] ${message}`);
        const errorDisplay = document.getElementById('errorDisplay');
        if (errorDisplay) {
            errorDisplay.textContent = message;
            setTimeout(() => {
                errorDisplay.textContent = '';
            }, 5000);
        }
    }
}

// Global reference for UI callbacks
let sphere;

// Initialize when page loads
window.addEventListener('load', () => {
    try {
        sphere = new OptimizedParticleSphere();
        window.sphere = sphere; // Make globally accessible for UI callbacks
    } catch (error) {
        console.error('Failed to initialize OptimizedParticleSphere:', error);
    }
});
