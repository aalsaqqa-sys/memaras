import { useMemo, useState } from "react";
import { getBuildableArea } from "../shared/planning";
import type { Floor, ProjectRecord, Space } from "../shared/types";

const COLORS: Record<string, string> = {
  majlis: "#f8dfc1",
  living: "#d9ead7",
  dining: "#f5e8b8",
  kitchen: "#d8e8ff",
  bedroom: "#eadcf8",
  master_bedroom: "#dec8f5",
  bathroom: "#c8eef1",
  maid: "#ede2d1",
  laundry: "#dcdcdc",
  circulation: "#f6f1e8",
  stairs: "#c9b59a",
  elevator: "#b8b8b8",
  parking: "#d7dce2",
  garden: "#cbe7bc",
  entrance: "#fff7d7"
};

interface Plan2DProps {
  project: ProjectRecord;
}

export function Plan2D({ project }: Plan2DProps) {
  const [activeFloorLevel, setActiveFloorLevel] = useState(project.finalPlan.floors[0]?.floorLevel || 0);
  const activeFloor = project.finalPlan.floors.find((floor) => floor.floorLevel === activeFloorLevel) || project.finalPlan.floors[0];
  const buildable = useMemo(() => getBuildableArea(project.requirements), [project.requirements]);
  const scale = 16;
  const pad = 24;
  const width = Math.ceil(buildable.plotWidth * scale + pad * 2);
  const height = Math.ceil((buildable.plotHeight + 8) * scale + pad * 2);

  if (!project.validation.ok) {
    return <div className="status error">لا يمكن عرض مخطط غير صالح. راجع نتائج التحقق أولاً.</div>;
  }

  return (
    <div className="plan2d">
      <div className="floor-tabs">
        {project.finalPlan.floors.map((floor) => (
          <button
            className={floor.floorLevel === activeFloor.floorLevel ? "active" : ""}
            key={floor.floorLevel}
            onClick={() => setActiveFloorLevel(floor.floorLevel)}
            type="button"
          >
            {floor.floorNameAr}
          </button>
        ))}
      </div>

      <div className="drawing-scroll">
        <svg className="floor-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`2D plan ${activeFloor.floorName}`}>
          <rect x={pad} y={pad} width={buildable.plotWidth * scale} height={(buildable.plotHeight + 8) * scale} fill="#fffaf1" stroke="#5b3b1e" strokeWidth={2} />
          <rect
            x={pad + buildable.x * scale}
            y={pad + buildable.y * scale}
            width={buildable.width * scale}
            height={buildable.height * scale}
            fill="none"
            stroke="#c69455"
            strokeWidth={2}
            strokeDasharray="7 5"
          />
          <text x={pad + 8} y={pad + 22} className="svg-note">حدود الأرض</text>
          <text x={pad + buildable.x * scale + 8} y={pad + buildable.y * scale + 22} className="svg-note">منطقة البناء والارتدادات</text>
          {activeFloor.spaces.map((space) => (
            <RoomShape key={space.id} space={space} pad={pad} scale={scale} />
          ))}
        </svg>
      </div>

      <PlanLegend floor={activeFloor} />
    </div>
  );
}

function RoomShape({ space, pad, scale }: { space: Space; pad: number; scale: number }) {
  const x = pad + space.x * scale;
  const y = pad + space.y * scale;
  const width = space.widthM * scale;
  const height = space.lengthM * scale;
  const fill = COLORS[space.normalizedType] || "#f1ede6";
  const stroke = space.isExternal ? "#5b7c46" : "#1f1b16";
  const wallWidth = space.isExternal ? 2 : 4;
  const label = `${space.nameAr}\n${space.name}`;

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={space.isExternal ? 6 : 0} fill={fill} stroke={stroke} strokeWidth={wallWidth} />
      {space.doors.map((door, index) => (
        <OpeningLine key={`door-${index}`} opening={door} x={x} y={y} width={width} height={height} scale={scale} color="#ffffff" strokeWidth={5} />
      ))}
      {space.windows.map((window, index) => (
        <OpeningLine key={`window-${index}`} opening={window} x={x} y={y} width={width} height={height} scale={scale} color="#2774a6" strokeWidth={4} />
      ))}
      {space.normalizedType === "stairs" && <StairSymbol x={x} y={y} width={width} height={height} />}
      {label.split("\n").map((line, index) => (
        <text key={line} x={x + width / 2} y={y + height / 2 - 8 + index * 15} textAnchor="middle" className="room-label">
          {line}
        </text>
      ))}
      <text x={x + width / 2} y={y + height - 8} textAnchor="middle" className="dimension-label">
        {space.widthM}m x {space.lengthM}m · {space.areaSqm}m²
      </text>
    </g>
  );
}

function OpeningLine({
  opening,
  x,
  y,
  width,
  height,
  scale,
  color,
  strokeWidth
}: {
  opening: Space["doors"][number];
  x: number;
  y: number;
  width: number;
  height: number;
  scale: number;
  color: string;
  strokeWidth: number;
}) {
  const start = opening.offsetM * scale;
  const length = opening.widthM * scale;
  if (opening.side === "north") return <line x1={x + start} y1={y} x2={x + start + length} y2={y} stroke={color} strokeWidth={strokeWidth} />;
  if (opening.side === "south") return <line x1={x + start} y1={y + height} x2={x + start + length} y2={y + height} stroke={color} strokeWidth={strokeWidth} />;
  if (opening.side === "east") return <line x1={x + width} y1={y + start} x2={x + width} y2={y + start + length} stroke={color} strokeWidth={strokeWidth} />;
  return <line x1={x} y1={y + start} x2={x} y2={y + start + length} stroke={color} strokeWidth={strokeWidth} />;
}

function StairSymbol({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const steps = 6;
  return (
    <g stroke="#5b3b1e" strokeWidth={1.5}>
      {Array.from({ length: steps }).map((_, index) => {
        const yy = y + ((index + 1) / (steps + 1)) * height;
        return <line key={index} x1={x + 6} y1={yy} x2={x + width - 6} y2={yy} />;
      })}
      <path d={`M ${x + width * 0.25} ${y + height * 0.75} L ${x + width * 0.72} ${y + height * 0.28}`} markerEnd="url(#arrow)" />
    </g>
  );
}

function PlanLegend({ floor }: { floor: Floor }) {
  const types = [...new Set(floor.spaces.map((space) => space.normalizedType))];
  return (
    <div className="legend">
      {types.map((type) => (
        <span key={type}>
          <i style={{ background: COLORS[type] || "#f1ede6" }} />
          {type}
        </span>
      ))}
    </div>
  );
}
