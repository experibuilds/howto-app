import type { UsernameError } from "./api";

const ADJ = ["swift", "calm", "bright", "brave", "lucky", "quiet", "clever", "sunny", "keen", "bold", "gentle", "witty", "steady", "nimble", "merry"];
const NOUN = ["otter", "falcon", "panda", "lynx", "heron", "fox", "koala", "sparrow", "tiger", "dolphin", "badger", "owl", "zebra", "camel", "robin"];

export function suggestUsername(): string {
  const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
  return `${pick(ADJ)}_${pick(NOUN)}${10 + Math.floor(Math.random() * 90)}`;
}

/** Same rules as the server's username_problem(); the server stays the source of truth. */
export function localProblem(name: string): UsernameError | null {
  const n = name.trim().toLowerCase();
  if (!/^[a-z][a-z0-9_.]{2,19}$/.test(n) || n.includes("..") || n.endsWith(".")) return "format";
  if (/[0-9]{7,}/.test(n) || /(^www\.|https?|\.(com|de|pk|net|org|io|app|info|me|co)$)/.test(n)) return "looks_like_contact";
  return null;
}
