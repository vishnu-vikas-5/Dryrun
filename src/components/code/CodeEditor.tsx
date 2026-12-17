"use client";
import Editor, { loader, type OnMount } from "@monaco-editor/react";
import { useEffect, useRef, useState } from "react";

// Monaco is served from our own origin (copied into /vendor at build time).
loader.config({ paths: { vs: "/vendor/monaco/vs" } });

type MonacoEditor = Parameters<OnMount>[0];
type Monaco = Parameters<OnMount>[1];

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
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim();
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
        options: { isWholeLine: true, className: "dr-error-line", overviewRuler: { color: "#e5484d", position: monaco.editor.OverviewRulerLane.Full } },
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
      theme={dark ? "vs-dark" : "vs"}
      onMount={onMount}
      loading={<div className="grid h-full place-items-center text-sm text-muted">Loading editor…</div>}
      options={{
        fontSize,
        lineHeight: Math.round(fontSize * 1.55),
        fontFamily,
        minimap: { enabled: false },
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
