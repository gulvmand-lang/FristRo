import { useEffect, useMemo, useState, type FormEvent } from "react";
import ReactDOM from "react-dom/client";
import { CalendarDays, CheckCircle2, Download, FileText, LockKeyhole, LogOut, Plus, ShieldCheck, UploadCloud } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import "./style.css";

type DocumentRow = {
  id: string;
  title: string;
  category: string;
  created_at: string;
  source_file_path: string | null;
};

type DeadlineRow = {
  id: string;
  title: string;
  due_date: string;
  deadline_type: string;
  confirmed_by_user: boolean;
  completed_at: string | null;
};

const categories = [
  ["letter", "Brev"],
  ["receipt", "Kvittering"],
  ["subscription", "Abonnement"],
  ["gift_card", "Gavekort"],
  ["agreement", "Aftale"],
  ["other", "Andet"],
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value + "T12:00:00"));
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [deadlines, setDeadlines] = useState<DeadlineRow[]>([]);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deadlineTitle, setDeadlineTitle] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineType, setDeadlineType] = useState("Svarfrist");
  const [deadlineBusy, setDeadlineBusy] = useState(false);

  const activeDeadlines = useMemo(
    () => deadlines.filter((item) => !item.completed_at).sort((a, b) => a.due_date.localeCompare(b.due_date)),
    [deadlines]
  );

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) void loadData();
    else {
      setDocuments([]);
      setDeadlines([]);
    }
  }, [session?.user.id]);

  async function loadData() {
    if (!supabase || !session?.user) return;
    const [docs, due] = await Promise.all([
      supabase.from("documents").select("id,title,category,created_at,source_file_path").order("created_at", { ascending: false }),
      supabase.from("deadlines").select("id,title,due_date,deadline_type,confirmed_by_user,completed_at").order("due_date", { ascending: true }),
    ]);
    if (docs.error) setMessage("Dokumenterne kunne ikke hentes: " + docs.error.message);
    else setDocuments((docs.data ?? []) as DocumentRow[]);
    if (due.error) setMessage("Fristerne kunne ikke hentes: " + due.error.message);
    else setDeadlines((due.data ?? []) as DeadlineRow[]);
  }

  async function handleAuth(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    setMessage("");
    const result = authMode === "login"
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({ email: email.trim(), password });
    setAuthBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (authMode === "signup" && !result.data.session) setMessage("Tjek din e-mail for at bekræfte din konto. Derefter kan du logge ind.");
    else setMessage("");
  }

  async function uploadDocument(file?: File) {
    if (!supabase || !session?.user || !file) return;
    if (file.size > 10 * 1024 * 1024) {
      setMessage("Filen er for stor. Maksimum er 10 MB.");
      return;
    }
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setMessage("Brug PDF, JPG, PNG eller WebP.");
      return;
    }
    setUploadBusy(true);
    setMessage("");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${session.user.id}/${crypto.randomUUID()}-${safeName}`;
    const upload = await supabase.storage.from("frist-ro-documents").upload(path, file, { contentType: file.type, upsert: false });
    if (upload.error) {
      setMessage("Upload mislykkedes: " + upload.error.message);
      setUploadBusy(false);
      return;
    }
    const title = file.name.replace(/\.[^.]+$/, "");
    const saved = await supabase.from("documents").insert({
      user_id: session.user.id,
      title: title || file.name,
      category: file.type === "application/pdf" ? "letter" : "other",
      source_file_path: path,
      processing_status: "uploaded",
    }).select("id,title,category,created_at,source_file_path").single();
    if (saved.error) {
      await supabase.storage.from("frist-ro-documents").remove([path]);
      setMessage("Filen blev uploadet, men dokumentet kunne ikke gemmes: " + saved.error.message);
    } else {
      setDocuments((current) => [saved.data as DocumentRow, ...current]);
      setMessage("Dokumentet er gemt privat. Automatisk tekstgenkendelse er endnu ikke aktiveret.");
    }
    setUploadBusy(false);
  }

  async function downloadDocument(doc: DocumentRow) {
    if (!supabase || !doc.source_file_path) return;
    setDownloadingId(doc.id);
    setMessage("");
    const { data, error } = await supabase.storage.from("frist-ro-documents").download(doc.source_file_path);
    setDownloadingId(null);
    if (error || !data) {
      setMessage("Dokumentet kunne ikke hentes: " + (error?.message ?? "Ukendt fejl"));
      return;
    }
    const objectUrl = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = doc.title || "FristRo-dokument";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }

  async function addDeadline(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !session?.user || !deadlineTitle.trim() || !deadlineDate) return;
    setDeadlineBusy(true);
    const result = await supabase.from("deadlines").insert({
      user_id: session.user.id,
      title: deadlineTitle.trim(),
      due_date: deadlineDate,
      deadline_type: deadlineType,
      confirmed_by_user: true,
    }).select("id,title,due_date,deadline_type,confirmed_by_user,completed_at").single();
    setDeadlineBusy(false);
    if (result.error) setMessage("Fristen kunne ikke gemmes: " + result.error.message);
    else {
      setDeadlines((current) => [...current, result.data as DeadlineRow]);
      setDeadlineTitle("");
      setDeadlineDate("");
      setMessage("Fristen er gemt.");
    }
  }

  async function completeDeadline(id: string) {
    if (!supabase) return;
    const result = await supabase.from("deadlines").update({ completed_at: new Date().toISOString() }).eq("id", id).select("id").single();
    if (result.error) setMessage("Fristen kunne ikke opdateres: " + result.error.message);
    else setDeadlines((current) => current.map((item) => item.id === id ? { ...item, completed_at: new Date().toISOString() } : item));
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  if (!isSupabaseConfigured || !supabase) {
    return <main className="shell"><div className="notice">Supabase mangler konfiguration. Tilføj projektets VITE_SUPABASE_URL og VITE_SUPABASE_ANON_KEY i miljøvariablerne.</div></main>;
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="FristRo hjem"><span className="brand-mark">f.</span><span>FristRo</span></a>
        <span className="private-label"><LockKeyhole size={14} /> Dine dokumenter. Dit overblik.</span>
        {session && <button className="quiet-button" onClick={signOut}><LogOut size={15} /> Log ud</button>}
      </header>

      {!session ? (
        <section className="auth-layout">
          <div className="hero auth-hero">
            <div className="eyebrow"><ShieldCheck size={15} /> Privat overblik over dine frister</div>
            <h1>Få ro på<br /><em>det vigtige.</em></h1>
            <p className="intro">Opret en konto for at gemme dine dokumenter og frister sikkert. Dine data er adskilt fra andre brugeres.</p>
          </div>
          <form className="auth-card" onSubmit={handleAuth}>
            <span className="kicker">{authMode === "login" ? "VELKOMMEN TILBAGE" : "KOM GODT I GANG"}</span>
            <h2>{authMode === "login" ? "Log ind" : "Opret konto"}</h2>
            <label>E-mail<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label>Adgangskode<input type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <button className="primary full" disabled={authBusy}>{authBusy ? "Vent et øjeblik…" : authMode === "login" ? "Log ind" : "Opret konto"}</button>
            <button type="button" className="text-button" onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setMessage(""); }}>
              {authMode === "login" ? "Ny hos FristRo? Opret konto" : "Har du allerede en konto? Log ind"}
            </button>
            {message && <p className="status-message" role="status">{message}</p>}
          </form>
        </section>
      ) : (
        <>
          <section className="hero dashboard-hero">
            <div className="eyebrow"><CheckCircle2 size={15} /> Dit personlige overblik</div>
            <h1>Vigtige frister.<br /><em>Helt enkelt.</em></h1>
            <p className="intro">Upload et dokument, eller opret en frist manuelt. Du skal selv kontrollere og bekræfte alle datoer.</p>
            <label className="primary upload-button"><UploadCloud size={18} /> {uploadBusy ? "Uploader…" : "Upload dokument"}
              <input type="file" accept=".pdf,image/jpeg,image/png,image/webp" disabled={uploadBusy} onChange={(e) => { void uploadDocument(e.target.files?.[0]); e.currentTarget.value = ""; }} />
            </label>
            <p className="microcopy">PDF, JPG, PNG eller WebP · Maks. 10 MB · Privat lagring</p>
          </section>

          {message && <p className="status-message global-message" role="status">{message}</p>}

          <section className="overview">
            <div className="section-heading"><div><span className="kicker">DIT OVERBLIK</span><h2>Frister på vej</h2></div><span className="count">{activeDeadlines.length} aktive</span></div>
            {activeDeadlines.length === 0 ? (
              <div className="empty"><div className="empty-icon"><CalendarDays size={25} /></div><h3>Ingen aktive frister endnu</h3><p>Opret en frist nedenfor. Når du gemmer den, vises den her.</p></div>
            ) : (
              <div className="deadline-list">{activeDeadlines.map((item) => <article className="deadline-row" key={item.id}><div className="date-tile"><strong>{new Date(item.due_date + "T12:00:00").getDate()}</strong><span>{new Intl.DateTimeFormat("da-DK", { month: "short" }).format(new Date(item.due_date + "T12:00:00"))}</span></div><div className="deadline-info"><h3>{item.title}</h3><p>{item.deadline_type} · {formatDate(item.due_date)}</p></div><button className="complete-button" onClick={() => void completeDeadline(item.id)} aria-label={"Markér " + item.title + " som afsluttet"}><CheckCircle2 size={18} /> <span>Afslut</span></button></article>)}</div>
            )}
          </section>

          <section className="two-column">
            <form className="panel" onSubmit={addDeadline}>
              <span className="kicker">HOLD STYR PÅ DATOEN</span><h2>Tilføj en frist</h2>
              <label>Hvad skal du huske?<input required value={deadlineTitle} onChange={(e) => setDeadlineTitle(e.target.value)} placeholder="Fx svar på brev fra kommunen" /></label>
              <div className="form-grid"><label>Fristdato<input type="date" required value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} /></label><label>Type<select value={deadlineType} onChange={(e) => setDeadlineType(e.target.value)}><option>Svarfrist</option><option>Betaling</option><option>Opsigelse</option><option>Fornyelse</option><option>Andet</option></select></label></div>
              <button className="primary" disabled={deadlineBusy}><Plus size={17} /> {deadlineBusy ? "Gemmer…" : "Gem frist"}</button>
              <p className="microcopy">Datoen gemmes som bekræftet af dig. Påmindelser aktiveres i et senere trin.</p>
            </form>

            <section className="panel">
              <span className="kicker">DIN DOKUMENTINDBAKKE</span><h2>Gemte dokumenter</h2>
              {documents.length === 0 ? <div className="empty compact"><div className="empty-icon"><FileText size={23} /></div><h3>Ingen dokumenter endnu</h3><p>Dine private uploads vises her.</p></div> : <div className="document-list">{documents.map((doc) => <article className="document-row" key={doc.id}><span className="doc-icon"><FileText size={18} /></span><div><h3>{doc.title}</h3><p>{categories.find(([key]) => key === doc.category)?.[1] ?? "Dokument"} · {new Date(doc.created_at).toLocaleDateString("da-DK")}</p></div><button className="complete-button" type="button" disabled={!doc.source_file_path || downloadingId === doc.id} onClick={() => void downloadDocument(doc)} aria-label={"Download " + doc.title}><Download size={16} /><span>{downloadingId === doc.id ? "Henter…" : "Hent"}</span></button></article>)}</div>}
            </section>
          </section>
        </>
      )}

      <footer><span><ShieldCheck size={16} /> Privatliv først</span><p>FristRo giver overblik – ikke juridisk eller finansiel rådgivning.</p></footer>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
