/**
 * "Find your spark": the hobby sampler Maya made in a claude.ai chat (Dec 2026), 187 ideas in six clusters.
 * Static on purpose: browsing it needs no DB. Planting an idea copies it into the `hobby` table.
 * Compass from that chat: fun over mastery, hands-on and physical, a mix of solo and social.
 */

export type Cluster = "move" | "make" | "taste" | "explore" | "express" | "reflect";

/** Colours reuse the area flower palette so the lab sits in the same garden. */
export const CLUSTERS: Record<Cluster, { label: string; colour: string; emoji: string }> = {
  move: { label: "Move", colour: "#4f8dbf", emoji: "🏃" },
  make: { label: "Make", colour: "#e3a72f", emoji: "🛠️" },
  taste: { label: "Taste", colour: "#d9583b", emoji: "🍯" },
  explore: { label: "Explore", colour: "#6f8f3a", emoji: "🧭" },
  express: { label: "Express", colour: "#8e7bb5", emoji: "🎭" },
  reflect: { label: "Reflect", colour: "#2f7a72", emoji: "🌙" },
};

export type IdeaGroup = { cluster: Cluster; group: string; emoji: string; ideas: string[] };

export const IDEA_GROUPS: IdeaGroup[] = [
  { cluster: "move", group: "Racquet & ball", emoji: "🎾", ideas: ["Padel", "Tennis", "Squash", "Badminton", "Table tennis", "Beach volleyball", "Volleyball (league)", "Basketball (pickup)", "Handball", "Korfball"] },
  { cluster: "move", group: "Water", emoji: "🌊", ideas: ["Stand-up paddleboarding", "Sailing", "Windsurfing", "Kitesurfing", "Kayaking / canoeing", "Rowing", "Open-water swimming", "Wakeboarding", "Freediving", "Boat handling / sailing license", "Surfing (coastal trip)"] },
  { cluster: "move", group: "Climbing & movement", emoji: "🧗", ideas: ["Bouldering", "Rope climbing", "Via ferrata", "Parkour / movement class", "Trampoline park", "Slacklining", "Aerial silks / trapeze", "Pole fitness", "Circus arts"] },
  { cluster: "move", group: "Wheels & board", emoji: "🛼", ideas: ["Roller skating", "Inline skating", "Ice skating", "Skateboarding", "Longboarding", "Gravel / touring cycling", "BMX", "Snowboarding / skiing trip"] },
  { cluster: "move", group: "Combat & precision", emoji: "🎯", ideas: ["Fencing", "Archery", "Boxing (gym class)", "Kickboxing", "Judo", "Krav Maga", "Axe throwing", "Clay pigeon / air rifle shooting"] },
  { cluster: "make", group: "Clay, wood & metal", emoji: "🏺", ideas: ["Pottery wheel throwing", "Hand-building ceramics", "Woodturning", "Furniture-making", "Woodcarving", "Blacksmithing taster", "Metalworking / welding intro", "Leatherworking", "Bookbinding", "Furniture restoration / upcycling"] },
  { cluster: "make", group: "Fiber & textile", emoji: "🧶", ideas: ["Sewing your own clothes", "Embroidery", "Knitting", "Weaving", "Macramé", "Natural dyeing"] },
  { cluster: "make", group: "Glass & jewelry", emoji: "💍", ideas: ["Glassblowing taster", "Stained glass", "Jewelry-making", "Wire wrapping / metal stamping"] },
  { cluster: "make", group: "Visual arts", emoji: "🎨", ideas: ["Life drawing sessions", "Watercolor painting", "Printmaking (lino, screen)", "Calligraphy", "Mosaic-making", "Candle-making"] },
  { cluster: "make", group: "Flowers & botanicals", emoji: "💐", ideas: ["Flower arranging / ikebana", "Dried flower art", "Pressed flower crafts", "Botanical illustration", "Terrarium building", "Houseplant propagation"] },
  { cluster: "make", group: "Home & interiors", emoji: "🛋️", ideas: ["Interior styling", "Furniture flipping", "Tablescaping / dinner styling", "Mood board making", "Balcony / small-space gardening"] },
  { cluster: "make", group: "Design & aesthetics", emoji: "✏️", ideas: ["Graphic design for fun", "Typography / lettering", "UI/UX doodling for side projects", "Scrapbooking / junk journaling", "Digital illustration (iPad art)"] },
  { cluster: "taste", group: "Food & drink", emoji: "🥐", ideas: ["Bread / sourdough baking", "Pastry classes", "Cocktail-making", "Wine tasting course", "Cheese-making", "Fermentation (kombucha, kimchi)", "Chocolate-making", "Foraging + cook-what-you-find walks", "Coffee brewing craft", "Tea ceremony / blending", "Recipe development journal", "Food photography / styling"] },
  { cluster: "explore", group: "Sky & space", emoji: "🔭", ideas: ["Astronomy / stargazing", "Astrophotography", "Telescope building", "Meteor shower chasing", "Planetarium volunteering", "Aurora chasing (trip-based)"] },
  { cluster: "explore", group: "Photography", emoji: "📷", ideas: ["Street photography", "Portrait photography", "Film photography (analog)", "Photo editing / darkroom", "Drone videography", "Travel vlogging", "Macro photography", "Night / long-exposure photography", "Photography walks"] },
  { cluster: "explore", group: "Outdoor & nature", emoji: "🌿", ideas: ["Community gardening (volkstuin)", "Beekeeping", "Birdwatching", "Mushroom foraging", "Hiking clubs", "Trail running", "Orienteering", "Camping / bushcraft weekend"] },
  { cluster: "explore", group: "Travel-adjacent", emoji: "🗺️", ideas: ["Travel itinerary planning as a craft", "Travel journaling / scrapbook", "Language learning by destination", "Walking-tour research", "Collecting travel ephemera", "Slow travel / one-city deep dive", "Food tourism", "Map collecting"] },
  { cluster: "explore", group: "Science & knowledge", emoji: "🔬", ideas: ["Amateur meteorology", "Geology / mineral collecting", "Etymology / language history", "Mythology & folklore deep-dives", "History deep-dives by country", "Themed philosophy reading circle"] },
  { cluster: "explore", group: "Film & culture", emoji: "🎬", ideas: ["Film buff project (director/era)", "Film journaling", "Attending film festivals", "Cinematography appreciation study"] },
  { cluster: "express", group: "Beauty", emoji: "💄", ideas: ["Makeup artistry", "SFX / editorial makeup", "Skincare formulation (DIY)", "Nail art", "Hairstyling / braiding", "Perfume-making / scent blending", "Personal color analysis & styling"] },
  { cluster: "express", group: "Fashion", emoji: "👗", ideas: ["Personal styling", "Thrifting & upcycling clothes", "Capsule wardrobe curation", "Fashion illustration", "Textile pattern design", "Vintage fashion collecting", "Costume design"] },
  { cluster: "express", group: "Writing", emoji: "✍️", ideas: ["Journaling", "Blogging", "Poetry writing", "Short fiction writing", "Letter writing / pen-palling", "Zine-making", "Memoir writing"] },
  { cluster: "express", group: "Music", emoji: "🎵", ideas: ["Learning an instrument casually", "Vinyl record collecting", "Curating playlists as a practice", "Music history deep-dives", "Singing lessons for fun"] },
  { cluster: "express", group: "Performance & social", emoji: "💃", ideas: ["Improv theatre", "Social dance (salsa, swing, tango)", "Choir singing", "Community theatre", "Stand-up comedy open mics", "DJ-ing classes"] },
  { cluster: "reflect", group: "Games & strategy", emoji: "♟️", ideas: ["Board game cafés / game nights", "Escape rooms as a habit", "Chess club (over-the-board)", "Bouldering-and-brunch social club"] },
  { cluster: "reflect", group: "Collecting", emoji: "🗃️", ideas: ["Vintage postcard collecting", "Perfume bottle collecting", "Art print collecting", "Special-edition book collecting"] },
  { cluster: "reflect", group: "Wellness & ritual", emoji: "🕯️", ideas: ["Aromatherapy", "Reflective / bullet journaling", "Astrology as a hobby (the system, not belief)", "Tarot as a creative practice", "Sound bath / meditation practice", "Building personal morning rituals"] },
];

export type Idea = { name: string; group: string; cluster: Cluster; emoji: string };
export const IDEAS: Idea[] = IDEA_GROUPS.flatMap((g) => g.ideas.map((name) => ({ name, group: g.group, cluster: g.cluster, emoji: g.emoji })));
