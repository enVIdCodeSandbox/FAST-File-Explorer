/** Performance-scaled UI animation tokens and resolver.
 * Keeps every built-in animation strictly GPU-composited (`transform` / `opacity`)
 * while scaling frame pacing and curves cleanly across hardware performance tiers. */

export type AnimationTier = "rough" | "balanced" | "smooth" | "expressive";
export type AnimationLevelPref = "auto" | AnimationTier;

export interface AnimationConfig {
  motion: "on" | "off";
  tier: AnimationTier;
  vars: Record<"--anim-fast" | "--anim-mid" | "--anim-slow" | "--anim-ease" | "--anim-spring", string>;
}

const TIER_VARS: Record<AnimationTier, AnimationConfig["vars"]> = {
  rough: {
    "--anim-fast": "70ms",
    "--anim-mid": "110ms",
    "--anim-slow": "140ms",
    "--anim-ease": "steps(2, end)",
    "--anim-spring": "steps(3, end)",
  },
  balanced: {
    "--anim-fast": "90ms",
    "--anim-mid": "140ms",
    "--anim-slow": "180ms",
    "--anim-ease": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    "--anim-spring": "cubic-bezier(0.2, 0.8, 0.3, 1)",
  },
  smooth: {
    "--anim-fast": "110ms",
    "--anim-mid": "170ms",
    "--anim-slow": "220ms",
    "--anim-ease": "cubic-bezier(0.22, 1, 0.36, 1)",
    "--anim-spring": "cubic-bezier(0.2, 0.9, 0.25, 1.06)",
  },
  expressive: {
    "--anim-fast": "120ms",
    "--anim-mid": "190ms",
    "--anim-slow": "260ms",
    "--anim-ease": "cubic-bezier(0.16, 1, 0.3, 1)",
    "--anim-spring": "cubic-bezier(0.2, 0.95, 0.22, 1.12)",
  },
};

const OFF_VARS: AnimationConfig["vars"] = {
  "--anim-fast": "0ms",
  "--anim-mid": "0ms",
  "--anim-slow": "0ms",
  "--anim-ease": "linear",
  "--anim-spring": "linear",
};

/** Resolve which animation tier should drive frame curves and durations. */
export function resolveAnimationTier(levelPref: string, budgetIntensity: number): AnimationTier {
  if (levelPref === "rough" || levelPref === "balanced" || levelPref === "smooth" || levelPref === "expressive") {
    return levelPref;
  }
  const intensity = Number.isFinite(budgetIntensity) ? Math.max(0, Math.min(100, budgetIntensity)) : 50;
  if (intensity <= 20) return "rough";
  if (intensity <= 45) return "balanced";
  if (intensity <= 80) return "smooth";
  return "expressive";
}

/** Resolve DOM attributes and CSS custom properties for UI animations. */
export function resolveAnimationConfig(
  animationsOn: boolean,
  levelPref: string,
  budgetIntensity: number,
): AnimationConfig {
  const tier = resolveAnimationTier(levelPref, budgetIntensity);
  return {
    motion: animationsOn ? "on" : "off",
    tier,
    vars: animationsOn ? TIER_VARS[tier] : OFF_VARS,
  };
}
