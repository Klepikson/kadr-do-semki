import {
  ACESFilmicToneMapping, Color, HemisphereLight, PCFSoftShadowMap,
  SpotLight, SRGBColorSpace, Vector3, WebGLRenderer
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const modelUrl = new URL("./room.glb", import.meta.url);
const target = new Vector3(0, 1.15, -.48);
const presets = [
  ["window", "CameraFront", { main: 84, fill: 12, rim: 0, ambient: 1.15 }],
  ["front", "CameraFront", { main: 0, fill: 70, rim: 0, ambient: 1.15 }],
  ["angle", "CameraAngle", { main: 57, fill: 7, rim: 18, ambient: .75 }]
];

let roomModel;

function light(color, position, castsShadow = false) {
  const spot = new SpotLight(color, 0, 9, 1.03, .76, 2);
  spot.position.set(...position);
  spot.target.position.copy(target);
  spot.castShadow = castsShadow;
  if (castsShadow) {
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -.0003;
    spot.shadow.normalBias = .008;
  }
  return spot;
}

function loadRoom() {
  roomModel ??= new GLTFLoader().loadAsync(modelUrl.href).catch(error => {
    roomModel = undefined;
    throw error;
  });
  return roomModel;
}

export async function renderFrames({ rgb, side, brightness }) {
  // Loading precedes renderer creation so an unavailable asset leaves no GL context.
  const { scene } = await loadRoom();
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  const targets = [];
  try {
    renderer.setSize(540, 960, false);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    scene.background = new Color("#151921");

    const ambient = new HemisphereLight("#d9e7ff", "#765e51");
    const direction = side === "left" ? -1 : 1;
    const main = light("#d7e8ff", [direction * 1.48, 2.35, .68], true);
    const fill = light("#fff4e8", [.14, 2.21, 1.62]);
    const rim = light("#aa85ff", [.77, 1.90, -1.32]);
    targets.push(ambient, main, main.target, fill, fill.target, rim, rim.target);
    scene.add(...targets);

    scene.traverse(object => {
      if (!object.isMesh) return;
      object.receiveShadow = true;
      const isWall = /стена|пол|рейка/i.test(object.name);
      object.castShadow = !isWall;
      for (const material of [].concat(object.material)) {
        if (material.name === "Backdrop") {
          material.color.setRGB(...rgb.map(channel => .07 + .42 * channel ** 1.65));
        }
      }
    });

    const frames = {};
    for (const [name, cameraName, values] of presets) {
      const camera = scene.getObjectByName(cameraName);
      camera.aspect = 540 / 960;
      camera.updateProjectionMatrix();
      ambient.intensity = values.ambient;
      main.intensity = values.main * (1.11 - brightness * .28);
      main.color.set(name === "angle" ? "#ffb17a" : "#d7e8ff");
      main.position.x = direction * (name === "angle" ? -1.4 : 1.48);
      fill.intensity = values.fill;
      rim.intensity = values.rim;
      renderer.render(scene, camera);
      frames[name] = renderer.domElement.toDataURL("image/jpeg", .91);
    }
    return frames;
  } finally {
    scene.remove(...targets);
    for (const object of targets) if (object.isLight) object.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
