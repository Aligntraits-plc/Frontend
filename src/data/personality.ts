/* Part 1 of the career survey: 15 IPIP statements (public domain), three per trait.
   The backend scores them (src/services/careerReport/personality.ts); keep both lists in step. */

export type TraitKey = "curiosity" | "organisation" | "social" | "cooperation" | "calm";

export const PERSONALITY_ITEMS: { id: string; text: string }[] = [
  { id: "p1", text: "I am the life of the party at gatherings." },
  { id: "p2", text: "I care about how other people feel." },
  { id: "p3", text: "I get my chores and assignments done right away." },
  { id: "p4", text: "I get upset easily." },
  { id: "p5", text: "I have a vivid imagination." },
  { id: "p6", text: "I don't talk a lot." },
  { id: "p7", text: "I am not interested in other people's problems." },
  { id: "p8", text: "I often forget to put things back in their proper place." },
  { id: "p9", text: "I am relaxed most of the time." },
  { id: "p10", text: "I am not interested in abstract ideas, like theories and big questions." },
  { id: "p11", text: "At gatherings, I talk to a lot of different people." },
  { id: "p12", text: "I can feel what others are feeling." },
  { id: "p13", text: "I like things to be neat and in order." },
  { id: "p14", text: "My mood changes a lot." },
  { id: "p15", text: "I am full of ideas." },
];

export const SCALE: { value: number; label: string }[] = [
  { value: 1, label: "Not like me at all" },
  { value: 2, label: "Not really like me" },
  { value: 3, label: "Not sure" },
  { value: 4, label: "A bit like me" },
  { value: 5, label: "Very much like me" },
];

/** Trait colours from the brand guide: distinct shades of navy, blue, sky, gold and bronze. */
export const TRAIT_STYLE: Record<TraitKey, { bar: string; ink: string }> = {
  curiosity: { bar: "#007AFF", ink: "#0062CC" },
  organisation: { bar: "#004085", ink: "#004085" },
  social: { bar: "#F6C648", ink: "#94772B" },
  cooperation: { bar: "#66AFFF", ink: "#0062CC" },
  calm: { bar: "#C59E3A", ink: "#94772B" },
};
