// Approximate the slope of the IPR ground triangles beneath the arcade.
// Near the south courtyard wall the survey plane rises about 8 cm above
// the centre of the flags. The highest tread is level across the door.
export function pavingY(x,z){
  if(x< -29.82)return 7.717+(x+29.82)*.0141+z*.021
  if(x> -6.73)return 8.1+Math.max(z,0)*.042
  const u=Math.min(1,Math.max(0,(x+29.82)/23.09))
  return 7.717+u*.38+z*(.021+.013*u)
}
