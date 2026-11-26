import * as THREE from 'three';
import './style.css';

const mount = document.querySelector('#scene');
const isMobile = window.matchMedia('(max-width: 700px)').matches;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x070810, 0.055);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(0, 0, 9);

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMobile, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(mount.clientWidth, mount.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
mount.appendChild(renderer.domElement);

const group = new THREE.Group();
scene.add(group);

const coreGeometry = new THREE.IcosahedronGeometry(1.62, 2);
const coreMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x111c35, metalness: 0.82, roughness: 0.19,
  transmission: 0.08, thickness: 1.2, clearcoat: 1, clearcoatRoughness: 0.12,
  emissive: 0x071b45, emissiveIntensity: 0.65, flatShading: true
});
const core = new THREE.Mesh(coreGeometry, coreMaterial);
group.add(core);

const wire = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.68, 2)),
  new THREE.LineBasicMaterial({ color: 0x71dfff, transparent: true, opacity: 0.52 })
);
group.add(wire);

const inner = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.78, 1),
  new THREE.MeshBasicMaterial({ color: 0x6ceaff, wireframe: true, transparent: true, opacity: 0.22 })
);
group.add(inner);

const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x9c79ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
const ring = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.009, 8, 180), ringMaterial);
ring.rotation.set(1.18, 0.2, -0.32);
group.add(ring);
const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.006, 8, 180), new THREE.MeshBasicMaterial({ color: 0x4ddfff, transparent: true, opacity: 0.35 }));
ring2.rotation.set(0.35, 1.05, 0.8);
group.add(ring2);

const particleCount = isMobile ? 650 : 1250;
const positions = new Float32Array(particleCount * 3);
const colors = new Float32Array(particleCount * 3);
const colorA = new THREE.Color(0x4ce6ff);
const colorB = new THREE.Color(0x9876ff);
for (let i = 0; i < particleCount; i++) {
  const radius = 3.1 + Math.random() * 7.5;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
  positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
  positions[i * 3 + 2] = radius * Math.cos(phi);
  const c = colorA.clone().lerp(colorB, Math.random());
  colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
}
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({
  size: isMobile ? 0.018 : 0.023, vertexColors: true, transparent: true, opacity: 0.82, sizeAttenuation: true
}));
scene.add(particles);

const ambient = new THREE.AmbientLight(0x7894ff, 1.5);
scene.add(ambient);
const keyLight = new THREE.PointLight(0x45dfff, 38, 14);
keyLight.position.set(3, 3, 4); scene.add(keyLight);
const violetLight = new THREE.PointLight(0x8655ff, 42, 12);
violetLight.position.set(-4, -2, 1); scene.add(violetLight);

const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
window.addEventListener('pointermove', (event) => {
  pointer.targetX = (event.clientX / window.innerWidth - 0.5) * 2;
  pointer.targetY = (event.clientY / window.innerHeight - 0.5) * 2;
}, { passive: true });

let scrollProgress = 0;
window.addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollProgress = max > 0 ? window.scrollY / max : 0;
}, { passive: true });

const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();
  pointer.x += (pointer.targetX - pointer.x) * 0.035;
  pointer.y += (pointer.targetY - pointer.y) * 0.035;

  group.rotation.y = t * 0.12 + pointer.x * 0.24;
  group.rotation.x = Math.sin(t * 0.22) * 0.12 + pointer.y * 0.16;
  group.position.y = Math.sin(t * 0.55) * 0.12 - scrollProgress * 0.9;
  core.rotation.y = -t * 0.08;
  wire.rotation.copy(core.rotation);
  inner.rotation.x = t * 0.16;
  inner.rotation.y = -t * 0.2;
  ring.rotation.z += 0.0018;
  ring2.rotation.x += 0.0008;
  particles.rotation.y = t * 0.012 + pointer.x * 0.025;
  particles.rotation.x = pointer.y * 0.018;
  camera.position.x += (pointer.x * 0.24 - camera.position.x) * 0.018;
  camera.position.y += (-pointer.y * 0.18 - camera.position.y) * 0.018;
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

const resize = () => {
  const width = mount.clientWidth;
  const height = mount.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
};
new ResizeObserver(resize).observe(mount);

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('is-visible');
  });
}, { threshold: 0.14 });
document.querySelectorAll('.section-kicker, .intro-layout, .feature-frame, .signals-heading, .signal, .closing h2, .closing-overline').forEach((el) => observer.observe(el));

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) { event.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});

window.addEventListener('beforeunload', () => {
  renderer.dispose();
  coreGeometry.dispose();
  coreMaterial.dispose();
});
