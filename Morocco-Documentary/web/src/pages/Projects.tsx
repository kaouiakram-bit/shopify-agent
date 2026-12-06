import React, { useEffect, useState } from "react";
import { api, STATUS_LABELS } from "../api";

export const ProjectsPage: React.FC = () => {
  const [list, setList] = useState<any[]>([]);
  useEffect(() => { api<any[]>("/api/projects").then(setList); }, []);
  return (
    <div>
      <h2>Productions</h2>
      {list.length === 0 && <p className="muted">Aucune production pour l'instant.</p>}
      <div className="list">
        {list.map((p) => (
          <a key={p.id} className="row" href={`#/projet/${p.id}`}>
            <span>{p.id}</span>
            <span className={`status s-${p.status}`}>{STATUS_LABELS[p.status] || p.status}{p.running ? " ⏳" : ""}</span>
          </a>
        ))}
      </div>
    </div>
  );
};
