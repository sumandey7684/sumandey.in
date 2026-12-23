import type { SectionId, SectionNoteConfig } from "@/config/types";

export const sectionNotes: Partial<Record<SectionId, SectionNoteConfig>> = {
  experience: {
    text: "Where I shipped\nreal code at work",
    side: "right",
  },
  projects: {
    text: "Things I built\nbrick by brick",
    side: "right",
  },
  education: {
    text: "Where I studied",
    side: "right",
  },

  skills: {
    text: "The tools I reach for\nevery day",
    side: "right",
  },
  socials: {
    text: "Where to find me\nonline",
    side: "right",
  },
  bookshelf: {
    text: "Books I keep\ncoming back to",
    side: "right",
  },
  certifications: {
    text: "Things I've learned and built on",
    side: "right",
  },
};
