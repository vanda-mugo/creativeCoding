// Optimized 3D Interactive Particle Sphere - Fixed Version
class OptimizedParticleSphere {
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
        
        // Physics settings
        this.interParticleForce = 20;
        this.gravityStrength = 50;
        this.collisionEnabled = false;
        
        // Visual settings
        this.renderModes = ['particles', 'instances', 'sprites', 'trails'];
        this.currentRenderMode = 0;
        this.colorModes = ['rainbow', 'energy', 'depth', 'velocity', 'noise', 'audio', 'temperature'];
        this.currentColorMode = 0;
        
        // Interaction
        this.mouse = new THREE.Vector2();
        this.mouseWorld = new THREE.Vector3();
        this.mouseInfluence = 80;
        this.raycaster = new THREE.Raycaster();
        
        // Force fields
        this.forceFields = [];
        
        // Animation
        this.time = 0;
        this.animationSpeed = 1.0;
        this.autoRotate = true;
        this.paused = false;
        
        // Initialize
        this.init();
        this.setupControls();
        this.setupEventListeners();
        this.animate();
    }
    
    init() {
        try {
            console.log('Initializing OptimizedParticleSphere...');
            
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
            this.updateUI('Sphere initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize sphere:', error);
            this.updateUI('Error: ' + error.message);
        }
    }
    
    createParticleSystem() {
        console.log('Creating particle system...');
        
        // Initialize arrays
        this.positions = [];
        this.velocities = [];
        this.originalPositions = [];
        
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        const velocities = new Float32Array(this.particleCount * 3);
        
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
            
            // Colors
            const hue = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
            const color = new THREE.Color().setHSL(hue, 0.8, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            // Sizes
            sizes[i] = 1 + Math.random() * 3;
            
            // Velocities
            velocities[i * 3] = (Math.random() - 0.5) * 0.5;
            velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
            velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
        }
        
        // Set attributes
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        // Create material
        const material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                colorMode: { value: this.currentColorMode },
                mousePos: { value: new THREE.Vector3() },
                sphereRadius: { value: this.sphereRadius }
            },
            vertexShader: `
                attribute float size;
                varying vec3 vColor;
                varying vec3 vPosition;
                
                uniform float time;
                uniform float colorMode;
                uniform vec3 mousePos;
                uniform float sphereRadius;
                
                void main() {
                    vColor = color;
                    vPosition = position;
                    
                    // Enhanced color modes
                    if (colorMode == 0.0) {
                        // Rainbow wave
                        vColor = vec3(
                            0.5 + 0.5 * sin(time + position.x * 0.01),
                            0.5 + 0.5 * sin(time + position.y * 0.01 + 2.094),
                            0.5 + 0.5 * sin(time + position.z * 0.01 + 4.188)
                        );
                    } else if (colorMode == 1.0) {
                        // Energy based on distance from mouse
                        float distToMouse = distance(position, mousePos);
                        float energy = 1.0 - clamp(distToMouse / 200.0, 0.0, 1.0);
                        vColor = mix(color, vec3(1.0, 0.5, 0.0), energy);
                    } else if (colorMode == 2.0) {
                        // Depth-based
                        float depth = (position.z + sphereRadius) / (sphereRadius * 2.0);
                        vColor = mix(vec3(0.1, 0.1, 0.8), vec3(0.8, 0.1, 0.1), depth);
                    }
                    
                    // Add some movement
                    vec3 animatedPos = position;
                    animatedPos += sin(time + position.x * 0.01) * 2.0 * vec3(0.5, 1.0, 0.5);
                    
                    vec4 mvPosition = modelViewMatrix * vec4(animatedPos, 1.0);
                    
                    float distanceScale = 400.0 / -mvPosition.z;
                    float pulse = 0.8 + 0.4 * sin(time * 3.0 + length(position) * 0.01);
                    
                    gl_PointSize = size * pulse * distanceScale;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying vec3 vPosition;
                
                uniform float time;
                uniform float particleMode;
                
                void main() {
                    float distance = length(gl_PointCoord - vec2(0.5, 0.5));
                    
                    if (particleMode == 0.0) {
                        // Circular particles
                        if (distance > 0.5) discard;
                        float alpha = 0.9 - distance;
                        gl_FragColor = vec4(vColor, alpha);
                    } else if (particleMode == 1.0) {
                        // Soft glow
                        float alpha = 0.8 * exp(-distance * 4.0);
                        gl_FragColor = vec4(vColor, alpha);
                    } else {
                        // Square particles
                        gl_FragColor = vec4(vColor, 0.9);
                    }
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            vertexColors: true,
            depthWrite: false
        });
        
        // Create particle system
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        
        this.particles = geometry;
        
        console.log(`Created ${this.particleCount} particles`);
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
        
        // Create piercing ray visualization
        this.createPiercingRay();
    }
    
    createPiercingRay() {
        // Create a line geometry for the piercing ray
        const points = [];
        for (let i = 0; i < 100; i++) {
            points.push(new THREE.Vector3(0, 0, i * 10 - 500));
        }
        
        const rayGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const rayMaterial = new THREE.LineBasicMaterial({
            color: 0xffaa00,
            transparent: true,
            opacity: 0.0 // Start invisible
        });
        
        this.piercingRayLine = new THREE.Line(rayGeometry, rayMaterial);
        this.scene.add(this.piercingRayLine);
    }
    
    updatePhysics(deltaTime) {
        const startTime = performance.now();
        
        const positions = this.particles.attributes.position.array;
        
        for (let i = 0; i < this.particleCount; i += 10) { // Skip some for performance
            const i3 = i * 3;
            
            // Current position
            const currentPos = this.positions[i];
            if (currentPos) {
                currentPos.set(positions[i3], positions[i3 + 1], positions[i3 + 2]);
                
                // Mouse attraction
                if (this.mouseInfluence > 0) {
                    const mouseForce = this.mouseWorld.clone().sub(currentPos);
                    const distance = mouseForce.length();
                    
                    if (distance < 200) {
                        mouseForce.normalize();
                        const strength = (200 - distance) / 200 * this.mouseInfluence * 0.0005;
                        this.velocities[i].add(mouseForce.multiplyScalar(strength));
                    }
                }
                
                // Spring force back to original
                const springForce = this.originalPositions[i].clone().sub(currentPos);
                springForce.multiplyScalar(0.01);
                this.velocities[i].add(springForce);
                
                // Damping
                this.velocities[i].multiplyScalar(0.98);
                
                // Update position
                positions[i3] += this.velocities[i].x * deltaTime;
                positions[i3 + 1] += this.velocities[i].y * deltaTime;
                positions[i3 + 2] += this.velocities[i].z * deltaTime;
            }
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.stats.physicsTime = performance.now() - startTime;
    }
    
    setupControls() {
        console.log('Setting up controls...');
        
        // Particle count
        const particleCountSlider = document.getElementById('particleCount');
        const particleCountValue = document.getElementById('particleCountValue');
        
        if (particleCountSlider && particleCountValue) {
            particleCountSlider.addEventListener('input', (event) => {
                this.particleCount = parseInt(event.target.value);
                particleCountValue.textContent = this.particleCount;
                this.recreateParticleSystem();
                this.updateUI(`Particle count: ${this.particleCount}`);
            });
        }
        
        // Mouse influence - this controls the piercing strength
        const mouseInfluenceSlider = document.getElementById('mouseInfluence');
        const mouseInfluenceValue = document.getElementById('mouseInfluenceValue');
        
        if (mouseInfluenceSlider && mouseInfluenceValue) {
            mouseInfluenceSlider.addEventListener('input', (event) => {
                this.mouseInfluence = parseInt(event.target.value);
                mouseInfluenceValue.textContent = this.mouseInfluence;
                this.updateUI(`Piercing strength: ${this.mouseInfluence}`);
            });
        }
        
        // Color mode - cycles through different visual modes
        const colorModeBtn = document.getElementById('colorMode');
        if (colorModeBtn) {
            colorModeBtn.addEventListener('click', () => {
                this.currentColorMode = (this.currentColorMode + 1) % 3;
                const modes = ['Rainbow Piercing', 'Energy Tunnel', 'Depth Piercing'];
                colorModeBtn.textContent = modes[this.currentColorMode];
                if (this.particleSystem) {
                    this.particleSystem.material.uniforms.colorMode.value = this.currentColorMode;
                }
                this.updateUI(`Color mode: ${modes[this.currentColorMode]}`);
            });
        }
        
        // Reset button
        const resetBtn = document.getElementById('resetSphere');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetParticles();
                this.updateUI('Particles reset to sphere formation');
            });
        }
        
        // Sphere radius control (if it exists in the full interface)
        const sphereRadiusSlider = document.getElementById('sphereRadius');
        const sphereRadiusValue = document.getElementById('sphereRadiusValue');
        
        if (sphereRadiusSlider && sphereRadiusValue) {
            sphereRadiusSlider.addEventListener('input', (event) => {
                this.sphereRadius = parseInt(event.target.value);
                sphereRadiusValue.textContent = this.sphereRadius;
                if (this.particleSystem) {
                    this.particleSystem.material.uniforms.sphereRadius.value = this.sphereRadius;
                }
                this.updateUI(`Sphere radius: ${this.sphereRadius}`);
            });
        }
        
        // Animation speed control (if it exists)
        const animSpeedSlider = document.getElementById('animSpeed');
        const animSpeedValue = document.getElementById('animSpeedValue');
        
        if (animSpeedSlider && animSpeedValue) {
            animSpeedSlider.addEventListener('input', (event) => {
                this.animationSpeed = parseFloat(event.target.value);
                animSpeedValue.textContent = this.animationSpeed;
                this.updateUI(`Animation speed: ${this.animationSpeed}`);
            });
        }
        
        console.log('Controls setup complete - all interactive elements connected');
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
            }
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.updateUI('Particles reset');
    }
    
    recreateParticleSystem() {
        if (this.particleSystem) {
            this.scene.remove(this.particleSystem);
        }
        this.createParticleSystem();
        this.updateUI(`Recreated with ${this.particleCount} particles`);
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
        
        // Update piercing ray visualization
        if (this.piercingRayLine && this.mouseInfluence > 0) {
            // Position and orient the ray along the mouse direction
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const rayOrigin = this.raycaster.ray.origin.clone();
            const rayDirection = this.raycaster.ray.direction.clone();
            
            // Update ray position and rotation
            this.piercingRayLine.position.copy(rayOrigin);
            this.piercingRayLine.lookAt(rayOrigin.clone().add(rayDirection));
            
            // Make ray visible when mouse influence is active
            const targetOpacity = this.mouseInfluence > 10 ? 0.3 : 0.0;
            this.piercingRayLine.material.opacity += (targetOpacity - this.piercingRayLine.material.opacity) * 0.1;
        }
        
        // Update shader uniforms
        if (this.particleSystem && this.particleSystem.material.uniforms) {
            this.particleSystem.material.uniforms.time.value = this.time;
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
    console.log('Page loaded, initializing sphere...');
    try {
        sphere = new OptimizedParticleSphere();
        window.sphere = sphere; // Make globally accessible
        console.log('Sphere created successfully!');
    } catch (error) {
        console.error('Failed to initialize OptimizedParticleSphere:', error);
        const errorDisplay = document.getElementById('errorDisplay');
        if (errorDisplay) {
            errorDisplay.textContent = 'Failed to initialize: ' + error.message;
            errorDisplay.style.color = '#ff6b6b';
        }
    }
});
