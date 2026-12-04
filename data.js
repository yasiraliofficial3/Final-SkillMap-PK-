export const SKILLS = [
  "HTML",
  "CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Python",
  "Django",
  "Flask",
  "Node.js",
  "Express",
  "MySQL",
  "PostgreSQL",
  "MongoDB",
  "Git",
  "GitHub",
  "REST APIs",
  "Bootstrap",
  "Tailwind CSS",
  "Excel",
  "Power BI",
  "Pandas",
  "SQL",
  "Figma",
  "Docker",
];
export const ROLES = [
  {
    name: "Frontend Developer",
    icon: "monitor",
    skills: [
      "HTML",
      "CSS",
      "JavaScript",
      "React",
      "Git",
      "REST APIs",
      "Bootstrap",
    ],
    color: "#4f7dff",
    description: "Build accessible, responsive interfaces for modern websites.",
  },
  {
    name: "Python Developer",
    icon: "code-2",
    skills: ["Python", "Django", "Git", "MySQL", "REST APIs", "Flask"],
    color: "#8b5cf6",
    description: "Develop reliable applications, APIs and automation tools.",
  },
  {
    name: "Full-Stack Developer",
    icon: "layers",
    skills: [
      "HTML",
      "CSS",
      "JavaScript",
      "React",
      "Node.js",
      "MySQL",
      "Git",
      "REST APIs",
    ],
    color: "#06b6d4",
    description: "Create web products across frontend and backend.",
  },
  {
    name: "Data Analyst",
    icon: "chart-no-axes-combined",
    skills: ["Python", "SQL", "Excel", "Power BI", "Pandas"],
    color: "#f59e0b",
    description: "Turn datasets into clear business insights.",
  },
];
export const ROADMAP = [
  {
    name: "JavaScript Fundamentals",
    level: "Beginner",
    weeks: "2 weeks",
    skill: "JavaScript",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
    language: "English",
    desc: "Master variables, functions, arrays and DOM.",
  },
  {
    name: "React.js",
    level: "Intermediate",
    weeks: "3 weeks",
    skill: "React",
    url: "https://react.dev/learn",
    language: "English",
    desc: "Build reusable components and manage state.",
  },
  {
    name: "Git & GitHub",
    level: "Beginner",
    weeks: "1 week",
    skill: "Git",
    url: "https://skills.github.com/",
    language: "English",
    desc: "Version control and collaborative workflows.",
  },
  {
    name: "REST API Integration",
    level: "Intermediate",
    weeks: "2 weeks",
    skill: "REST APIs",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP",
    language: "English",
    desc: "Connect frontend interfaces to services.",
  },
  {
    name: "Portfolio Project",
    level: "Project",
    weeks: "2 weeks",
    skill: "Portfolio",
    url: "https://web.dev/learn",
    language: "English",
    desc: "Ship a polished project for your portfolio.",
  },
];
export const CITIES = [
  "All Cities",
  "Lahore",
  "Karachi",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
];
export const DEMAND = {
  Lahore: [88, 78, 72, 63, 56, 47],
  Karachi: [90, 82, 69, 65, 53, 51],
  Islamabad: [83, 76, 74, 61, 55, 49],
  Rawalpindi: [74, 69, 60, 57, 46, 39],
  Faisalabad: [69, 63, 58, 47, 41, 36],
  Multan: [66, 59, 52, 45, 38, 33],
};
export const DEFAULT_SKILLS = ["HTML", "CSS", "JavaScript", "Python", "MySQL"];
export function score(role, skills) {
  return Math.round(
    (role.skills.filter((s) => skills.includes(s)).length /
      role.skills.length) *
      100,
  );
}
export function readState() {
  try {
    const s = JSON.parse(localStorage.getItem("skillmap-pk-v1"));
    return {
      skills: DEFAULT_SKILLS,
      completed: [],
      name: "Student",
      theme: "light",
      ...s,
    };
  } catch {
    return {
      skills: DEFAULT_SKILLS,
      completed: [],
      name: "Student",
      theme: "light",
    };
  }
}
