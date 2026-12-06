import React, { useEffect, useState } from "react";
import { Home } from "./pages/Home";
import { ProjectPage } from "./pages/Project";
import { VoicePage } from "./pages/Voice";
import { SettingsPage } from "./pages/Settings";
import { ProjectsPage } from "./pages/Projects";

function useHash() {
  const [hash, setHash] = useState(window.location.hash || "#/");
  useEffect(() => {
    const on = () => setHash(window.location.hash || "#/");
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}

export const go = (h: string) => {
  window.location.hash = h;
  window.scrollTo(0, 0);
};

export const App: React.FC = () => {
  const hash = useHash();
  const [, route, id] = hash.split("/");
  let page: React.ReactNode = <Home />;
  if (route === "projet" && id) page = <ProjectPage id={id} />;
  else if (route === "productions") page = <ProjectsPage />;
  else if (route === "voix") page = <VoicePage />;
  else if (route === "reglages") page = <SettingsPage />;
  const nav = (h: string, label: string) => (
    <a className={hash.startsWith(h) && (h !== "#/" || hash === "#/") ? "active" : ""} href={h}>{label}</a>
  );
  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">
          <span className="star">✦</span>
          <span>
            <b dir="rtl">استوديو الوثائقي المغربي</b>
            <small>Morocco Documentary AI Studio</small>
          </span>
        </a>
        <nav>
          {nav("#/", "Villes")}
          {nav("#/productions", "Productions")}
          {nav("#/voix", "Ma voix")}
          {nav("#/reglages", "Réglages")}
        </nav>
      </header>
      <main>{page}</main>
    </div>
  );
};
