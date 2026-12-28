// 100% synthetic. Every persona is invented, emails use the reserved .example TLD,
// phone numbers sit in the 555-01xx range set aside for fiction, and avatars are
// generated illustrations. Ids are fixed so that re-seeding updates rows in place.

export const faculties = [
  { faculty_id: 1, code: "FAUA", letter_code: "A", name: "Architecture, Urbanism and Arts" },
  { faculty_id: 2, code: "FIC", letter_code: "C", name: "Civil Engineering" },
  { faculty_id: 3, code: "FIIS", letter_code: "I", name: "Industrial and Systems Engineering" },
  { faculty_id: 4, code: "FIEE", letter_code: "L", name: "Electrical and Electronic Engineering" },
  { faculty_id: 5, code: "FIM", letter_code: "M", name: "Mechanical Engineering" },
  { faculty_id: 6, code: "FC", letter_code: "N", name: "Sciences" },
  { faculty_id: 7, code: "FIGMM", letter_code: "G", name: "Geological, Mining and Metallurgical Engineering" },
  { faculty_id: 8, code: "FIP", letter_code: "P", name: "Petroleum and Petrochemical Engineering" },
  { faculty_id: 9, code: "FIQT", letter_code: "Q", name: "Chemical and Textile Engineering" },
  { faculty_id: 10, code: "FIA", letter_code: "S", name: "Environmental Engineering" },
  { faculty_id: 11, code: "FIEECS", letter_code: "E", name: "Economic, Statistical and Social Engineering" },
];

export const relationshipTypes = [
  { rel_type_id: 1, code: "MENTOR", description: "Person A mentors person B" },
  { rel_type_id: 2, code: "TEAMMATE", description: "Worked on the same project team" },
  { rel_type_id: 3, code: "CLUB_PEER", description: "Members of the same student club" },
];

export const socialPlatforms = [
  { platform_id: 1, code: "GITHUB", name: "GitHub", base_url: "https://github.com/" },
  { platform_id: 2, code: "LINKEDIN", name: "LinkedIn", base_url: "https://www.linkedin.com/in/" },
  { platform_id: 3, code: "BEHANCE", name: "Behance", base_url: "https://www.behance.net/" },
];

type Status = "ACTIVE" | "EXCHANGE" | "ON_LEAVE" | "ALUMNI";
type Platform = "GITHUB" | "LINKEDIN" | "BEHANCE";
type Persona = {
  first: string;
  last: string;
  faculty: string;
  year: number;
  bio: string;
  skills: string[];
  links: Platform[];
  status?: Status;
  mentor?: boolean;
  featured?: boolean;
};

const personas: Persona[] = [
  // FAUA
  { first: "Maia", last: "Quintanar", faculty: "FAUA", year: 2022, bio: "Designs low-cost housing prototypes and tests daylight before drawing facades.", skills: ["CAD", "Revit", "Rhino", "Figma"], links: ["BEHANCE", "LINKEDIN"], mentor: true, featured: true },
  { first: "Teo", last: "Villarrubia", faculty: "FAUA", year: 2023, bio: "Maps informal bus routes to argue for better public space around stops.", skills: ["QGIS", "CAD", "Illustrator"], links: ["BEHANCE", "LINKEDIN"] },
  { first: "Renata", last: "Olmos", faculty: "FAUA", year: 2021, bio: "Crosses into product design: furniture, packaging, and tactile signage.", skills: ["Industrial Design", "Fusion 360", "Figma", "Blender"], links: ["BEHANCE", "LINKEDIN"], mentor: true },
  { first: "Bruno", last: "Cárcamo", faculty: "FAUA", year: 2024, bio: "First studio survivor who photographs brutalist stairwells and builds paper models.", skills: ["SketchUp", "Photography", "CAD"], links: ["BEHANCE"] },
  { first: "Alma", last: "Ferreyros", faculty: "FAUA", year: 2017, status: "ALUMNI", bio: "Graduate running a small participatory urbanism workshop for hillside districts.", skills: ["Urban Planning", "QGIS", "Facilitation"], links: ["LINKEDIN", "BEHANCE"], mentor: true },
  // FIC
  { first: "Nicolás", last: "Arizaga", faculty: "FIC", year: 2021, bio: "Models seismic behaviour of reinforced masonry and breaks concrete for fun.", skills: ["ETABS", "CAD", "Python"], links: ["LINKEDIN", "GITHUB"], mentor: true, featured: true },
  { first: "Lucía", last: "Barrenechea", faculty: "FIC", year: 2022, bio: "Interested in bridges, BIM coordination, and calmer construction sites.", skills: ["Revit", "Civil 3D", "BIM"], links: ["LINKEDIN", "BEHANCE"] },
  { first: "Iker", last: "Montalvo", faculty: "FIC", year: 2023, status: "EXCHANGE", bio: "Exchange student comparing drainage design across coastal cities.", skills: ["HEC-RAS", "CAD", "Excel"], links: ["LINKEDIN"] },
  // FIIS
  { first: "Valeria", last: "Sotelo", faculty: "FIIS", year: 2021, bio: "Builds full-stack tools for student clubs and cares about readable code.", skills: ["TypeScript", "React", "PostgreSQL", "Figma"], links: ["GITHUB", "LINKEDIN"], mentor: true, featured: true },
  { first: "Darío", last: "Luján", faculty: "FIIS", year: 2022, bio: "Trains small language models on campus FAQs and measures where they fail.", skills: ["Python", "PyTorch", "NLP"], links: ["GITHUB", "LINKEDIN"], mentor: true },
  { first: "Camila", last: "Echeandía", faculty: "FIIS", year: 2023, bio: "Optimises cafeteria queues with simulation and a stopwatch.", skills: ["Operations Research", "Python", "Excel"], links: ["LINKEDIN"] },
  { first: "Joaquín", last: "Perales", faculty: "FIIS", year: 2020, status: "ON_LEAVE", bio: "On leave to test a second-hand textbook marketplace with real users.", skills: ["Product Management", "Figma", "SQL"], links: ["LINKEDIN", "GITHUB"] },
  { first: "Zoe", last: "Tamayo", faculty: "FIIS", year: 2024, bio: "New to software, learning by fixing accessibility bugs in open source.", skills: ["JavaScript", "CSS", "Accessibility"], links: ["GITHUB"] },
  // FIEE
  { first: "Emilio", last: "Rázuri", faculty: "FIEE", year: 2021, bio: "Designs PCBs for air-quality sensors and documents every failed revision.", skills: ["KiCad", "C++", "Embedded Systems"], links: ["GITHUB", "LINKEDIN"], mentor: true },
  { first: "Abril", last: "Cisneros", faculty: "FIEE", year: 2022, bio: "Runs the capture-the-flag club and teaches phishing awareness to first-years.", skills: ["Cybersecurity", "Linux", "Python"], links: ["GITHUB", "LINKEDIN"], featured: true },
  { first: "Gael", last: "Huamaní", faculty: "FIEE", year: 2023, bio: "Prototypes low-cost pulse oximeters for rural clinics.", skills: ["Biomedical Devices", "Arduino", "MATLAB"], links: ["LINKEDIN"] },
  { first: "Noa", last: "Valdelomar", faculty: "FIEE", year: 2022, status: "EXCHANGE", bio: "Radio enthusiast studying antenna arrays for mountain connectivity.", skills: ["RF Design", "MATLAB", "Python"], links: ["GITHUB"] },
  // FIM
  { first: "Martín", last: "Oyola", faculty: "FIM", year: 2021, bio: "Leads the robotics team's drivetrain and tunes controllers late at night.", skills: ["SolidWorks", "ROS", "Control Systems"], links: ["GITHUB", "LINKEDIN"], mentor: true },
  { first: "Ivanna", last: "Salcedo", faculty: "FIM", year: 2022, bio: "Works on small wind turbine blades and composite layups.", skills: ["ANSYS", "CAD", "Aerodynamics"], links: ["LINKEDIN"] },
  { first: "Lautaro", last: "Quiroga", faculty: "FIM", year: 2024, bio: "Restores old lathes and wants to design boats one day.", skills: ["Machining", "CAD", "3D Printing"], links: ["LINKEDIN"] },
  // FC
  { first: "Elisa", last: "Mendívil", faculty: "FC", year: 2020, bio: "Computer science student working on graph algorithms and patient explanations.", skills: ["Algorithms", "Rust", "Python"], links: ["GITHUB", "LINKEDIN"], mentor: true },
  { first: "Samir", last: "Yupanqui", faculty: "FC", year: 2022, bio: "Physics student simulating granular flow, happiest near a whiteboard.", skills: ["Julia", "Python", "Numerical Methods"], links: ["GITHUB"] },
  { first: "Julia", last: "Arrascue", faculty: "FC", year: 2018, status: "ALUMNI", bio: "Mathematics graduate now teaching statistics through football data.", skills: ["Statistics", "R", "Teaching"], links: ["LINKEDIN"], mentor: true },
  // FIGMM
  { first: "Rafael", last: "Cuadros", faculty: "FIGMM", year: 2021, bio: "Studies tailings stability and advocates for safer closure plans.", skills: ["Geotechnics", "QGIS", "Leapfrog"], links: ["LINKEDIN"] },
  // FIP
  { first: "Antonia", last: "Larrabure", faculty: "FIP", year: 2020, status: "ON_LEAVE", bio: "Shifting from reservoir modelling toward geothermal energy.", skills: ["Reservoir Simulation", "Python", "Energy Policy"], links: ["LINKEDIN"] },
  // FIQT
  { first: "Micaela", last: "Ugaz", faculty: "FIQT", year: 2022, bio: "Develops natural dyes from food waste for small textile workshops.", skills: ["Textile Chemistry", "Lab Analysis", "Figma"], links: ["BEHANCE"] },
  // FIA
  { first: "Tomás", last: "Inga", faculty: "FIA", year: 2021, bio: "Designs fog-water collectors and monitors what communities actually use.", skills: ["Water Treatment", "CAD", "Fieldwork"], links: ["LINKEDIN"], mentor: true },
  { first: "Paloma", last: "Vidaurre", faculty: "FIA", year: 2023, bio: "Tracks river quality with cheap sensors and open dashboards.", skills: ["Data Visualization", "Python", "Arduino"], links: ["GITHUB"] },
  // FIEECS
  { first: "Adrián", last: "Loyola", faculty: "FIEECS", year: 2021, bio: "Studies how transport costs shape where students can afford to live.", skills: ["Econometrics", "Stata", "Python"], links: ["LINKEDIN", "GITHUB"], mentor: true, featured: true },
  { first: "Sofía", last: "Montañez", faculty: "FIEECS", year: 2019, status: "ALUMNI", bio: "Statistics graduate designing surveys people do not abandon halfway.", skills: ["Survey Design", "R", "Tableau"], links: ["LINKEDIN", "BEHANCE"] },
];

const personId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const slug = ({ first, last }: Persona, separator: string) =>
  `${first}${separator}${last}`.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function lookup<T extends { code: string }>(rows: T[], code: string): T {
  const row = rows.find((candidate) => candidate.code === code);
  if (!row) throw new Error(`Unknown code in seed data: ${code}`);
  return row;
}

export const people = personas.map((persona, index) => ({
  person_id: personId(index + 1),
  first_name: persona.first,
  last_name: persona.last,
  email: `${slug(persona, ".")}@uni.example`,
  phone_number: `+1-202-555-${String(101 + index).padStart(4, "0")}`,
  avatar_url: `https://api.dicebear.com/9.x/notionists/svg?seed=unihub-${index + 1}`,
}));

export const studentProfiles = personas.map((persona, index) => ({
  person_id: personId(index + 1),
  faculty_id: lookup(faculties, persona.faculty).faculty_id,
  academic_status: persona.status ?? "ACTIVE",
  enrollment_year: persona.year,
  bio: persona.bio,
  skills: persona.skills,
  open_to_mentor: persona.mentor ?? false,
  is_featured: persona.featured ?? false,
}));

// The prefix keeps handles from pointing at somebody's real account.
export const socialLinks = personas.flatMap((persona, index) =>
  persona.links.map((code) => ({
    person_id: personId(index + 1),
    platform_id: lookup(socialPlatforms, code).platform_id,
    handle: `unihub-demo-${slug(persona, "-")}`,
  })),
);

// One private portfolio piece each: a generated illustration, like the avatars.
export const media = personas.map((_, index) => ({
  media_id: `00000000-0000-4000-9000-${String(index + 1).padStart(12, "0")}`,
  person_id: personId(index + 1),
  media_type: "PORTFOLIO",
  url: `https://api.dicebear.com/9.x/shapes/svg?seed=unihub-portfolio-${index + 1}`,
  is_private: true,
}));

// [person A, person B], numbered by position in `personas`, starting at 1.
const edges: Record<string, [number, number][]> = {
  MENTOR: [[1, 4], [3, 26], [5, 2], [6, 8], [9, 13], [10, 28], [14, 16], [18, 20], [21, 22], [23, 30]],
  TEAMMATE: [[1, 6], [2, 29], [3, 19], [7, 27], [9, 12], [10, 21], [14, 28], [16, 18]],
  CLUB_PEER: [[4, 13], [11, 29], [15, 9], [15, 17], [19, 25], [22, 24], [26, 27]],
};

export const relationships = Object.entries(edges).flatMap(([code, pairs]) =>
  pairs.map(([a, b]) => ({
    person_a_id: personId(a),
    person_b_id: personId(b),
    rel_type_id: lookup(relationshipTypes, code).rel_type_id,
  })),
);
