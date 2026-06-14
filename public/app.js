import * as THREE from "https://unpkg.com/three@0.165.0/build/three.module.js";

const canvas = document.querySelector("#love-canvas");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 2.4, 8.2);

const ambient = new THREE.HemisphereLight(0xffe8c4, 0x220915, 2.6);
scene.add(ambient);

const key = new THREE.DirectionalLight(0xffffff, 3.2);
key.position.set(4, 6, 4);
scene.add(key);

const blush = new THREE.PointLight(0xff477f, 10, 14);
blush.position.set(-3.8, 2.2, 2.8);
scene.add(blush);

const mint = new THREE.PointLight(0x16f0d4, 4.8, 12);
mint.position.set(3.6, 1.4, 2.6);
scene.add(mint);

const root = new THREE.Group();
scene.add(root);

const state = {
  closeness: 0.58,
  pulseRequested: false,
  pulseProgress: 1,
  mouseX: 0,
  mouseY: 0
};

const texasMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xff477f,
  roughness: 0.34,
  metalness: 0.02,
  clearcoat: 0.55,
  clearcoatRoughness: 0.18
});

const californiaMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x16b8a4,
  roughness: 0.34,
  metalness: 0.02,
  clearcoat: 0.55,
  clearcoatRoughness: 0.18
});

const smallHeartMaterial = new THREE.MeshStandardMaterial({
  color: 0xffb357,
  emissive: 0x4d1d10,
  emissiveIntensity: 0.55,
  roughness: 0.45
});

function createHeartShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.25);
  shape.bezierCurveTo(0, 0.55, -0.52, 0.62, -0.54, 0.18);
  shape.bezierCurveTo(-0.58, -0.28, 0, -0.55, 0, -0.72);
  shape.bezierCurveTo(0, -0.55, 0.58, -0.28, 0.54, 0.18);
  shape.bezierCurveTo(0.52, 0.62, 0, 0.55, 0, 0.25);
  return shape;
}

function makeHeart(material, depth = 0.18) {
  const geometry = new THREE.ExtrudeGeometry(createHeartShape(), {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.035,
    bevelThickness: 0.035
  });
  geometry.center();
  return new THREE.Mesh(geometry, material);
}

const texas = new THREE.Group();
const texasHeart = makeHeart(texasMaterial, 0.32);
texasHeart.scale.setScalar(1.18);
texas.add(texasHeart);

const california = new THREE.Group();
const californiaHeart = makeHeart(californiaMaterial, 0.32);
californiaHeart.scale.setScalar(1.18);
california.add(californiaHeart);

root.add(texas, california);

function makeLabel(text, fill) {
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 512;
  labelCanvas.height = 180;
  const ctx = labelCanvas.getContext("2d");
  ctx.clearRect(0, 0, labelCanvas.width, labelCanvas.height);
  ctx.fillStyle = fill;
  ctx.font = "800 64px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 90);

  const texture = new THREE.CanvasTexture(labelCanvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.4, 0.84, 1);
  return sprite;
}

const txLabel = makeLabel("Hersh", "#ffb357");
txLabel.position.set(0, -1.28, 0);
texas.add(txLabel);

const caLabel = makeLabel("Ananya", "#16f0d4");
caLabel.position.set(0, -1.28, 0);
california.add(caLabel);

const connectionMaterial = new THREE.MeshBasicMaterial({
  color: 0xffb357,
  transparent: true,
  opacity: 0.42
});
const connection = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 16), connectionMaterial);
root.add(connection);

const pulse = new THREE.Mesh(
  new THREE.SphereGeometry(0.13, 24, 16),
  new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffb357,
    emissiveIntensity: 1.8,
    roughness: 0.25
  })
);
pulse.visible = false;
root.add(pulse);

const floaters = [];
for (let i = 0; i < 34; i += 1) {
  const heart = makeHeart(smallHeartMaterial, 0.08);
  heart.scale.setScalar(0.08 + Math.random() * 0.12);
  heart.position.set(
    (Math.random() - 0.5) * 9,
    (Math.random() - 0.5) * 5.4,
    -1.4 - Math.random() * 2.8
  );
  heart.userData = {
    speed: 0.35 + Math.random() * 0.55,
    drift: Math.random() * Math.PI * 2,
    baseY: heart.position.y
  };
  root.add(heart);
  floaters.push(heart);
}

const ringMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.18,
  side: THREE.DoubleSide
});
const rings = [];
for (let i = 0; i < 3; i += 1) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.8 + i * 0.45, 1.81 + i * 0.45, 100), ringMaterial.clone());
  ring.rotation.x = Math.PI / 2;
  ring.userData.offset = i / 3;
  root.add(ring);
  rings.push(ring);
}

function updateConnection() {
  const start = texas.position;
  const end = california.position;
  const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();

  connection.position.copy(midpoint);
  connection.scale.set(1, length, 1);
  connection.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
}

function setCloseness(value) {
  state.closeness = value;
  const distance = 4.8 - value * 2.25;
  texas.position.x = -distance / 2;
  california.position.x = distance / 2;
  texas.position.y = Math.sin(value * Math.PI) * 0.22;
  california.position.y = Math.sin(value * Math.PI) * 0.22;
  updateConnection();
}

setCloseness(state.closeness);

function resize() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const isMobile = width < 720;
  camera.position.z = isMobile ? 9.8 : 8.2;
  root.scale.setScalar(isMobile ? 0.78 : 1);
  root.position.y = isMobile ? -0.38 : 0;
  txLabel.visible = !isMobile;
  caLabel.visible = !isMobile;
  camera.updateProjectionMatrix();
}

function animate(now) {
  const seconds = now * 0.001;
  resize();

  root.rotation.y = Math.sin(seconds * 0.25) * 0.13 + state.mouseX * 0.08;
  root.rotation.x = -0.08 + state.mouseY * 0.04;

  texas.rotation.y = seconds * 0.35;
  texas.rotation.z = Math.sin(seconds * 1.3) * 0.045;
  california.rotation.y = -seconds * 0.35;
  california.rotation.z = -Math.sin(seconds * 1.2) * 0.045;

  connection.material.opacity = 0.28 + Math.sin(seconds * 2.1) * 0.09 + state.closeness * 0.18;

  floaters.forEach((heart, index) => {
    heart.position.y = heart.userData.baseY + Math.sin(seconds * heart.userData.speed + heart.userData.drift) * 0.32;
    heart.position.x += Math.sin(seconds * 0.3 + index) * 0.0008;
    heart.rotation.z = seconds * heart.userData.speed;
    heart.rotation.y = Math.sin(seconds * 0.7 + index) * 0.4;
  });

  rings.forEach((ring) => {
    const scale = 0.88 + ((seconds * 0.16 + ring.userData.offset) % 1) * 0.42;
    ring.scale.set(scale, scale, scale);
    ring.material.opacity = (1.15 - scale) * 0.22;
  });

  if (state.pulseRequested) {
    state.pulseRequested = false;
    state.pulseProgress = 0;
    pulse.visible = true;
  }

  if (state.pulseProgress < 1) {
    state.pulseProgress += 0.012;
    const eased = 1 - Math.pow(1 - state.pulseProgress, 3);
    pulse.position.lerpVectors(texas.position, california.position, eased);
    pulse.position.y += Math.sin(eased * Math.PI) * 0.75;
    pulse.scale.setScalar(1 + Math.sin(eased * Math.PI) * 0.8);
  } else {
    pulse.visible = false;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

const distanceSlider = document.querySelector("#distance-slider");
const distanceCaption = document.querySelector("#distance-caption");

distanceSlider?.addEventListener("input", (event) => {
  const value = Number(event.target.value) / 100;
  setCloseness(value);
  if (distanceCaption) {
    if (value > 0.82) distanceCaption.textContent = "Basically in each other's arms.";
    else if (value > 0.56) distanceCaption.textContent = "Still long distance, still locked in.";
    else distanceCaption.textContent = "Far on the map, close in the heart.";
  }
});

document.addEventListener("pointermove", (event) => {
  state.mouseX = (event.clientX / window.innerWidth - 0.5) * 2;
  state.mouseY = (event.clientY / window.innerHeight - 0.5) * 2;
});

function showToast(message) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 1800);
}

document.querySelector("#send-pulse")?.addEventListener("click", () => {
  state.pulseRequested = true;
  showToast("Signal sent to Ananya.");
});

const watchLines = {
  island: "We laugh and talk about how dumb these guys are for the things they are doing to each other.",
  obsession: "NO NO NO NO NO NO. This movie actually scared the shit out of me.",
  truth: "I am so happy we did this. I literally can't stop smiling."
};

document.querySelectorAll(".mode-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const mode = button.dataset.mode || "island";
    const stage = document.querySelector("#watch-stage");
    const line = document.querySelector("#watch-line");
    stage?.classList.remove("obsession", "truth");
    if (mode !== "island") stage?.classList.add(mode);
    if (line) line.textContent = watchLines[mode];
  });
});

const reasons = [
  "I love how being with you feels easy and I can just tell you everything on my mind.",
  "I love that your ambition is huge and you always want to work harder and achieve more.",
  "I love how you always make me feel included by telling me about your day and asking about mine and sharing your thoughts and feelings with me.",
  "I love how red my cheeks get when I see your name pop up on my phone, and how you always want to tell me about how much think of me.",
];

document.querySelectorAll(".reason-card").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".reason-card").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const text = document.querySelector("#reason-text");
    if (text) text.textContent = reasons[Number(button.dataset.reason || 0)];
  });
});

const photos = [
  "/pictures/1.jpg",
  "/pictures/2.jpg",
  "/pictures/3-1.jpg",
  "/pictures/3-2.jpg",
  "/pictures/4.jpg",
  "/pictures/5.jpg",
  "/pictures/6.jpg",
  "/pictures/7.jpg",
  "/pictures/8.jpg",
  "/pictures/9.jpg",
  "/pictures/10.png",
  "/pictures/11.png"
];

const photoTrack = document.querySelector("#photo-track");
if (photoTrack) {
  photoTrack.innerHTML = [...photos, ...photos].map((src, index) => (
    `<img src="${src}" alt="A memory from us ${index + 1}" loading="lazy" />`
  )).join("");
}

document.querySelector("#confetti-button")?.addEventListener("click", () => {
  const colors = ["#f06f91", "#ffb184", "#62a68e", "#5c8dc9", "#802b4b"];
  for (let i = 0; i < 54; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--x", `${(Math.random() - 0.5) * 160}px`);
    piece.style.animationDelay = `${Math.random() * 0.32}s`;
    document.body.append(piece);
    window.setTimeout(() => piece.remove(), 2300);
  }
  showToast("Happy one month, my little princess.");
});

requestAnimationFrame(animate);
