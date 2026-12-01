import React from "react";
import { View, Text, ScrollView, Linking, StyleSheet } from "react-native";
import { useTheme } from "../../context/ThemeContext";
import { blockDrawerSwipe, clearDrawerSwipeBlock } from "../../utils/swipeGuard";
import CodeBlockCard from "./CodeBlockCard";
import MermaidCard from "./MermaidCard";

/**
 * Lightweight native Markdown renderer supporting fenced code blocks, Mermaid cards,
 * horizontal-scrolling tables, headings, lists, blockquotes, horizontal rules, inline code,
 * bold, italic, and links.
 */
function renderInline(text, palette, fontSize, keyPrefix = "") {
  const tokens = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push(
        <Text key={key} style={{ fontWeight: "700", color: palette.textPrimary }}>
          {raw.slice(2, -2)}
        </Text>
      );
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push(
        <Text key={key} style={{ fontStyle: "italic" }}>
          {raw.slice(1, -1)}
        </Text>
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push(
        <Text
          key={key}
          style={{
            fontFamily: "monospace",
            fontSize: Math.max(12, fontSize - 2),
            backgroundColor: palette.inlineCodeBg,
            color: palette.inlineCodeText,
          }}
        >
          {` ${raw.slice(1, -1)} `}
        </Text>
      );
    } else if (raw.startsWith("[")) {
      const linkMatch = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const label = linkMatch[1];
        const url = linkMatch[2];
        tokens.push(
          <Text
            key={key}
            style={{ color: palette.accent, textDecorationLine: "underline" }}
            onPress={() => Linking.openURL(url).catch(() => {})}
          >
            {label}
          </Text>
        );
      } else {
        tokens.push(raw);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function splitBlocks(markdown) {
  const lines = (markdown || "").split("\n");
  const blocks = [];
  let textLines = [];
  let inFence = false;
  let fenceLang = "text";
  let fenceLines = [];

  const flushText = () => {
    if (textLines.length > 0) {
      blocks.push({ type: "text", content: textLines.join("\n") });
      textLines = [];
    }
  };

  for (const line of lines) {
    const fenceStart = !inFence && line.match(/^\s*(?:```|~~~)\s*([a-zA-Z0-9_-]*)\s*$/);
    if (fenceStart) {
      flushText();
      inFence = true;
      fenceLang = (fenceStart[1] || "text").toLowerCase();
      fenceLines = [];
      continue;
    }

    if (inFence) {
      if (/^\s*(?:```|~~~)\s*$/.test(line)) {
        blocks.push({
          type: "code",
          language: fenceLang,
          content: fenceLines.join("\n"),
          open: false,
        });
        inFence = false;
        fenceLang = "text";
        fenceLines = [];
      } else {
        fenceLines.push(line);
      }
    } else {
      textLines.push(line);
    }
  }

  if (inFence) {
    blocks.push({
      type: "code",
      language: fenceLang,
      content: fenceLines.join("\n"),
      open: true,
    });
  } else {
    flushText();
  }

  return blocks;
}

function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === "\\" && trimmed[i + 1] === "|") {
      current += "|";
      i++;
    } else if (trimmed[i] === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += trimmed[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparator(line) {
  const trimmed = (line || "").trim();
  if (!trimmed.includes("|") || !trimmed.includes("-")) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell));
}

function parseAlignments(separatorLine) {
  return splitTableRow(separatorLine).map((cell) => {
    const startsColon = cell.startsWith(":");
    const endsColon = cell.endsWith(":");
    if (startsColon && endsColon) return "center";
    if (endsColon) return "right";
    return "left";
  });
}

function splitTextSegments(content) {
  const lines = content.split("\n");
  const segments = [];
  let lineBuffer = [];

  const flushLines = () => {
    if (lineBuffer.length > 0) {
      segments.push({ type: "lines", lines: lineBuffer });
      lineBuffer = [];
    }
  };

  let i = 0;
  while (i < lines.length) {
    if (
      i + 1 < lines.length &&
      lines[i].includes("|") &&
      isTableSeparator(lines[i + 1])
    ) {
      flushLines();
      const headers = splitTableRow(lines[i]);
      const alignments = parseAlignments(lines[i + 1]);
      const rows = [];
      let r = i + 2;
      while (r < lines.length) {
        const rowTrimmed = lines[r].trim();
        if (!rowTrimmed || !rowTrimmed.includes("|")) break;
        const parsedRow = splitTableRow(lines[r]);
        const normalized = headers.map((_, idx) => parsedRow[idx] ?? "");
        rows.push(normalized);
        r++;
      }
      segments.push({ type: "table", headers, alignments, rows });
      i = r;
      continue;
    }

    lineBuffer.push(lines[i]);
    i++;
  }

  flushLines();
  return segments;
}

function MarkdownTable({ headers, alignments, rows, palette, fontSize }) {
  const colWidths = headers.map((header, colIdx) => {
    let maxLen = header.length;
    for (const row of rows) {
      const len = (row[colIdx] || "").length;
      if (len > maxLen) maxLen = len;
    }
    const charPx = Math.max(7.5, fontSize * 0.56);
    return Math.min(240, Math.max(92, Math.round(maxLen * charPx + 26)));
  });

  const cellTextStyle = {
    fontSize: Math.max(12, fontSize - 1),
    lineHeight: Math.round(Math.max(12, fontSize - 1) * 1.45),
  };

  return (
    <View
      style={[
        styles.tableWrapper,
        {
          borderColor: palette.borderDefault,
          backgroundColor: palette.bgSurface,
        },
      ]}
    >
      <ScrollView
        horizontal
        nestedScrollEnabled
        showsHorizontalScrollIndicator
        onTouchStart={blockDrawerSwipe}
        onTouchEnd={clearDrawerSwipeBlock}
        onTouchCancel={clearDrawerSwipeBlock}
      >
        <View style={styles.tableInner}>
          <View
            style={[
              styles.tableRow,
              {
                backgroundColor: palette.bgSurfaceElevated,
                borderBottomColor: palette.borderDefault,
              },
            ]}
          >
            {headers.map((header, cIdx) => (
              <View
                key={`th-${cIdx}`}
                style={[
                  styles.tableCell,
                  {
                    width: colWidths[cIdx],
                    borderRightWidth: cIdx < headers.length - 1 ? 1 : 0,
                    borderRightColor: palette.borderSubtle,
                  },
                ]}
              >
                <Text
                  selectable
                  style={[
                    cellTextStyle,
                    {
                      fontWeight: "700",
                      color: palette.textPrimary,
                      textAlign: alignments[cIdx] || "left",
                    },
                  ]}
                >
                  {renderInline(header, palette, cellTextStyle.fontSize, `th-${cIdx}`)}
                </Text>
              </View>
            ))}
          </View>

          {rows.map((row, rIdx) => (
            <View
              key={`tr-${rIdx}`}
              style={[
                styles.tableRow,
                {
                  borderBottomWidth: rIdx < rows.length - 1 ? 1 : 0,
                  borderBottomColor: palette.borderSubtle,
                },
              ]}
            >
              {row.map((cell, cIdx) => (
                <View
                  key={`td-${rIdx}-${cIdx}`}
                  style={[
                    styles.tableCell,
                    {
                      width: colWidths[cIdx],
                      borderRightWidth: cIdx < headers.length - 1 ? 1 : 0,
                      borderRightColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    selectable
                    style={[
                      cellTextStyle,
                      {
                        color: palette.textPrimary,
                        textAlign: alignments[cIdx] || "left",
                      },
                    ]}
                  >
                    {renderInline(
                      cell,
                      palette,
                      cellTextStyle.fontSize,
                      `td-${rIdx}-${cIdx}`
                    )}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export default function MarkdownRenderer({ content = "", streaming = false }) {
  const { palette, fontSize } = useTheme();
  const blocks = splitBlocks(content);

  return (
    <View style={styles.root}>
      {blocks.map((block, bIdx) => {
        if (block.type === "code") {
          if (block.language === "mermaid") {
            return (
              <MermaidCard
                key={`m-${bIdx}`}
                code={block.content}
                blockOpen={Boolean(streaming && block.open)}
              />
            );
          }
          return (
            <CodeBlockCard
              key={`c-${bIdx}`}
              code={block.content}
              language={block.language === "d2lang" ? "d2" : block.language}
            />
          );
        }

        const segments = splitTextSegments(block.content);
        return (
          <View key={`t-${bIdx}`} style={styles.textBlock}>
            {segments.map((seg, sIdx) => {
              if (seg.type === "table") {
                return (
                  <MarkdownTable
                    key={`tbl-${bIdx}-${sIdx}`}
                    headers={seg.headers}
                    alignments={seg.alignments}
                    rows={seg.rows}
                    palette={palette}
                    fontSize={fontSize}
                  />
                );
              }

              return seg.lines.map((line, lIdx) => {
                const lineKey = `${sIdx}-${lIdx}`;
                const trimmed = line.trim();
                if (!trimmed) {
                  return <View key={`sp-${lineKey}`} style={{ height: 6 }} />;
                }

                if (/^---+$|^\*\*\*+$/.test(trimmed)) {
                  return (
                    <View
                      key={`hr-${lineKey}`}
                      style={[styles.hr, { backgroundColor: palette.borderSubtle }]}
                    />
                  );
                }

                const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
                if (headingMatch) {
                  const level = headingMatch[1].length;
                  const hSize =
                    level === 1
                      ? fontSize + 6
                      : level === 2
                      ? fontSize + 4
                      : level === 3
                      ? fontSize + 2
                      : fontSize + 1;
                  return (
                    <Text
                      key={`h-${lineKey}`}
                      selectable
                      style={[
                        styles.heading,
                        {
                          fontSize: hSize,
                          color: palette.textPrimary,
                          lineHeight: Math.round(hSize * 1.35),
                        },
                      ]}
                    >
                      {renderInline(headingMatch[2], palette, hSize, `h-${bIdx}-${lineKey}`)}
                    </Text>
                  );
                }

                if (trimmed.startsWith("> ")) {
                  return (
                    <View
                      key={`bq-${lineKey}`}
                      style={[
                        styles.blockquote,
                        {
                          borderLeftColor: palette.accent,
                          backgroundColor: palette.bgSurface,
                        },
                      ]}
                    >
                      <Text
                        selectable
                        style={{
                          fontSize,
                          lineHeight: Math.round(fontSize * 1.5),
                          color: palette.textSecondary,
                        }}
                      >
                        {renderInline(trimmed.slice(2), palette, fontSize, `bq-${bIdx}-${lineKey}`)}
                      </Text>
                    </View>
                  );
                }

                const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
                if (bulletMatch) {
                  return (
                    <View key={`li-${lineKey}`} style={styles.listRow}>
                      <Text style={{ color: palette.textSecondary, fontSize, marginRight: 8 }}>
                        •
                      </Text>
                      <Text
                        selectable
                        style={{
                          flex: 1,
                          fontSize,
                          lineHeight: Math.round(fontSize * 1.5),
                          color: palette.textPrimary,
                        }}
                      >
                        {renderInline(bulletMatch[1], palette, fontSize, `li-${bIdx}-${lineKey}`)}
                      </Text>
                    </View>
                  );
                }

                const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
                if (numMatch) {
                  return (
                    <View key={`ol-${lineKey}`} style={styles.listRow}>
                      <Text
                        style={{
                          color: palette.textSecondary,
                          fontSize,
                          fontWeight: "600",
                          marginRight: 8,
                        }}
                      >
                        {numMatch[1]}
                      </Text>
                      <Text
                        selectable
                        style={{
                          flex: 1,
                          fontSize,
                          lineHeight: Math.round(fontSize * 1.5),
                          color: palette.textPrimary,
                        }}
                      >
                        {renderInline(numMatch[2], palette, fontSize, `ol-${bIdx}-${lineKey}`)}
                      </Text>
                    </View>
                  );
                }

                return (
                  <Text
                    key={`p-${lineKey}`}
                    selectable
                    style={{
                      fontSize,
                      lineHeight: Math.round(fontSize * 1.55),
                      color: palette.textPrimary,
                      marginBottom: 4,
                    }}
                  >
                    {renderInline(trimmed, palette, fontSize, `p-${bIdx}-${lineKey}`)}
                  </Text>
                );
              });
            })}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
  },
  textBlock: {
    marginVertical: 2,
  },
  tableWrapper: {
    width: "100%",
    marginVertical: 10,
    borderWidth: 1,
    borderRadius: 10,
    overflow: "hidden",
  },
  tableInner: {
    minWidth: "100%",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "stretch",
    borderBottomWidth: 1,
  },
  tableCell: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: "center",
  },
  heading: {
    fontWeight: "700",
    marginTop: 10,
    marginBottom: 4,
  },
  hr: {
    height: 1,
    marginVertical: 10,
  },
  blockquote: {
    borderLeftWidth: 3,
    paddingLeft: 10,
    paddingVertical: 6,
    marginVertical: 4,
    borderRadius: 4,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingLeft: 4,
    marginBottom: 4,
  },
});
