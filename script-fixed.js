// Simple Working 3D Interactive Particle Sphere
class ParticleSphere {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.particles = null;
        this.particleSystem = null;
        
        // Particle properties
        this.particleCount = 15000;
        this.sphereRadius = 150;
        this.mouseInfluence = 50;
        this.animationSpeed = 0.5;
        this.morphingIntensity = 1.0;
        this.waveComplexity = 3;
        
        // Mouse interaction
        this.mouse = { x: 0, y: 0 };
        this.mouseTarget = { x: 0, y: 0 };
        
        // Animation properties
        this.time = 0;
        this.colorMode = 0;
        this.maxColorModes = 5;
        this.isRepulsionMode = true; // true = repulsion, false = attraction
        
        // Original positions for reset
        this.originalPositions = [];
        
        this.init();
        this.setupControls();
        this.animate();
    }
    
    init() {
        console.log('Initializing ParticleSphere...');
        
        // Create scene
        this.scene = new THREE.Scene();
        
        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.z = 400;
        
        // Create renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x000000);
        
        const container = document.getElementById('container');
        if (!container) {
            console.error('Container element not found!');
            return;
        }
        container.appendChild(this.renderer.domElement);
        
        // Create particle system
        this.createParticleSystem();
        
        // Setup event listeners
        this.setupEventListeners();
        
        console.log('ParticleSphere initialized successfully!');
    }
    
    createParticleSystem() {
        console.log('Creating particle system...');
        
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        
        // Generate particle positions on a sphere using Fibonacci spiral
        for (let i = 0; i < this.particleCount; i++) {
            // Fibonacci sphere distribution
            const theta = Math.acos(1 - 2 * (i / this.particleCount));
            const phi = Math.sqrt(this.particleCount * Math.PI) * theta;
            
            const x = Math.sin(theta) * Math.cos(phi) * this.sphereRadius;
            const y = Math.sin(theta) * Math.sin(phi) * this.sphereRadius;
            const z = Math.cos(theta) * this.sphereRadius;
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            // Store original positions
            this.originalPositions.push(new THREE.Vector3(x, y, z));
            
            // Colors based on position
            const hue = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
            const color = new THREE.Color().setHSL(hue, 0.8, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            // Random sizes
            sizes[i] = Math.random() * 3 + 1;
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        // Create material with interaction-responsive effects
        const material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                colorMode: { value: this.colorMode },
                mousePos: { value: new THREE.Vector3() },
                isRepulsionMode: { value: 1.0 }
            },
            vertexShader: `
                attribute float size;
                varying vec3 vColor;
                uniform float time;
                uniform float colorMode;
                uniform vec3 mousePos;
                uniform float isRepulsionMode;
                
                void main() {
                    vColor = color;
                    
                    // Calculate distance to mouse for interaction effects
                    float distToMouse = distance(position, mousePos);
                    float interactionInfluence = 1.0 - clamp(distToMouse / 400.0, 0.0, 1.0);
                    
                    // Simple color cycling with interaction highlights
                    if (colorMode > 0.5) {
                        vColor = vec3(
                            0.5 + 0.5 * sin(time + position.x * 0.01),
                            0.5 + 0.5 * sin(time + position.y * 0.01 + 2.0),
                            0.5 + 0.5 * sin(time + position.z * 0.01 + 4.0)
                        );
                    }
                    
                    // Add highlights to interacting particles
                    if (interactionInfluence > 0.1) {
                        if (isRepulsionMode > 0.5) {
                            // Orange/red highlights for repulsion
                            vColor = mix(vColor, vec3(1.0, 0.5, 0.1), interactionInfluence * 0.8);
                        } else {
                            // Blue/cyan highlights for attraction  
                            vColor = mix(vColor, vec3(0.1, 0.7, 1.0), interactionInfluence * 0.8);
                        }
                    }
                    
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    
                    // Make interacting particles larger and more visible
                    float sizeMultiplier = 1.0 + interactionInfluence * 2.0;
                    gl_PointSize = size * sizeMultiplier * (300.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                
                void main() {
                    float dist = distance(gl_PointCoord, vec2(0.5));
                    if (dist > 0.5) discard;
                    
                    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
                    gl_FragColor = vec4(vColor, alpha * 0.8);
                }
            `,
            transparent: true,
            vertexColors: true
        });
        
        // Create particle system
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        this.particles = geometry;
        
        console.log('Particle system created with', this.particleCount, 'particles');
    }
    
    setupEventListeners() {
        // Mouse movement
        window.addEventListener('mousemove', (event) => {
            this.mouseTarget.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouseTarget.y = -(event.clientY / window.innerHeight) * 2 + 1;
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
        
        // Mouse drag for rotation
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        
        document.addEventListener('mousedown', (event) => {
            isDragging = true;
            previousMousePosition = { x: event.clientX, y: event.clientY };
        });
        
        document.addEventListener('mousemove', (event) => {
            if (isDragging) {
                const deltaMove = {
                    x: event.clientX - previousMousePosition.x,
                    y: event.clientY - previousMousePosition.y
                };
                
                this.particleSystem.rotation.y += deltaMove.x * 0.01;
                this.particleSystem.rotation.x += deltaMove.y * 0.01;
                
                previousMousePosition = { x: event.clientX, y: event.clientY };
            }
        });
        
        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        // Zoom with mouse wheel
        document.addEventListener('wheel', (event) => {
            this.camera.position.z += event.deltaY * 0.5;
            this.camera.position.z = Math.max(100, Math.min(800, this.camera.position.z));
        });
    }
    
    setupControls() {
        // Particle count control
        const particleCountSlider = document.getElementById('particleCount');
        const particleCountValue = document.getElementById('particleCountValue');
        
        if (particleCountSlider) {
            particleCountSlider.addEventListener('input', (event) => {
                this.particleCount = parseInt(event.target.value);
                particleCountValue.textContent = this.particleCount;
                this.recreateParticleSystem();
            });
        }
        
        // Sphere radius control
        const sphereRadiusSlider = document.getElementById('sphereRadius');
        const sphereRadiusValue = document.getElementById('sphereRadiusValue');
        
        if (sphereRadiusSlider) {
            sphereRadiusSlider.addEventListener('input', (event) => {
                this.sphereRadius = parseInt(event.target.value);
                sphereRadiusValue.textContent = this.sphereRadius;
                this.recreateParticleSystem();
            });
        }
        
        // Mouse influence control
        const mouseInfluenceSlider = document.getElementById('mouseInfluence');
        const mouseInfluenceValue = document.getElementById('mouseInfluenceValue');
        
        if (mouseInfluenceSlider) {
            mouseInfluenceSlider.addEventListener('input', (event) => {
                this.mouseInfluence = parseInt(event.target.value);
                mouseInfluenceValue.textContent = this.mouseInfluence;
            });
        }
        
        // Animation speed control
        const animSpeedSlider = document.getElementById('animSpeed');
        const animSpeedValue = document.getElementById('animSpeedValue');
        
        if (animSpeedSlider) {
            animSpeedSlider.addEventListener('input', (event) => {
                this.animationSpeed = parseFloat(event.target.value);
                animSpeedValue.textContent = this.animationSpeed;
            });
        }
        
        // Color mode button
        const colorModeBtn = document.getElementById('colorMode');
        if (colorModeBtn) {
            colorModeBtn.addEventListener('click', () => {
                this.colorMode = (this.colorMode + 1) % this.maxColorModes;
                this.particleSystem.material.uniforms.colorMode.value = this.colorMode;
            });
        }
        
        // Reset button
        const resetBtn = document.getElementById('resetSphere');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetParticles();
            });
        }
        
        // Morphing intensity control
        const morphIntensitySlider = document.getElementById('morphIntensity');
        const morphIntensityValue = document.getElementById('morphIntensityValue');
        
        if (morphIntensitySlider) {
            morphIntensitySlider.addEventListener('input', (event) => {
                this.morphingIntensity = parseFloat(event.target.value);
                morphIntensityValue.textContent = this.morphingIntensity;
            });
        }
        
        // Wave complexity control
        const waveComplexitySlider = document.getElementById('waveComplexity');
        const waveComplexityValue = document.getElementById('waveComplexityValue');
        
        if (waveComplexitySlider) {
            waveComplexitySlider.addEventListener('input', (event) => {
                this.waveComplexity = parseInt(event.target.value);
                waveComplexityValue.textContent = this.waveComplexity;
            });
        }
        
        // Toggle interaction mode button
        const toggleBtn = document.getElementById('toggleInteraction');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.isRepulsionMode = !this.isRepulsionMode;
                toggleBtn.textContent = this.isRepulsionMode ? 'Switch to Attraction' : 'Switch to Repulsion';
            });
        }
    }
    
    recreateParticleSystem() {
        if (this.particleSystem) {
            this.scene.remove(this.particleSystem);
        }
        this.originalPositions = [];
        this.createParticleSystem();
    }
    
    resetParticles() {
        const positions = this.particles.attributes.position.array;
        
        for (let i = 0; i < this.originalPositions.length; i++) {
            positions[i * 3] = this.originalPositions[i].x;
            positions[i * 3 + 1] = this.originalPositions[i].y;
            positions[i * 3 + 2] = this.originalPositions[i].z;
        }
        
        this.particles.attributes.position.needsUpdate = true;
    }
    
    updateParticles() {
        const positions = this.particles.attributes.position.array;
        
        // Smooth mouse following
        this.mouse.x += (this.mouseTarget.x - this.mouse.x) * 0.02;
        this.mouse.y += (this.mouseTarget.y - this.mouse.y) * 0.02;
        
        // Mouse position in 3D space with depth projection
        const mouseVector = new THREE.Vector3(
            this.mouse.x * 300,  // Increased range
            this.mouse.y * 300,
            0
        );
        
        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;
            
            // Get current position
            const currentPos = new THREE.Vector3(
                positions[i3],
                positions[i3 + 1],
                positions[i3 + 2]
            );
            
            // Calculate distance to mouse with larger influence radius
            const distanceToMouse = currentPos.distanceTo(mouseVector);
            const maxInfluenceDistance = 400; // Increased influence range
            const influence = Math.max(0, (maxInfluenceDistance - distanceToMouse) / maxInfluenceDistance);
            
            // Apply mouse interaction (repulsion or attraction)
            if (influence > 0) {
                const direction = currentPos.clone().sub(mouseVector).normalize();
                
                // Non-linear force (stronger when closer)
                const baseForce = Math.pow(influence, 1.5) * this.mouseInfluence * 3.0;
                
                if (this.isRepulsionMode) {
                    // Push particles away from mouse (repulsion)
                    positions[i3] += direction.x * baseForce;
                    positions[i3 + 1] += direction.y * baseForce;
                    positions[i3 + 2] += direction.z * baseForce;
                } else {
                    // Pull particles toward mouse (attraction)
                    positions[i3] -= direction.x * baseForce;
                    positions[i3 + 1] -= direction.y * baseForce;
                    positions[i3 + 2] -= direction.z * baseForce;
                }
            }
            
            // Gentle return to original position
            const originalPos = this.originalPositions[i];
            if (originalPos) {
                positions[i3] += (originalPos.x - positions[i3]) * 0.02;
                positions[i3 + 1] += (originalPos.y - positions[i3 + 1]) * 0.02;
                positions[i3 + 2] += (originalPos.z - positions[i3 + 2]) * 0.02;
            }
            
            // Simple wave animation
            const waveInfluence = Math.sin(this.time * this.animationSpeed + i * 0.01) * 2 * this.morphingIntensity;
            positions[i3] += waveInfluence * Math.sin(this.time * 0.001 + i * 0.1) * 0.3;
            positions[i3 + 1] += waveInfluence * Math.cos(this.time * 0.001 + i * 0.1) * 0.3;
        }
        
        this.particles.attributes.position.needsUpdate = true;
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        this.time += 1;
        
        // Update particles
        this.updateParticles();
        
        // Update shader uniforms
        if (this.particleSystem && this.particleSystem.material.uniforms) {
            this.particleSystem.material.uniforms.time.value = this.time * 0.01;
            
            // Update mouse position for shader effects
            const mouseVector = new THREE.Vector3(
                this.mouse.x * 300,
                this.mouse.y * 300,
                0
            );
            this.particleSystem.material.uniforms.mousePos.value = mouseVector;
            this.particleSystem.material.uniforms.isRepulsionMode.value = this.isRepulsionMode ? 1.0 : 0.0;
        }
        
        // Auto-rotate the sphere slowly
        if (this.particleSystem) {
            this.particleSystem.rotation.y += 0.002;
        }
        
        // Render the scene
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize the particle sphere when the page loads
window.addEventListener('load', () => {
    console.log('Page loaded, creating ParticleSphere...');
    try {
        new ParticleSphere();
    } catch (error) {
        console.error('Error creating ParticleSphere:', error);
    }
});
