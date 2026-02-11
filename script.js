import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/* -------------------------------------------------------------------------------- */
/* ---------- SETUP THE SCENE, CAMERA, RENDERER, AND LIGHTING --------------------- */
/* -------------------------------------------------------------------------------- */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('canvas-container').appendChild(renderer.domElement);

/* ---------- ADD ORBIT CONTROLS FOR CAMERA INTERACTION --------------------------- */
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.update();

/* ---------- ADD POINT AND AMBIENT LIGHTING TO THE SCENE ------------------------- */
const pointLight = new THREE.PointLight(0xffffff, 4, 300);
pointLight.position.set(0, 0, 0);
scene.add(pointLight);

const ambientLight = new THREE.AmbientLight(0xffffff, 1.0);
scene.add(ambientLight);

/* -------------------------------------------------------------------------------- */
/* ---------- CREATE THE STARS AND ADD THEM TO THE SCENE -------------------------- */
/* -------------------------------------------------------------------------------- */
function createStars() {
  const starGeometry = new THREE.BufferGeometry();
  const starCount = 10000;
  const starPositions = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    const [x, y, z] = [(Math.random() - 0.5) * 2000, (Math.random() - 0.5) * 2000, (Math.random() - 0.5) * 2000];
    starPositions.set([x, y, z], i * 3);
  }

  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: 1 }));
  scene.add(stars);
}

createStars();

/* -------------------------------------------------------------------------------- */
/* ---------- LOAD THE SUN TEXTURE AND ADD IT TO THE SCENE ------------------------ */
/* -------------------------------------------------------------------------------- */
function createSun() {
  const sunTexture = new THREE.TextureLoader().load('./assets/textures/sun.jpg');
  const sunMaterial = new THREE.MeshBasicMaterial({ map: sunTexture });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(6, 64, 64), sunMaterial);
  scene.add(sun);
}

createSun();

/* -------------------------------------------------------------------------------- */
/* ---------- LOAD THE PLANETS AND ADD THEM TO THE SCENE -------------------------- */
/* -------------------------------------------------------------------------------- */
function loadPlanets() {
  fetch('./planets.json')
    .then(response => response.json())
    .then(data => {
      const planetMeshes = [];
      const orbits = [];

      data.Planets.forEach((planet) => {
        const orbit = new THREE.Object3D();
        scene.add(orbit);
        orbits.push(orbit);

        const planetTexture = new THREE.TextureLoader().load(planet.texture);
        const planetMaterial = new THREE.MeshBasicMaterial({ map: planetTexture });
        const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(planet.size, 64, 64), planetMaterial);
        planetMesh.position.set(planet.distance, 0, 0);
        orbit.add(planetMesh);

        planetMeshes.push({ mesh: planetMesh, data: planet });

        if (planet.name === 'Saturn') {
          const saturnRings = new THREE.Mesh(
            new THREE.RingGeometry(4.5, 7, 64),
            new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load('./assets/textures/saturn_rings.jpg'), side: THREE.DoubleSide })
          );
          saturnRings.rotation.x = Math.PI / 2;
          planetMesh.add(saturnRings);
        }
      });

      setupClickEvent(planetMeshes);
      animatePlanets(planetMeshes, orbits);
    })
    .catch(error => console.error('Error loading planet data:', error));
}

loadPlanets();

/* -------------------------------------------------------------------------------- */
/* ---------- SETUP CLICK EVENT AND LOAD PLANET INFORMATION ----------------------- */
/* -------------------------------------------------------------------------------- */
function setupClickEvent(planetMeshes) {
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const popup = document.createElement('div');
  popup.classList.add('popup');
  document.body.appendChild(popup);

  window.addEventListener('click', (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(planetMeshes.map(({ mesh }) => mesh));
    if (intersects.length > 0) {
      const planet = planetMeshes.find(({ mesh }) => mesh === intersects[0].object).data;
      popup.style.display = 'block';
      popup.style.left = `${event.clientX + 15}px`;
      popup.style.top = `${event.clientY + 15}px`;
      popup.classList.add('show');
      popup.innerHTML = `
        <h2>${planet.name}</h2>
        <p>${planet.description}</p>
        <img src="${planet.image}" alt="${planet.name}" class="popup-image">
        <div class="buttons">
          <a href="${planet.info}" target="_blank">View on NASA</a>
          <button onclick="closePopup()">Close</button>
        </div>
      `;
    } else {
      popup.style.display = 'none';
      popup.classList.remove('show');
    }
  });
}

/* -------------------------------------------------------------------------------- */
/* ---------- ANIMATE AND UPDATE THE PLANET POSITIONS ----------------------------- */
/* -------------------------------------------------------------------------------- */
function animatePlanets(planetMeshes, orbits) {
  function animate() {
    requestAnimationFrame(animate);

    planetMeshes.forEach(({ mesh, data }, index) => {
      orbits[index].rotation.y += data.orbitSpeed;
      mesh.rotation.y += data.rotationSpeed;
    });

    controls.update();
    renderer.render(scene, camera);
  }

  camera.position.z = 60;
  animate();
}

/* -------------------------------------------------------------------------------- */
/* ---------- ADJUST THE BACKGROUND WHEN RESIZING THE WINDOW ---------------------- */
/* -------------------------------------------------------------------------------- */
window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
});
