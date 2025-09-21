// Enhanced 3D Interactive Particle Sphere with Advanced Three.js Features
class EnhancedParticleSphere {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.composer = null; // For post-processing
        this.particles = null;
        this.particleSystem = null;
        
        // Performance optimizations
        this.clock = new THREE.Clock();
        this.raycaster = new THREE.Raycaster();
        
        // Particle properties with physics
        this.particleCount = 15000;
        this.sphereRadius = 150;
        this.mouseInfluence = 50;
        this.animationSpeed = 0.5;
        
        // Enhanced physics
        this.velocities = [];
        this.accelerations = [];
        this.forces = [];
        
        // Mouse interaction
        this.mouse = { x: 0, y: 0 };
        this.mouseTarget = { x: 0, y: 0 };
        this.mouseWorld = new THREE.Vector3();
        
        // Animation properties
        this.time = 0;
        this.colorMode = 0;
        this.maxColorModes = 7; // Added more modes
        
        // Original positions for reset
        this.originalPositions = [];
        
        this.init();
        this.setupControls();
        this.setupPostProcessing();
        this.animate();
    }
    
    init() {
        // Create scene with fog for depth
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x000000, 200, 1000);
        
        // Enhanced camera with better positioning
        this.camera = new THREE.PerspectiveCamera(
            60, // Reduced FOV for less distortion
            window.innerWidth / window.innerHeight,
            0.1,
            2000
        );
        this.camera.position.set(0, 0, 400);
        
        // Enhanced renderer with better settings
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true, 
            alpha: true,
            powerPreference: "high-performance"
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x000000, 0);
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        
        document.getElementById('container').appendChild(this.renderer.domElement);
        
        // Create enhanced particle system
        this.createEnhancedParticleSystem();
        
        // Add dynamic lights
        this.addDynamicLights();
        
        // Setup event listeners
        this.setupEventListeners();
    }
    
    createEnhancedParticleSystem() {
        // Create geometry with additional attributes
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        const velocities = new Float32Array(this.particleCount * 3);
        const life = new Float32Array(this.particleCount);
        
        // Initialize physics arrays
        this.velocities = [];
        this.accelerations = [];
        this.forces = [];
        
        // Generate particles with better distribution (Fibonacci sphere)
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        
        for (let i = 0; i < this.particleCount; i++) {
            // Fibonacci sphere distribution for even particle spacing
            const y = 1 - (i / (this.particleCount - 1)) * 2;
            const radius = Math.sqrt(1 - y * y);
            const theta = goldenAngle * i;
            
            const x = Math.cos(theta) * radius * this.sphereRadius;
            const z = Math.sin(theta) * radius * this.sphereRadius;
            const finalY = y * this.sphereRadius;
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = finalY;
            positions[i * 3 + 2] = z;
            
            // Store original positions
            this.originalPositions.push({ x, y: finalY, z });
            
            // Initialize physics
            this.velocities.push(new THREE.Vector3(0, 0, 0));
            this.accelerations.push(new THREE.Vector3(0, 0, 0));
            this.forces.push(new THREE.Vector3(0, 0, 0));
            
            // Enhanced colors based on position
            const hue = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
            const saturation = 0.8;
            const lightness = 0.5 + (finalY / this.sphereRadius) * 0.3;
            
            const color = new THREE.Color().setHSL(hue, saturation, lightness);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
            
            // Velocity for animation
            velocities[i * 3] = (Math.random() - 0.5) * 0.1;
            velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.1;
            velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
            
            // Varied sizes based on distance from center
            const distanceFromCenter = Math.sqrt(x*x + finalY*finalY + z*z);
            sizes[i] = (1 + Math.random() * 2) * (1 + distanceFromCenter / this.sphereRadius * 0.5);
            
            // Life/energy for pulsing effect
            life[i] = Math.random();
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
        geometry.setAttribute('life', new THREE.BufferAttribute(life, 1));
        
        // Enhanced shader material with more features
        const material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                colorMode: { value: this.colorMode },
                mousePos: { value: new THREE.Vector3() },
                resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
                cameraPos: { value: this.camera.position }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 velocity;
                attribute float life;
                
                varying vec3 vColor;
                varying float vLife;
                varying vec3 vPosition;
                varying vec3 vNormal;
                
                uniform float time;
                uniform float colorMode;
                uniform vec3 mousePos;
                uniform vec3 cameraPos;
                
                // Noise function for organic movement
                vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
                vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
                
                float snoise(vec3 v) {
                    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
                    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
                    
                    vec3 i  = floor(v + dot(v, C.yyy));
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
                    
                    vec4 x = x_ *ns.x + ns.yyyy;
                    vec4 y = y_ *ns.x + ns.yyyy;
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
                    p0 *= norm.x;
                    p1 *= norm.y;
                    p2 *= norm.z;
                    p3 *= norm.w;
                    
                    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
                    m = m * m;
                    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
                }
                
                void main() {
                    vLife = life;
                    vPosition = position;
                    
                    // Enhanced color modes
                    vec3 baseColor = color;
                    
                    if (colorMode == 1.0) {
                        // Rainbow wave
                        baseColor = vec3(
                            0.5 + 0.5 * sin(time + position.x * 0.01),
                            0.5 + 0.5 * sin(time + position.y * 0.01 + 2.094),
                            0.5 + 0.5 * sin(time + position.z * 0.01 + 4.188)
                        );
                    } else if (colorMode == 2.0) {
                        // Distance-based
                        float dist = length(position);
                        baseColor = vec3(
                            0.5 + 0.5 * sin(dist * 0.02 + time),
                            0.5 + 0.5 * cos(dist * 0.02 + time * 1.5),
                            0.8 + 0.2 * sin(dist * 0.01 + time * 2.0)
                        );
                    } else if (colorMode == 3.0) {
                        // Noise-based organic colors
                        float noise1 = snoise(position * 0.01 + time * 0.1);
                        float noise2 = snoise(position * 0.015 + time * 0.05);
                        baseColor = vec3(
                            0.5 + 0.5 * noise1,
                            0.5 + 0.5 * noise2,
                            0.5 + 0.5 * sin(noise1 + noise2 + time)
                        );
                    } else if (colorMode == 4.0) {
                        // Plasma effect
                        float plasma = sin(position.x * 0.01 + time) * 
                                      cos(position.y * 0.01 + time * 1.3) * 
                                      sin(position.z * 0.01 + time * 0.7);
                        baseColor = vec3(
                            0.5 + 0.5 * plasma,
                            0.5 + 0.5 * cos(plasma + time),
                            0.5 + 0.5 * sin(plasma * 2.0 + time)
                        );
                    } else if (colorMode == 5.0) {
                        // Energy field
                        float energy = length(velocity) * 10.0 + life;
                        baseColor = mix(
                            vec3(0.1, 0.1, 0.8),
                            vec3(1.0, 0.3, 0.1),
                            energy
                        );
                    } else if (colorMode == 6.0) {
                        // Mouse proximity
                        float distToMouse = distance(position, mousePos);
                        float proximity = 1.0 - clamp(distToMouse / 200.0, 0.0, 1.0);
                        baseColor = mix(color, vec3(1.0, 0.5, 0.2), proximity);
                    }
                    
                    vColor = baseColor;
                    
                    // Add noise displacement for organic movement
                    vec3 noisePos = position + snoise(position * 0.005 + time * 0.1) * 10.0;
                    
                    // Pulsing based on life/energy
                    float pulse = 0.8 + 0.4 * sin(time * 3.0 + life * 6.28);
                    
                    vec4 mvPosition = modelViewMatrix * vec4(noisePos, 1.0);
                    
                    // Size based on distance and life
                    float finalSize = size * pulse * (300.0 / -mvPosition.z);
                    gl_PointSize = finalSize;
                    
                    // Calculate normal for lighting
                    vNormal = normalize(normalMatrix * normalize(position));
                    
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vLife;
                varying vec3 vPosition;
                varying vec3 vNormal;
                
                uniform float time;
                uniform vec3 cameraPos;
                
                void main() {
                    // Enhanced particle shape
                    vec2 center = gl_PointCoord - vec2(0.5);
                    float dist = length(center);
                    
                    if (dist > 0.5) discard;
                    
                    // Soft edges with multiple layers
                    float alpha1 = 1.0 - smoothstep(0.0, 0.5, dist);
                    float alpha2 = 1.0 - smoothstep(0.0, 0.3, dist);
                    float alpha3 = 1.0 - smoothstep(0.0, 0.1, dist);
                    
                    // Create ring effect
                    float ring = smoothstep(0.2, 0.25, dist) * smoothstep(0.5, 0.45, dist);
                    
                    // Combine alphas for depth
                    float finalAlpha = alpha1 * 0.3 + alpha2 * 0.4 + alpha3 * 0.8 + ring * 0.6;
                    
                    // Energy glow effect
                    float glow = sin(time * 2.0 + vLife * 6.28) * 0.3 + 0.7;
                    
                    // Distance-based dimming for depth
                    float distanceFade = 1.0 / (1.0 + length(vPosition - cameraPos) * 0.001);
                    
                    vec3 finalColor = vColor * glow * distanceFade;
                    finalAlpha *= distanceFade;
                    
                    gl_FragColor = vec4(finalColor, finalAlpha);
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
    }
    
    addDynamicLights() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
        this.scene.add(ambientLight);
        
        // Multiple colored point lights that move
        this.lights = [];
        const lightColors = [0xff4444, 0x44ff44, 0x4444ff, 0xff44ff];
        
        for (let i = 0; i < 4; i++) {
            const light = new THREE.PointLight(lightColors[i], 1, 500);
            light.position.set(
                Math.cos(i * Math.PI / 2) * 200,
                Math.sin(i * Math.PI / 2) * 200,
                Math.sin(i) * 100
            );
            this.lights.push(light);
            this.scene.add(light);
        }
    }
    
    setupPostProcessing() {
        // Note: This would require additional imports for post-processing
        // For now, we'll keep the basic renderer
        // In a full implementation, you'd add:
        // - Bloom pass for glow effects
        // - Depth of field
        // - Film grain
        // - Color correction
    }
    
    setupEventListeners() {
        // Mouse movement with raycasting for accurate 3D positioning
        document.addEventListener('mousemove', (event) => {
            this.mouseTarget.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouseTarget.y = -(event.clientY / window.innerHeight) * 2 + 1;
            
            // Convert to 3D world coordinates
            this.raycaster.setFromCamera(this.mouseTarget, this.camera);
            const intersectPoint = this.raycaster.ray.at(this.camera.position.z - 400);
            this.mouseWorld.copy(intersectPoint);
        });
        
        // Enhanced mouse wheel with smooth zoom
        let targetZoom = this.camera.position.z;
        document.addEventListener('wheel', (event) => {
            targetZoom += event.deltaY * 0.5;
            targetZoom = Math.max(200, Math.min(800, targetZoom));
        });
        
        // Smooth zoom animation
        const smoothZoom = () => {
            this.camera.position.z += (targetZoom - this.camera.position.z) * 0.1;
            requestAnimationFrame(smoothZoom);
        };
        smoothZoom();
        
        // Enhanced drag controls with momentum
        let isDragging = false;
        let previousMousePosition = { x: 0, y: 0 };
        let rotationVelocity = { x: 0, y: 0 };
        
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
                
                rotationVelocity.x = deltaMove.y * 0.01;
                rotationVelocity.y = deltaMove.x * 0.01;
                
                this.particleSystem.rotation.x += rotationVelocity.x;
                this.particleSystem.rotation.y += rotationVelocity.y;
                
                previousMousePosition = { x: event.clientX, y: event.clientY };
            }
        });
        
        document.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        // Apply momentum when not dragging
        const applyMomentum = () => {
            if (!isDragging) {
                this.particleSystem.rotation.x += rotationVelocity.x;
                this.particleSystem.rotation.y += rotationVelocity.y;
                
                // Damping
                rotationVelocity.x *= 0.95;
                rotationVelocity.y *= 0.95;
            }
            requestAnimationFrame(applyMomentum);
        };
        applyMomentum();
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            
            // Update shader uniforms
            if (this.particleSystem) {
                this.particleSystem.material.uniforms.resolution.value.set(
                    window.innerWidth, 
                    window.innerHeight
                );
            }
        });
    }
    
    setupControls() {
        // Add new color modes to the max
        this.maxColorModes = 7;
        
        // Existing controls + new ones for enhanced features
        // ... (previous control setup code would go here)
        
        // Add controls for new features like:
        // - Physics strength
        // - Noise intensity  
        // - Light animation speed
        // - Post-processing effects
    }
    
    updatePhysics(deltaTime) {
        const positions = this.particles.attributes.position.array;
        const velocityAttr = this.particles.attributes.velocity.array;
        
        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;
            
            // Reset forces
            this.forces[i].set(0, 0, 0);
            
            // Current position
            const currentPos = new THREE.Vector3(
                positions[i3],
                positions[i3 + 1], 
                positions[i3 + 2]
            );
            
            // Mouse attraction force
            const mouseForce = this.mouseWorld.clone().sub(currentPos);
            const mouseDistance = mouseForce.length();
            
            if (mouseDistance < 300) {
                mouseForce.normalize();
                const strength = (300 - mouseDistance) / 300 * this.mouseInfluence * 0.1;
                this.forces[i].add(mouseForce.multiplyScalar(strength));
            }
            
            // Spring force back to original position
            const originalPos = this.originalPositions[i];
            const springForce = new THREE.Vector3(
                originalPos.x - currentPos.x,
                originalPos.y - currentPos.y, 
                originalPos.z - currentPos.z
            );
            springForce.multiplyScalar(0.05); // Spring constant
            this.forces[i].add(springForce);
            
            // Damping
            const damping = this.velocities[i].clone().multiplyScalar(-0.02);
            this.forces[i].add(damping);
            
            // Update acceleration (F = ma, assuming mass = 1)
            this.accelerations[i].copy(this.forces[i]);
            
            // Update velocity
            this.velocities[i].add(this.accelerations[i].clone().multiplyScalar(deltaTime));
            
            // Update position
            positions[i3] += this.velocities[i].x * deltaTime;
            positions[i3 + 1] += this.velocities[i].y * deltaTime;
            positions[i3 + 2] += this.velocities[i].z * deltaTime;
            
            // Update velocity attribute for shader
            velocityAttr[i3] = this.velocities[i].x;
            velocityAttr[i3 + 1] = this.velocities[i].y;
            velocityAttr[i3 + 2] = this.velocities[i].z;
        }
        
        this.particles.attributes.position.needsUpdate = true;
        this.particles.attributes.velocity.needsUpdate = true;
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const deltaTime = this.clock.getDelta();
        this.time += deltaTime;
        
        // Update physics
        this.updatePhysics(deltaTime);
        
        // Animate lights
        this.lights.forEach((light, index) => {
            const angle = this.time * 0.5 + index * Math.PI / 2;
            light.position.x = Math.cos(angle) * 200;
            light.position.y = Math.sin(angle * 1.3) * 200;
            light.position.z = Math.sin(angle * 0.7) * 100;
        });
        
        // Update shader uniforms
        if (this.particleSystem && this.particleSystem.material.uniforms) {
            this.particleSystem.material.uniforms.time.value = this.time;
            this.particleSystem.material.uniforms.mousePos.value.copy(this.mouseWorld);
            this.particleSystem.material.uniforms.cameraPos.value.copy(this.camera.position);
        }
        
        // Auto-rotate with variable speed
        this.particleSystem.rotation.y += Math.sin(this.time * 0.1) * 0.001 + 0.002;
        
        // Render the scene
        this.renderer.render(this.scene, this.camera);
    }
}

// Note: To use this enhanced version, you'd replace the script.js import
// window.addEventListener('load', () => {
//     new EnhancedParticleSphere();
// });
