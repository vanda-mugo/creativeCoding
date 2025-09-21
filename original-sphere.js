// Original Simple 3D Particle Sphere - As Initially Created in index.html
class OriginalParticleSphere {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.particles = null;
        this.particleSystem = null;
        
        // Original simple properties - exactly as first implementation
        this.particleCount = 15000;
        this.sphereRadius = 150;
        this.mouseInfluence = 50;
        this.animationSpeed = 0.5;
        
        // Mouse interaction - as originally implemented
        this.mouse = { x: 0, y: 0 };
        this.mouseTarget = { x: 0, y: 0 };
        
        // Animation properties
        this.time = 0;
        this.colorMode = 0;
        this.maxColorModes = 5;
        
        // Original positions for reset
        this.originalPositions = [];
        
        this.init();
        this.setupControls();
        this.animate();
    }
    
    init() {
        console.log('Creating original sphere as initially implemented...');
        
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
        
        // Create particle system - exactly as original
        this.createParticleSystem();
        
        // Setup event listeners - as originally implemented
        this.setupEventListeners();
        
        console.log('Original sphere implementation created');
    }
    
    createParticleSystem() {
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        
        // Generate particles on sphere surface - original Fibonacci distribution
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
            
            // Random colors - as originally implemented
            colors[i * 3] = Math.random();
            colors[i * 3 + 1] = Math.random();
            colors[i * 3 + 2] = Math.random();
            
            // Random sizes - as originally implemented
            sizes[i] = Math.random() * 3 + 1;
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        // Create material - ORIGINAL simple shader implementation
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
                    
                    // Color cycling based on mode - ORIGINAL implementation
                    if (colorMode == 1.0) {
                        vColor = vec3(
                            0.5 + 0.5 * sin(time + position.x * 0.01),
                            0.5 + 0.5 * sin(time + position.y * 0.01 + 2.0),
                            0.5 + 0.5 * sin(time + position.z * 0.01 + 4.0)
                        );
                    } else if (colorMode == 2.0) {
                        float dist = length(position);
                        vColor = vec3(
                            0.5 + 0.5 * sin(dist * 0.02 + time),
                            0.5 + 0.5 * cos(dist * 0.02 + time),
                            0.8
                        );
                    } else if (colorMode == 3.0) {
                        vColor = vec3(
                            abs(sin(time + position.x * 0.005)),
                            abs(cos(time + position.y * 0.005)),
                            abs(sin(time + position.z * 0.005))
                        );
                    } else if (colorMode == 4.0) {
                        float noise = sin(position.x * 0.01) * cos(position.y * 0.01) * sin(time);
                        vColor = vec3(1.0 - abs(noise), abs(noise), 0.5 + 0.5 * noise);
                    }
                    
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = size * (300.0 / -mvPosition.z);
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
        
        console.log('Original particle system created with', this.particleCount, 'particles');
    }
    
    setupEventListeners() {
        // Mouse movement - original implementation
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
        
        // Mouse drag for rotation - original implementation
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
        // Original control setup - if elements exist
        const particleCountSlider = document.getElementById('particleCount');
        const particleCountValue = document.getElementById('particleCountValue');
        
        if (particleCountSlider) {
            particleCountSlider.addEventListener('input', (event) => {
                this.particleCount = parseInt(event.target.value);
                particleCountValue.textContent = this.particleCount;
                this.recreateParticleSystem();
            });
        }
        
        // Other controls as originally implemented...
        const colorModeBtn = document.getElementById('colorMode');
        if (colorModeBtn) {
            colorModeBtn.addEventListener('click', () => {
                this.colorMode = (this.colorMode + 1) % this.maxColorModes;
                this.particleSystem.material.uniforms.colorMode.value = this.colorMode;
            });
        }
        
        const resetBtn = document.getElementById('resetSphere');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetParticles();
            });
        }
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
        
        // Smooth mouse following - original implementation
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
            
            // Apply mouse attraction/repulsion - ORIGINAL implementation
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
            
            // Add subtle wave animation - ORIGINAL simple version
            const waveInfluence = Math.sin(this.time * this.animationSpeed + i * 0.01) * 2;
            positions[i3] += waveInfluence * Math.sin(this.time * 0.001 + i * 0.1);
            positions[i3 + 1] += waveInfluence * Math.cos(this.time * 0.001 + i * 0.1);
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
        
        // Auto-rotate the sphere slowly - original implementation
        this.particleSystem.rotation.y += 0.002;
        
        // Render the scene
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize the particle sphere when the page loads - original implementation
window.addEventListener('load', () => {
    new OriginalParticleSphere();
});
