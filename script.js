// 3D Interactive Particle Sphere
class ParticleSphere {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
                 fragmentShader: `
                varying vec3 vColor;
                
                void main() {
                    vec2 center = gl_PointCoord - vec2(0.5);
                    float dist = length(center);
                    
                    if (dist > 0.5) discard;
                    
                    // Enhanced particle rendering with multiple layers
                    float core = 1.0 - smoothstep(0.0, 0.2, dist);
                    float middle = 1.0 - smoothstep(0.2, 0.4, dist);
                    float outer = 1.0 - smoothstep(0.4, 0.5, dist);
                    
                    // Create layered glow effect
                    float alpha = core * 0.9 + middle * 0.6 + outer * 0.3;
                    
                    // Add subtle color variation based on distance from center
                    vec3 finalColor = vColor;
                    finalColor += vec3(0.1, 0.2, 0.3) * core; // Bright core
                    finalColor *= 1.0 + outer * 0.5; // Enhanced edges
                    
                    gl_FragColor = vec4(finalColor, alpha);
                }
            `,ticles = null;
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
        this.mousePosition3D = new THREE.Vector3();
        this.raycaster = new THREE.Raycaster();
        
        // Animation properties
        this.time = 0;
        this.colorMode = 0;
        this.maxColorModes = 5;
        
        // Physics properties
        this.velocities = [];
        this.forces = [];
        
        // Original positions for reset
        this.originalPositions = [];
        
        this.init();
        this.setupControls();
        this.animate();
    }
    
    init() {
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
        document.getElementById('container').appendChild(this.renderer.domElement);
        
        // Create particle system
        this.createParticleSystem();
        
        // Add lights
        this.addLights();
        
        // Setup event listeners
        this.setupEventListeners();
    }
    
    createParticleSystem() {
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        
        // Generate particles on sphere surface
        for (let i = 0; i < this.particleCount; i++) {
            const phi = Math.acos(-1 + (2 * i) / this.particleCount);
            const theta = Math.sqrt(this.particleCount * Math.PI) * phi;
            
            const x = this.sphereRadius * Math.cos(theta) * Math.sin(phi);
            const y = this.sphereRadius * Math.sin(theta) * Math.sin(phi);
            const z = this.sphereRadius * Math.cos(phi);
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            // Store original positions
            this.originalPositions.push({ x, y, z });
            
            // Random colors
            colors[i * 3] = Math.random();
            colors[i * 3 + 1] = Math.random();
            colors[i * 3 + 2] = Math.random();
            
            // Random sizes
            sizes[i] = Math.random() * 3 + 1;
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        // Create material
        const material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                colorMode: { value: this.colorMode }
            },
            vertexShader: `
                attribute float size;
                varying vec3 vColor;
                uniform float time;
                uniform float colorMode;
                
                void main() {
                    vColor = color;
                    
                    // Enhanced morphing-responsive colors
                    float morphingIntensity = length(position - vec3(0.0)) / 200.0;
                    float wavePhase = sin(time + position.x * 0.01) + sin(time * 0.7 + position.y * 0.01) + sin(time * 1.3 + position.z * 0.01);
                    
                    if (colorMode == 1.0) {
                        // Flowing rainbow with morphing intensity
                        vColor = vec3(
                            0.5 + 0.5 * sin(time + position.x * 0.01 + wavePhase * 0.5),
                            0.5 + 0.5 * sin(time + position.y * 0.01 + 2.0 + wavePhase * 0.5),
                            0.5 + 0.5 * sin(time + position.z * 0.01 + 4.0 + wavePhase * 0.5)
                        );
                    } else if (colorMode == 2.0) {
                        // Radial waves with morphing enhancement
                        float dist = length(position);
                        float enhancedWave = sin(dist * 0.02 + time + wavePhase * 0.3);
                        vColor = vec3(
                            0.5 + 0.5 * enhancedWave,
                            0.5 + 0.5 * cos(dist * 0.02 + time + wavePhase * 0.3),
                            0.6 + 0.4 * sin(morphingIntensity * 3.14159 + time)
                        );
                    } else if (colorMode == 3.0) {
                        // Morphing plasma effect
                        float plasma = sin(position.x * 0.005 + time) * cos(position.y * 0.005 + time * 0.7) * sin(position.z * 0.005 + time * 1.3);
                        vColor = vec3(
                            0.5 + 0.5 * plasma * (1.0 + wavePhase * 0.2),
                            0.5 + 0.5 * cos(plasma + time + morphingIntensity),
                            0.5 + 0.5 * sin(plasma * 2.0 + time)
                        );
                    } else if (colorMode == 4.0) {
                        // Dynamic noise with morphing response
                        float noise = sin(position.x * 0.01 + wavePhase) * cos(position.y * 0.01 + wavePhase) * sin(time + morphingIntensity * 2.0);
                        float colorShift = morphingIntensity + wavePhase * 0.1;
                        vColor = vec3(
                            0.7 + 0.3 * sin(noise + colorShift),
                            0.5 + 0.5 * cos(noise + colorShift + 2.0),
                            0.6 + 0.4 * sin(noise + colorShift + 4.0)
                        );
                    }
                    
                    // Enhanced particle sizing with morphing effect
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    float depthScale = 300.0 / -mvPosition.z;
                    float morphingScale = 1.0 + abs(wavePhase) * 0.3;
                    float pulseEffect = 0.8 + 0.4 * sin(time * 2.0 + length(position) * 0.02);
                    
                    gl_PointSize = size * depthScale * morphingScale * pulseEffect;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                
                void main() {
                    float dist = distance(gl_PointCoord, vec2(0.5));
                    if (dist > 0.5) discard;
                    
                    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
                    gl_FragColor = vec4(vColor, alpha);
                }
            `,
            transparent: true,
            vertexColors: true
        });
        
        // Create particle system
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        
        this.particles = geometry;
    }
    
    addLights() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);
        
        // Point light
        const pointLight = new THREE.PointLight(0xffffff, 1, 1000);
        pointLight.position.set(100, 100, 100);
        this.scene.add(pointLight);
    }
    
    setupEventListeners() {
        // Mouse movement
        document.addEventListener('mousemove', (event) => {
            this.mouseTarget.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouseTarget.y = -(event.clientY / window.innerHeight) * 2 + 1;
        });
        
        // Mouse wheel for zoom
        document.addEventListener('wheel', (event) => {
            this.camera.position.z += event.deltaY * 0.5;
            this.camera.position.z = Math.max(200, Math.min(800, this.camera.position.z));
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
    }
    
    setupControls() {
        // Particle count control
        const particleCountSlider = document.getElementById('particleCount');
        const particleCountValue = document.getElementById('particleCountValue');
        
        particleCountSlider.addEventListener('input', (event) => {
            this.particleCount = parseInt(event.target.value);
            particleCountValue.textContent = this.particleCount;
            this.recreateParticleSystem();
        });
        
        // Sphere radius control
        const sphereRadiusSlider = document.getElementById('sphereRadius');
        const sphereRadiusValue = document.getElementById('sphereRadiusValue');
        
        sphereRadiusSlider.addEventListener('input', (event) => {
            this.sphereRadius = parseInt(event.target.value);
            sphereRadiusValue.textContent = this.sphereRadius;
            this.recreateParticleSystem();
        });
        
        // Mouse influence control
        const mouseInfluenceSlider = document.getElementById('mouseInfluence');
        const mouseInfluenceValue = document.getElementById('mouseInfluenceValue');
        
        mouseInfluenceSlider.addEventListener('input', (event) => {
            this.mouseInfluence = parseInt(event.target.value);
            mouseInfluenceValue.textContent = this.mouseInfluence;
        });
        
        // Animation speed control
        const animSpeedSlider = document.getElementById('animSpeed');
        const animSpeedValue = document.getElementById('animSpeedValue');
        
        animSpeedSlider.addEventListener('input', (event) => {
            this.animationSpeed = parseFloat(event.target.value);
            animSpeedValue.textContent = this.animationSpeed;
        });
        
        // Color mode button
        document.getElementById('colorMode').addEventListener('click', () => {
            this.colorMode = (this.colorMode + 1) % this.maxColorModes;
            this.particleSystem.material.uniforms.colorMode.value = this.colorMode;
        });
        
        // Reset button
        document.getElementById('resetSphere').addEventListener('click', () => {
            this.resetParticles();
        });
        
        // Morphing intensity control
        const morphIntensitySlider = document.getElementById('morphIntensity');
        const morphIntensityValue = document.getElementById('morphIntensityValue');
        
        morphIntensitySlider.addEventListener('input', (event) => {
            this.morphingIntensity = parseFloat(event.target.value);
            morphIntensityValue.textContent = this.morphingIntensity;
        });
        
        // Wave complexity control
        const waveComplexitySlider = document.getElementById('waveComplexity');
        const waveComplexityValue = document.getElementById('waveComplexityValue');
        
        waveComplexitySlider.addEventListener('input', (event) => {
            this.waveComplexity = parseInt(event.target.value);
            waveComplexityValue.textContent = this.waveComplexity;
        });
    }
    
    recreateParticleSystem() {
        this.scene.remove(this.particleSystem);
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
        
        // Mouse position in 3D space
        const mouseVector = new THREE.Vector3(
            this.mouse.x * 200,
            this.mouse.y * 200,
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
            
            // Calculate distance to mouse
            const distanceToMouse = currentPos.distanceTo(mouseVector);
            const influence = Math.max(0, (300 - distanceToMouse) / 300);
            
            // Apply mouse attraction/repulsion
            if (influence > 0) {
                const direction = currentPos.clone().sub(mouseVector).normalize();
                const force = influence * this.mouseInfluence * 0.5;
                
                positions[i3] += direction.x * force;
                positions[i3 + 1] += direction.y * force;
                positions[i3 + 2] += direction.z * force;
            }
            
            // Gentle return to original position
            const originalPos = this.originalPositions[i];
            if (originalPos) {
                positions[i3] += (originalPos.x - positions[i3]) * 0.02;
                positions[i3 + 1] += (originalPos.y - positions[i3 + 1]) * 0.02;
                positions[i3 + 2] += (originalPos.z - positions[i3 + 2]) * 0.02;
            }
            
            // Enhanced multi-layer wave morphing with user controls
            let combinedWave = 0;
            
            // Base wave - always present
            const baseWave = Math.sin(this.time * this.animationSpeed * 0.5 + i * 0.01) * 3;
            combinedWave += baseWave;
            
            // Add complexity layers based on user setting
            if (this.waveComplexity >= 2) {
                const highFreqWave = Math.sin(this.time * this.animationSpeed * 2 + i * 0.05) * 1;
                combinedWave += highFreqWave;
            }
            
            if (this.waveComplexity >= 3) {
                const spiralWave = Math.sin(this.time * this.animationSpeed * 0.3 + Math.atan2(positions[i3 + 1], positions[i3]) * 5) * 2;
                combinedWave += spiralWave;
            }
            
            if (this.waveComplexity >= 4) {
                // Create organic pulsing based on distance from center
                const distFromCenter = Math.sqrt(positions[i3] * positions[i3] + positions[i3 + 1] * positions[i3 + 1] + positions[i3 + 2] * positions[i3 + 2]);
                const radialPulse = Math.sin(this.time * this.animationSpeed * 0.8 + distFromCenter * 0.02) * 1.5;
                combinedWave += radialPulse;
            }
            
            if (this.waveComplexity >= 5) {
                // Add turbulence for maximum complexity
                const turbulence = Math.sin(this.time * this.animationSpeed * 1.7 + i * 0.03) * Math.cos(this.time * this.animationSpeed * 1.3 + i * 0.07) * 0.8;
                combinedWave += turbulence;
            }
            
            // Apply morphing intensity multiplier
            combinedWave *= this.morphingIntensity;
            
            positions[i3] += combinedWave * Math.sin(this.time * 0.001 + i * 0.1) * 0.3;
            positions[i3 + 1] += combinedWave * Math.cos(this.time * 0.001 + i * 0.1) * 0.3;
            positions[i3 + 2] += combinedWave * Math.sin(this.time * 0.0015 + i * 0.08) * 0.2;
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
        }
        
        // Auto-rotate the sphere slowly
        this.particleSystem.rotation.y += 0.002;
        
        // Render the scene
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize the particle sphere when the page loads
window.addEventListener('load', () => {
    new ParticleSphere();
});
