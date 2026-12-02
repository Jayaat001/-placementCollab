// Languages and starter templates for the DSA code workspace (contract v3: CodeDraft.language).

export const CODE_LANGUAGES = [
  { value: "javascript", label: "JavaScript", runnable: true },
  { value: "python", label: "Python", runnable: false },
  { value: "java", label: "Java", runnable: false },
  { value: "cpp", label: "C++", runnable: false },
];

export const LANGUAGE_VALUES = CODE_LANGUAGES.map((l) => l.value);
export const languageLabel = (v) => CODE_LANGUAGES.find((l) => l.value === v)?.label || v;
export const isRunnable = (v) => !!CODE_LANGUAGES.find((l) => l.value === v)?.runnable;

/** "Two Sum (II)" → "twoSumIi" (always a valid identifier). */
export const toIdentifier = (title = "") => {
  const words = String(title)
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9 ]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "solve";
  const id = words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join("");
  return /^[0-9]/.test(id) ? `solve${id[0].toUpperCase()}${id.slice(1)}` : id;
};

const snake = (id) => id.replace(/([A-Z])/g, "_$1").toLowerCase();

/** Problem titles go into comments only — strip anything that could close the comment. */
const safeTitle = (title) => String(title || "Untitled problem").replace(/\*\//g, "* /").replace(/[\r\n]+/g, " ").slice(0, 120);

/** Sensible starter code per language with the problem title as a comment and a function stub. */
export const starterTemplate = (language, title) => {
  const t = safeTitle(title);
  const fn = toIdentifier(title);
  switch (language) {
    case "python":
      return `# ${t}\n# Write your solution below. Code is saved to your account (not graded).\n\ndef ${snake(fn)}(nums):\n    # TODO: implement\n    pass\n\n\nif __name__ == "__main__":\n    print(${snake(fn)}([1, 2, 3]))\n`;
    case "java":
      return `// ${t}\n// Write your solution below. Code is saved to your account (not graded).\n\nimport java.util.*;\n\nclass Solution {\n    public int ${fn}(int[] nums) {\n        // TODO: implement\n        return 0;\n    }\n\n    public static void main(String[] args) {\n        System.out.println(new Solution().${fn}(new int[]{1, 2, 3}));\n    }\n}\n`;
    case "cpp":
      return `// ${t}\n// Write your solution below. Code is saved to your account (not graded).\n\n#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    int ${fn}(vector<int>& nums) {\n        // TODO: implement\n        return 0;\n    }\n};\n\nint main() {\n    vector<int> nums = {1, 2, 3};\n    cout << Solution().${fn}(nums) << endl;\n    return 0;\n}\n`;
    case "javascript":
    default:
      return `// ${t}\n// Write your solution, then press Run to execute it in your browser.\n\nfunction ${fn}(nums) {\n  // TODO: implement\n  return nums;\n}\n\nconsole.log(${fn}([1, 2, 3]));\n`;
  }
};
