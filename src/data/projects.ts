export interface Project {
  id: string;
  name: string;
  status: string;
  summary: string;
  draft?: boolean;
  links?: { label: "Source" | "Demo" | "Read thesis"; href: string }[];
}

// Copy an entry to add a project. Array order is display order; Home shows the first three.
// Set draft: true for local-only entries, excluded from production builds.
// Links are optional: do not add private repository URLs or unverified demos.
export const projects: Project[] = [
  {
    id: "queuetunes",
    name: "QueueTunes",
    status: "Personal tool",
    summary:
      "Mix music into a Spotify podcast queue without adding every song by hand.",
    links: [
      { label: "Source", href: "https://github.com/AntonioRib/queueTunes" },
      {
        label: "Demo",
        href: "https://happy-ground-0d8a70103.4.azurestaticapps.net/",
      },
    ],
  },
  {
    id: "event-copier",
    name: "Event Copier",
    status: "Personal tool",
    summary:
      "Copy events between Google calendars, with duplicate prevention and undo.",
    links: [
      { label: "Source", href: "https://github.com/AntonioRib/event-copier" },
    ],
  },
  {
    id: "trusted-cloud",
    name: "Management of Trusted and Privacy Enhanced Cloud Computing Environments",
    status: "MSc thesis",
    summary:
      "My MSc thesis: exploring how cloud systems can support administration and auditing while protecting user data.",
    links: [
      { label: "Source", href: "https://github.com/AntonioRib/TME-CPS" },
      { label: "Read thesis", href: "/thesis.pdf" },
    ],
  },
];

export function getVisibleProjects(includeDrafts = false): Project[] {
  return projects.filter((project) => includeDrafts || !project.draft);
}
