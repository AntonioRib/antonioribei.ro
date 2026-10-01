export interface Project {
  id: string;
  name: string;
  category: string;
  status: string;
  summary: string;
  details: string;
  technologies: string[];
  links?: { label: string; href: string }[];
}

// Copy an entry to add a project. Array order is display order; links are optional.
// The homepage shows name, status, summary, and links; other fields are for future detail views.
// Keep private repository URLs and personal data out of this public content.
export const projects: Project[] = [
  {
    id: "queuetunes",
    name: "QueueTunes",
    category: "Personal tool",
    status: "Preview",
    summary: "A little music between the podcasts.",
    details:
      "A tool for mixing songs from a chosen playlist into a Spotify podcast queue, without adding every track by hand.",
    technologies: ["React", "TypeScript", "Node.js", "Spotify API"],
  },
  {
    id: "event-copier",
    name: "Event Copier",
    category: "Personal tool",
    status: "Preview",
    summary: "Move plans between calendars, not by hand.",
    details:
      "A Google Calendar add-on and mobile-friendly web app for copying events between calendars, with duplicate prevention and undo.",
    technologies: ["JavaScript", "Google Apps Script", "Google Calendar"],
  },
  {
    id: "trusted-cloud",
    name: "Trusted Cloud Computing",
    category: "MSc research",
    status: "Research prototype",
    summary: "Exploring trust in cloud administration.",
    details:
      "A thesis prototype exploring how cloud infrastructure can support administration and auditing while protecting user data privacy.",
    technologies: ["C/C++", "Intel SGX", "TPM", "Docker"],
    links: [
      {
        label: "Source on GitHub",
        href: "https://github.com/AntonioRib/TME-CPS",
      },
    ],
  },
];
