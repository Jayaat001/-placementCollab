import { useEffect, useMemo, useState } from "react";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";

// Each language pack is its own small chunk, loaded on first use.
const LOADERS = {
  javascript: () => import("@codemirror/lang-javascript").then((m) => m.javascript()),
  python: () => import("@codemirror/lang-python").then((m) => m.python()),
  java: () => import("@codemirror/lang-java").then((m) => m.java()),
  cpp: () => import("@codemirror/lang-cpp").then((m) => m.cpp()),
};
const loaded = {};

// Light theme tuned to the app's tokens (canvas/line/ink/primary)
const appTheme = EditorView.theme(
  {
    "&": { fontSize: "13.5px", backgroundColor: "#FFFFFF", color: "#0F172A", height: "100%" },
    ".cm-scroller": {
      fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
      lineHeight: "1.65",
    },
    ".cm-content": { padding: "12px 0", caretColor: "#2554E8" },
    ".cm-gutters": { backgroundColor: "#F8FAFC", color: "#94A3B8", borderRight: "1px solid #E4E8EF" },
    ".cm-activeLineGutter": { backgroundColor: "#EEF3FE", color: "#1838A6" },
    ".cm-activeLine": { backgroundColor: "rgba(238, 243, 254, 0.55)" },
    "&.cm-focused": { outline: "none" },
    "&.cm-focused .cm-cursor": { borderLeftColor: "#2554E8" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: "#DCE6FD !important" },
    ".cm-matchingBracket": { backgroundColor: "#DCE6FD", outline: "1px solid #8DACF7" },
    ".cm-tooltip": { border: "1px solid #E4E8EF", borderRadius: "8px", boxShadow: "0 8px 24px -6px rgba(11,27,63,0.18)" },
  },
  { dark: false }
);

/**
 * CodeMirror 6 editor (lazy-loaded chunk). Line numbers, bracket matching, auto-indent and
 * Tab-to-indent come from the basic setup; Esc then Tab moves focus out of the editor.
 */
export default function CodeEditor({ value, onChange, language = "javascript", ariaLabel = "Code editor", height = "100%", minHeight = "320px", readOnly = false }) {
  const key = LOADERS[language] ? language : "javascript";
  const [langExt, setLangExt] = useState(() => loaded[key] || null);
  useEffect(() => {
    let active = true;
    if (loaded[key]) {
      Promise.resolve().then(() => active && setLangExt(loaded[key]));
    } else {
      LOADERS[key]()
        .then((ext) => {
          loaded[key] = ext;
          if (active) setLangExt(ext);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [key]);
  const extensions = useMemo(
    () => [
      ...(langExt ? [langExt] : []),
      appTheme,
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": ariaLabel, "aria-multiline": "true", spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
    ],
    [langExt, ariaLabel]
  );
  return (
    <CodeMirror
      value={value}
      onChange={onChange}
      theme="light"
      height={height}
      minHeight={minHeight}
      extensions={extensions}
      readOnly={readOnly}
      indentWithTab
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        highlightActiveLine: true,
        highlightActiveLineGutter: true,
        bracketMatching: true,
        closeBrackets: true,
        autocompletion: true,
        indentOnInput: true,
        tabSize: language === "javascript" ? 2 : 4,
      }}
      className="h-full"
    />
  );
}
