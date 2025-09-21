// Original Simple 3D Interactive Particle Sphere
// First implementation in response to: "can you make a 3d sphere with interactive particles"

class SimpleParticleSphere {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.particleSystem = null;
        
        // Simple properties
        this.particleCount = 10000;
        this.sphereRadius = 150;
        
        // Mouse tracking
        this.mouse = { x: 0, y: 0 };
        
        this.init();
        this.animate();
    }
    
    init() {
        console.log('Creating simple 3D interactive particle sphere...');
        
        // Create scene
        this.scene = new THREE.Scene();
        
        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.z = 300;
        
        // Create renderer
        this.renderer = new THREE.WebGLRenderer();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x000000);
        document.getElementById('container').appendChild(this.renderer.domElement);
        
        // Create particles
        this.createParticles();
        
        // Mouse tracking
        window.addEventListener('mousemove', (event) => {
            this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        });
        
        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }
    
    createParticles() {
        // Create geometry
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        
        // Create particles in sphere formation
        for (let i = 0; i < this.particleCount; i++) {
            // Random spherical distribution
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(Math.random() * 2 - 1);
            
            const x = this.sphereRadius * Math.sin(phi) * Math.cos(theta);
            const y = this.sphereRadius * Math.sin(phi) * Math.sin(theta);
            const z = this.sphereRadius * Math.cos(phi);
            
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            
            // Colorful particles
            colors[i * 3] = Math.random();     // Red
            colors[i * 3 + 1] = Math.random(); // Green
            colors[i * 3 + 2] = Math.random(); // Blue
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        
        // Simple material
        const material = new THREE.PointsMaterial({
            size: 2,
            vertexColors: true,
            transparent: true,
            opacity: 0.8
        });
        
        // Create particle system
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        
        // Store original positions for interaction
        this.originalPositions = [...positions];
    }
    
    updateParticles() {
        const positions = this.particleSystem.geometry.attributes.position.array;
        
        // Simple mouse interaction - particles move away from mouse
        const mouseX = this.mouse.x * 200;
        const mouseY = this.mouse.y * 200;
        
        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;
            
            // Get particle position
            const px = positions[i3];
            const py = positions[i3 + 1];
            const pz = positions[i3 + 2];
            
            // Calculate distance to mouse (projected to z=0 plane)
            const dx = px - mouseX;
            const dy = py - mouseY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // Apply repulsion if close to mouse
            if (distance < 100) {
                const force = (100 - distance) / 100;
                const pushX = (dx / distance) * force * 5;
                const pushY = (dy / distance) * force * 5;
                
                positions[i3] += pushX;
                positions[i3 + 1] += pushY;
            }
            
            // Slowly return to original position
            const originalX = this.originalPositions[i3];
            const originalY = this.originalPositions[i3 + 1];
            const originalZ = this.originalPositions[i3 + 2];
            
            positions[i3] += (originalX - positions[i3]) * 0.01;
            positions[i3 + 1] += (originalY - positions[i3 + 1]) * 0.01;
            positions[i3 + 2] += (originalZ - positions[i3 + 2]) * 0.01;
        }
        
        this.particleSystem.geometry.attributes.position.needsUpdate = true;
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        // Update particle interactions
        this.updateParticles();
        
        // Gentle rotation
        this.particleSystem.rotation.y += 0.005;
        this.particleSystem.rotation.x += 0.002;
        
        // Render
        this.renderer.render(this.scene, this.camera);
    }
}

// Create the sphere when page loads
window.addEventListener('load', () => {
    console.log('Creating simple interactive particle sphere...');
    new SimpleParticleSphere();
});
