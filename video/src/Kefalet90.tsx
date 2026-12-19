import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile } from "remotion";
import { TransitionSeries, linearTiming, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { Grain } from "./components/Grain";
import { SCENES, T } from "./config";
import { Demo } from "./scenes/Demo";
import { Intro } from "./scenes/Intro";
import { Outro } from "./scenes/Outro";
import { Problem } from "./scenes/Problem";
import { Why } from "./scenes/Why";
import { C } from "./theme";

// Toplam: 540+720+3060+720+480 - 4x30 = 5400 kare = 90.0 sn @ 60 fps.
export const Kefalet90: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={SCENES.intro}><Intro /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: T })} />
      <TransitionSeries.Sequence durationInFrames={SCENES.problem}><Problem /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={springTiming({ config: { damping: 200 }, durationInFrames: T })} />
      <TransitionSeries.Sequence durationInFrames={SCENES.demo}><Demo /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={wipe({ direction: "from-right" })} timing={springTiming({ config: { damping: 200 }, durationInFrames: T })} />
      <TransitionSeries.Sequence durationInFrames={SCENES.why}><Why /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: T })} />
      <TransitionSeries.Sequence durationInFrames={SCENES.outro}><Outro /></TransitionSeries.Sequence>
    </TransitionSeries>
    <Grain />
    {/* Kullanıcının verdiği altlık müzik: 1.5 sn giriş, son 3 sn çıkış, ses 0.8 */}
    <Audio src={staticFile("muzik/muzik.mp3")} volume={(f) => 0.8 * Math.min(interpolate(f, [0, 90], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [5220, 5400], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))} />
  </AbsoluteFill>
);
