"use client";
import Editor, { loader, type OnMount } from "@monaco-editor/react";
import { useEffect, useRef, useState } from "react";

// Monaco is served from our own origin (copied into /vendor at build time).
loader.config({ paths: { vs: "/vendor/monaco/vs" } });

type MonacoEditor = Parameters<OnMount>[0];
type Monaco = Parameters<OnMount>[1];

/** Editor themes that match the site's paper (light) and charcoal (dark) colors. */
function defineThemes(monaco: Monaco) {
  monaco.editor.defineTheme("dryrun-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "8a3fb0" },
      { token: "string", foreground: "2b7a4b" },
      { token: "number", foreground: "b0541a" },
      { token: "comment", foreground: "968d7d", fontStyle: "italic" },
      { token: "identifier", foreground: "1c1a16" },
      { token: "delimiter", foreground: "5a5348" },
    ],
    colors: {
      "editor.background": "#fbf9f3",
      "editor.foreground": "#1c1a16",
      "editorLineNumber.foreground": "#b3aa98",
      "editorLineNumber.activeForeground": "#1c1a16",
      "editorCursor.foreground": "#d4461c",
      "editor.selectionBackground": "#f6dfd3",
      "editor.inactiveSelectionBackground": "#efe6d6",
      "editorIndentGuide.background1": "#ece6d8",
      "editorGutter.background": "#fbf9f3",
      "scrollbarSlider.background": "#d9d0bd80",
    },
  });
  monaco.editor.defineTheme("dryrun-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "d49af0" },
      { token: "string", foreground: "9fd3a0" },
      { token: "number", foreground: "f2a86b" },
      { token: "comment", foreground: "7a7364", fontStyle: "italic" },
      { token: "identifier", foreground: "ece6d8" },
      { token: "delimiter", foreground: "b3ab9b" },
    ],
    colors: {
      "editor.background": "#1d1c18",
      "editor.foreground": "#ece6d8",
      "editorLineNumber.foreground": "#5d574c",
      "editorLineNumber.activeForeground": "#ece6d8",
      "editorCursor.foreground": "#ff6b3d",
      "editor.selectionBackground": "#4a2e22",
      "editor.inactiveSelectionBackground": "#33302a",
      "editorIndentGuide.background1": "#2c2a24",
      "editorGutter.background": "#1d1c18",
      "scrollbarSlider.background": "#36332b80",
    },
  });
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  language: string;
  /** 1-based line to highlight as "running now" */
  currentLine?: number | null;
  errorLine?: number | null;
  onRun?: () => void;
}

function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(document.documentElement.classList.contains("dark"));
    read();
    window.addEventListener("dryrun-theme", read);
    return () => window.removeEventListener("dryrun-theme", read);
  }, []);
  return dark;
}

export default function CodeEditor({ value, onChange, language, currentLine, errorLine, onRun }: Props) {
  const editorRef = useRef<MonacoEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decoRef = useRef<ReturnType<MonacoEditor["createDecorationsCollection"]> | null>(null);
  const onRunRef = useRef(onRun);
  onRunRef.current = onRun;
  const dark = useDark();
  const [fontSize, setFontSize] = useState(16);
  const [fontFamily, setFontFamily] = useState("ui-monospace, SFMono-Regular, Menlo, monospace");

  useEffect(() => {
    // Monaco measures glyphs itself, so give it the real font name, not a CSS variable.
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-plex-mono").trim();
    if (mono) setFontFamily(`${mono}, ui-monospace, SFMono-Regular, Menlo, monospace`);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const set = () => setFontSize(mq.matches ? 14 : 16);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    decoRef.current = editor.createDecorationsCollection([]);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => onRunRef.current?.());
    applyDecorations();
  };

  function applyDecorations() {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco || !decoRef.current) return;
    const decos: Parameters<MonacoEditor["createDecorationsCollection"]>[0] = [];
    if (errorLine) {
      decos.push({
        range: new monaco.Range(errorLine, 1, errorLine, 1),
        options: { isWholeLine: true, className: "dr-error-line", overviewRuler: { color: "#d4461c", position: monaco.editor.OverviewRulerLane.Full } },
      });
    }
    if (currentLine) {
      decos.push({
        range: new monaco.Range(currentLine, 1, currentLine, 1),
        options: { isWholeLine: true, className: "dr-current-line", glyphMarginClassName: "dr-current-glyph" },
      });
      const visible = editor.getVisibleRanges();
      const inView = visible.some((r) => currentLine >= r.startLineNumber + 1 && currentLine <= r.endLineNumber - 1);
      if (!inView) editor.revealLineInCenter(currentLine, monaco.editor.ScrollType.Immediate);
    }
    decoRef.current.set(decos);
  }

  useEffect(applyDecorations, [currentLine, errorLine]);

  return (
    <Editor
      value={value}
      onChange={(v) => onChange(v ?? "")}
      language={language}
      theme={dark ? "dryrun-dark" : "dryrun-light"}
      beforeMount={defineThemes}
      onMount={onMount}
      loading={<div className="grid h-full place-items-center text-sm text-muted">Loading editor…</div>}
      options={{
        fontSize,
        lineHeight: Math.round(fontSize * 1.55),
        fontFamily,
        minimap: { enabled: false },
        bracketPairColorization: { enabled: false },
        guides: { bracketPairs: false, indentation: true },
        glyphMargin: true,
        lineNumbersMinChars: 3,
        scrollBeyondLastLine: false,
        renderLineHighlight: "none",
        tabSize: 4,
        insertSpaces: true,
        wordWrap: "off",
        automaticLayout: true,
        padding: { top: 12, bottom: 12 },
        scrollbar: { alwaysConsumeMouseWheel: false },
        fixedOverflowWidgets: true,
      }}
    />
  );
}
