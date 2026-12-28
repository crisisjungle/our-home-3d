// Height of the intermediate terrace above the nave floor. See the
// counter-section in Coronelli fig. 5a, and flank/passage.py for the
// check against Case's two views at the north balustrade. Retain the
// lower and upper surveyed walkways as independent levels.
export const walkLevel=30.89
export const atticBase=walkLevel-.646
export const atticDrop=33.426-walkLevel
export const atticPoint=([x,y,z])=>[x,y-atticDrop,z]
