/**
 * dsh-dlq-doctor — Browser UI (Apple HIG DLQ Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-dlq-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-dlq-doctor-panel";
    const SIDE_ID = "dsh-dlq-doctor-side";
    const API_BASE = "/dsh-dlq-doctor/api";
    const STYLE_ID = "dsh-dlq-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "DLQ Doctor",
        "subtitle": "autoCommit/noAck · Pre-Ack · Swallowed Poison · prefetch(0) · Heartbeat Starvation",
        "auditTab": "Consumer Risks",
        "guardTab": "DLQ Router Gen",
        "hits": "Queue Risks",
        "scanBtn": "Audit Consumers",
        "genBtn": "Generate DLQ Router",
        "noScan": "Click Audit Consumers to stop silent message drops, prefetch OOMs, and rebalance storms.",
        "cleanMsg": "Consumers manual-ack after completion, cap prefetch, and route poison pills to DLQ."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "DLQ Doctor 死信与消费诊断",
        "subtitle": "自动确认丢消息 · 提前 Ack · 吞异常阻塞队列 · 无限 Prefetch · 批处理心跳超时",
        "auditTab": "消费可靠性风险",
        "guardTab": "DLQ 路由生成",
        "hits": "队列风险",
        "scanBtn": "审计消息消费",
        "genBtn": "生成 DLQ 退避路由器",
        "noScan": "点击「审计消息消费」，抓出崩了就丢的 autoCommit、毒丸无限卡死与 Rebalance 风暴。",
        "cleanMsg": "消息确认顺序、预取上限、批量心跳保活与死信路由均已到位！"
      }
    };

    const CSS = `
.dq-root { --dq-bg:#f5f5f7; --dq-surface:#ffffff; --dq-glass:rgba(255,255,255,0.78); --dq-fill:rgba(118,118,128,0.12); --dq-border:rgba(60,60,67,0.12); --dq-text:#1d1d1f; --dq-text-2:rgba(29,29,31,0.68); --dq-blue:#0071e3; --dq-green:#248a3d; --dq-red:#d70015; --dq-red-tint:rgba(255,59,48,0.14); --dq-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --dq-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--dq-font); color:var(--dq-text); background:var(--dq-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .dq-root,[data-theme="dark"] .dq-root,[data-color-mode="dark"] .dq-root { --dq-bg:#000000; --dq-surface:#1c1c1e; --dq-glass:rgba(28,28,30,0.78); --dq-fill:rgba(118,118,128,0.24); --dq-border:rgba(255,255,255,0.12); --dq-text:#f5f5f7; --dq-text-2:rgba(245,245,247,0.70); --dq-blue:#0a84ff; --dq-green:#30d158; --dq-red:#ff453a; --dq-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .dq-root { --dq-bg:#000000; --dq-surface:#1c1c1e; --dq-glass:rgba(28,28,30,0.78); --dq-fill:rgba(118,118,128,0.24); --dq-border:rgba(255,255,255,0.12); --dq-text:#f5f5f7; --dq-text-2:rgba(245,245,247,0.70); --dq-blue:#0a84ff; --dq-green:#30d158; --dq-red:#ff453a; --dq-red-tint:rgba(255,69,58,0.18); } }
.dq-num { font-variant-numeric:tabular-nums; }
.dq-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--dq-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--dq-border); flex-wrap:wrap; }
.dq-seg { display:inline-flex; padding:2px; gap:2px; background:var(--dq-fill); border-radius:10px; }
.dq-seg button { border:0; background:transparent; color:var(--dq-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.dq-seg button[aria-selected="true"] { background:var(--dq-surface); color:var(--dq-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.dq-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--dq-fill); color:var(--dq-text); }
.dq-btn-primary { background:var(--dq-blue); color:#fff; }
.dq-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.dq-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.dq-card { background:var(--dq-surface); border:1px solid var(--dq-border); border-radius:14px; padding:13px 15px; }
.dq-kpi-label { font-size:11px; color:var(--dq-text-2); font-weight:500; }
.dq-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.dq-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--dq-border); background:var(--dq-fill); cursor:pointer; }
.dq-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.dq-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--dq-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--dq-text); font-family:var(--dq-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M4 6L16 6L16 14L4 14L4 6M16 10L20 10L20 18L12 18M14 16L12 18L14 20" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "dq-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("topic=orders.events.v1 dlqTopic=orders.events.v1.dlq maxDeliveries=3");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "dq-root" },
        h("div", { className: "dq-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--dq-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "dq-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "dq-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "dq-btn dq-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "dq-body" },
          h("div", { className: "dq-bento dq-num" },
            h("div", { className: "dq-card" }, h("div", { className: "dq-kpi-label" }, t.filesScanned), h("div", { className: "dq-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "dq-card" }, h("div", { className: "dq-kpi-label" }, t.hits), h("div", { className: "dq-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--dq-red)" : "var(--dq-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "dq-card" }, h("div", { className: "dq-kpi-label" }, t.critical), h("div", { className: "dq-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--dq-red)" : "var(--dq-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "dq-card" }, h("div", { className: "dq-kpi-label" }, t.liveAlerts), h("div", { className: "dq-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "dq-card", style: { color: "var(--dq-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "dq-card", style: { color: "var(--dq-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "dq-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--dq-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "dq-badge", style: { background: "var(--dq-red-tint)", color: "var(--dq-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--dq-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--dq-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "dq-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "dq-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "dq-btn dq-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--dq-mono)", fontSize: 11.5, background: "var(--dq-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "dq-pill dq-num", onClick, title: "Open DLQ Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `DLQ · ${c} risks` : "DLQ · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 117, label: () => "DLQ Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "DLQ Doctor",
          guide: [{ id: "dqguide", order: 107, title: () => "DLQ Doctor", description: () => "Kafka/RabbitMQ Offset Loss & Dead-Letter Queue Auditor" }],
        }), "dsh-dlq-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-dlq-doctor-hdr", order: 89 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
