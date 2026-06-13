import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import type { ProjectRecord, Space } from "../shared/types";

const MATERIALS: Record<string, string> = {
  majlis: "#f0b77a",
  living: "#8bcf88",
  dining: "#dec66f",
  kitchen: "#83b8e8",
  bedroom: "#b99de8",
  master_bedroom: "#9f7ee0",
  bathroom: "#74cbd3",
  maid: "#bfa889",
  laundry: "#aaaaaa",
  circulation: "#dfd6c9",
  stairs: "#8a5d2e",
  elevator: "#777777",
  parking: "#9ea7b3",
  garden: "#6fb35a",
  entrance: "#ead27a"
};

type ViewMode = "exterior" | "dollhouse" | "floor";

interface Model3DProps {
  project: ProjectRecord;
}

export function Model3D({ project }: Model3DProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("dollhouse");
  const [floorLevel, setFloorLevel] = useState(project.finalPlan.floors[0]?.floorLevel || 0);
  const visibleFloors = useMemo(
    () => (viewMode === "floor" ? project.finalPlan.floors.filter((floor) => floor.floorLevel === floorLevel) : project.finalPlan.floors),
    [floorLevel, project.finalPlan.floors, viewMode]
  );

  if (!project.validation.ok) {
    return <div className="status error">لا يمكن عرض نموذج 3D لتصميم غير صالح.</div>;
  }

  return (
    <div className="model3d">
      <div className="model-toolbar">
        <strong>3D schematic model</strong>
        <div>
          <button className={viewMode === "exterior" ? "active" : ""} onClick={() => setViewMode("exterior")} type="button">Exterior</button>
          <button className={viewMode === "dollhouse" ? "active" : ""} onClick={() => setViewMode("dollhouse")} type="button">Dollhouse</button>
          <button className={viewMode === "floor" ? "active" : ""} onClick={() => setViewMode("floor")} type="button">Floor-by-floor</button>
        </div>
      </div>
      {viewMode === "floor" && (
        <div className="floor-tabs compact">
          {project.finalPlan.floors.map((floor) => (
            <button className={floor.floorLevel === floorLevel ? "active" : ""} key={floor.floorLevel} onClick={() => setFloorLevel(floor.floorLevel)} type="button">
              {floor.floorNameAr}
            </button>
          ))}
        </div>
      )}

      <div className="canvas-wrap">
        <Canvas camera={{ position: [28, 32, 38], fov: 45 }}>
          <color attach="background" args={["#fbf7ef"]} />
          <ambientLight intensity={0.65} />
          <directionalLight position={[20, 30, 20]} intensity={1.1} />
          <gridHelper args={[60, 30, "#c69455", "#ead9be"]} />
          <group rotation={[0, 0, 0]} position={[-14, 0, -10]}>
            {visibleFloors.map((floor) => (
              <group key={floor.floorLevel} position={[0, floor.floorLevel * 3.4, 0]}>
                <mesh position={[14, -0.08, 10]}>
                  <boxGeometry args={[30, 0.16, 22]} />
                  <meshStandardMaterial color="#e8dcc7" />
                </mesh>
                {floor.spaces.map((space) => (
                  <RoomVolume key={space.id} space={space} mode={viewMode} />
                ))}
                <Text position={[1, 0.2, -1.4]} rotation={[-Math.PI / 2.6, 0, 0]} fontSize={0.7} color="#422d18">
                  {floor.floorNameAr}
                </Text>
              </group>
            ))}
          </group>
          <OrbitControls makeDefault enableDamping />
        </Canvas>
      </div>
      <p className="muted">
        هذا نموذج 3D تخطيطي مبني من JSON النهائي، وليس رندر فوتورياليستي. استخدم تبويب الرندرات للصور الواقعية.
      </p>
    </div>
  );
}

function RoomVolume({ space, mode }: { space: Space; mode: ViewMode }) {
  const height = space.isExternal ? 0.08 : mode === "dollhouse" ? 1.55 : 2.8;
  const y = height / 2;
  const color = MATERIALS[space.normalizedType] || "#ddd1c2";
  const x = space.x + space.widthM / 2;
  const z = space.y + space.lengthM / 2;

  return (
    <group>
      <mesh position={[x, y, z]}>
        <boxGeometry args={[space.widthM, height, space.lengthM]} />
        <meshStandardMaterial color={color} transparent opacity={space.isExternal ? 0.72 : mode === "dollhouse" ? 0.62 : 0.88} />
      </mesh>
      {!space.isExternal && (
        <>
          <Wall x={x} z={space.y} width={space.widthM} rotation={0} />
          <Wall x={x} z={space.y + space.lengthM} width={space.widthM} rotation={0} />
          <Wall x={space.x} z={z} width={space.lengthM} rotation={Math.PI / 2} />
          <Wall x={space.x + space.widthM} z={z} width={space.lengthM} rotation={Math.PI / 2} />
          {space.windows.map((opening, index) => (
            <OpeningMarker key={`window-${index}`} space={space} side={opening.side} offset={opening.offsetM} width={opening.widthM} color="#2e8fca" />
          ))}
          {space.doors.map((opening, index) => (
            <OpeningMarker key={`door-${index}`} space={space} side={opening.side} offset={opening.offsetM} width={opening.widthM} color="#ffffff" />
          ))}
        </>
      )}
      {space.normalizedType === "stairs" && <Stairs3D space={space} />}
    </group>
  );
}

function Wall({ x, z, width, rotation }: { x: number; z: number; width: number; rotation: number }) {
  return (
    <mesh position={[x, 1.45, z]} rotation={[0, rotation, 0]}>
      <boxGeometry args={[width, 2.9, 0.12]} />
      <meshStandardMaterial color="#f7efe3" />
    </mesh>
  );
}

function OpeningMarker({
  space,
  side,
  offset,
  width,
  color
}: {
  space: Space;
  side: Space["windows"][number]["side"];
  offset: number;
  width: number;
  color: string;
}) {
  const y = color === "#ffffff" ? 0.25 : 1.45;
  if (side === "north" || side === "south") {
    const z = side === "north" ? space.y - 0.08 : space.y + space.lengthM + 0.08;
    return (
      <mesh position={[space.x + offset + width / 2, y, z]}>
        <boxGeometry args={[width, 0.35, 0.14]} />
        <meshStandardMaterial color={color} />
      </mesh>
    );
  }
  const x = side === "west" ? space.x - 0.08 : space.x + space.widthM + 0.08;
  return (
    <mesh position={[x, y, space.y + offset + width / 2]}>
      <boxGeometry args={[0.14, 0.35, width]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function Stairs3D({ space }: { space: Space }) {
  const steps = 7;
  return (
    <group>
      {Array.from({ length: steps }).map((_, index) => (
        <mesh key={index} position={[space.x + space.widthM / 2, 0.12 + index * 0.08, space.y + 0.5 + index * (space.lengthM - 1) / steps]}>
          <boxGeometry args={[space.widthM - 0.4, 0.15, 0.45]} />
          <meshStandardMaterial color="#5f4125" />
        </mesh>
      ))}
    </group>
  );
}
