// Advanced Morphing Patterns - Black Hole and More
class MorphingPatterns {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.particleSystem = null;
        
        // Particle properties
        this.particleCount = 15000;
        this.sphereRadius = 150;
        
        // Pattern properties
        this.currentPattern = 'sphere';
        this.intensity = 1.0;
        this.animationSpeed = 1.0;
        
        // Animation
        this.time = 0;
        
        // Original positions for morphing
        this.originalPositions = [];
        this.targetPositions = [];
        this.currentPositions = [];
        
        this.init();
        this.setupControls();
        this.animate();
    }
    
    init() {
        console.log('Creating morphing patterns system...');
        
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
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
    
    createParticleSystem() {
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        
        // Generate initial sphere positions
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
            this.currentPositions.push(new THREE.Vector3(x, y, z));
            this.targetPositions.push(new THREE.Vector3(x, y, z));
            
            // Colors
            const hue = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
            const color = new THREE.Color().setHSL(hue, 0.8, 0.6);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            // Sizes
            sizes[i] = 1 + Math.random() * 2;
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        // Create material with custom shaders for effects
        const material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                pattern: { value: 0 }, // 0=sphere, 1=blackhole, 2=vortex, etc.
                intensity: { value: this.intensity }
            },
            vertexShader: `
                attribute float size;
                varying vec3 vColor;
                varying float vIntensity;
                uniform float time;
                uniform float pattern;
                uniform float intensity;
                
                void main() {
                    vColor = color;
                    
                    // Calculate distance from center for effects
                    float distFromCenter = length(position);
                    vIntensity = 1.0 - clamp(distFromCenter / 200.0, 0.0, 1.0);
                    
                    // Pattern-specific color modifications
                    if (pattern > 0.5 && pattern < 1.5) {
                        // Black hole - darker colors toward center, bright accretion disk
                        float accretionGlow = sin(distFromCenter * 0.1 + time) * 0.5 + 0.5;
                        vColor = mix(vColor * 0.3, vec3(1.0, 0.5, 0.1) * accretionGlow, vIntensity);
                    } else if (pattern > 1.5 && pattern < 2.5) {
                        // Vortex - swirling colors
                        float angle = atan(position.y, position.x) + time * 0.5;
                        vColor = vec3(
                            0.5 + 0.5 * sin(angle + distFromCenter * 0.1),
                            0.5 + 0.5 * cos(angle + distFromCenter * 0.1),
                            0.8
                        );
                    } else if (pattern > 2.5 && pattern < 3.5) {
                        // Explosion - bright core, fading edges
                        float explosionEnergy = exp(-distFromCenter * 0.01) * (sin(time * 2.0) * 0.5 + 0.5);
                        vColor = mix(vColor, vec3(1.0, 0.8, 0.2), explosionEnergy);
                    }
                    
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    
                    // Size modifications based on pattern
                    float sizeMultiplier = 1.0;
                    if (pattern > 0.5 && pattern < 1.5) {
                        // Black hole - smaller near event horizon
                        sizeMultiplier = 0.5 + vIntensity * 2.0;
                    }
                    
                    gl_PointSize = size * sizeMultiplier * (300.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vIntensity;
                
                void main() {
                    float dist = distance(gl_PointCoord, vec2(0.5));
                    if (dist > 0.5) discard;
                    
                    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
                    
                    // Add glow effect for high intensity particles
                    if (vIntensity > 0.7) {
                        alpha *= 1.5;
                    }
                    
                    gl_FragColor = vec4(vColor, alpha * 0.8);
                }
            `,
            transparent: true,
            vertexColors: true
        });
        
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        
        console.log('Morphing particle system created');
    }
    
    setupControls() {
        // Pattern buttons
        document.getElementById('sphereBtn').addEventListener('click', () => this.setPattern('sphere'));
        document.getElementById('blackHoleBtn').addEventListener('click', () => this.setPattern('blackhole'));
        document.getElementById('vortexBtn').addEventListener('click', () => this.setPattern('vortex'));
        document.getElementById('explosionBtn').addEventListener('click', () => this.setPattern('explosion'));
        document.getElementById('helixBtn').addEventListener('click', () => this.setPattern('helix'));
        document.getElementById('magneticBtn').addEventListener('click', () => this.setPattern('magnetic'));
        
        // Intensity control
        const intensitySlider = document.getElementById('intensity');
        const intensityValue = document.getElementById('intensityValue');
        intensitySlider.addEventListener('input', (e) => {
            this.intensity = parseFloat(e.target.value);
            intensityValue.textContent = this.intensity;
        });
        
        // Speed control
        const speedSlider = document.getElementById('speed');
        const speedValue = document.getElementById('speedValue');
        speedSlider.addEventListener('input', (e) => {
            this.animationSpeed = parseFloat(e.target.value);
            speedValue.textContent = this.animationSpeed;
        });
    }
    
    setPattern(pattern) {
        this.currentPattern = pattern;
        
        // Update active button
        document.querySelectorAll('button').forEach(btn => btn.classList.remove('active'));
        document.getElementById(pattern + 'Btn').classList.add('active');
        
        // Calculate target positions for the new pattern
        this.calculatePatternPositions(pattern);
        
        // Update pattern info
        this.updatePatternInfo(pattern);
        
        // Update shader uniform
        const patternMap = {
            'sphere': 0,
            'blackhole': 1,
            'vortex': 2,
            'explosion': 3,
            'helix': 4,
            'magnetic': 5
        };
        this.particleSystem.material.uniforms.pattern.value = patternMap[pattern] || 0;
    }
    
    calculatePatternPositions(pattern) {
        for (let i = 0; i < this.particleCount; i++) {
            const original = this.originalPositions[i];
            let target = new THREE.Vector3();
            
            switch (pattern) {
                case 'sphere':
                    target.copy(original);
                    break;
                    
                case 'blackhole':
                    // Spiral inward toward center with accretion disk
                    const r = original.length();
                    const theta = Math.atan2(original.y, original.x) + (200 - r) * 0.02;
                    const newR = Math.max(5, r * 0.3); // Event horizon at radius 5
                    target.set(
                        Math.cos(theta) * newR,
                        Math.sin(theta) * newR,
                        original.z * 0.1 // Flatten to disk
                    );
                    break;
                    
                case 'vortex':
                    // Cylindrical vortex with upward motion
                    const cylindricalR = Math.sqrt(original.x * original.x + original.y * original.y);
                    const vortexTheta = Math.atan2(original.y, original.x) + cylindricalR * 0.05;
                    target.set(
                        Math.cos(vortexTheta) * cylindricalR * 0.8,
                        Math.sin(vortexTheta) * cylindricalR * 0.8,
                        original.z + cylindricalR * 0.5 // Upward motion
                    );
                    break;
                    
                case 'explosion':
                    // Radial expansion from center
                    const explosionDirection = original.clone().normalize();
                    const explosionDistance = original.length() * 2;
                    target.copy(explosionDirection.multiplyScalar(explosionDistance));
                    break;
                    
                case 'helix':
                    // DNA double helix
                    const helixT = i / this.particleCount * Math.PI * 8;
                    const helixRadius = 80;
                    const helixHeight = 300;
                    const strand = i % 2; // Two strands
                    target.set(
                        Math.cos(helixT + strand * Math.PI) * helixRadius,
                        Math.sin(helixT + strand * Math.PI) * helixRadius,
                        (helixT / (Math.PI * 8)) * helixHeight - helixHeight / 2
                    );
                    break;
                    
                case 'magnetic':
                    // Magnetic field lines
                    const magneticTheta = Math.acos(original.z / original.length());
                    const magneticPhi = Math.atan2(original.y, original.x);
                    const fieldR = 100 * Math.sin(magneticTheta) * Math.sin(magneticTheta);
                    target.set(
                        fieldR * Math.cos(magneticPhi),
                        fieldR * Math.sin(magneticPhi),
                        original.z
                    );
                    break;
            }
            
            this.targetPositions[i].copy(target);
        }
    }
    
    updatePatternInfo(pattern) {
        const descriptions = {
            sphere: '<strong>Sphere:</strong> Original particle distribution in perfect sphere formation',
            blackhole: '<strong>Black Hole:</strong> Particles spiral inward forming accretion disk with event horizon',
            vortex: '<strong>Vortex:</strong> Cylindrical tornado with upward motion and rotational dynamics',
            explosion: '<strong>Explosion:</strong> Radial expansion from center simulating big bang or supernova',
            helix: '<strong>DNA Helix:</strong> Double helix structure with intertwined particle strands',
            magnetic: '<strong>Magnetic Field:</strong> Field lines around magnetic dipole showing force patterns'
        };
        
        document.getElementById('patternInfo').innerHTML = descriptions[pattern];
    }
    
    updateParticles() {
        const positions = this.particleSystem.geometry.attributes.position.array;
        
        // Smoothly interpolate between current and target positions
        for (let i = 0; i < this.particleCount; i++) {
            const current = this.currentPositions[i];
            const target = this.targetPositions[i];
            
            // Smooth interpolation
            current.lerp(target, 0.02 * this.intensity);
            
            // Apply to geometry
            positions[i * 3] = current.x;
            positions[i * 3 + 1] = current.y;
            positions[i * 3 + 2] = current.z;
        }
        
        this.particleSystem.geometry.attributes.position.needsUpdate = true;
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        this.time += 0.01 * this.animationSpeed;
        
        // Update particles
        this.updateParticles();
        
        // Update shader uniforms
        this.particleSystem.material.uniforms.time.value = this.time;
        this.particleSystem.material.uniforms.intensity.value = this.intensity;
        
        // Gentle rotation
        this.particleSystem.rotation.y += 0.003 * this.animationSpeed;
        
        // Render
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize
window.addEventListener('load', () => {
    new MorphingPatterns();
});
