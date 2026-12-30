/**
 * Annunci di versione mostrati nella scheda "Annunci" del Profilo.
 * Headline e highlights sono chiavi i18n tradotte nelle 25 lingue.
 */
export interface AppRelease {
  version: string;
  dateKey: string;
  headlineKey: string;
  highlightKeys: readonly string[];
}

export const APP_VERSION = "1.0.16";

export const APP_RELEASES: readonly AppRelease[] = [
  {
    version: "1.0.16",
    dateKey: "announce114.date",
    headlineKey: "announce114.headline",
    highlightKeys: ["announce114.h1", "announce114.h2", "announce114.h3", "announce114.h4"],
  },
  {
    version: "1.0.15",
    dateKey: "announce114.date",
    headlineKey: "announce114.headline",
    highlightKeys: ["announce114.h1", "announce114.h2", "announce114.h3", "announce114.h4"],
  },
  {
    version: "1.0.14",
    dateKey: "announce114.date",
    headlineKey: "announce114.headline",
    highlightKeys: [
      "announce114.h1",
      "announce114.h2",
      "announce114.h3",
      "announce114.h4",
    ],
  },
  {
    version: "1.0.13",
    dateKey: "announce113.date",
    headlineKey: "announce113.headline",
    highlightKeys: [
      "announce113.h1",
      "announce113.h2",
      "announce113.h3",
      "announce113.h4",
    ],
  },
  {
    version: "1.0.12",
    dateKey: "announce112.date",
    headlineKey: "announce112.headline",
    highlightKeys: [
      "announce112.h1",
      "announce112.h2",
      "announce112.h3",
      "announce112.h4",
    ],
  },
  {
    version: "1.0.11",
    dateKey: "announce111.date",
    headlineKey: "announce111.headline",
    highlightKeys: [
      "announce111.h1",
      "announce111.h2",
      "announce111.h3",
      "announce111.h4",
    ],
  },
  {
    version: "1.0.10",
    dateKey: "announce110.date",
    headlineKey: "announce110.headline",
    highlightKeys: [
      "announce110.h1",
      "announce110.h2",
      "announce110.h3",
      "announce110.h4",
    ],
  },
  {
    version: "1.0.9",
    dateKey: "announce109.date",
    headlineKey: "announce109.headline",
    highlightKeys: [
      "announce109.h1",
      "announce109.h2",
      "announce109.h3",
      "announce109.h4",
      "announce109.h5",
      "announce109.h6",
      "announce109.h7",
      "announce109.h8",
    ],
  },
  {
    version: "1.0.8",
    dateKey: "announce109.date",
    headlineKey: "announce108.headline",
    highlightKeys: ["announce108.h1", "announce108.h2", "announce108.h3"],
  },
  {
    version: "1.0.7",
    dateKey: "announce109.date",
    headlineKey: "announce107.headline",
    highlightKeys: [
      "announce107.h1",
      "announce107.h2",
      "announce107.h3",
      "announce107.h4",
      "announce107.h5",
    ],
  },
  {
    version: "1.0.6",
    dateKey: "announce109.date",
    headlineKey: "announce106.headline",
    highlightKeys: [
      "announce106.h1",
      "announce106.h2",
      "announce106.h3",
      "announce106.h4",
      "announce106.h5",
      "announce106.h6",
      "announce106.h7",
      "announce106.h8",
    ],
  },
  {
    version: "1.0.5",
    dateKey: "announce109.date",
    headlineKey: "announce105.headline",
    highlightKeys: [
      "announce105.h1",
      "announce105.h2",
      "announce105.h3",
      "announce105.h4",
    ],
  },
];
