import React from "react";
import { Composition } from "remotion";
import { FPS, SCENES, T } from "./config";
import { Kefalet90 } from "./Kefalet90";

const TOTAL = Object.values(SCENES).reduce((a, b) => a + b, 0) - 4 * T; // 5400

export const Root: React.FC = () => (
  <Composition id="Kefalet90" component={Kefalet90} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
);
