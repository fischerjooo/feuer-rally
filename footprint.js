// Support of the revolved tire profile in vehicle-local coordinates.
// The suspension ray hits the centre line, while a bank can touch the
// inner tread edge first. Only adjust the mesh within existing bump travel.
export function treadRise(w, normal, travel) {
  if (!normal || normal.y < .5 || travel <= .4) return 0;
  const steer = w.delta || 0, tilt = w.incline || 0;
  const axial = Math.abs(
    Math.cos(tilt) * (normal.x * Math.cos(steer) + normal.z * Math.sin(steer))
      + normal.y * Math.sin(tilt)
  );
  const radial = Math.sqrt(Math.max(0, 1 - axial * axial));
  const support = Math.max(.375 * radial + .127 * axial, .327 * radial + .16 * axial);
  // Limit extrapolation over a sharp edge to the depth of the tread shoulder.
  return Math.min(.375 - .327, travel - .4, Math.max(0, support / normal.y - .375));
}
