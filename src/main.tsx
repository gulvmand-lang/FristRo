import React from "react";
import ReactDOM from "react-dom/client";
import { CalendarDays, CheckCircle2, FileText, LockKeyhole, Plus, ShieldCheck, Sparkles } from "lucide-react";
import "./style.css";

function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="FristRo hjem">
          <span className="brand-mark">f.</span>
          <span>FristRo</span>
        </a>
        <span className="private-label"><LockKeyhole size={14} /> Dine dokumenter. Dit overblik.</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><Sparkles size={15} /> Mere overblik, mindre uro</div>
        <h1>Vigtige frister.<br /><em>Helt enkelt.</em></h1>
        <p className="intro">Saml dine breve, aftaler og abonnementer ét sted. FristRo hjælper dig med at forstå indholdet og huske det, du skal reagere på.</p>
        <button className="primary" onClick={() => document.getElementById("upload")?.click()}>
          <Plus size={18} /> Tilføj dokument
        </button>
        <input id="upload" type="file" accept="image/*,.pdf" hidden onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) alert(`"${file.name}" er valgt. Upload og dokumentanalyse aktiveres i næste udviklingstrin.`);
        }} />
        <p className="microcopy">Brev, PDF eller foto · Du bestemmer, hvad der gemmes</p>
      </section>

      <section className="overview">
        <div className="section-heading">
          <div><span className="kicker">DIT OVERBLIK</span><h2>Frister på vej</h2></div>
          <span className="count">0 aktive</span>
        </div>
        <div className="empty">
          <div className="empty-icon"><CalendarDays size={25} /></div>
          <h3>Her får du ro på dine frister</h3>
          <p>Tilføj et dokument, så kan du gemme en vigtig dato og få overblik over, hvad der skal ske.</p>
        </div>
      </section>

      <section className="steps">
        <article><span className="step-icon"><FileText size={19} /></span><div><h3>1. Tilføj</h3><p>Fotografér eller upload et dokument.</p></div></article>
        <article><span className="step-icon"><Sparkles size={19} /></span><div><h3>2. Forstå</h3><p>Få indholdet forklaret i almindeligt dansk.</p></div></article>
        <article><span className="step-icon"><CheckCircle2 size={19} /></span><div><h3>3. Bekræft</h3><p>Kontrollér datoen, og vælg dine påmindelser.</p></div></article>
      </section>

      <footer>
        <span><ShieldCheck size={16} /> Privatliv først</span>
        <p>FristRo giver overblik – ikke juridisk eller finansiel rådgivning.</p>
      </footer>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App /></React.StrictMode>
);
