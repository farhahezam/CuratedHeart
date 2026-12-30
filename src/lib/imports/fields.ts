export const labels = [
  "Timestamp",
  "Name or nickname",
  "Twitter username",
  "Age in 2027",
  "Height",
  "General location or state",
  "Acceptance of long-distance relationships",
  "What are you looking for? — first occurrence",
  "Languages spoken",
  "Sexuality",
  "Pronouns",
  "Identity",
  "Role",
  "Love language given to others",
  "Alcohol consumption",
  "Smoking",
  "Religious status",
  "Out or closeted status",
  "Personal green flags",
  "Personal red flags",
  "Personal personality traits",
  "Preferred partner age range",
  "Preferred partner height range",
  "Preferred partner sexuality",
  "Preferred partner type",
  "What are you looking for? — second occurrence",
  "Acceptance of a partner who drinks",
  "Acceptance of a partner who smokes",
  "Preferred partner religious status",
  "Preferred partner out or closeted status",
  "Preferred partner green flags",
  "Preferred partner red flags",
  "Preferred partner personality traits",
  "Hobbies",
  "Music taste",
  "Fandoms",
  "Ideal first date",
  "Additional message to matchmaker",
  "Gender",
  "Preferred gender to date",
];
labels[7] = "What are you looking for? — Relationship goal";
labels[25] = "What are you looking for? — Partner role";
export const keys =
  "timestamp nickname handle age2027 height location ldr relationship_goal languages sexuality pronouns identity role affection alcohol smoking religion openness green red personality ageRange heightRange sexualityPref typePref preferred_partner_role alcoholPref smokingPref religionPref opennessPref greenPref redPref personalityPref hobbies music fandoms date message gender genderPref".split(
    " ",
  );
export const choices: Record<string, string[]> = {
  relationship_goal: [
    "A serious relationship",
    "Casual/fling",
    "I'm open to anything",
  ],
  preferred_partner_role: [
    "Stone top",
    "Top",
    "Switch",
    "Bottom",
    "Pillow princess",
    "An asexual",
    "Prefer not to say",
  ],
};
export function mapRow(headers: string[], mapping: string[], row: string[]) {
  return Object.fromEntries(
    headers.map((h, i) => [mapping[i] || "extra_" + i + "_" + h, row[i] ?? ""]),
  ) as Record<string, string>;
}
