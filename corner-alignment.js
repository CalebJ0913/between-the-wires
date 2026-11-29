// These are the two insulated ends of the exhibition line, in exhibit coordinates.
// Each is independently supported. Their common tangent runs from the key to the receiver.
export const alignmentJoint = {
  near: [3.90, 1.10, 2.97],
  far: [2.50, 0.50, 1.86],
  axis: [1, 0, 0]
};

// Any eye on this ray sees both cut faces at the same screen point. The slightly
// higher framing leaves the instruments in shot and the join below the centre.
const eyeFactor = 5.7;
export const alignmentView = {
  position: alignmentJoint.far.map((value, i) =>
    value + eyeFactor * (alignmentJoint.near[i] - value)),
  target: [1.68, 1.25, 1.75],
  zoom: 1.78
};
