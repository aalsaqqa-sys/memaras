import { useEffect, useMemo, useState } from "react";
import { Building2, Home, PlusCircle } from "lucide-react";
import { getProject, listProjects } from "./api/client";
import { ProjectDetail } from "./components/ProjectDetail";
import { ProjectForm } from "./components/ProjectForm";
import type { ProjectRecord } from "./shared/types";

type RouteState =
  | { view: "home" }
  | { view: "project"; projectId: string };

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseRoute());
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectRecord | undefined>();
  const [isLoadingProject, setIsLoadingProject] = useState(false);

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    listProjects().then(setProjects).catch(() => setProjects([]));
  }, []);

  useEffect(() => {
    if (route.view !== "project") {
      setActiveProject(undefined);
      return;
    }
    setIsLoadingProject(true);
    getProject(route.projectId)
      .then(setActiveProject)
      .finally(() => setIsLoadingProject(false));
  }, [route]);

  const latestProjects = useMemo(() => projects.slice(0, 4), [projects]);

  function navigate(path: string) {
    window.history.pushState({}, "", path);
    setRoute(parseRoute());
  }

  function handleProjectCreated(project: ProjectRecord) {
    setProjects((current) => [project, ...current.filter((item) => item.id !== project.id)]);
    navigate(`/projects/${project.id}`);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("/")} type="button">
          <span className="brand-icon">
            <Building2 size={28} />
          </span>
          <span>
            <strong>Meamar AI Studio</strong>
            <small>منصة التصميم المعماري الذكي للسعودية</small>
          </span>
        </button>
        <nav>
          <button onClick={() => navigate("/")} type="button">
            <Home size={18} />
            الرئيسية
          </button>
          <button onClick={() => navigate("/")} type="button">
            <PlusCircle size={18} />
            مشروع جديد
          </button>
        </nav>
      </header>

      {route.view === "project" ? (
        isLoadingProject ? (
          <main className="page narrow">
            <div className="card">جاري تحميل المشروع...</div>
          </main>
        ) : activeProject ? (
          <ProjectDetail project={activeProject} onProjectUpdated={setActiveProject} />
        ) : (
          <main className="page narrow">
            <div className="card error-card">لم يتم العثور على المشروع.</div>
          </main>
        )
      ) : (
        <main className="page">
          <section className="hero">
            <div>
              <span className="eyebrow">MVP معماري ذكي</span>
              <h1>حوّل متطلبات الفيلا إلى برنامج معماري، مخططات 2D، نموذج 3D، رندرات، وتقرير.</h1>
              <p>
                يركز الإصدار الأول على الفلل في الرياض والمنطق السكني السعودي: الخصوصية، المجلس، مناطق العائلة،
                الخدمات، المواقف، والحديقة.
              </p>
            </div>
            <div className="hero-panel">
              <strong>المبدأ التقني</strong>
              <p>OpenAI ينتج البرنامج المعماري والعلاقات، والتطبيق يحسب الإحداثيات النهائية بدون تداخل.</p>
            </div>
          </section>

          <ProjectForm onProjectCreated={handleProjectCreated} />

          {latestProjects.length > 0 && (
            <section className="card">
              <div className="section-heading">
                <h2>آخر المشاريع</h2>
                <span>{latestProjects.length} مشاريع</span>
              </div>
              <div className="project-grid">
                {latestProjects.map((project) => (
                  <button className="project-card" key={project.id} type="button" onClick={() => navigate(`/projects/${project.id}`)}>
                    <strong>{project.name}</strong>
                    <span>{project.requirements.city} · {project.requirements.floorsCount} أدوار · {project.requirements.bedrooms} غرف</span>
                    <small>{project.validation.ok ? "صالح" : "غير صالح"}</small>
                  </button>
                ))}
              </div>
            </section>
          )}
        </main>
      )}
    </div>
  );
}

function parseRoute(): RouteState {
  const match = window.location.pathname.match(/^\/projects\/([^/]+)/);
  if (match) return { view: "project", projectId: match[1] };
  return { view: "home" };
}
