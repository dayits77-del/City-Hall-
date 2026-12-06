import * as THREE from 'three';

export interface MaterialPalette {
  grass: THREE.MeshStandardMaterial;
  grassAlt: THREE.MeshStandardMaterial;
  sand: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  hill: THREE.MeshStandardMaterial;
  snowCap: THREE.MeshStandardMaterial;
  dirtRoad: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  avenueAsphalt: THREE.MeshStandardMaterial;
  highwayAsphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  laneWhite: THREE.MeshStandardMaterial;
  medianAmber: THREE.MeshStandardMaterial;
  railBallast: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  railSleeper: THREE.MeshStandardMaterial;
  metroTube: THREE.MeshStandardMaterial;
  metroNode: THREE.MeshStandardMaterial;
  waterPipe: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  glassBlue: THREE.MeshStandardMaterial;
  glassCyan: THREE.MeshStandardMaterial;
  litWindow: THREE.MeshStandardMaterial;
  resWall1: THREE.MeshStandardMaterial;
  resWall2: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  comAccent: THREE.MeshStandardMaterial;
  comWall: THREE.MeshStandardMaterial;
  indBrick: THREE.MeshStandardMaterial;
  indYellow: THREE.MeshStandardMaterial;
  farmSoil: THREE.MeshStandardMaterial;
  cropGreen: THREE.MeshStandardMaterial;
  cropGold: THREE.MeshStandardMaterial;
  portCrane: THREE.MeshStandardMaterial;
  containerRed: THREE.MeshStandardMaterial;
  containerTeal: THREE.MeshStandardMaterial;
  containerAmber: THREE.MeshStandardMaterial;
  solarBlue: THREE.MeshStandardMaterial;
  turbineWhite: THREE.MeshStandardMaterial;
  policeBlue: THREE.MeshStandardMaterial;
  fireRed: THREE.MeshStandardMaterial;
  schoolPurple: THREE.MeshStandardMaterial;
  stadiumTurf: THREE.MeshStandardMaterial;
  trafficGreen: THREE.MeshStandardMaterial;
  trafficAmber: THREE.MeshStandardMaterial;
  trafficRed: THREE.MeshStandardMaterial;
  fireGlow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialPalette(): MaterialPalette {
  const created: THREE.Material[] = [];
  const mat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({
      flatShading: true,
      ...params,
    });
    created.push(m);
    return m;
  };

  return {
    grass: mat({ color: 0x67a855, roughness: 0.9, metalness: 0.0 }),
    grassAlt: mat({ color: 0x5d9a4c, roughness: 0.9, metalness: 0.0 }),
    sand: mat({ color: 0xe3d2a8, roughness: 0.92, metalness: 0.0 }),
    water: mat({ color: 0x2a85ab, roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.9 }),
    hill: mat({ color: 0x7b878c, roughness: 0.88, metalness: 0.05 }),
    snowCap: mat({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.0 }),
    dirtRoad: mat({ color: 0x9c744f, roughness: 0.95, metalness: 0.0 }),
    asphalt: mat({ color: 0x334155, roughness: 0.85, metalness: 0.05 }),
    avenueAsphalt: mat({ color: 0x1e293b, roughness: 0.8, metalness: 0.08 }),
    highwayAsphalt: mat({ color: 0x0f172a, roughness: 0.75, metalness: 0.1 }),
    sidewalk: mat({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.0 }),
    laneWhite: mat({ color: 0xf8fafc, roughness: 0.6, metalness: 0.0 }),
    medianAmber: mat({ color: 0xf59e0b, roughness: 0.5, metalness: 0.1 }),
    railBallast: mat({ color: 0x64748b, roughness: 0.95, metalness: 0.0 }),
    railSteel: mat({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.85 }),
    railSleeper: mat({ color: 0x5c4033, roughness: 0.9, metalness: 0.0 }),
    metroTube: mat({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.4 }),
    metroNode: mat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8, roughness: 0.25, metalness: 0.5 }),
    waterPipe: mat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.35 }),
    foliageLight: mat({ color: 0x4ca64c, roughness: 0.82, metalness: 0.0 }),
    foliageDark: mat({ color: 0x2f7d44, roughness: 0.85, metalness: 0.0 }),
    trunk: mat({ color: 0x6d4c3d, roughness: 0.92, metalness: 0.0 }),
    concrete: mat({ color: 0xdbe2ea, roughness: 0.78, metalness: 0.05 }),
    darkSteel: mat({ color: 0x3f4c5c, roughness: 0.42, metalness: 0.72 }),
    glassBlue: mat({ color: 0x38bdf8, roughness: 0.14, metalness: 0.75 }),
    glassCyan: mat({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.25, roughness: 0.16, metalness: 0.65 }),
    litWindow: mat({ color: 0x7dd3fc, emissive: 0xfde047, emissiveIntensity: 0.0, roughness: 0.25, metalness: 0.4 }),
    resWall1: mat({ color: 0xf6efe4, roughness: 0.82, metalness: 0.0 }),
    resWall2: mat({ color: 0xe6d7c3, roughness: 0.78, metalness: 0.04 }),
    roofRed: mat({ color: 0xc85a44, roughness: 0.72, metalness: 0.05 }),
    roofSlate: mat({ color: 0x475569, roughness: 0.68, metalness: 0.15 }),
    comAccent: mat({ color: 0x2563eb, roughness: 0.45, metalness: 0.35 }),
    comWall: mat({ color: 0xe2e8f0, roughness: 0.6, metalness: 0.2 }),
    indBrick: mat({ color: 0xb45309, roughness: 0.82, metalness: 0.08 }),
    indYellow: mat({ color: 0xf59e0b, roughness: 0.5, metalness: 0.25 }),
    farmSoil: mat({ color: 0x7c5838, roughness: 0.94, metalness: 0.0 }),
    cropGreen: mat({ color: 0x84cc16, roughness: 0.85, metalness: 0.0 }),
    cropGold: mat({ color: 0xeab308, roughness: 0.85, metalness: 0.0 }),
    portCrane: mat({ color: 0xea580c, roughness: 0.42, metalness: 0.55 }),
    containerRed: mat({ color: 0xdc2626, roughness: 0.6, metalness: 0.2 }),
    containerTeal: mat({ color: 0x0d9488, roughness: 0.6, metalness: 0.2 }),
    containerAmber: mat({ color: 0xd97706, roughness: 0.6, metalness: 0.2 }),
    solarBlue: mat({ color: 0x1d4ed8, roughness: 0.2, metalness: 0.78 }),
    turbineWhite: mat({ color: 0xf8fafc, roughness: 0.45, metalness: 0.2 }),
    policeBlue: mat({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.35 }),
    fireRed: mat({ color: 0xdc2626, roughness: 0.45, metalness: 0.3 }),
    schoolPurple: mat({ color: 0x7c3aed, roughness: 0.5, metalness: 0.25 }),
    stadiumTurf: mat({ color: 0x16a34a, roughness: 0.85, metalness: 0.0 }),
    trafficGreen: mat({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45, roughness: 0.4, metalness: 0.1 }),
    trafficAmber: mat({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.1 }),
    trafficRed: mat({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.65, roughness: 0.4, metalness: 0.1 }),
    fireGlow: mat({ color: 0xf97316, emissive: 0xef4444, emissiveIntensity: 1.2, roughness: 0.35, metalness: 0.0 }),
    dispose: () => {
      for (const m of created) m.dispose();
    },
  };
}
