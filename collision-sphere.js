// Collision-Based Particle Sphere with Surface-Only Interaction
class CollisionParticleSphere {
    constructor() {
        // Core Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        
        // Particle system
        this.particles = null;
        this.particleSystem = null;
        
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
        this.originalPositions = [];
        
        // Physics settings - now controllable
        this.interParticleForce = 20;
        this.gravityStrength = 50;
        this.collisionEnabled = true;
        this.collisionDamping = 0.7;
        this.surfaceOnly = true; // New: surface interaction only
        
        // Visual settings - now controllable
        this.renderModes = ['particles', 'instances', 'sprites'];
        this.currentRenderMode = 0;
        this.colorModes = ['rainbow', 'velocity', 'energy', 'depth', 'collision'];
        this.currentColorMode = 0;
        this.bloomEnabled = false;
        this.motionBlurEnabled = false;
        this.trailsEnabled = false;
        
        // Interaction
        this.mouse = new THREE.Vector2();
        this.mouseWorld = new THREE.Vector3();
        this.mouseInfluence = 80;
        this.raycaster = new THREE.Raycaster();
        this.touchSupported = true;
        this.spawnMode = false;
        
        // Animation
        this.time = 0;
        this.animationSpeed = 1.0;
        this.autoRotate = true;
        this.paused = false;
        
        // GPU and LOD settings
        this.gpuComputeEnabled = false;
        this.lodEnabled = false;
        
        // Audio settings
        this.audioReactive = false;
        this.audioSensitivity = 50;
        
        // Initialize
        this.init();
        this.setupControls();
        this.setupEventListeners();
        this.animate();
    }
    
    init() {
        try {
            console.log('Initializing CollisionParticleSphere...');
            
            // Create scene
            this.scene = new THREE.Scene();
            this.scene.fog = new THREE.Fog(0x000011, 400, 2000);
            
            // Setup camera
            this.camera = new THREE.PerspectiveCamera(
                60,
                window.innerWidth / window.innerHeight,
                1,
                3000
            );
            this.camera.position.set(0, 0, 500);
            
            // Enhanced renderer
            this.renderer = new THREE.WebGLRenderer({
                antialias: true,
                alpha: true
            });
            
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            this.renderer.setClearColor(0x000011, 1);
            
            const container = document.getElementById('container');
            if (container) {
                container.appendChild(this.renderer.domElement);
                console.log('Renderer added to container');
            } else {
                console.error('Container element not found!');
                return;
            }
            
            // Create particle system
            this.createParticleSystem();
            
            // Setup lighting
            this.setupLighting();
            
            console.log('Sphere initialized successfully');
            this.updateUI('Collision sphere initialized');
            
        } catch (error) {
            console.error('Failed to initialize sphere:', error);
            this.updateUI('Error: ' + error.message);
        }
    }
    
    createParticleSystem() {
        console.log('Creating collision particle system...');
        
        // Initialize arrays
        this.positions = [];
        this.velocities = [];
        this.originalPositions = [];
        this.collisionStates = []; // Track collision state for each particle
        
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        const velocities = new Float32Array(this.particleCount * 3);
        const collisionData = new Float32Array(this.particleCount); // 0 = normal, 1 = colliding
        
        // Fibonacci sphere distribution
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
            this.originalPositions.push(new THREE.Vector3(x, finalY, z));
            this.collisionStates.push(0); // No collision initially
            
            // Colors based on position
            const hue = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
            const color = new THREE.Color().setHSL(hue, 0.8, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            // Sizes
            sizes[i] = 1 + Math.random() * 2;
            
            // Velocities
            velocities[i * 3] = 0;
            velocities[i * 3 + 1] = 0;
            velocities[i * 3 + 2] = 0;
            
            // Collision data
            collisionData[i] = 0;
        }
        
        // Set attributes
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
        geometry.setAttribute('collision', new THREE.BufferAttribute(collisionData, 1));
        
        // Create enhanced material
        const material = this.createCollisionMaterial();
        
        // Create particle system
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        
        this.particles = geometry;
        
        console.log(`Created collision system with ${this.particleCount} particles`);
    }
    
    createCollisionMaterial() {
        return new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                colorMode: { value: this.currentColorMode },
                mousePos: { value: new THREE.Vector3() },
                sphereRadius: { value: this.sphereRadius },
                cameraPos: { value: this.camera.position }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 velocity;
                attribute float collision;
                
                varying vec3 vColor;
                varying vec3 vPosition;
                varying float vCollision;
                varying float vSpeed;
                
                uniform float time;
                uniform float colorMode;
                uniform vec3 mousePos;
                uniform float sphereRadius;
                uniform vec3 cameraPos;
                
                void main() {
                    vColor = color;
                    vPosition = position;
                    vCollision = collision;
                    vSpeed = length(velocity);
                    
                    // Enhanced color modes with collision effects
                    if (colorMode == 0.0) {
                        // Rainbow with collision highlights
                        vColor = vec3(
                            0.5 + 0.5 * sin(time + position.x * 0.01),
                            0.5 + 0.5 * sin(time + position.y * 0.01 + 2.094),
                            0.5 + 0.5 * sin(time + position.z * 0.01 + 4.188)
                        );
                        // Highlight colliding particles
                        if (collision > 0.5) {
                            vColor = mix(vColor, vec3(1.0, 1.0, 1.0), 0.8);
                        }
                    } else if (colorMode == 1.0) {
                        // Velocity-based coloring
                        float speed = vSpeed * 10.0;
                        vColor = vec3(
                            clamp(speed, 0.0, 1.0),
                            clamp(1.0 - speed * 0.5, 0.0, 1.0),
                            clamp(1.0 - speed, 0.0, 1.0)
                        );
                    } else if (colorMode == 2.0) {
                        // Energy based on distance from center
                        float distFromCenter = length(position) / sphereRadius;
                        vColor = mix(
                            vec3(0.0, 0.2, 1.0),
                            vec3(1.0, 0.2, 0.0),
                            distFromCenter
                        );
                    } else if (colorMode == 3.0) {
                        // Depth-based
                        float depth = (position.z + sphereRadius) / (sphereRadius * 2.0);
                        vColor = mix(vec3(0.1, 0.1, 0.8), vec3(0.8, 0.1, 0.1), depth);
                    } else if (colorMode == 4.0) {
                        // Collision state coloring
                        if (collision > 0.5) {
                            vColor = vec3(1.0, 0.3, 0.0); // Orange for collision
                        } else if (vSpeed > 0.1) {
                            vColor = vec3(0.0, 1.0, 0.5); // Green for moving
                        } else {
                            vColor = color; // Original color for static
                        }
                    }
                    
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    
                    // Size based on collision state and speed
                    float distanceScale = 400.0 / -mvPosition.z;
                    float baseSize = size;
                    
                    // Colliding particles are larger
                    if (collision > 0.5) {
                        baseSize *= 2.0;
                    }
                    
                    // Fast moving particles are larger
                    baseSize *= (1.0 + vSpeed * 3.0);
                    
                    gl_PointSize = baseSize * distanceScale;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying vec3 vPosition;
                varying float vCollision;
                varying float vSpeed;
                
                uniform float time;
                
                void main() {
                    vec2 center = gl_PointCoord - vec2(0.5);
                    float dist = length(center);
                    
                    if (dist > 0.5) discard;
                    
                    // Different rendering for different states
                    float alpha;
                    vec3 finalColor = vColor;
                    
                    if (vCollision > 0.5) {
                        // Colliding particles - bright with energy rings
                        float core = 1.0 - smoothstep(0.0, 0.2, dist);
                        float ring = smoothstep(0.2, 0.25, dist) * smoothstep(0.4, 0.35, dist);
                        alpha = core * 1.0 + ring * 0.8;
                        
                        // Add pulsing effect
                        float pulse = sin(time * 10.0) * 0.3 + 0.7;
                        finalColor *= pulse;
                        
                    } else if (vSpeed > 0.1) {
                        // Moving particles - trails
                        float core = 1.0 - smoothstep(0.0, 0.3, dist);
                        float outer = 1.0 - smoothstep(0.3, 0.5, dist);
                        alpha = core * 0.8 + outer * 0.4;
                        
                    } else {
                        // Static particles - normal rendering
                        alpha = 1.0 - smoothstep(0.0, 0.5, dist);
                        alpha *= 0.6;
                    }
                    
                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            vertexColors: true,
            depthWrite: false
        });
    }
    
    setupLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);
        
        // Point lights
        this.lights = [];
        const lightColors = [0xff4444, 0x44ff44, 0x4444ff, 0xffff44];
        
        for (let i = 0; i < lightColors.length; i++) {
            const light = new THREE.PointLight(lightColors[i], 1, 800);
            light.position.set(
                Math.cos(i * Math.PI / 2) * 300,
                Math.sin(i * Math.PI / 2) * 300,
                Math.sin(i) * 150
            );
            this.lights.push(light);
            this.scene.add(light);
        }
    }
    
    updatePhysics(deltaTime) {
        const startTime = performance.now();
        
        const positions = this.particles.attributes.position.array;
        const velocityAttr = this.particles.attributes.velocity.array;
        const collisionAttr = this.particles.attributes.collision.array;
        
        // Calculate mouse ray for surface-only interaction
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const rayOrigin = this.raycaster.ray.origin.clone();
        const rayDirection = this.raycaster.ray.direction.clone();
        
        for (let i = 0; i < this.particleCount; i += 3) { // Check every 3rd particle for performance
            const i3 = i * 3;
            
            // Current position
            const currentPos = this.positions[i];
            if (currentPos) {
                currentPos.set(positions[i3], positions[i3 + 1], positions[i3 + 2]);
                
                // Reset collision state
                this.collisionStates[i] = 0;
                
                // Mouse collision detection
                if (this.mouseInfluence > 0) {
                    if (this.surfaceOnly) {
                        // Surface-only interaction: only affect front-facing particles
                        const toCameraDirection = this.camera.position.clone().sub(currentPos).normalize();
                        const particleNormal = currentPos.clone().normalize(); // Normal from center to particle
                        
                        // Check if particle is facing the camera (front side)
                        const facingCamera = toCameraDirection.dot(particleNormal) > 0;
                        
                        if (facingCamera) {
                            // Calculate distance to mouse ray
                            const toParticle = currentPos.clone().sub(rayOrigin);
                            const projectionLength = toParticle.dot(rayDirection);
                            
                            if (projectionLength > 0 && projectionLength < 800) {
                                const projectionPoint = rayOrigin.clone().add(rayDirection.clone().multiplyScalar(projectionLength));
                                const distanceToRay = currentPos.distanceTo(projectionPoint);
                                
                                const collisionRadius = 60; // Smaller radius for surface interaction
                                
                                if (distanceToRay < collisionRadius) {
                                    // COLLISION DETECTED!
                                    this.collisionStates[i] = 1;
                                    
                                    // Calculate collision force - radially outward from collision point
                                    const collisionDirection = currentPos.clone().sub(projectionPoint).normalize();
                                    const collisionStrength = (collisionRadius - distanceToRay) / collisionRadius;
                                    
                                    // Strong impulse force
                                    const impulseForce = collisionDirection.multiplyScalar(
                                        collisionStrength * this.mouseInfluence * 0.005
                                    );
                                    
                                    this.velocities[i].add(impulseForce);
                                    
                                    // Add some randomness for realistic collision
                                    const randomForce = new THREE.Vector3(
                                        (Math.random() - 0.5) * 0.1,
                                        (Math.random() - 0.5) * 0.1,
                                        (Math.random() - 0.5) * 0.1
                                    );
                                    this.velocities[i].add(randomForce);
                                }
                            }
                        }
                    } else {
                        // Original tunnel behavior for comparison
                        const toParticle = currentPos.clone().sub(rayOrigin);
                        const projectionLength = toParticle.dot(rayDirection);
                        const projectionPoint = rayOrigin.clone().add(rayDirection.clone().multiplyScalar(projectionLength));
                        const distanceToRay = currentPos.distanceTo(projectionPoint);
                        
                        if (distanceToRay < 80 && projectionLength > 0 && projectionLength < 1000) {
                            const tunnelDirection = currentPos.clone().sub(projectionPoint).normalize();
                            const influence = (80 - distanceToRay) / 80;
                            const tunnelForce = tunnelDirection.multiplyScalar(influence * this.mouseInfluence * 0.002);
                            this.velocities[i].add(tunnelForce);
                        }
                    }
                }
                
                // Sphere boundary collision - particles bounce off the sphere boundary
                const distanceFromCenter = currentPos.length();
                if (distanceFromCenter > this.sphereRadius * 1.2) {
                    // Particle is outside the allowed boundary
                    const normal = currentPos.clone().normalize();
                    const reflection = this.velocities[i].clone().reflect(normal);
                    this.velocities[i].copy(reflection.multiplyScalar(this.collisionDamping));
                    
                    // Push back toward sphere
                    currentPos.normalize().multiplyScalar(this.sphereRadius * 1.2);
                    this.collisionStates[i] = 1;
                }
                
                // Gravity - stronger force pulling particles back to sphere
                if (this.gravityStrength > 0) {
                    const gravityForce = this.originalPositions[i].clone().sub(currentPos);
                    gravityForce.multiplyScalar(this.gravityStrength * 0.00005);
                    this.velocities[i].add(gravityForce);
                }
                
                // Air resistance/damping
                this.velocities[i].multiplyScalar(0.95);
                
                // Limit velocity
                const maxVelocity = 30;
                if (this.velocities[i].length() > maxVelocity) {
                    this.velocities[i].normalize().multiplyScalar(maxVelocity);
                }
                
                // Update positions
                positions[i3] += this.velocities[i].x * deltaTime;
                positions[i3 + 1] += this.velocities[i].y * deltaTime;
                positions[i3 + 2] += this.velocities[i].z * deltaTime;
                
                // Update attributes
                velocityAttr[i3] = this.velocities[i].x;
                velocityAttr[i3 + 1] = this.velocities[i].y;
                velocityAttr[i3 + 2] = this.velocities[i].z;
                collisionAttr[i] = this.collisionStates[i];
            }
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.particles.attributes.velocity.needsUpdate = true;
        this.particles.attributes.collision.needsUpdate = true;
        
        this.stats.physicsTime = performance.now() - startTime;
    }
    
    setupControls() {
        console.log('Setting up ALL controls...');
        
        // Performance controls
        this.setupSlider('particleCount', (value) => {
            this.particleCount = parseInt(value);
            this.recreateParticleSystem();
            this.updateUI(`Particles: ${this.particleCount}`);
        });
        
        this.setupToggle('gpuCompute', (enabled) => {
            this.gpuComputeEnabled = enabled;
            this.updateUI(`GPU Compute: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        this.setupToggle('lodSystem', (enabled) => {
            this.lodEnabled = enabled;
            this.updateUI(`LOD System: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        // Physics controls
        this.setupSlider('sphereRadius', (value) => {
            this.sphereRadius = parseInt(value);
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.sphereRadius.value = this.sphereRadius;
            }
            this.updateUI(`Sphere Radius: ${this.sphereRadius}`);
        });
        
        this.setupSlider('interParticle', (value) => {
            this.interParticleForce = parseInt(value);
            this.updateUI(`Inter-particle Force: ${this.interParticleForce}`);
        });
        
        this.setupSlider('gravityStrength', (value) => {
            this.gravityStrength = parseInt(value);
            this.updateUI(`Gravity: ${this.gravityStrength}`);
        });
        
        this.setupToggle('collisionToggle', (enabled) => {
            this.collisionEnabled = enabled;
            this.updateUI(`Collision Detection: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        // Visual controls
        this.setupButton('renderMode', () => {
            this.currentRenderMode = (this.currentRenderMode + 1) % this.renderModes.length;
            const mode = this.renderModes[this.currentRenderMode];
            this.updateUI(`Render Mode: ${mode}`);
            return mode;
        });
        
        this.setupButton('colorMode', () => {
            this.currentColorMode = (this.currentColorMode + 1) % this.colorModes.length;
            const mode = this.colorModes[this.currentColorMode];
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.colorMode.value = this.currentColorMode;
            }
            this.updateUI(`Color Mode: ${mode}`);
            return mode;
        });
        
        this.setupToggle('bloomToggle', (enabled) => {
            this.bloomEnabled = enabled;
            this.updateUI(`Bloom Effect: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        this.setupToggle('motionBlur', (enabled) => {
            this.motionBlurEnabled = enabled;
            this.updateUI(`Motion Blur: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        this.setupToggle('particleTrails', (enabled) => {
            this.trailsEnabled = enabled;
            this.updateUI(`Particle Trails: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        // Interaction controls
        this.setupSlider('mouseInfluence', (value) => {
            this.mouseInfluence = parseInt(value);
            this.updateUI(`Mouse Force: ${this.mouseInfluence}`);
        });
        
        this.setupToggle('touchSupport', (enabled) => {
            this.touchSupported = enabled;
            this.updateUI(`Touch Support: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        this.setupToggle('spawnMode', (enabled) => {
            this.spawnMode = enabled;
            this.updateUI(`Spawn Mode: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        // Animation controls
        this.setupSlider('animSpeed', (value) => {
            this.animationSpeed = parseFloat(value);
            this.updateUI(`Animation Speed: ${this.animationSpeed}`);
        });
        
        this.setupToggle('autoRotate', (enabled) => {
            this.autoRotate = enabled;
            this.updateUI(`Auto Rotate: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        // Audio controls
        this.setupSlider('audioSensitivity', (value) => {
            this.audioSensitivity = parseInt(value);
            this.updateUI(`Audio Sensitivity: ${this.audioSensitivity}`);
        });
        
        this.setupToggle('audioReactive', (enabled) => {
            this.audioReactive = enabled;
            this.updateUI(`Audio Reactive: ${enabled ? 'ON' : 'OFF'}`);
        });
        
        // Special buttons
        this.setupButton('resetSphere', () => {
            this.resetParticles();
            this.updateUI('Particles Reset');
            return 'Reset';
        });
        
        this.setupButton('randomize', () => {
            this.randomizeParticles();
            this.updateUI('Particles Randomized');
            return 'Randomize';
        });
        
        // Add surface/tunnel toggle
        this.setupButton('surfaceToggle', () => {
            this.surfaceOnly = !this.surfaceOnly;
            this.updateUI(`Interaction: ${this.surfaceOnly ? 'Surface Only' : 'Tunnel Through'}`);
            return this.surfaceOnly ? 'Surface Only' : 'Tunnel Through';
        });
        
        console.log('ALL controls setup complete!');
    }
    
    setupSlider(id, callback) {
        const slider = document.getElementById(id);
        const valueDisplay = document.getElementById(id + 'Value');
        
        if (slider) {
            slider.addEventListener('input', (event) => {
                const value = event.target.value;
                if (valueDisplay) valueDisplay.textContent = value;
                callback(value);
            });
            console.log(`✓ Slider ${id} connected`);
        } else {
            console.log(`✗ Slider ${id} not found`);
        }
    }
    
    setupToggle(id, callback) {
        const button = document.getElementById(id);
        if (button) {
            button.addEventListener('click', () => {
                const isActive = button.classList.toggle('active');
                callback(isActive);
            });
            console.log(`✓ Toggle ${id} connected`);
        } else {
            console.log(`✗ Toggle ${id} not found`);
        }
    }
    
    setupButton(id, callback) {
        const button = document.getElementById(id);
        if (button) {
            button.addEventListener('click', () => {
                const result = callback();
                if (result && typeof result === 'string') {
                    button.textContent = result;
                }
            });
            console.log(`✓ Button ${id} connected`);
        } else {
            console.log(`✗ Button ${id} not found`);
        }
    }
    
    setupEventListeners() {
        const canvas = this.renderer.domElement;
        
        // Mouse movement
        canvas.addEventListener('mousemove', (event) => {
            this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
            
            // Convert to 3D
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const distance = 400;
            this.mouseWorld.copy(this.raycaster.ray.at(distance, new THREE.Vector3()));
            
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.mousePos.value.copy(this.mouseWorld);
            }
        });
        
        // Zoom
        canvas.addEventListener('wheel', (event) => {
            event.preventDefault();
            this.camera.position.z += event.deltaY * 0.5;
            this.camera.position.z = Math.max(200, Math.min(1000, this.camera.position.z));
        });
        
        // Drag rotation
        let isDragging = false;
        let previousMouse = { x: 0, y: 0 };
        
        canvas.addEventListener('mousedown', (event) => {
            isDragging = true;
            previousMouse = { x: event.clientX, y: event.clientY };
        });
        
        canvas.addEventListener('mousemove', (event) => {
            if (isDragging && this.particleSystem) {
                const deltaX = event.clientX - previousMouse.x;
                const deltaY = event.clientY - previousMouse.y;
                
                this.particleSystem.rotation.y += deltaX * 0.01;
                this.particleSystem.rotation.x += deltaY * 0.01;
                
                previousMouse = { x: event.clientX, y: event.clientY };
            }
        });
        
        canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
        // Keyboard
        document.addEventListener('keydown', (event) => {
            switch (event.code) {
                case 'Space':
                    event.preventDefault();
                    this.paused = !this.paused;
                    this.updateUI(`Animation ${this.paused ? 'paused' : 'resumed'}`);
                    break;
                case 'KeyS':
                    this.surfaceOnly = !this.surfaceOnly;
                    this.updateUI(`Switched to ${this.surfaceOnly ? 'Surface' : 'Tunnel'} mode`);
                    break;
            }
        });
    }
    
    resetParticles() {
        const positions = this.particles.attributes.position.array;
        
        for (let i = 0; i < this.particleCount; i++) {
            const original = this.originalPositions[i];
            if (original) {
                positions[i * 3] = original.x;
                positions[i * 3 + 1] = original.y;
                positions[i * 3 + 2] = original.z;
                
                this.velocities[i].set(0, 0, 0);
                this.collisionStates[i] = 0;
            }
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.particles.attributes.velocity.needsUpdate = true;
        this.particles.attributes.collision.needsUpdate = true;
    }
    
    randomizeParticles() {
        const positions = this.particles.attributes.position.array;
        
        for (let i = 0; i < this.particleCount; i++) {
            // Add random displacement
            positions[i * 3] += (Math.random() - 0.5) * 100;
            positions[i * 3 + 1] += (Math.random() - 0.5) * 100;
            positions[i * 3 + 2] += (Math.random() - 0.5) * 100;
            
            // Random velocities
            this.velocities[i].set(
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20
            );
        }
        
        this.particles.attributes.position.needsUpdate = true;
    }
    
    recreateParticleSystem() {
        if (this.particleSystem) {
            this.scene.remove(this.particleSystem);
        }
        this.createParticleSystem();
    }
    
    updatePerformanceStats() {
        this.stats.frameCount++;
        const currentTime = performance.now();
        
        if (currentTime - this.stats.lastTime >= 1000) {
            this.stats.fps = Math.round(this.stats.frameCount * 1000 / (currentTime - this.stats.lastTime));
            this.stats.frameCount = 0;
            this.stats.lastTime = currentTime;
            
            // Update UI
            const fpsElement = document.getElementById('fps');
            const particleStatsElement = document.getElementById('particleStats');
            const renderTimeElement = document.getElementById('renderTime');
            const physicsTimeElement = document.getElementById('physicsTime');
            
            if (fpsElement) fpsElement.textContent = this.stats.fps;
            if (particleStatsElement) particleStatsElement.textContent = this.particleCount;
            if (renderTimeElement) renderTimeElement.textContent = this.stats.renderTime.toFixed(1);
            if (physicsTimeElement) physicsTimeElement.textContent = this.stats.physicsTime.toFixed(1);
        }
    }
    
    updateUI(message) {
        console.log(message);
        const errorDisplay = document.getElementById('errorDisplay');
        if (errorDisplay) {
            errorDisplay.textContent = message;
            errorDisplay.style.color = message.includes('Error') ? '#ff6b6b' : '#4CAF50';
            setTimeout(() => {
                errorDisplay.textContent = '';
            }, 3000);
        }
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        if (this.paused) return;
        
        const deltaTime = this.clock.getDelta();
        this.time += deltaTime;
        
        // Update physics
        this.updatePhysics(deltaTime * this.animationSpeed);
        
        // Animate lights
        if (this.lights) {
            this.lights.forEach((light, index) => {
                const angle = this.time * 0.5 + index * Math.PI / 2;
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
        this.renderer.render(this.scene, this.camera);
        this.stats.renderTime = performance.now() - renderStart;
        
        // Update performance stats
        this.updatePerformanceStats();
    }
}

// Global reference for UI callbacks
let sphere;

// Initialize when page loads
window.addEventListener('load', () => {
    console.log('Page loaded, initializing collision sphere...');
    try {
        sphere = new CollisionParticleSphere();
        window.sphere = sphere; // Make globally accessible
        console.log('Collision sphere created successfully!');
    } catch (error) {
        console.error('Failed to initialize CollisionParticleSphere:', error);
        const errorDisplay = document.getElementById('errorDisplay');
        if (errorDisplay) {
            errorDisplay.textContent = 'Failed to initialize: ' + error.message;
            errorDisplay.style.color = '#ff6b6b';
        }
    }
});
