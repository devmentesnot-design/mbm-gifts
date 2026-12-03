import React, { useEffect, useRef } from 'react';

/**
 * ScrollStickman
 *
 * A cute anime-style Christmas stickman fixed to the far-right edge of the viewport,
 * gripping a long golden rope that runs vertically up the screen edge.
 * Responds dynamically to real scroll velocity and direction via requestAnimationFrame:
 *  - Scroll down: leans backward, pulls hand-over-hand, drags/braces feet, tightens rope.
 *  - Scroll up: reverses pulling motion smoothly.
 *  - Idle: eases smoothly back to a calm, relaxed holding stance.
 * Respects prefers-reduced-motion and uses pointer-events: none so it never blocks UI.
 */
export const ScrollStickman: React.FC = () => {
  const upperRopeMainRef = useRef<SVGPathElement>(null);
  const upperRopeBraidRef = useRef<SVGPathElement>(null);
  const charRopeMainRef = useRef<SVGPathElement>(null);
  const charRopeBraidRef = useRef<SVGPathElement>(null);

  const shadowRef = useRef<SVGEllipseElement>(null);
  const backLegRef = useRef<SVGPathElement>(null);
  const backFootRef = useRef<SVGEllipseElement>(null);
  const frontLegRef = useRef<SVGPathElement>(null);
  const frontFootRef = useRef<SVGEllipseElement>(null);

  const bodyGroupRef = useRef<SVGGElement>(null);
  const scarfTail1Ref = useRef<SVGPathElement>(null);
  const scarfTail2Ref = useRef<SVGPathElement>(null);
  const hatPomGroupRef = useRef<SVGGElement>(null);

  const eyesNormalRef = useRef<SVGGElement>(null);
  const eyesEffortRef = useRef<SVGGElement>(null);
  const mouthNormalRef = useRef<SVGPathElement>(null);
  const mouthEffortRef = useRef<SVGPathElement>(null);

  const backArmRef = useRef<SVGPathElement>(null);
  const backHandRef = useRef<SVGCircleElement>(null);
  const frontArmRef = useRef<SVGPathElement>(null);
  const frontHandRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        applyPose(0, 0, 0, 0);
      }
    };
    mediaQuery.addEventListener('change', handleMotionChange);

    let lastScrollY = window.scrollY;
    let velocity = 0;         // Signed smoothed scroll speed (+ down, - up)
    let targetVelocity = 0;   // Instantaneous scroll impulse
    let pullPhase = 0;        // Continuous cycle driven by scroll distance & direction
    let ropeTravel = 0;       // Cumulative rope fiber offset
    let rafId: number | null = null;
    let lastTimestamp = performance.now();
    let idleTimeout: number | null = null;

    const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

    const applyPose = (leanDeg: number, effort: number, phase: number, travel: number) => {
      // 1. Torso lean pivot around hips (44, 68)
      if (bodyGroupRef.current) {
        bodyGroupRef.current.setAttribute('transform', `rotate(${leanDeg.toFixed(2)}, 44, 68)`);
      }

      // Compute exact world shoulder coordinates from hip (44, 68) & torso height 23
      const rad = (leanDeg * Math.PI) / 180;
      const shoulderX = 44 + 23 * Math.sin(rad);
      const shoulderY = 68 - 23 * Math.cos(rad);

      // 2. Rope geometry & tension
      const ropeX = 72;
      const sway = Math.sin(phase * 0.7) * 2.2 * effort;
      const tailSway = sway * 1.4 - leanDeg * 0.18;

      if (upperRopeMainRef.current && upperRopeBraidRef.current) {
        const upperD = `M ${ropeX} 0 Q ${(ropeX + sway).toFixed(2)} 300 ${ropeX} 600`;
        upperRopeMainRef.current.setAttribute('d', upperD);
        upperRopeBraidRef.current.setAttribute('d', upperD);
        upperRopeBraidRef.current.style.strokeDashoffset = `${(-travel).toFixed(1)}px`;
      }

      if (charRopeMainRef.current && charRopeBraidRef.current) {
        const charRopeD = `M ${ropeX} 0 L ${ropeX} 56 Q ${(ropeX + tailSway).toFixed(2)} 76 ${(ropeX - 2 + tailSway * 1.3).toFixed(2)} 93`;
        charRopeMainRef.current.setAttribute('d', charRopeD);
        charRopeBraidRef.current.setAttribute('d', charRopeD);
        charRopeBraidRef.current.style.strokeDashoffset = `${(-travel).toFixed(1)}px`;
      }

      // 3. Hand-over-hand pulling positions locked onto the rope
      const handCycle = Math.sin(phase);
      const hand1Y = 46 + handCycle * 6.5 * effort;
      const hand2Y = 55 - handCycle * 6.5 * effort;

      // Elbow sag eases out (arms pull taut) as effort rises
      const elbowDrop = 5.5 - 3.5 * effort;

      const mid1X = (shoulderX + ropeX) * 0.5 - effort * 2.5;
      const mid1Y = (shoulderY + hand1Y) * 0.5 + elbowDrop;
      const mid2X = (shoulderX + ropeX) * 0.5 - effort * 1.5;
      const mid2Y = (shoulderY + hand2Y) * 0.5 + elbowDrop + 1.5;

      if (backArmRef.current && backHandRef.current) {
        backArmRef.current.setAttribute(
          'd',
          `M ${shoulderX.toFixed(2)} ${(shoulderY + 1).toFixed(2)} Q ${mid1X.toFixed(2)} ${mid1Y.toFixed(2)} ${ropeX} ${hand1Y.toFixed(2)}`
        );
        backHandRef.current.setAttribute('cx', `${ropeX}`);
        backHandRef.current.setAttribute('cy', hand1Y.toFixed(2));
      }

      if (frontArmRef.current && frontHandRef.current) {
        frontArmRef.current.setAttribute(
          'd',
          `M ${(shoulderX + 1).toFixed(2)} ${(shoulderY + 2).toFixed(2)} Q ${mid2X.toFixed(2)} ${mid2Y.toFixed(2)} ${ropeX} ${hand2Y.toFixed(2)}`
        );
        frontHandRef.current.setAttribute('cx', `${ropeX}`);
        frontHandRef.current.setAttribute('cy', hand2Y.toFixed(2));
      }

      // 4. Legs & feet: slight bracing & dragging motion when pulling
      const stride = Math.sin(phase) * 5.2 * effort;
      const liftBack = Math.max(0, -Math.cos(phase)) * 2.4 * effort;
      const liftFront = Math.max(0, Math.cos(phase)) * 2.4 * effort;

      // Hip stays anchored at (44, 68); front foot braces closer to rope, back foot drags left
      const backFootX = 35 - effort * 3.5 + stride;
      const backFootY = 93 - liftBack;
      const frontFootX = 53 + effort * 4.5 - stride;
      const frontFootY = 93 - liftFront;

      if (backLegRef.current && backFootRef.current) {
        const kneeBackX = (44 + backFootX) * 0.5 + 1.5;
        const kneeBackY = (68 + backFootY) * 0.5 - 1;
        backLegRef.current.setAttribute(
          'd',
          `M 44 68 Q ${kneeBackX.toFixed(2)} ${kneeBackY.toFixed(2)} ${backFootX.toFixed(2)} ${backFootY.toFixed(2)}`
        );
        backFootRef.current.setAttribute('cx', (backFootX + 2).toFixed(2));
        backFootRef.current.setAttribute('cy', (backFootY + 1).toFixed(2));
      }

      if (frontLegRef.current && frontFootRef.current) {
        const kneeFrontX = (44 + frontFootX) * 0.5 + 3.5;
        const kneeFrontY = (68 + frontFootY) * 0.5 - 2;
        frontLegRef.current.setAttribute(
          'd',
          `M 44 68 Q ${kneeFrontX.toFixed(2)} ${kneeFrontY.toFixed(2)} ${frontFootX.toFixed(2)} ${frontFootY.toFixed(2)}`
        );
        frontFootRef.current.setAttribute('cx', (frontFootX + 2.5).toFixed(2));
        frontFootRef.current.setAttribute('cy', (frontFootY + 1).toFixed(2));
      }

      // 5. Scarf tails & Santa hat pom-pom bounce
      const scarfLift = -leanDeg * 0.35 + Math.sin(phase * 1.4) * 3.5 * effort;
      if (scarfTail1Ref.current) {
        scarfTail1Ref.current.setAttribute(
          'd',
          `M 41 45 Q ${(31 - effort * 3).toFixed(2)} ${(48 - scarfLift * 0.4).toFixed(2)} ${(22 - effort * 4).toFixed(2)} ${(52 - scarfLift).toFixed(2)}`
        );
      }
      if (scarfTail2Ref.current) {
        scarfTail2Ref.current.setAttribute(
          'd',
          `M 42 46 Q ${(33 - effort * 2).toFixed(2)} ${(52 - scarfLift * 0.3).toFixed(2)} ${(25 - effort * 3).toFixed(2)} ${(58 - scarfLift * 0.8).toFixed(2)}`
        );
      }
      if (hatPomGroupRef.current) {
        const pomBounce = Math.sin(phase * 1.2) * 2.2 * effort - leanDeg * 0.25;
        hatPomGroupRef.current.setAttribute('transform', `rotate(${pomBounce.toFixed(2)}, 43, 18)`);
      }

      // 6. Ground shadow reacts subtly to lean
      if (shadowRef.current) {
        shadowRef.current.setAttribute('cx', (44 + leanDeg * 0.2).toFixed(2));
        shadowRef.current.setAttribute('rx', (15 + effort * 4).toFixed(2));
      }

      // 7. Cute anime facial expression swap during effort
      const showEffortFace = effort > 0.32;
      if (eyesNormalRef.current && eyesEffortRef.current) {
        eyesNormalRef.current.style.opacity = showEffortFace ? '0' : '1';
        eyesEffortRef.current.style.opacity = showEffortFace ? '1' : '0';
      }
      if (mouthNormalRef.current && mouthEffortRef.current) {
        mouthNormalRef.current.style.opacity = showEffortFace ? '0' : '1';
        mouthEffortRef.current.style.opacity = showEffortFace ? '1' : '0';
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      // Smoothly interpolate velocity toward target and decay target
      velocity += (targetVelocity - velocity) * Math.min(1, dt * 14);
      targetVelocity *= Math.pow(0.04, dt);

      const speed = Math.abs(velocity);
      // Advance phase proportional to signed scroll velocity (down = +, up = -)
      pullPhase += velocity * dt * 0.045;
      ropeTravel += velocity * dt * 0.14;

      // Effort normalized 0..1 based on scroll speed
      const effort = clamp(speed / 420, 0, 1);

      // Lean angle: backward (negative) when scrolling down, slight forward ease when scrolling up
      const rawLean =
        velocity >= 0
          ? -effort * 21
          : Math.min(7, effort * 9);

      applyPose(rawLean, effort, pullPhase, ropeTravel);

      if (speed > 1.5 || Math.abs(targetVelocity) > 1.5) {
        rafId = requestAnimationFrame(tick);
      } else {
        // Snap cleanly to relaxed holding stance and stop animation loop until next scroll
        velocity = 0;
        targetVelocity = 0;
        applyPose(0, 0, pullPhase, ropeTravel);
        rafId = null;
      }
    };

    const handleScroll = () => {
      if (reducedMotion) return;

      const currentY = window.scrollY;
      const deltaY = currentY - lastScrollY;
      lastScrollY = currentY;

      if (Math.abs(deltaY) < 0.2) return;

      // Feed signed scroll impulse (+ down, - up)
      targetVelocity = clamp(deltaY * 26, -1200, 1200);

      if (idleTimeout !== null) {
        window.clearTimeout(idleTimeout);
      }
      idleTimeout = window.setTimeout(() => {
        targetVelocity = 0;
      }, 90);

      if (rafId === null) {
        lastTimestamp = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    // Initial relaxed holding pose
    applyPose(0, 0, 0, 0);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      mediaQuery.removeEventListener('change', handleMotionChange);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (idleTimeout !== null) window.clearTimeout(idleTimeout);
    };
  }, []);

  return (
    <div
      className="fixed inset-y-0 right-0 w-[68px] sm:w-[82px] pointer-events-none z-[45] select-none"
      aria-hidden="true"
    >
      {/* Long Vertical Golden Rope anchored from top edge down into the stickman's hands */}
      <svg
        className="absolute top-0 right-0 w-full h-[calc(100%-90px)] sm:h-[calc(100%-111px)] overflow-visible"
        viewBox="0 0 88 600"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="mbmGoldRopeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8E6E2F" />
            <stop offset="45%" stopColor="#F4DC94" />
            <stop offset="100%" stopColor="#B8944A" />
          </linearGradient>
        </defs>
        {/* Subtle drop shadow behind rope */}
        <path
          ref={upperRopeMainRef}
          d="M 72 0 Q 72 300 72 600"
          fill="none"
          stroke="url(#mbmGoldRopeGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ filter: 'drop-shadow(-1px 1px 2px rgba(36,26,21,0.22))' }}
        />
        {/* Braided highlight texture that moves as he pulls */}
        <path
          ref={upperRopeBraidRef}
          d="M 72 0 Q 72 300 72 600"
          fill="none"
          stroke="#FFF6D6"
          strokeWidth="1.2"
          strokeDasharray="3 5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          opacity="0.8"
        />
      </svg>

      {/* Cute Anime Christmas Stickman at Bottom-Right Edge */}
      <svg
        className="absolute bottom-2 sm:bottom-3 right-0 w-[68px] h-[82px] sm:w-[82px] sm:h-[99px] overflow-visible"
        viewBox="0 0 88 106"
      >
        <defs>
          <linearGradient id="mbmGoldRopeCharGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8E6E2F" />
            <stop offset="45%" stopColor="#F4DC94" />
            <stop offset="100%" stopColor="#B8944A" />
          </linearGradient>
          <linearGradient id="mbmSantaRed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E12D39" />
            <stop offset="100%" stopColor="#9E1420" />
          </linearGradient>
        </defs>

        {/* Ground Shadow */}
        <ellipse
          ref={shadowRef}
          cx="44"
          cy="97"
          rx="15"
          ry="3.2"
          fill="#3A2A20"
          opacity="0.16"
        />

        {/* Rope segment passing through hands and dangling at bottom */}
        <path
          ref={charRopeMainRef}
          d="M 72 0 L 72 56 Q 72 76 70 93"
          fill="none"
          stroke="url(#mbmGoldRopeCharGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(-1px 1px 2px rgba(36,26,21,0.22))' }}
        />
        <path
          ref={charRopeBraidRef}
          d="M 72 0 L 72 56 Q 72 76 70 93"
          fill="none"
          stroke="#FFF6D6"
          strokeWidth="1.2"
          strokeDasharray="3 5"
          strokeLinecap="round"
          opacity="0.8"
        />

        {/* Back Arm (behind torso/rope) */}
        <path
          ref={backArmRef}
          d="M 44 46 Q 58 51 72 46"
          fill="none"
          stroke="#241A15"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Back Leg & Cute Little Boot */}
        <path
          ref={backLegRef}
          d="M 44 68 Q 41 81 35 93"
          fill="none"
          stroke="#241A15"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <ellipse
          ref={backFootRef}
          cx="37"
          cy="94"
          rx="4.8"
          ry="2.8"
          fill="#241A15"
        />

        {/* Front Leg & Cute Little Boot */}
        <path
          ref={frontLegRef}
          d="M 44 68 Q 51 80 53 93"
          fill="none"
          stroke="#241A15"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <ellipse
          ref={frontFootRef}
          cx="55.5"
          cy="94"
          rx="5"
          ry="2.9"
          fill="#241A15"
        />

        {/* Upper Body (Leans backward when pulling) */}
        <g ref={bodyGroupRef}>
          {/* Flowing Red Scarf Tails */}
          <path
            ref={scarfTail1Ref}
            d="M 41 45 Q 31 48 22 52"
            fill="none"
            stroke="#C81E2B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            ref={scarfTail2Ref}
            d="M 42 46 Q 33 52 25 58"
            fill="none"
            stroke="#9E1420"
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* Stickman Torso */}
          <path
            d="M 44 68 L 44 45"
            fill="none"
            stroke="#241A15"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Red Scarf Collar */}
          <rect
            x="38.5"
            y="42"
            width="12.5"
            height="5.2"
            rx="2.6"
            fill="url(#mbmSantaRed)"
            stroke="#241A15"
            strokeWidth="1.2"
          />

          {/* Cute Anime Head */}
          <circle
            cx="46"
            cy="30"
            r="13.2"
            fill="#FFFDF9"
            stroke="#241A15"
            strokeWidth="2.4"
          />

          {/* Rosy Anime Cheeks */}
          <ellipse cx="43.5" cy="34.5" rx="2.3" ry="1.3" fill="#F28B82" opacity="0.6" />
          <ellipse cx="56" cy="34" rx="2" ry="1.2" fill="#F28B82" opacity="0.55" />

          {/* Normal Calm Anime Eyes */}
          <g ref={eyesNormalRef} style={{ transition: 'opacity 120ms ease' }}>
            <ellipse cx="47.2" cy="30.2" rx="1.6" ry="2.2" fill="#241A15" />
            <circle cx="47.7" cy="29.4" r="0.65" fill="#FFFFFF" />
            <ellipse cx="54.2" cy="30.2" rx="1.6" ry="2.2" fill="#241A15" />
            <circle cx="54.7" cy="29.4" r="0.65" fill="#FFFFFF" />
          </g>

          {/* Determined Pulling Eyes (>_<) */}
          <g ref={eyesEffortRef} style={{ opacity: 0, transition: 'opacity 120ms ease' }}>
            <path
              d="M 45.2 28.8 L 48.2 30.3 L 45.2 31.8"
              fill="none"
              stroke="#241A15"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 55.6 28.8 L 52.6 30.3 L 55.6 31.8"
              fill="none"
              stroke="#241A15"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Mouth: gentle smile vs tiny effort expression */}
          <path
            ref={mouthNormalRef}
            d="M 48.8 35.3 Q 51 37.1 53.2 35.3"
            fill="none"
            stroke="#241A15"
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{ transition: 'opacity 120ms ease' }}
          />
          <path
            ref={mouthEffortRef}
            d="M 49.4 36.4 Q 51.2 34.7 53 36.4"
            fill="none"
            stroke="#241A15"
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{ opacity: 0, transition: 'opacity 120ms ease' }}
          />

          {/* Christmas Santa Hat */}
          <g ref={hatPomGroupRef}>
            {/* Red Hat Cone */}
            <path
              d="M 33.5 21 C 35 10, 46 5, 56 17 C 46 13, 39 15, 27 17.5 C 30 19.5, 32 20.5, 33.5 21 Z"
              fill="url(#mbmSantaRed)"
              stroke="#241A15"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Fluffy White Pom-Pom */}
            <circle
              cx="25.5"
              cy="17.5"
              r="3.8"
              fill="#FFFDF9"
              stroke="#241A15"
              strokeWidth="1.6"
            />
          </g>

          {/* Fluffy White Hat Brim */}
          <rect
            x="32.5"
            y="18.2"
            width="25.8"
            height="5.4"
            rx="2.7"
            fill="#FFFDF9"
            stroke="#241A15"
            strokeWidth="1.8"
          />
        </g>

        {/* Back Hand Gripping Rope */}
        <circle
          ref={backHandRef}
          cx="72"
          cy="46"
          r="2.9"
          fill="#FFFDF9"
          stroke="#241A15"
          strokeWidth="1.8"
        />

        {/* Front Arm & Hand (on top of rope/torso) */}
        <path
          ref={frontArmRef}
          d="M 45 47 Q 58 55 72 55"
          fill="none"
          stroke="#241A15"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle
          ref={frontHandRef}
          cx="72"
          cy="55"
          r="3.1"
          fill="#FFFDF9"
          stroke="#241A15"
          strokeWidth="1.9"
        />
      </svg>
    </div>
  );
};
