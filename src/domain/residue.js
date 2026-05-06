export function emptyResidue() {
  return {
    duplicateIntent: false,
    airspaceConflict: false,
    priorityProtected: false,
    geofenceConflict: false,
    unknownSector: false,
    staleTelemetry: false,
    invalidCommand: false,
    unsafeReservation: false
  };
}

export function residueKind(residue) {
  if (residue.duplicateIntent) return "duplicate_intent";
  if (residue.priorityProtected) return "priority_protected";
  if (residue.airspaceConflict) return "airspace_conflict";
  if (residue.geofenceConflict) return "geofence_conflict";
  if (residue.unknownSector) return "unknown_sector";
  if (residue.staleTelemetry) return "stale_telemetry";
  if (residue.invalidCommand) return "invalid_command";
  if (residue.unsafeReservation) return "unsafe_reservation";
  return "clean";
}
