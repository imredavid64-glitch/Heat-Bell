import React from "react";
import { Composition } from "remotion";
import { HeatBell, TOTAL_FRAMES, FPS } from "./HeatBell";

export const Root: React.FC = () => (
  <Composition id="HeatBell" component={HeatBell} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
);
