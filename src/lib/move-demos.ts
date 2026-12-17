/**
 * Start/end photos per move from free-exercise-db (github.com/yuhonas/free-exercise-db, public domain / Unlicense),
 * resized and served from /public/moves/<id>/{0,1}.jpg. Shown as a two-frame loop.
 */
const BY_KEY: Record<string, string> = {
  goblet: "Goblet_Squat", pulldown: "Wide-Grip_Lat_Pulldown", hipthrust: "Barbell_Hip_Thrust", cablerow: "Seated_Cable_Rows",
  inclinepress: "Incline_Dumbbell_Press", facepull: "Face_Pull", deadbug: "Dead_Bug", legpress: "Leg_Press",
  rdl: "Romanian_Deadlift", dbrow: "One-Arm_Dumbbell_Row", splitsquat: "Split_Squat_with_Dumbbells", pushup: "Incline_Push-Up",
  reversefly: "Reverse_Machine_Flyes", pallof: "Pallof_Press", sideplank: "Side_Bridge", carry: "Farmers_Walk",
};
const BY_STEP: Record<string, string> = {
  "cat-cow": "Cat_Stretch", "half-kneeling hip flexor stretch": "Kneeling_Hip_Flexor", "glute bridge": "Butt_Lift_Bridge",
  "dead bug": "Dead_Bug", "child's pose": "Childs_Pose", "standing hip flexor stretch": "Standing_Hip_Flexors",
};
export const demoForKey = (key: string) => BY_KEY[key];
export const demoForStep = (name: string) => BY_STEP[name.toLowerCase().replace(/,\s*(left|right)$/, "").trim()];
