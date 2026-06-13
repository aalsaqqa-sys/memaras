import { useRef, useState } from "react";
import { Download, ImageIcon, Loader2, RefreshCw } from "lucide-react";
import jsPDF from "jspdf";
import { generateImage } from "../api/client";
import { Model3D } from "./Model3D";
import { Plan2D } from "./Plan2D";
import type { GeneratedImage, ProjectRecord, RenderType } from "../shared/types";

type Tab =
  | "summary"
  | "plans"
  | "model"
  | "images"
  | "renders"
  | "rooms"
  | "quantities"
  | "cost"
  | "compliance"
  | "pdf";

const tabs: { id: Tab; label: string }[] = [
  { id: "summary", label: "الملخص" },
  { id: "plans", label: "مخططات 2D" },
  { id: "model", label: "نموذج 3D" },
  { id: "images", label: "صور AI" },
  { id: "renders", label: "رندرات واقعية" },
  { id: "rooms", label: "الغرف" },
  { id: "quantities", label: "الكميات" },
  { id: "cost", label: "التكلفة" },
  { id: "compliance", label: "الكود/الامتثال" },
  { id: "pdf", label: "PDF" }
];

interface ProjectDetailProps {
  project: ProjectRecord;
  onProjectUpdated: (project: ProjectRecord) => void;
}

export function ProjectDetail({ project, onProjectUpdated }: ProjectDetailProps) {
  const [activeTab, setActiveTab] = useState<Tab>("summary");
  const reportRef = useRef<HTMLDivElement>(null);

  return (
    <main className="page">
      <section className="project-header">
        <div>
          <span className="eyebrow">مشروع معتمد</span>
          <h1>{project.name}</h1>
          <p>{project.finalPlan.projectSummary}</p>
        </div>
        <div className={`validation-badge ${project.validation.ok ? "ok" : "bad"}`}>
          {project.validation.ok ? "تصميم صالح" : "تصميم غير صالح"}
        </div>
      </section>

      <div className="tabs">
        {tabs.map((tab) => (
          <button className={activeTab === tab.id ? "active" : ""} key={tab.id} onClick={() => setActiveTab(tab.id)} type="button">
            {tab.label}
          </button>
        ))}
      </div>

      <section className="card" ref={reportRef}>
        {activeTab === "summary" && <Summary project={project} />}
        {activeTab === "plans" && (
          <>
            <Plan2D project={project} />
            <ImageActions
              project={project}
              onProjectUpdated={onProjectUpdated}
              actions={[{ renderType: "ai_2d_plan", label: "توليد مخطط 2D بالذكاء الاصطناعي" }]}
            />
          </>
        )}
        {activeTab === "model" && (
          <>
            <Model3D project={project} />
            <ImageActions
              project={project}
              onProjectUpdated={onProjectUpdated}
              actions={[{ renderType: "ai_3d_isometric", label: "توليد منظور 3D بالذكاء الاصطناعي" }]}
            />
          </>
        )}
        {activeTab === "images" && <ImageGallery images={project.images.filter((image) => image.renderType.startsWith("ai_"))} />}
        {activeTab === "renders" && (
          <>
            <ImageActions
              project={project}
              onProjectUpdated={onProjectUpdated}
              actions={[
                { renderType: "exterior_photorealistic", label: "توليد رندر خارجي" },
                { renderType: "interior_majlis", label: "توليد مجلس" },
                { renderType: "interior_kitchen", label: "توليد مطبخ" },
                { renderType: "night_facade", label: "توليد واجهة ليلية" }
              ]}
            />
            <ImageGallery images={project.images.filter((image) => !image.renderType.startsWith("ai_"))} />
          </>
        )}
        {activeTab === "rooms" && <RoomsTable project={project} />}
        {activeTab === "quantities" && <Quantities project={project} />}
        {activeTab === "cost" && <Cost project={project} />}
        {activeTab === "compliance" && <Compliance project={project} />}
        {activeTab === "pdf" && <PdfExport project={project} />}
      </section>
    </main>
  );
}

function Summary({ project }: { project: ProjectRecord }) {
  const req = project.requirements;
  return (
    <div className="summary-grid">
      <Metric label="نوع المشروع" value={req.projectType} />
      <Metric label="المدينة" value={req.city} />
      <Metric label="الطراز" value={req.style} />
      <Metric label="مساحة الأرض" value={`${req.plotAreaSqm} م²`} />
      <Metric label="مساحة البناء" value={`${project.validation.generatedBuiltArea} م²`} />
      <Metric label="الأدوار" value={`${project.validation.generatedFloors}/${req.floorsCount}`} />
      <Metric label="غرف النوم" value={`${project.validation.generatedBedrooms}/${req.bedrooms}`} />
      <Metric label="التكلفة التقديرية" value={`${project.costEstimate.totalCost.toLocaleString()} SAR`} />
      <Metric label="حالة التحقق" value={project.validation.ok ? "صالح" : "غير صالح"} />
    </div>
  );
}

function RoomsTable({ project }: { project: ProjectRecord }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>الدور</th>
            <th>الغرفة</th>
            <th>النوع</th>
            <th>المساحة</th>
            <th>الأبعاد</th>
          </tr>
        </thead>
        <tbody>
          {project.finalPlan.floors.flatMap((floor) =>
            floor.spaces.map((space) => (
              <tr key={space.id}>
                <td>{floor.floorNameAr}</td>
                <td>{space.nameAr} / {space.name}</td>
                <td>{space.normalizedType}</td>
                <td>{space.areaSqm} م²</td>
                <td>{space.widthM}m x {space.lengthM}m</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function Quantities({ project }: { project: ProjectRecord }) {
  return (
    <div className="summary-grid">
      <Metric label="طول الجدران التقريبي" value={`${project.quantities.wallsLengthM} م`} />
      <Metric label="مساحة الأرضيات" value={`${project.quantities.floorAreaSqm} م²`} />
      <Metric label="عدد النوافذ" value={project.quantities.windowsCount} />
      <Metric label="عدد الأبواب" value={project.quantities.doorsCount} />
      <Metric label="دورات المياه" value={project.quantities.bathroomsCount} />
      <Metric label="المواقف" value={project.quantities.parkingCount} />
    </div>
  );
}

function Cost({ project }: { project: ProjectRecord }) {
  return (
    <div>
      <div className="summary-grid">
        <Metric label="مستوى الجودة" value={project.costEstimate.qualityLevel} />
        <Metric label="تكلفة المتر" value={`${project.costEstimate.costPerSqm.toLocaleString()} SAR`} />
        <Metric label="الإجمالي" value={`${project.costEstimate.totalCost.toLocaleString()} SAR`} />
      </div>
      <ul className="notes-list">
        {project.costEstimate.notes.map((note) => <li key={note}>{note}</li>)}
      </ul>
    </div>
  );
}

function Compliance({ project }: { project: ProjectRecord }) {
  return (
    <div className="compliance-list">
      {project.finalPlan.complianceCheck.map((check) => (
        <article className={`compliance ${check.status}`} key={check.label}>
          <strong>{check.labelAr}</strong>
          <span>{check.status}</span>
          <p>{check.notes}</p>
        </article>
      ))}
      {project.validation.issues.length > 0 && (
        <div className="status error">
          {project.validation.issues.join(" · ")}
        </div>
      )}
    </div>
  );
}

function PdfExport({ project }: { project: ProjectRecord }) {
  function exportPdf() {
    const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.text("Meamar AI Studio - Project Report", 15, 18);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text(`Project: ${project.name}`, 15, 30);
    pdf.text(`City: ${project.requirements.city}`, 15, 38);
    pdf.text(`Style: ${project.requirements.style}`, 15, 46);
    pdf.text(`Floors: ${project.validation.generatedFloors}`, 15, 54);
    pdf.text(`Bedrooms: ${project.validation.generatedBedrooms}`, 15, 62);
    pdf.text(`Built area: ${project.validation.generatedBuiltArea} sqm`, 15, 70);
    pdf.text(`Estimated cost: ${project.costEstimate.totalCost.toLocaleString()} SAR`, 15, 78);
    pdf.text("Rooms:", 15, 92);
    let y = 100;
    for (const floor of project.finalPlan.floors) {
      pdf.setFont("helvetica", "bold");
      pdf.text(floor.floorName, 15, y);
      y += 6;
      pdf.setFont("helvetica", "normal");
      for (const space of floor.spaces) {
        if (y > 280) {
          pdf.addPage();
          y = 18;
        }
        pdf.text(`- ${space.name} (${space.normalizedType}) ${space.areaSqm} sqm`, 18, y);
        y += 6;
      }
    }
    pdf.save(`${project.name.replace(/\s+/g, "-")}.pdf`);
  }

  return (
    <div className="pdf-panel">
      <p>يصدر التقرير الحالي ملخص المشروع، المساحات، جدول الغرف، التكلفة، وحالة التحقق. يمكن لاحقاً إضافة صور المخططات والرندرات داخل PDF.</p>
      <button className="primary-action" onClick={exportPdf} type="button">
        <Download size={18} />
        تصدير تقرير PDF
      </button>
    </div>
  );
}

function ImageActions({
  project,
  actions,
  onProjectUpdated
}: {
  project: ProjectRecord;
  actions: { renderType: RenderType; label: string }[];
  onProjectUpdated: (project: ProjectRecord) => void;
}) {
  const [loadingType, setLoadingType] = useState<RenderType | undefined>();
  const [error, setError] = useState<string | undefined>();

  async function handleGenerate(renderType: RenderType) {
    setLoadingType(renderType);
    setError(undefined);
    try {
      const response = await generateImage({ projectId: project.id, renderType });
      if (response.project) onProjectUpdated(response.project);
    } catch (caught) {
      setError((caught as Error).message || "تعذر توليد الصورة. حاول مرة أخرى.");
    } finally {
      setLoadingType(undefined);
    }
  }

  return (
    <div className="image-actions">
      {actions.map((action) => (
        <button key={action.renderType} className="secondary-action" onClick={() => handleGenerate(action.renderType)} type="button" disabled={Boolean(loadingType)}>
          {loadingType === action.renderType ? <Loader2 className="spin" size={18} /> : <ImageIcon size={18} />}
          {action.label}
        </button>
      ))}
      {project.images.length > 0 && actions.length > 1 && (
        <button className="secondary-action" onClick={() => handleGenerate(actions[0].renderType)} type="button" disabled={Boolean(loadingType)}>
          <RefreshCw size={18} />
          إعادة التوليد
        </button>
      )}
      {error && <div className="status error">{error}</div>}
    </div>
  );
}

function ImageGallery({ images }: { images: GeneratedImage[] }) {
  if (images.length === 0) return <div className="empty-state">لم يتم توليد صور بعد.</div>;
  return (
    <div className="image-grid">
      {images.map((image) => (
        <figure key={image.id}>
          <img src={image.imageUrl} alt={image.renderType} />
          <figcaption>{image.renderType} · {new Date(image.createdAt).toLocaleString("ar-SA")}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
