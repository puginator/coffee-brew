"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FLAVOR_FAMILIES, noteInk } from "@/lib/brewLog";
import styles from "@/styles/brewlog.module.css";

interface FlavorWheelProps {
  selected: string[];
  onToggle: (note: string) => void;
}

const INNER = [38, 92];
const OUTER = [97, 148];

function polar(radius: number, angle: number): [number, number] {
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

function wedge(r0: number, r1: number, a0: number, a1: number): string {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = polar(r1, a0);
  const [x1, y1] = polar(r1, a1);
  const [x2, y2] = polar(r0, a1);
  const [x3, y3] = polar(r0, a0);
  return `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
}

// Labels run along the radius and flip on the left half so they never read upside down.
function labelTransform(
  radius: number,
  mid: number,
): { x: number; y: number; transform: string } {
  const [x, y] = polar(radius, mid);
  let rotation = (mid * 180) / Math.PI - 90;
  if (rotation > 90) rotation -= 180;
  return { x, y, transform: `rotate(${rotation} ${x} ${y})` };
}

// SVG transforms scale and spin around the wheel's center (the view box is centered on 0,0).
const centered = {
  transformBox: "view-box",
  transformOrigin: "0px 0px",
} as const;

export function FlavorWheel({ selected, onToggle }: FlavorWheelProps) {
  const [openFamily, setOpenFamily] = useState<number | null>(null);
  const familyStep = (2 * Math.PI) / FLAVOR_FAMILIES.length;
  const open = openFamily === null ? null : FLAVOR_FAMILIES[openFamily];

  return (
    <svg
      viewBox="-150 -150 300 300"
      className={styles.wheel}
      role="group"
      aria-label="Flavor wheel. Pick a flavor family, then the notes you tasted."
    >
      <motion.g
        style={centered}
        initial={{ rotate: -120, scale: 0.4, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 140, damping: 16 }}
      >
        {FLAVOR_FAMILIES.map((family, index) => {
          const a0 = index * familyStep;
          const a1 = a0 + familyStep;
          const label = labelTransform(
            (INNER[0] + INNER[1]) / 2,
            (a0 + a1) / 2,
          );
          const dimmed = openFamily !== null && openFamily !== index;
          return (
            <g key={family.name}>
              <motion.path
                d={wedge(INNER[0], INNER[1], a0, a1)}
                fill={family.color}
                className={styles.wedge}
                style={centered}
                initial={{ opacity: 1, scale: 1 }}
                animate={{
                  opacity: dimmed ? 0.35 : 1,
                  scale: openFamily === index ? 1.04 : 1,
                }}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setOpenFamily(index)}
                role="button"
                tabIndex={0}
                aria-label={`${family.name} notes`}
                aria-pressed={openFamily === index}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setOpenFamily(index);
                  }
                }}
              />
              <text
                {...label}
                className={styles.wheelLabel}
                fill={noteInk(family.color)}
                fontSize={11}
                fontWeight={700}
              >
                {family.name}
              </text>
              {openFamily === null ? (
                <path
                  d={wedge(OUTER[0], OUTER[0] + 7, a0, a1)}
                  fill={family.color}
                  opacity={0.35}
                  pointerEvents="none"
                />
              ) : null}
            </g>
          );
        })}
      </motion.g>

      <AnimatePresence mode="wait">
        {open ? (
          <motion.g
            key={open.name}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
          >
            {open.notes.map((note, index) => {
              const step = (2 * Math.PI) / open.notes.length;
              const a0 = index * step;
              const a1 = a0 + step;
              const isOn = selected.includes(note);
              const label = labelTransform(
                (OUTER[0] + OUTER[1]) / 2,
                (a0 + a1) / 2,
              );
              return (
                <motion.g
                  key={note}
                  style={centered}
                  initial={{ opacity: 0, scale: 0.7, rotate: -25 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 20,
                    delay: index * 0.04,
                  }}
                >
                  <motion.path
                    d={wedge(OUTER[0], OUTER[1], a0, a1)}
                    className={styles.wedge}
                    style={centered}
                    animate={{
                      fill: isOn ? open.color : "#f6efe4",
                      scale: isOn ? 1.03 : 1,
                    }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onToggle(note)}
                    role="button"
                    tabIndex={0}
                    aria-label={note}
                    aria-pressed={isOn}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onToggle(note);
                      }
                    }}
                  />
                  <text
                    {...label}
                    className={styles.wheelLabel}
                    fill={isOn ? noteInk(open.color) : "#1f1610"}
                    fontSize={note.length > 10 ? 9.5 : 11}
                    fontWeight={600}
                  >
                    {note}
                  </text>
                </motion.g>
              );
            })}
          </motion.g>
        ) : null}
      </AnimatePresence>

      <motion.g
        style={{
          ...centered,
          cursor: openFamily === null ? "default" : "pointer",
        }}
        whileTap={openFamily === null ? undefined : { scale: 0.9 }}
        onClick={() => setOpenFamily(null)}
        role={openFamily === null ? undefined : "button"}
        aria-label={openFamily === null ? undefined : "Back to flavor families"}
      >
        <circle r={34} fill="#fffdf7" stroke="#d3bea6" />
        <text
          className={styles.wheelLabel}
          fontSize={11}
          fontWeight={700}
          fill="#5a4638"
        >
          {openFamily === null ? "Pick a family" : "← Back"}
        </text>
      </motion.g>
    </svg>
  );
}
