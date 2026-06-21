import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AiChat from "../components/ai/AiChat";
import api from "../services/api";
import {
  ARTICLE_PROVIDERS,
  BROADCAST_CHANNELS,
  loadIntelSettings,
  loadNewsMarket,
  saveIntelSettings,
  saveNewsMarket,
} from "../config/broadcastChannels";

const fmtRelative = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return `${Math.floor(diff / 86_400_000)}d ago`;
};

const MARKETS = [
  { key: "USA", label: "US" },
  { key: "INDIA", label: "India" },
  { key: "BOTH", label: "Global" },
];

export default function News() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const market = params.get("market") || loadNewsMarket();
  const setMarket = (m) => {
    saveNewsMarket(m);
    setParams({ market: m }, { replace: true });
  };

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/dashboard", { replace: true });
    }
  };

  const [activeTab, setActiveTab] = useState("broadcasts");
  const [settings, setSettings] = useState(loadIntelSettings);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [todayOnly, setTodayOnly] = useState(false);
  const [companyOnly, setCompanyOnly] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [resolvedSymbol, setResolvedSymbol] = useState(null);
  const [freeTextQuery, setFreeTextQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  // ── Broadcast state ──
  const [muted, setMuted] = useState(true);

  const channels = useMemo(
    () =>
      BROADCAST_CHANNELS.filter(
        (c) => !market || market === "BOTH" || c.market === market
      ),
    [market]
  );

  const enabledKeys = channels
    .filter((c) => settings.channels[c.key])
    .map((c) => c.key);

  const [focusedKey, setFocusedKey] = useState(enabledKeys[0] || channels[0]?.key);

  if (focusedKey && !enabledKeys.includes(focusedKey)) {
    const next = enabledKeys[0];
    if (next && next !== focusedKey) setFocusedKey(next);
  }

  const focused = channels.find((c) => c.key === focusedKey) || channels[0];

  const [liveByChannel, setLiveByChannel] = useState({});

  useEffect(() => {
    if (!focused) return;
    const key = focused.key;

    if (focused.useStaticOnly && focused.liveVideoId) {
      queueMicrotask(() =>
        setLiveByChannel((s) => ({
          ...s,
          [key]: { videoId: focused.liveVideoId, isLive: true },
        }))
      );
      return;
    }

    let alive = true;
    const resolve = async () => {
      try {
        const res = await api.get(
          `/api/news/live?channel=${encodeURIComponent(focused.channelId)}`
        );
        if (!alive) return;
        const videoId = res.data?.videoId || focused.liveVideoId || null;
        setLiveByChannel((s) => ({
          ...s,
          [key]: videoId
            ? { videoId, isLive: res.data?.videoId ? !!res.data.isLive : true }
            : "none",
        }));
      } catch {
        if (alive)
          setLiveByChannel((s) => ({
            ...s,
            [key]: focused.liveVideoId
              ? { videoId: focused.liveVideoId, isLive: true }
              : "none",
          }));
      }
    };

    const existing = liveByChannel[key];
    if (!existing || existing === "loading") {
      queueMicrotask(() => setLiveByChannel((s) => ({ ...s, [key]: "loading" })));
      resolve();
    }
    const id = setInterval(() => {
      const cur = liveByChannel[key];
      if (cur === "none") resolve();
    }, 60_000);

    return () => {
      alive = false;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused?.key, focused?.liveVideoId]);

  const live = focused ? liveByChannel[focused.key] : null;
  const embedOrigin =
    typeof window !== "undefined" ? window.location.origin : "";
  const embedUrl = (videoId) =>
    `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=${
      muted ? 1 : 0
    }&modestbranding=1&playsinline=1&rel=0${
      embedOrigin ? `&origin=${encodeURIComponent(embedOrigin)}` : ""
    }`;

  const youtubeChannelUrl = (channelId) =>
    `https://www.youtube.com/channel/${channelId}/live`;

  const toggleChannel = (key) => {
    const next = {
      ...settings,
      channels: { ...settings.channels, [key]: !settings.channels[key] },
    };
    setSettings(next);
    saveIntelSettings(next);
  };

  // ── Search / Resolve ──
  useEffect(() => {
    const q = searchTerm.trim();
    let alive = true;
    const t = setTimeout(async () => {
      if (!q) {
        if (alive) setSuggestions([]);
        return;
      }
      try {
        const res = await api.get(
          `/api/stocks/search?q=${encodeURIComponent(q)}&market=${market}`
        );
        if (alive) setSuggestions((res.data || []).slice(0, 6));
      } catch {
        /* noop */
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [searchTerm, market]);

  useEffect(() => {
    const onDown = (e) => {
      if (!searchRef.current?.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // ── Fetch news feed ──
  const fetchFeed = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        market,
        since: `${settings.maxAgeHours || 12}h`,
        limit: "80",
      });
      if (resolvedSymbol?.symbol) qs.set("symbols", resolvedSymbol.symbol);
      const qText = resolvedSymbol?.name || freeTextQuery;
      if (qText) qs.set("q", qText);
      if (todayOnly) qs.set("dateOnly", "today");
      const res = await api.get(`/api/news/feed?${qs.toString()}`);
      setItems(res.data.items || []);
    } catch {
      /* noop */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    const run = async () => {
      if (!alive) return;
      await fetchFeed();
    };
    const t = setTimeout(run, 0);
    const id = setInterval(run, (settings.refreshIntervalSec || 60) * 1000);
    return () => {
      alive = false;
      clearTimeout(t);
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    market,
    resolvedSymbol?.symbol,
    freeTextQuery,
    todayOnly,
    settings.maxAgeHours,
    settings.refreshIntervalSec,
  ]);

  const companyTerm = (resolvedSymbol?.name || freeTextQuery || "").trim();

  const needles = useMemo(() => {
    const out = new Set();
    if (companyTerm) {
      out.add(companyTerm.toLowerCase());
      const first = companyTerm.split(/\s+/)[0]?.toLowerCase();
      if (first && first.length >= 3) out.add(first);
    }
    if (resolvedSymbol?.symbol) {
      out.add(resolvedSymbol.symbol.toLowerCase().replace(/\.(ns|bo)$/i, ""));
    }
    return out;
  }, [companyTerm, resolvedSymbol]);

  const filtered = useMemo(() => {
    const passesCompany = (it) => {
      if (!companyOnly || needles.size === 0) return true;
      const hay = `${it.title} ${it.source}`.toLowerCase();
      for (const n of needles) if (hay.includes(n)) return true;
      return false;
    };
    return items
      .filter((it) => settings.sources[it.provider] !== false)
      .filter(passesCompany)
      .slice()
      .sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
  }, [items, settings.sources, companyOnly, needles]);

  const toggleSource = (key) => {
    const next = {
      ...settings,
      sources: { ...settings.sources, [key]: !settings.sources[key] },
    };
    setSettings(next);
    saveIntelSettings(next);
  };

  const pickSuggestion = (s) => {
    setResolvedSymbol({ symbol: s.symbol, name: s.name });
    setSearchTerm(s.name || s.symbol);
    setShowSuggestions(false);
  };

  const clearSearch = () => {
    setResolvedSymbol(null);
    setFreeTextQuery("");
    setSearchTerm("");
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const submitFreeText = () => {
    const q = searchTerm.trim();
    if (!q) return;
    setResolvedSymbol(null);
    setFreeTextQuery(q);
    setShowSuggestions(false);
  };

  return (
    <div style={{ backgroundColor: "var(--bg-primary)", minHeight: "100vh", color: "var(--text-primary)" }}>
      {/* ═══ TOP HEADER ═══ */}
      <div className="container-fluid py-3" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="row align-items-center">
          <div className="col-auto">
            <button
              className="btn btn-outline-primary btn-sm me-2"
              onClick={goBack}
              title="Back"
            >
              ← Back
            </button>
          </div>
          <div className="col">
            <h4 className="mb-0 page-title">
              News Terminal
            </h4>
          </div>
          <div className="col-auto">
            {/* Market selector pills */}
            <div className="btn-group btn-group-sm">
              {MARKETS.map((m) => (
                <button
                  key={m.key}
                  className={`btn ${market === m.key ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => setMarket(m.key)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="col-auto" ref={searchRef} style={{ position: "relative" }}>
            <input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submitFreeText();
                }
              }}
              placeholder="Search company/ticker..."
              className="form-control form-control-sm"
              style={{ width: "220px" }}
            />
            {(searchTerm || resolvedSymbol) && (
              <button
                onClick={clearSearch}
                className="btn btn-sm"
                style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", color: "var(--text-secondary)", padding: "0 4px" }}
              >
                ✕
              </button>
            )}
            {showSuggestions && suggestions.length > 0 && (
              <div className="search-results" style={{ width: "220px" }}>
                {suggestions.map((s) => (
                  <div
                    key={s.symbol}
                    className="search-result-item"
                    onClick={() => pickSuggestion(s)}
                  >
                    <strong>{s.symbol}</strong>{" "}
                    <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{s.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {resolvedSymbol && (
            <div className="col-auto">
              <span className="badge-admin">{resolvedSymbol.symbol}</span>
              <button className="btn btn-sm ms-1" style={{ color: "var(--loss)", fontSize: "0.8rem" }} onClick={clearSearch}>✕</button>
            </div>
          )}
        </div>
      </div>

      {/* ═══ BOOTSTRAP NAV TABS ═══ */}
      <div className="container-fluid mt-3">
        <ul className="nav nav-tabs mb-4">
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === "broadcasts" ? "active" : ""}`}
              onClick={() => setActiveTab("broadcasts")}
            >
              📺 Live Broadcasts
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === "headlines" ? "active" : ""}`}
              onClick={() => setActiveTab("headlines")}
            >
              📰 Headlines
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === "markets" ? "active" : ""}`}
              onClick={() => setActiveTab("markets")}
            >
              📊 Markets
            </button>
          </li>
        </ul>

        {/* ═══ TAB CONTENT ═══ */}
        <div className="news-tab-content">
          {/* ──── LIVE BROADCASTS TAB ──── */}
          {activeTab === "broadcasts" && (
            <div className="row g-4">
              {/* YouTube Embed */}
              <div className="col-12 col-md-8">
                <div className="card">
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <span>
                      {focused && (
                        <>
                          <span className="channel-dot me-2" style={{ backgroundColor: focused.accent }} />
                          {focused.name}
                          {live && live !== "loading" && live !== "none" && (
                            <span className="ms-2 badge bg-danger" style={{ fontSize: "0.65rem" }}>
                              <span className="live-dot me-1" /> LIVE
                            </span>
                          )}
                        </>
                      )}
                    </span>
                    <div>
                      <button
                        className="btn btn-outline-primary btn-sm me-2"
                        onClick={() => setMuted((m) => !m)}
                      >
                        {muted ? "🔇 Unmute" : "🔊 Mute"}
                      </button>
                      {focused && (
                        <a
                          href={youtubeChannelUrl(focused.channelId)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline-primary btn-sm"
                        >
                          Open on YouTube ↗
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="card-body p-0">
                    <div className="yt-embed-container">
                      {live && live !== "loading" && live !== "none" ? (
                        <iframe
                          key={`${focused.key}-${live.videoId}-${muted ? "m" : "u"}`}
                          src={embedUrl(live.videoId)}
                          title={focused.name}
                          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allowFullScreen
                        />
                      ) : (
                        <div style={{
                          position: "absolute", inset: 0, display: "flex", alignItems: "center",
                          justifyContent: "center", flexDirection: "column", gap: "8px",
                        }}>
                          {live === "loading" || !live ? (
                            <>
                              <div className="spinner-border spinner-border-sm" style={{ color: "var(--accent-primary)" }} role="status" />
                              <span className="text-muted" style={{ fontSize: "0.85rem" }}>Resolving live stream…</span>
                            </>
                          ) : (
                            <>
                              <span className="text-muted">{focused?.name} isn't live right now</span>
                              <a
                                href={youtubeChannelUrl(focused?.channelId)}
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: "var(--accent-light)", fontSize: "0.85rem" }}
                              >
                                Open channel on YouTube ↗
                              </a>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Channel List */}
              <div className="col-12 col-md-4">
                <div className="card">
                  <div className="card-header">Channels</div>
                  <div className="card-body p-0">
                    <div className="list-group list-group-flush">
                      {channels.map((c) => {
                        const on = !!settings.channels[c.key];
                        const isFocused = c.key === focused?.key;
                        const channelLive = liveByChannel[c.key];
                        const isLive = channelLive && channelLive !== "loading" && channelLive !== "none";
                        return (
                          <button
                            key={c.key}
                            className={`list-group-item list-group-item-action d-flex justify-content-between align-items-center ${isFocused ? "active" : ""}`}
                            onClick={() => {
                              if (!on) toggleChannel(c.key);
                              setFocusedKey(c.key);
                            }}
                            style={!on ? { opacity: 0.4 } : {}}
                          >
                            <span className="d-flex align-items-center gap-2">
                              <span className="channel-dot" style={{ backgroundColor: c.accent }} />
                              <span style={{ fontSize: "0.85rem" }}>{c.name}</span>
                            </span>
                            <span className="d-flex align-items-center gap-2">
                              {isLive && <span className="live-dot" />}
                              <span style={{
                                fontSize: "0.65rem", fontWeight: "bold",
                                color: on ? "var(--accent-light)" : "var(--text-muted)"
                              }}>
                                {on ? "ON" : "OFF"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <small className="d-block text-center mt-2" style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                  Click a channel to watch. Double-click to toggle on/off.
                </small>
              </div>
            </div>
          )}

          {/* ──── HEADLINES TAB ──── */}
          {activeTab === "headlines" && (
            <div>
              {/* Filter bar */}
              <div className="d-flex flex-wrap gap-2 mb-3 align-items-center">
                <button
                  className={`btn btn-sm ${todayOnly ? "btn-primary" : "btn-outline-primary"}`}
                  onClick={() => setTodayOnly((v) => !v)}
                >
                  📅 {todayOnly ? "Today Only ✓" : "Today"}
                </button>
                {companyTerm && (
                  <button
                    className={`btn btn-sm ${companyOnly ? "btn-primary" : "btn-outline-primary"}`}
                    onClick={() => setCompanyOnly((v) => !v)}
                  >
                    🏢 {companyOnly ? "Company Only ✓" : "Company Filter"}
                  </button>
                )}
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={fetchFeed}
                  disabled={loading}
                >
                  {loading ? (
                    <><span className="spinner-border spinner-border-sm me-1" role="status" /> Refreshing...</>
                  ) : (
                    "🔄 Refresh"
                  )}
                </button>
                <span className="text-muted" style={{ fontSize: "0.8rem", marginLeft: "auto" }}>
                  {filtered.length} articles
                </span>
              </div>

              {/* Articles Grid */}
              {loading && items.length === 0 ? (
                <div className="text-center py-5">
                  <div className="spinner-border" style={{ color: "var(--accent-primary)" }} role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <div className="mt-2 text-muted">Loading headlines…</div>
                </div>
              ) : filtered.length === 0 ? (
                <div className="card p-5 text-center text-muted">
                  {resolvedSymbol
                    ? `No recent news for ${resolvedSymbol.symbol}.`
                    : "No news right now. Try adjusting your filters."}
                </div>
              ) : (
                <div className="row g-3">
                  {filtered.map((n) => (
                    <div key={n.id} className="col-12 col-md-6 col-lg-4">
                      <div className="card news-article-card h-100">
                        <div className="card-body d-flex flex-column">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span
                              className="badge"
                              style={{
                                backgroundColor: "rgba(124, 58, 237, 0.15)",
                                color: "var(--accent-light)",
                                border: "1px solid rgba(124, 58, 237, 0.3)",
                                fontSize: "0.65rem",
                                maxWidth: "70%",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                               {n.source}
                            </span>
                            <small className="text-muted" style={{ fontSize: "0.7rem" }}>
                              {fmtRelative(n.publishedAt)}
                            </small>
                          </div>
                          <h6
                            className="card-title flex-grow-1"
                            style={{
                              color: "var(--text-primary)",
                              fontSize: "0.9rem",
                              lineHeight: "1.4",
                              display: "-webkit-box",
                              WebkitLineClamp: 3,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {n.title}
                          </h6>
                          {n.description && (
                            <p style={{
                              color: "var(--text-secondary)",
                              fontSize: "0.78rem",
                              lineHeight: "1.3",
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                              marginBottom: "8px",
                            }}>
                              {n.description}
                            </p>
                          )}
                          <a
                            href={n.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: "var(--accent-light)", fontSize: "0.8rem", textDecoration: "none" }}
                          >
                            Read More →
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ──── MARKETS TAB ──── */}
          {activeTab === "markets" && (
            <div>
              <div className="row g-3 mb-4">
                {/* Market selector */}
                <div className="col-12">
                  <div className="card">
                    <div className="card-header">Market Overview</div>
                    <div className="card-body">
                      <div className="d-flex gap-2 mb-3">
                        {MARKETS.map((m) => (
                          <button
                            key={m.key}
                            className={`btn btn-sm ${market === m.key ? "btn-primary" : "btn-outline-primary"}`}
                            onClick={() => setMarket(m.key)}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-muted" style={{ fontSize: "0.85rem" }}>
                        Currently viewing: <strong style={{ color: "var(--accent-light)" }}>{MARKETS.find(m => m.key === market)?.label || market}</strong> markets
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Assistant */}
              <div className="row g-3">
                <div className="col-12">
                  <div className="card">
                    <div className="card-header d-flex justify-content-between align-items-center">
                      <span>✨ AI Assistant {companyTerm ? ` — ${companyTerm}` : ""}</span>
                      <small className="text-muted" style={{ fontSize: "0.65rem", textTransform: "uppercase" }}>
                        educational, not financial advice
                      </small>
                    </div>
                    <div className="card-body" style={{ minHeight: "400px" }}>
                      <AiChat
                        context={{
                          company: companyTerm || undefined,
                          symbol: resolvedSymbol?.symbol,
                          market,
                        }}
                        storageKey={`tradex.ai.news.${companyTerm || "general"}.${market}`}
                        placeholder={
                          companyTerm
                            ? `Ask about ${companyTerm}…`
                            : "Ask a quick markets question…"
                        }
                        suggestions={
                          companyTerm
                            ? [
                                `What does ${companyTerm} do?`,
                                `Recent news themes for ${companyTerm}?`,
                                `Key risks for ${companyTerm}?`,
                              ]
                            : [
                                "What moved the market today?",
                                "Explain P/E ratio briefly",
                                "How do circuit limits work?",
                              ]
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* News Sources */}
              <div className="row g-3 mt-2">
                <div className="col-12">
                  <div className="card">
                    <div className="card-header">News Sources</div>
                    <div className="card-body">
                      <div className="row g-2">
                        {ARTICLE_PROVIDERS.map((p) => (
                          <div key={p.key} className="col-6 col-md-4 col-lg-3">
                            <button
                              className={`btn btn-sm w-100 ${settings.sources[p.key] !== false ? "btn-outline-primary" : ""}`}
                              style={settings.sources[p.key] === false ? { borderColor: "var(--border)", color: "var(--text-muted)" } : {}}
                              onClick={() => toggleSource(p.key)}
                            >
                              {settings.sources[p.key] !== false ? "✓ " : ""}{p.name}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
