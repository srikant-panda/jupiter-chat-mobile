/**
 * Shared Mermaid preprocessing and theme definitions for the React Native WebView diagram card.
 * Keeps mobile Mermaid diagrams visually identical to Jupiter AI's web theme.
 */

export const SEMANTIC_PALETTES = {
  dark: {
    blue: { fill: "#223240", stroke: "#315E92", text: "#F5F9FF" },
    purple: { fill: "#342B40", stroke: "#6748A0", text: "#FAF5FF" },
    green: { fill: "#233B2C", stroke: "#397848", text: "#F0FFF4" },
    orange: { fill: "#423024", stroke: "#99572D", text: "#FFF7ED" },
    gray: { fill: "#202020", stroke: "#303030", text: "#B8B8B8" },
    red: { fill: "#40272B", stroke: "#B64B56", text: "#FFF1F2" },
    cyan: { fill: "#203B40", stroke: "#308B99", text: "#ECFEFF" },
    yellow: { fill: "#403A24", stroke: "#A68A35", text: "#FEFCE8" },
    pink: { fill: "#40283A", stroke: "#AD528E", text: "#FDF2F8" },
  },
  light: {
    blue: { fill: "#EBF4FF", stroke: "#3B82F6", text: "#1E3A5F" },
    purple: { fill: "#F3EEFF", stroke: "#7C3AED", text: "#3B2066" },
    green: { fill: "#ECFDF5", stroke: "#16A34A", text: "#14532D" },
    orange: { fill: "#FFF4EB", stroke: "#EA580C", text: "#7C2D12" },
    gray: { fill: "#F3F4F6", stroke: "#9CA3AF", text: "#374151" },
    red: { fill: "#FEF2F2", stroke: "#DC2626", text: "#7F1D1D" },
    cyan: { fill: "#ECFEFF", stroke: "#0891B2", text: "#164E63" },
    yellow: { fill: "#FEFCE8", stroke: "#CA8A04", text: "#713F12" },
    pink: { fill: "#FDF2F8", stroke: "#DB2777", text: "#831843" },
  },
};

const SEMANTIC_COLOR_NAMES = Object.keys(SEMANTIC_PALETTES.dark);
const AUTO_COLOR_ROTATION = ["blue", "purple", "green", "orange", "cyan", "pink", "gray"];
const UNSAFE_LABEL_CHARS_RE = /[()[\]{}:/?=&<>@#;,"']/;

const KEYWORD_COLOR_RULES = [
  { color: "red", pattern: /\b(?:error|fail|failed|failure|reject|rejected|deny|denied|threat|attack|alert|crash|invalid|timeout|exception)\b/i },
  { color: "yellow", pattern: /\b(?:warn|warning|decision|branch|pending|retry|throttle|fallback|condition)\b/i },
  { color: "orange", pattern: /\b(?:db|database|sql|postgres|mysql|mongo|redis|cache|storage|disk|ram|memory|hardware|queue|kafka|sqs|broker|external|s3|bucket|store|persist|write)\b/i },
  { color: "green", pattern: /\b(?:os|operating system|kernel|core|engine|exec|execution|alu|worker|runtime|success|complete|completed|commit|verified|verify|output)\b/i },
  { color: "purple", pattern: /\b(?:api|gateway|service|app|application|logic|decode|translate|translation|parse|transform|process|processing|controller|handler|middleware|server|auth)\b/i },
  { color: "cyan", pattern: /\b(?:network|http|https|grpc|ws|websocket|stream|bus|io|i\/o|socket|packet|dns|cdn|proxy|balancer)\b/i },
  { color: "blue", pattern: /\b(?:user|client|browser|frontend|ui|fetch|input|request|start|entry|trigger|source)\b/i },
  { color: "gray", pattern: /\b(?:util|utility|utils|helper|log|logs|metric|metrics|config|secondary|leaf|device|devices|cpu)\b/i },
];

function quoteIfNeeded(rawLabel) {
  let clean = rawLabel
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .trim();
  if (!clean) return rawLabel;
  if (clean.startsWith('"') && clean.endsWith('"') && clean.length >= 2) {
    return `"${clean.slice(1, -1).replace(/\\"/g, "#quot;").replace(/"/g, "#quot;")}"`;
  }
  if (UNSAFE_LABEL_CHARS_RE.test(clean)) {
    return `"${clean.replace(/\\"/g, "#quot;").replace(/"/g, "#quot;")}"`;
  }
  return rawLabel;
}

export function prepareMermaidSource(raw, mode = "dark", direction = null) {
  if (!raw || typeof raw !== "string") return "";
  let text = raw
    .trim()
    .replace(/^```(?:mermaid)?\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .replace(/%%\{[\s\S]*?\}%%/g, "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      return !/^click\s+/i.test(t) && !/(?:javascript|vbscript|data)\s*:/i.test(t);
    })
    .join("\n")
    .trim();

  if (direction === "right" || direction === "down") {
    const dir = direction === "right" ? "LR" : "TD";
    text = text.replace(/^(\s*(?:flowchart|graph)\s+)(?:TD|TB|LR|RL|BT)\b/im, `$1${dir}`);
  }

  const isFlowchart = /^\s*(?:graph|flowchart)\b/m.test(text);
  if (!isFlowchart) return text;

  const lines = text.split("\n").map((line) => {
    const trimmed = line.trim();
    if (
      !trimmed ||
      trimmed.startsWith("%%") ||
      trimmed.startsWith("classDef ") ||
      trimmed.startsWith("class ") ||
      trimmed.startsWith("style ") ||
      trimmed.startsWith("linkStyle ") ||
      trimmed.startsWith("subgraph ") ||
      trimmed === "end" ||
      trimmed.startsWith("direction ")
    ) {
      return line;
    }

    let l = line.replace(/\\"/g, "#quot;");
    l = l.replace(
      /((?:<|o|x)?(?:--+|-+\.+-*|==+|~~~+)(?:>|o|x)?)\s*\|([^|\n]+)\|/g,
      (_, arrow, label) => `${arrow}|${quoteIfNeeded(label)}|`
    );
    l = l.replace(
      /(\b[a-zA-Z_][a-zA-Z0-9_$-]*)\s*\[(?!\s*["(\[/\\])([^\]\n]+)\]/g,
      (m, id, label) => `${id}[${quoteIfNeeded(label)}]`
    );
    return l;
  });

  let working = lines.join("\n");
  const usedColors = new Set();
  const classRegex = /^\s*class\s+[^;\n]+?\s+([a-zA-Z0-9_-]+)\s*;?\s*$/gm;
  let match;
  while ((match = classRegex.exec(working)) !== null) {
    const c = match[1].toLowerCase();
    if (SEMANTIC_COLOR_NAMES.includes(c)) usedColors.add(c);
  }
  const shortRegex = /:::([a-zA-Z0-9_-]+)/g;
  while ((match = shortRegex.exec(working)) !== null) {
    const c = match[1].toLowerCase();
    if (SEMANTIC_COLOR_NAMES.includes(c)) usedColors.add(c);
  }

  const hasExplicit =
    usedColors.size > 0 ||
    /^\s*(?:class|classDef|style)\s+/im.test(working) ||
    /:::[a-zA-Z0-9_-]+/.test(working);

  if (!hasExplicit) {
    const subgraphIds = new Set();
    const nodes = new Map();
    for (const rawLine of working.split("\n")) {
      const t = rawLine.trim();
      if (
        !t ||
        t.startsWith("%%") ||
        /^(?:flowchart|graph|direction|classDef|class|style|linkStyle|click)\b/i.test(t) ||
        t === "end"
      ) {
        continue;
      }
      const sg = t.match(/^subgraph\s+([a-zA-Z0-9_$-]+)/i);
      if (sg) {
        subgraphIds.add(sg[1]);
        continue;
      }
      const cleaned = t.replace(/\|[^|\n]*\|/g, " ");
      const tokRe = /\b([a-zA-Z_][a-zA-Z0-9_$-]*)\s*(?:\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\})?/g;
      let m;
      while ((m = tokRe.exec(cleaned)) !== null) {
        if (subgraphIds.has(m[1])) continue;
        const lbl = (m[2] ?? m[3] ?? m[4] ?? "").replace(/^["']|["']$/g, "").trim();
        if (!nodes.has(m[1]) || (lbl && !nodes.get(m[1]))) {
          nodes.set(m[1], lbl || m[1]);
        }
      }
    }

    const assigns = [];
    let prev = null;
    let idx = 0;
    for (const [id, lbl] of nodes.entries()) {
      let chosen = null;
      for (const rule of KEYWORD_COLOR_RULES) {
        if (rule.pattern.test(lbl) && rule.color !== prev) {
          chosen = rule.color;
          break;
        }
      }
      if (!chosen) {
        chosen = AUTO_COLOR_ROTATION[idx % AUTO_COLOR_ROTATION.length];
        if (chosen === prev) chosen = AUTO_COLOR_ROTATION[(idx + 1) % AUTO_COLOR_ROTATION.length];
      }
      prev = chosen;
      idx++;
      usedColors.add(chosen);
      assigns.push(`    class ${id} ${chosen}`);
    }
    if (assigns.length > 0) {
      working = `${working.trimEnd()}\n\n${assigns.join("\n")}`;
    }
  }

  const palette = mode === "light" ? SEMANTIC_PALETTES.light : SEMANTIC_PALETTES.dark;
  const defs = [];
  for (const c of usedColors) {
    if (!new RegExp(`^\\s*classDef\\s+${c}\\b`, "im").test(working)) {
      const s = palette[c];
      if (s) {
        const sw = c === "gray" ? "1.25px" : "1.5px";
        defs.push(`    classDef ${c} fill:${s.fill},stroke:${s.stroke},color:${s.text},stroke-width:${sw}`);
      }
    }
  }

  return defs.length > 0 ? `${working.trimEnd()}\n\n${defs.join("\n")}` : working;
}

export function buildMermaidHtml(preparedCode, palette, isDark) {
  const p = isDark ? SEMANTIC_PALETTES.dark : SEMANTIC_PALETTES.light;
  const lineTone = isDark ? "#9ca3af" : "#64748b";
  const config = {
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    look: "classic",
    layout: "dagre",
    htmlLabels: false,
    fontFamily: "system-ui, -apple-system, Roboto, sans-serif",
    flowchart: {
      theme: "base",
      look: "classic",
      curve: "basis",
      padding: 16,
      nodeSpacing: 34,
      rankSpacing: 42,
      htmlLabels: false,
      useMaxWidth: true,
    },
    themeVariables: {
      darkMode: isDark,
      background: "transparent",
      primaryColor: p.blue.fill,
      primaryTextColor: p.blue.text,
      primaryBorderColor: p.blue.stroke,
      secondaryColor: p.purple.fill,
      secondaryTextColor: p.purple.text,
      secondaryBorderColor: p.purple.stroke,
      mainBkg: p.blue.fill,
      nodeBkg: p.blue.fill,
      nodeBorder: p.blue.stroke,
      lineColor: lineTone,
      textColor: palette.textPrimary,
      edgeLabelBackground: palette.bgApp,
      clusterBkg: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)",
      clusterBorder: palette.borderDefault,
    },
    themeCSS: `
      svg { background: transparent !important; width: 100% !important; height: auto !important; }
      .node rect.basic.label-container, .node > rect, .actor, .note { rx: 14px; ry: 14px; }
      .node.default > rect, .node.default > polygon, .node.default > path {
        fill: ${p.blue.fill}; stroke: ${p.blue.stroke}; stroke-width: 1.5px;
      }
      .node.default text, .node.default tspan { fill: ${p.blue.text}; }
      .edgePath .path, .flowchart-link { stroke: ${lineTone} !important; stroke-width: 1.5px !important; }
      .marker { fill: ${lineTone} !important; stroke: ${lineTone} !important; }
      .edgeLabel rect { fill: ${palette.bgApp} !important; }
    `,
  };

  const escapedCode = JSON.stringify(preparedCode);
  const serializedConfig = JSON.stringify(config);

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; overflow-x: auto; overflow-y: hidden; font-family: system-ui, -apple-system, Roboto, sans-serif; }
    #out { display: flex; justify-content: center; align-items: center; padding: 8px 4px; width: 100%; }
    #out svg { max-width: 100%; height: auto !important; display: block; }
    .err { color: #ef4444; font-family: monospace; font-size: 12px; padding: 12px; white-space: pre-wrap; }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
</head>
<body>
  <div id="out"></div>
  <script>
    (async () => {
      const out = document.getElementById("out");
      try {
        if (!window.mermaid) throw new Error("Mermaid runtime failed to load");
        window.mermaid.initialize(${serializedConfig});
        const code = ${escapedCode};
        await window.mermaid.parse(code);
        const { svg } = await window.mermaid.render("rn-mermaid-" + Date.now(), code);
        out.innerHTML = svg;
        const postFullHeight = () => {
          const svgEl = out.querySelector("svg");
          const svgRect = svgEl ? svgEl.getBoundingClientRect().height : 0;
          const h = Math.max(
            120,
            Math.ceil(Math.max(document.body.scrollHeight, out.scrollHeight, svgRect)) + 8
          );
          window.ReactNativeWebView?.postMessage(JSON.stringify({ type: "height", height: h }));
        };
        postFullHeight();
        requestAnimationFrame(postFullHeight);
        setTimeout(postFullHeight, 120);
        if (typeof ResizeObserver !== "undefined") {
          new ResizeObserver(postFullHeight).observe(out);
        }
      } catch (e) {
        const msg = e?.message || String(e || "Diagram syntax error");
        out.innerHTML = '<div class="err"></div>';
        out.firstChild.textContent = msg;
        window.ReactNativeWebView?.postMessage(JSON.stringify({ type: "error", message: msg, height: 96 }));
      }
    })();
  </script>
</body>
</html>`;
}
