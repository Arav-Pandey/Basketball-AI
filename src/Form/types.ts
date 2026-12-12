export type user = {
  wristY: number;
  flare: number;
  kneeAngle: number;
};
export type curry = {
  flare: number;
  kneeAngle: number;
};

export type prevMeasurements = {
  overallScore: number | null;
  ankleDistanceScore: number | null;
  kneeDistanceScore: number | null;
  flareScore: number | null;
  kneeFlareScore: number | null;
  kneeBendScore: number | null;
};

export type PosePoint = {
  x: number;
  y: number;
  z: number;
  visibility: number;
};
