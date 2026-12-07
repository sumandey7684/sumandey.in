import type { SectionId, SectionNoteConfig } from "@/config/types";

export const sectionNotes: Partial<Record<SectionId, SectionNoteConfig>> = {
  projects: {
    text: "Things I built\nbrick by brick",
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
};
