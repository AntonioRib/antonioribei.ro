const siteName = "António Ribeiro";

export const uiCopy = {
  siteName,
  pageTitle: (title: string) => `${title} — ${siteName}`,
  navigation: {
    home: "Home",
    projects: "Projects",
    blog: "Blog",
    contact: "Contact",
    label: "Main navigation",
  },
  common: {
    draft: "Draft",
    backToHome: "Back to home",
  },
  layout: {
    skipToContent: "Skip to content",
    darkMode: "Dark mode",
    toggleDarkMode: "Toggle dark mode",
    copyright: (year: number, name: string) => `© ${year} ${name}`,
  },
  home: {
    intro: "Software engineer with a passion for solving problems.",
    description: `${siteName} — software engineer with a passion for solving problems.`,
  },
  blog: {
    intro: "A space for notes and ideas.",
    comingSoon: "Coming soon.",
  },
  projects: {
    empty: "Projects coming soon.",
    intro: "What I've been building and exploring.",
    description: `Personal tools and cloud computing research by ${siteName}.`,
    allProjects: "All projects",
    moreOnGitHub: "More on GitHub",
    linksLabel: (name: string) => `${name} links`,
  },
  contact: {
    intro:
      "I work on security and identity, and enjoy building useful software with others. Have a question about my work, or just want to say hello?",
    messageOnLinkedIn: "Message me on LinkedIn",
  },
} as const;
