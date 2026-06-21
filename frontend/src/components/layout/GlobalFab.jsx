import { useEffect, useRef, useState } from "react";
import {
  MessageSquarePlus,
  X,
  StickyNote,
  Sparkles,
  Plus,
  Trash2,
  ChevronLeft,
  Pencil,
  Check,
} from "lucide-react";
import AiChat from "../ai/AiChat";

/* ── localStorage helpers ──────────────────────────────────── */
const NOTES_KEY = "tradex.fab.notes.v1";

const loadNotes = () => {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveNotes = (notes) => {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    /* quota */
  }
};

/* ── Component ─────────────────────────────────────────────── */
export default function GlobalFab() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("notes"); // "notes" | "ai"
  const panelRef = useRef(null);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Close on outside click
  useEffect(() => {
    const onClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      // Slight delay so the opening click doesn't immediately close
      const id = setTimeout(() => document.addEventListener("mousedown", onClick), 50);
      return () => {
        clearTimeout(id);
        document.removeEventListener("mousedown", onClick);
      };
    }
  }, [open]);

  return (
    <>
      {/* Backdrop — subtle dim */}
      {open && <div className="ai-fab-backdrop" onClick={() => setOpen(false)} />}

      {/* Panel */}
      {open && (
        <div ref={panelRef} className="ai-fab-panel">
          {/* Tabs header */}
          <div className="ai-fab-tabs">
            <button
              onClick={() => setTab("notes")}
              className={`ai-fab-tab notes ${tab === "notes" ? "active" : ""}`}
            >
              <StickyNote size={14} /> Notes
            </button>
            <button
              onClick={() => setTab("ai")}
              className={`ai-fab-tab ai ${tab === "ai" ? "active" : ""}`}
            >
              <Sparkles size={14} /> AI Assistant
            </button>
            <button onClick={() => setOpen(false)} className="ai-fab-close" title="Close">
              <X size={16} />
            </button>
          </div>

          {/* Content */}
          <div style={{ flex: 1, minHeight: 0 }}>
            {tab === "notes" ? <NotesPanel /> : <AiPanel />}
          </div>
        </div>
      )}

      {/* FAB button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={`ai-fab-button ${open ? "open" : ""}`}
        title="Quick tools"
        aria-label="Open quick tools"
      >
        {open ? <X size={22} /> : <MessageSquarePlus size={22} />}
      </button>
    </>
  );
}

/* ────────────────────────────────────────────────────────────
   Notes panel – multi-note CRUD backed by localStorage
   ──────────────────────────────────────────────────────────── */
function NotesPanel() {
  const [notes, setNotes] = useState(loadNotes);
  const [activeId, setActiveId] = useState(null);
  const textRef = useRef(null);

  const persist = (next) => {
    setNotes(next);
    saveNotes(next);
  };

  const addNote = () => {
    const note = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: "Untitled note",
      body: "",
      updatedAt: new Date().toISOString(),
    };
    const next = [note, ...notes];
    persist(next);
    setActiveId(note.id);
  };

  const deleteNote = (id) => {
    persist(notes.filter((n) => n.id !== id));
    if (activeId === id) setActiveId(null);
  };

  const updateNote = (id, patch) => {
    persist(
      notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      )
    );
  };

  const activeNote = notes.find((n) => n.id === activeId);

  // Auto-focus textarea when opening a note
  useEffect(() => {
    if (activeNote && textRef.current) {
      textRef.current.focus();
    }
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Single-note editor ───────────────────────────────
  if (activeNote) {
    return (
      <div className="ai-note-editor">
        <div className="ai-note-editor-header">
          <button onClick={() => setActiveId(null)} className="ai-note-back-btn" title="Back to notes list">
            <ChevronLeft size={16} />
          </button>
          <EditableTitle
            value={activeNote.title}
            onChange={(v) => updateNote(activeNote.id, { title: v })}
          />
          <button
            onClick={() => deleteNote(activeNote.id)}
            className="ai-note-delete-btn"
            style={{ marginLeft: "auto" }}
            title="Delete note"
          >
            <Trash2 size={14} />
          </button>
        </div>
        <textarea
          ref={textRef}
          value={activeNote.body}
          onChange={(e) => updateNote(activeNote.id, { body: e.target.value })}
          placeholder="Start writing…"
          className="ai-note-textarea"
        />
        <div className="ai-note-footer">
          Updated {new Date(activeNote.updatedAt).toLocaleString()}
        </div>
      </div>
    );
  }

  // ── Notes list ──────────────────────────────────────
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="ai-notes-header">
        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
          {notes.length} note{notes.length !== 1 ? "s" : ""}
        </span>
        <button onClick={addNote} className="ai-notes-new-btn">
          <Plus size={13} /> New note
        </button>
      </div>
      <div className="ai-notes-list">
        {notes.length === 0 ? (
          <div className="ai-note-empty">
            <StickyNote size={24} style={{ display: "block", margin: "0 auto 8px", color: "var(--text-muted)" }} />
            No notes yet. Create one to jot down
            <br />
            observations, strategies, or trade ideas.
          </div>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {notes.map((n) => (
              <li key={n.id}>
                <button onClick={() => setActiveId(n.id)} className="ai-note-item">
                  <div className="ai-note-title">{n.title}</div>
                  <div className="ai-note-meta">
                    <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {n.body ? n.body.slice(0, 60) : "Empty note"}
                    </span>
                    <span>{fmtRelativeShort(n.updatedAt)}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ── Inline editable title ──────────────────────────────── */
function EditableTitle({ value, onChange }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);

  const commit = () => {
    const next = draft.trim() || "Untitled note";
    onChange(next);
    setDraft(next);
    setEditing(false);
  };

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  if (editing) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
        style={{ display: "flex", alignItems: "center", gap: "4px", flex: 1, minWidth: 0 }}
      >
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          style={{
            flex: 1,
            background: "var(--bg-hover)",
            borderRadius: "6px",
            padding: "4px 8px",
            fontSize: "13px",
            color: "var(--text-primary)",
            border: "1px solid var(--accent-primary)",
            outline: "none",
          }}
        />
        <button
          type="submit"
          style={{ background: "transparent", border: "none", color: "var(--accent-light)", cursor: "pointer", padding: "4px" }}
        >
          <Check size={14} />
        </button>
      </form>
    );
  }

  return (
    <button
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0, background: "transparent", border: "none", cursor: "pointer" }}
      title="Click to rename"
    >
      <span
        style={{
          fontSize: "13px",
          fontWeight: "600",
          color: "var(--text-primary)",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {value}
      </span>
      <Pencil size={12} style={{ color: "var(--text-muted)", flexShrink: 0 }} />
    </button>
  );
}

/* ── AI panel (uses global AiChat) ──────────────────────── */
function AiPanel() {
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <AiChat
        context={{}}
        storageKey="tradex.fab.ai.general"
        placeholder="Ask a quick markets question…"
        compact
        suggestions={[
          "What moved the market today?",
          "Explain P/E ratio briefly",
          "Best sectors to watch this week?",
        ]}
      />
    </div>
  );
}

/* ── Tiny relative timestamp ────────────────────────────── */
function fmtRelativeShort(iso) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "";
  const diff = Date.now() - t;
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return `${Math.floor(diff / 86_400_000)}d ago`;
}
