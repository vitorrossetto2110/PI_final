import React from 'react';

interface ThermalParticlesProps {
  temperature: number;
  variant?: 'gauge' | 'cooler';
}

interface SparkConfig {
  left: string;
  bottom: string;
  width: number;
  height: number;
  drift: string;
  rise: string;
  tilt: string;
  duration: string;
  delay: string;
}

interface IceConfig {
  left: string;
  top: string;
  size: number;
  sway: string;
  fall: string;
  rot: string;
  duration: string;
  delay: string;
  kind: 'crystal' | 'shard';
}

const SPARK_PRESETS: SparkConfig[] = Array.from({ length: 24 }, (_, i) => {
  // Distribui mais nas laterais e na base para não obstruir o leitor digital central
  const lane = i % 2 === 0 ? 6 + ((i * 7) % 28) : 66 + ((i * 11) % 28);
  const centerBias = i % 5 === 0 ? 34 + ((i * 9) % 32) : lane;
  const x = Math.min(94, Math.max(5, centerBias));
  const bottom = 6 + ((i * 13) % 38);
  const isEmber = i % 3 === 0;
  return {
    left: `${x}%`,
    bottom: `${bottom}%`,
    width: isEmber ? 3 : 2.5,
    height: isEmber ? 10 : 7,
    drift: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 5) * 6)}px`,
    rise: `${105 + (i % 6) * 22}px`,
    tilt: `${(i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 5)}deg`,
    duration: `${1.25 + (i % 5) * 0.24}s`,
    delay: `${-((i % 8) * 0.23).toFixed(2)}s`,
  };
});

const ICE_PRESETS: IceConfig[] = Array.from({ length: 24 }, (_, i) => {
  const lane = i % 2 === 0 ? 5 + ((i * 9) % 30) : 64 + ((i * 7) % 30);
  const centerBias = i % 5 === 0 ? 32 + ((i * 11) % 36) : lane;
  const x = Math.min(94, Math.max(5, centerBias));
  const top = 4 + ((i * 11) % 34);
  return {
    left: `${x}%`,
    top: `${top}%`,
    size: i % 3 === 0 ? 13 : i % 2 === 0 ? 9 : 6,
    sway: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 5)}px`,
    fall: `${110 + (i % 5) * 26}px`,
    rot: `${(i % 2 === 0 ? 1 : -1) * (120 + (i % 4) * 45)}deg`,
    duration: `${2.5 + (i % 5) * 0.35}s`,
    delay: `${-((i % 8) * 0.38).toFixed(2)}s`,
    kind: i % 2 === 0 ? 'crystal' : 'shard',
  };
});

export const VERY_HOT_THRESHOLD = 30.0;
export const VERY_COLD_THRESHOLD = 23.0;

export const ThermalParticles: React.FC<ThermalParticlesProps> = ({
  temperature,
  variant = 'gauge',
}) => {
  const isVeryHot = temperature >= VERY_HOT_THRESHOLD;
  const isVeryCold = temperature <= VERY_COLD_THRESHOLD;

  if (!isVeryHot && !isVeryCold) {
    return null;
  }

  if (isVeryHot) {
    const baseCount = variant === 'gauge' ? 14 : 10;
    const extraCount = temperature >= 35 ? 10 : temperature >= 32 ? 5 : 0;
    const count = Math.min(SPARK_PRESETS.length, baseCount + extraCount);

    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-xl z-0" aria-hidden="true">
        <div className="thermal-hot-halo" />
        {SPARK_PRESETS.slice(0, count).map((spark, idx) => (
          <span
            key={idx}
            className="thermal-spark"
            style={
              {
                left: spark.left,
                bottom: spark.bottom,
                width: `${spark.width}px`,
                height: `${spark.height}px`,
                '--spark-drift': spark.drift,
                '--spark-rise': spark.rise,
                '--spark-tilt': spark.tilt,
                '--spark-duration': spark.duration,
                '--spark-delay': spark.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    );
  }

  const baseCount = variant === 'gauge' ? 14 : 10;
  const extraCount = temperature <= 18 ? 10 : temperature <= 20.5 ? 5 : 0;
  const count = Math.min(ICE_PRESETS.length, baseCount + extraCount);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-xl z-0" aria-hidden="true">
      <div className="thermal-cold-halo" />
      {ICE_PRESETS.slice(0, count).map((ice, idx) =>
        ice.kind === 'crystal' ? (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            fill="none"
            className="ice-particle"
            style={
              {
                left: ice.left,
                top: ice.top,
                width: `${ice.size}px`,
                height: `${ice.size}px`,
                '--ice-sway': ice.sway,
                '--ice-fall': ice.fall,
                '--ice-rot': ice.rot,
                '--ice-duration': ice.duration,
                '--ice-delay': ice.delay,
              } as React.CSSProperties
            }
          >
            <path
              d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <span
            key={idx}
            className="ice-shard"
            style={
              {
                left: ice.left,
                top: ice.top,
                width: `${ice.size}px`,
                height: `${ice.size}px`,
                '--ice-sway': ice.sway,
                '--ice-fall': ice.fall,
                '--ice-rot': ice.rot,
                '--ice-duration': ice.duration,
                '--ice-delay': ice.delay,
              } as React.CSSProperties
            }
          />
        )
      )}
    </div>
  );
};
