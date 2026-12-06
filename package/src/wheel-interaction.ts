type WheelPhase = "idle" | "dragging" | "awaitingMomentum" | "momentum";

export function createWheelInteraction() {
  let phase: WheelPhase = "idle";
  let selected: number;

  return {
    isDragging() {
      return phase === "dragging";
    },
    isActive() {
      return phase === "dragging" || phase === "momentum";
    },
    beginDrag(value: number) {
      selected = value;
      phase = "dragging";
    },
    endDrag() {
      if (phase === "dragging") phase = "awaitingMomentum";
    },
    beginMomentum() {
      if (phase === "awaitingMomentum") phase = "momentum";
    },
    reset() {
      phase = "idle";
    },
    accept(value: number) {
      if ((phase !== "dragging" && phase !== "momentum") || value === selected) {
        return false;
      }
      selected = value;
      return true;
    },
  };
}
