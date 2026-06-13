import { FormEvent, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { generateDesign } from "../api/client";
import type { ProjectRecord, ProjectRequirements, ValidationResult } from "../shared/types";

const defaultRequirements: ProjectRequirements = {
  projectType: "villa",
  city: "Riyadh",
  style: "Modern Saudi Najdi",
  plotAreaSqm: 980,
  builtAreaSqm: 588,
  floorsCount: 3,
  bedrooms: 5,
  bathrooms: 0,
  majlis: true,
  familyLiving: true,
  kitchen: true,
  maidRoom: true,
  laundry: true,
  parkingCars: 2,
  garden: true,
  outdoorSeating: true,
  elevator: false,
  specialRequirements: "privacy, shaded outdoor area, Saudi family layout"
};

interface ProjectFormProps {
  onProjectCreated: (project: ProjectRecord) => void;
}

export function ProjectForm({ onProjectCreated }: ProjectFormProps) {
  const [requirements, setRequirements] = useState<ProjectRequirements>(defaultRequirements);
  const [isGenerating, setIsGenerating] = useState(false);
  const [message, setMessage] = useState<string | undefined>();
  const [validation, setValidation] = useState<ValidationResult | undefined>();
  const [error, setError] = useState<string | undefined>();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsGenerating(true);
    setError(undefined);
    setMessage("جاري توليد التصميم بالذكاء الاصطناعي...");
    setValidation(undefined);

    try {
      const response = await generateDesign(requirements);
      setMessage(response.message || "تم توليد التصميم بنجاح.");
      setValidation(response.validation);
      onProjectCreated(response.project);
    } catch (caught) {
      const err = caught as Error & { validation?: ValidationResult };
      setError(err.message || "تعذر الاتصال بخدمة الذكاء الاصطناعي. حاول مرة أخرى.");
      setValidation(err.validation);
      setMessage(undefined);
    } finally {
      setIsGenerating(false);
    }
  }

  function setField<K extends keyof ProjectRequirements>(key: K, value: ProjectRequirements[K]) {
    setRequirements((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="card">
      <div className="section-heading">
        <div>
          <span className="eyebrow">إنشاء مشروع</span>
          <h2>متطلبات الفيلا</h2>
        </div>
        <span>البيانات التقنية تحفظ بالإنجليزية، والواجهة عربية RTL.</span>
      </div>

      <form className="requirements-form" onSubmit={handleSubmit}>
        <label>
          نوع المشروع
          <select value={requirements.projectType} onChange={(event) => setField("projectType", event.target.value as ProjectRequirements["projectType"])}>
            <option value="villa">Villa</option>
            <option value="residential_building">Residential building</option>
            <option value="office">Office</option>
            <option value="commercial">Commercial</option>
          </select>
        </label>
        <TextInput label="المدينة" value={requirements.city} onChange={(value) => setField("city", value)} />
        <TextInput label="الطراز" value={requirements.style} onChange={(value) => setField("style", value)} />
        <NumberInput label="مساحة الأرض م²" value={requirements.plotAreaSqm} onChange={(value) => setField("plotAreaSqm", value)} />
        <NumberInput label="مساحة البناء م²" value={requirements.builtAreaSqm} onChange={(value) => setField("builtAreaSqm", value)} />
        <NumberInput label="عدد الأدوار" value={requirements.floorsCount} onChange={(value) => setField("floorsCount", value)} />
        <NumberInput label="غرف النوم" value={requirements.bedrooms} onChange={(value) => setField("bedrooms", value)} />
        <NumberInput label="دورات المياه المطلوبة" value={requirements.bathrooms || 0} onChange={(value) => setField("bathrooms", value)} />
        <NumberInput label="عدد السيارات" value={requirements.parkingCars} onChange={(value) => setField("parkingCars", value)} />
        <NumberInput label="الميزانية SAR" value={requirements.budget || 0} onChange={(value) => setField("budget", value || undefined)} />
        <NumberInput label="عرض الأرض اختياري" value={requirements.plotWidth || 0} onChange={(value) => setField("plotWidth", value || undefined)} />
        <NumberInput label="عمق الأرض اختياري" value={requirements.plotHeight || 0} onChange={(value) => setField("plotHeight", value || undefined)} />

        <div className="checks-grid">
          <Checkbox label="مجلس" checked={requirements.majlis} onChange={(value) => setField("majlis", value)} />
          <Checkbox label="معيشة عائلية" checked={requirements.familyLiving} onChange={(value) => setField("familyLiving", value)} />
          <Checkbox label="مطبخ" checked={requirements.kitchen} onChange={(value) => setField("kitchen", value)} />
          <Checkbox label="غرفة عاملة" checked={requirements.maidRoom} onChange={(value) => setField("maidRoom", value)} />
          <Checkbox label="غسيل" checked={requirements.laundry} onChange={(value) => setField("laundry", value)} />
          <Checkbox label="حديقة" checked={requirements.garden} onChange={(value) => setField("garden", value)} />
          <Checkbox label="جلسة خارجية" checked={requirements.outdoorSeating} onChange={(value) => setField("outdoorSeating", value)} />
          <Checkbox label="مصعد" checked={requirements.elevator} onChange={(value) => setField("elevator", value)} />
        </div>

        <label className="full-span">
          متطلبات خاصة
          <textarea
            value={requirements.specialRequirements || ""}
            onChange={(event) => setField("specialRequirements", event.target.value)}
            rows={3}
          />
        </label>

        <button className="primary-action full-span" type="submit" disabled={isGenerating}>
          {isGenerating ? <Loader2 className="spin" size={20} /> : <CheckCircle2 size={20} />}
          {isGenerating ? "جاري توليد التصميم بالذكاء الاصطناعي..." : "توليد التصميم"}
        </button>
      </form>

      {message && (
        <div className="status success">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}
      {error && (
        <div className="status error">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}
      {validation && <ValidationDetails validation={validation} />}
    </section>
  );
}

function TextInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label>
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function NumberInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      {label}
      <input type="number" min={0} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="checkbox">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function ValidationDetails({ validation }: { validation: ValidationResult }) {
  return (
    <div className={`validation-panel ${validation.ok ? "valid" : "invalid"}`}>
      <strong>{validation.ok ? "حالة التحقق: صالح" : "حالة التحقق: غير صالح"}</strong>
      <dl>
        <div>
          <dt>الأدوار المطلوبة</dt>
          <dd>{validation.requestedFloors}</dd>
        </div>
        <div>
          <dt>الأدوار الناتجة</dt>
          <dd>{validation.generatedFloors}</dd>
        </div>
        <div>
          <dt>غرف النوم المطلوبة</dt>
          <dd>{validation.requestedBedrooms}</dd>
        </div>
        <div>
          <dt>غرف النوم الناتجة</dt>
          <dd>{validation.generatedBedrooms}</dd>
        </div>
        <div>
          <dt>مساحة البناء المطلوبة</dt>
          <dd>{validation.requestedBuiltArea} م²</dd>
        </div>
        <div>
          <dt>مساحة البناء الناتجة</dt>
          <dd>{validation.generatedBuiltArea} م²</dd>
        </div>
      </dl>
      {(validation.missingSpaces.length > 0 || validation.overlapIssues.length > 0 || validation.issues.length > 0) && (
        <ul>
          {validation.missingSpaces.map((item) => <li key={`missing-${item}`}>بعض الفراغات المطلوبة غير موجودة في التصميم: {item}</li>)}
          {validation.overlapIssues.map((item) => <li key={`overlap-${item}`}>{item}</li>)}
          {validation.issues.map((item) => <li key={`issue-${item}`}>{item}</li>)}
        </ul>
      )}
    </div>
  );
}
