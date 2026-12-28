// Re-registration of the two west wings, measured in metres from
// the nave floor. Source elevations in the carving and pier plates are
// local to their templates. See scripts/europe/milan/flank/wings.py.
export const wingDrop=1.11
// Pa8 and Sk19 place the projecting sill above the extrapolated pier
// datum. Keep the measured height of the Wwheel glazing.
export const wingSillDrop=.852
export const sideAxis=14.022,sideStep=1.309
export const sideWaist=k=>36.069+1.292*(k-2.5)
export const sideTip=k=>sideWaist(k)+5.455
export const sideCourse=31.149-wingDrop,sideBase=30.203-wingDrop

// Keep the unscaled crowning statue. Transform the two arcaded stages
// and the finial together so neither their carving nor their joints
// drift from the niche. 50.95 was the foot mark in the source plate.
export const wingPlinth=32.415-wingDrop,wingHead=51.581
export const wingScale=(wingHead-2.22-wingPlinth)/(50.95-32.415)
export const wingY=y=>wingPlinth+(y-32.415)*wingScale
