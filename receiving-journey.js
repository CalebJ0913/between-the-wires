import {MathUtils, Spherical, Vector3} from 'three';

// Orbit around a moving point of interest so the camera stays outside the
// exhibit even when the visit starts from the other end of the street.
export function createReceivingJourney(camera, controls, coupling, transcription) {
  const shot = (aim, offset) => ({aim, orbit: new Spherical().setFromVector3(offset)});
  const start = shot(controls.target.clone(), camera.position.clone().sub(controls.target));
  const turn = shot(coupling, new Vector3(2.6, 2.05, 5.0));
  const end = shot(transcription.clone().add(new Vector3(-.09, .035, -.22)), new Vector3(5.55, 2.48, 1.65));
  const approach = 850, leaveCorner = 1110, finish = 1950;
  const offset = new Vector3(), orbit = new Spherical();
  return function sample(elapsed) {
    const approaching = elapsed < leaveCorner;
    const from = approaching ? start : turn;
    const to = approaching ? turn : end;
    const t = approaching ? Math.min(elapsed / approach, 1) : Math.min((elapsed - leaveCorner) / (finish - leaveCorner), 1);
    const eased = MathUtils.smootherstep(t, 0, 1);
    const turnAngle = Math.atan2(Math.sin(to.orbit.theta - from.orbit.theta), Math.cos(to.orbit.theta - from.orbit.theta));
    orbit.set(MathUtils.lerp(from.orbit.radius, to.orbit.radius, eased),
      MathUtils.lerp(from.orbit.phi, to.orbit.phi, eased), from.orbit.theta + turnAngle * eased);
    controls.target.lerpVectors(from.aim, to.aim, eased);
    camera.position.copy(controls.target).add(offset.setFromSpherical(orbit));
    return elapsed >= finish;
  };
}
