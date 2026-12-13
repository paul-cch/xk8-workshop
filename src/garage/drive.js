// Kinematic comparison for a reference manual box. Rated performance and vehicle limits are separate.
export function driveFigures(pack, rpm, gear) {
  const {transmission, drivenTyre, engineMotion} = pack;
  const ratio = transmission.ratios[gear - 1];
  const wheelRpm = rpm / (ratio * transmission.finalDrive);
  const diameter = (drivenTyre.rimIn * 25.4 + 2 * drivenTyre.widthMm * drivenTyre.aspect / 100) / 1000;
  const kmh = wheelRpm * Math.PI * diameter * 0.06;
  const piston = rpm * 2 * engineMotion.strokeMm / 60000;
  return {wheelRpm, ratio, kmh, mph: kmh / 1.609344, piston};
}
