import React from "react";
import { Composition } from "remotion";
import { Documentary, type DocumentaryProps } from "./Documentary";
import { demoTimeline } from "./demo";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Documentary"
    component={Documentary}
    defaultProps={{ timeline: demoTimeline } satisfies DocumentaryProps}
    fps={30}
    width={1920}
    height={1080}
    durationInFrames={demoTimeline.durationInFrames}
    calculateMetadata={({ props }) => ({
      durationInFrames: props.timeline.durationInFrames,
      fps: props.timeline.fps,
      width: props.timeline.width,
      height: props.timeline.height,
    })}
  />
);
