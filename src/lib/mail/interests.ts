/** Canonical interest + experience options — shared by /join, /preferences, and the admin audience picker. */

export const INTERESTS = [
  { value: "web", label: "Web Dev" },
  { value: "ml-ai", label: "ML / AI" },
  { value: "data", label: "Data" },
  { value: "automation", label: "Automation" },
  { value: "devops", label: "DevOps" },
  { value: "beginner", label: "Beginner-friendly" },
] as const;

export const EXPERIENCE_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
] as const;

export const interestLabel = (value: string) => INTERESTS.find((i) => i.value === value)?.label ?? value;
