"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useTheme } from "@/components/ui/ThemeProvider";
import type { MovementPattern } from "@/lib/data/form-guides";
import {
  buildBarbellGroup,
  buildBenchGroup,
  buildDumbbellGroup,
  buildStudioBackdrop,
  createStudioMaterials,
  makeMesh,
  placeBetween,
  resolveMuscleMaterials,
  type StudioMaterials,
} from "./three-anatomy";

type CameraPreset = "threeQuarter" | "side" | "front";

interface PoseVectors {
  head: THREE.Vector3;
  neck: THREE.Vector3;
  pelvis: THREE.Vector3;
  shoulderL: THREE.Vector3;
  shoulderR: THREE.Vector3;
  elbowL: THREE.Vector3;
  elbowR: THREE.Vector3;
  handL: THREE.Vector3;
  handR: THREE.Vector3;
  hipL: THREE.Vector3;
  hipR: THREE.Vector3;
  kneeL: THREE.Vector3;
  kneeR: THREE.Vector3;
  ankleL: THREE.Vector3;
  ankleR: THREE.Vector3;
  footL: THREE.Vector3;
  footR: THREE.Vector3;
  frontHint: THREE.Vector3;
  barCenter?: THREE.Vector3;
  wheelCenter?: THREE.Vector3;
}

function v(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function computePose(pattern: MovementPattern, t: number, phase: number): PoseVectors {
  const sw = 0.21;
  const hw = 0.115;

  switch (pattern) {
    case "ab_wheel": {
      const wheelZ = lerp(0.32, 1.04, t);
      const wheelY = 0.095;
      const hipY = lerp(0.62, 0.27, t);
      const hipZ = lerp(-0.38, 0.02, t);
      const shY = lerp(0.68, 0.25, t);
      const shZ = lerp(0.05, 0.56, t);
      const sL = v(-sw, shY, shZ);
      const sR = v(sw, shY, shZ);
      const hL = v(-0.14, wheelY, wheelZ);
      const hR = v(0.14, wheelY, wheelZ);
      return {
        head: v(0, shY + 0.17, shZ + 0.16),
        neck: v(0, shY + 0.05, shZ + 0.08),
        pelvis: v(0, hipY, hipZ),
        shoulderL: sL,
        shoulderR: sR,
        elbowL: sL.clone().lerp(hL, 0.48),
        elbowR: sR.clone().lerp(hR, 0.48),
        handL: hL,
        handR: hR,
        hipL: v(-hw, hipY, hipZ),
        hipR: v(hw, hipY, hipZ),
        kneeL: v(-hw, 0.06, -0.34),
        kneeR: v(hw, 0.06, -0.34),
        ankleL: v(-hw, 0.05, -0.72),
        ankleR: v(hw, 0.05, -0.72),
        footL: v(-hw, 0.03, -0.82),
        footR: v(hw, 0.03, -0.82),
        frontHint: v(0, -0.85, 0.52),
        wheelCenter: v(0, wheelY, wheelZ),
      };
    }

    case "plank": {
      const brace = Math.sin(phase) * 0.014;
      return {
        head: v(0, 0.46 + brace, 0.48),
        neck: v(0, 0.38 + brace, 0.34),
        pelvis: v(0, 0.34 + brace, -0.10),
        shoulderL: v(-sw, 0.36 + brace, 0.32),
        shoulderR: v(sw, 0.36 + brace, 0.32),
        elbowL: v(-0.16, 0.05, 0.34),
        elbowR: v(0.16, 0.05, 0.34),
        handL: v(-0.12, 0.05, 0.62),
        handR: v(0.12, 0.05, 0.62),
        hipL: v(-hw, 0.33 + brace, -0.10),
        hipR: v(hw, 0.33 + brace, -0.10),
        kneeL: v(-hw, 0.21, -0.44),
        kneeR: v(hw, 0.21, -0.44),
        ankleL: v(-hw, 0.07, -0.74),
        ankleR: v(hw, 0.07, -0.74),
        footL: v(-hw, 0.03, -0.78),
        footR: v(hw, 0.03, -0.78),
        frontHint: v(0, -1, 0),
      };
    }

    case "leg_raise": {
      const ang = lerp(0.15, 1.52, t);
      const kneeZ = Math.sin(ang) * 0.42;
      const kneeY = 1.15 - Math.cos(ang) * 0.42;
      const ankleZ = kneeZ + Math.sin(ang * 1.05) * 0.42;
      const ankleY = kneeY - Math.cos(ang * 1.05) * 0.42;
      return {
        head: v(0, 1.82, 0.06),
        neck: v(0, 1.66, 0.02),
        pelvis: v(0, 1.15, 0),
        shoulderL: v(-sw, 1.62, 0),
        shoulderR: v(sw, 1.62, 0),
        elbowL: v(-0.24, 1.86, 0),
        elbowR: v(0.24, 1.86, 0),
        handL: v(-0.26, 2.08, 0),
        handR: v(0.26, 2.08, 0),
        hipL: v(-hw, 1.15, 0),
        hipR: v(hw, 1.15, 0),
        kneeL: v(-hw, kneeY, kneeZ),
        kneeR: v(hw, kneeY, kneeZ),
        ankleL: v(-hw, ankleY, ankleZ),
        ankleR: v(hw, ankleY, ankleZ),
        footL: v(-hw, ankleY - 0.03, ankleZ + 0.12),
        footR: v(hw, ankleY - 0.03, ankleZ + 0.12),
        frontHint: v(0, 0, 1),
      };
    }

    case "bench": {
      const barY = lerp(1.06, 0.64, t);
      const handX = lerp(0.26, 0.37, t);
      const elbY = lerp(0.80, 0.46, t);
      return {
        head: v(0, 0.56, 0.46),
        neck: v(0, 0.52, 0.32),
        pelvis: v(0, 0.51, -0.18),
        shoulderL: v(-sw, 0.52, 0.24),
        shoulderR: v(sw, 0.52, 0.24),
        elbowL: v(-0.35, elbY, 0.11),
        elbowR: v(0.35, elbY, 0.11),
        handL: v(-handX, barY, 0.16),
        handR: v(handX, barY, 0.16),
        hipL: v(-hw, 0.50, -0.18),
        hipR: v(hw, 0.50, -0.18),
        kneeL: v(-0.17, 0.46, -0.56),
        kneeR: v(0.17, 0.46, -0.56),
        ankleL: v(-0.17, 0.05, -0.58),
        ankleR: v(0.17, 0.05, -0.58),
        footL: v(-0.17, 0.03, -0.71),
        footR: v(0.17, 0.03, -0.71),
        frontHint: v(0, 1, 0),
        barCenter: v(0, barY, 0.16),
      };
    }

    case "fly": {
      const ang = lerp(0.18, 1.38, t);
      const handX = Math.sin(ang) * 0.52 + 0.14;
      const handY = 0.52 + Math.cos(ang) * 0.52;
      return {
        head: v(0, 0.56, 0.46),
        neck: v(0, 0.52, 0.32),
        pelvis: v(0, 0.51, -0.18),
        shoulderL: v(-sw, 0.52, 0.24),
        shoulderR: v(sw, 0.52, 0.24),
        elbowL: v(-handX * 0.72, (0.52 + handY) * 0.5 - 0.04, 0.18),
        elbowR: v(handX * 0.72, (0.52 + handY) * 0.5 - 0.04, 0.18),
        handL: v(-handX, handY, 0.20),
        handR: v(handX, handY, 0.20),
        hipL: v(-hw, 0.50, -0.18),
        hipR: v(hw, 0.50, -0.18),
        kneeL: v(-0.17, 0.46, -0.56),
        kneeR: v(0.17, 0.46, -0.56),
        ankleL: v(-0.17, 0.05, -0.58),
        ankleR: v(0.17, 0.05, -0.58),
        footL: v(-0.17, 0.03, -0.71),
        footR: v(0.17, 0.03, -0.71),
        frontHint: v(0, 1, 0),
      };
    }

    case "pushup": {
      const drop = t * 0.29;
      const shY = 0.48 - drop;
      const pelY = 0.37 - drop * 0.72;
      return {
        head: v(0, shY + 0.08, 0.50),
        neck: v(0, shY + 0.03, 0.35),
        pelvis: v(0, pelY, -0.12),
        shoulderL: v(-sw, shY, 0.32),
        shoulderR: v(sw, shY, 0.32),
        elbowL: v(-lerp(0.24, 0.34, t), lerp(0.26, 0.24, t), 0.24),
        elbowR: v(lerp(0.24, 0.34, t), lerp(0.26, 0.24, t), 0.24),
        handL: v(-0.24, 0.03, 0.32),
        handR: v(0.24, 0.03, 0.32),
        hipL: v(-hw, pelY, -0.12),
        hipR: v(hw, pelY, -0.12),
        kneeL: v(-hw, 0.22 - drop * 0.35, -0.45),
        kneeR: v(hw, 0.22 - drop * 0.35, -0.45),
        ankleL: v(-hw, 0.05, -0.76),
        ankleR: v(hw, 0.05, -0.76),
        footL: v(-hw, 0.03, -0.80),
        footR: v(hw, 0.03, -0.80),
        frontHint: v(0, -1, 0),
      };
    }

    case "dip": {
      const drop = t * 0.28;
      const shY = 1.48 - drop;
      const lean = lerp(0.05, 0.16, t);
      return {
        head: v(0, shY + 0.19, lean + 0.03),
        neck: v(0, shY + 0.05, lean),
        pelvis: v(0, 0.96 - drop, -0.04),
        shoulderL: v(-sw, shY, lean),
        shoulderR: v(sw, shY, lean),
        elbowL: v(-0.29, lerp(1.30, 1.18, t), -0.06),
        elbowR: v(0.29, lerp(1.30, 1.18, t), -0.06),
        handL: v(-0.28, 1.15, 0.05),
        handR: v(0.28, 1.15, 0.05),
        hipL: v(-hw, 0.96 - drop, -0.04),
        hipR: v(hw, 0.96 - drop, -0.04),
        kneeL: v(-hw, 0.56 - drop * 0.85, -0.14),
        kneeR: v(hw, 0.56 - drop * 0.85, -0.14),
        ankleL: v(-hw, 0.28 - drop * 0.7, -0.28),
        ankleR: v(hw, 0.28 - drop * 0.7, -0.28),
        footL: v(-hw, 0.24 - drop * 0.7, -0.36),
        footR: v(hw, 0.24 - drop * 0.7, -0.36),
        frontHint: v(0, -0.2, 0.98),
      };
    }

    case "squat": {
      const hipY = lerp(0.92, 0.48, t);
      const hipZ = lerp(-0.02, -0.26, t);
      const shY = lerp(1.42, 0.94, t);
      const shZ = lerp(0.0, 0.05, t);
      const barY = shY + 0.03;
      return {
        head: v(0, shY + 0.20, shZ + 0.04),
        neck: v(0, shY + 0.06, shZ + 0.01),
        pelvis: v(0, hipY, hipZ),
        shoulderL: v(-sw, shY, shZ),
        shoulderR: v(sw, shY, shZ),
        elbowL: v(-0.34, shY - 0.20, shZ - 0.12),
        elbowR: v(0.34, shY - 0.20, shZ - 0.12),
        handL: v(-0.34, barY - 0.03, shZ - 0.08),
        handR: v(0.34, barY - 0.03, shZ - 0.08),
        hipL: v(-hw, hipY, hipZ),
        hipR: v(hw, hipY, hipZ),
        kneeL: v(-0.18, lerp(0.50, 0.46, t), lerp(0.02, 0.24, t)),
        kneeR: v(0.18, lerp(0.50, 0.46, t), lerp(0.02, 0.24, t)),
        ankleL: v(-0.16, 0.05, 0),
        ankleR: v(0.16, 0.05, 0),
        footL: v(-0.18, 0.03, 0.13),
        footR: v(0.18, 0.03, 0.13),
        frontHint: v(0, 0.2, 0.98),
        barCenter: v(0, barY, shZ - 0.08),
      };
    }

    case "leg_ext": {
      const ang = lerp(0.08, 1.48, t);
      const ankleZ = 0.24 + Math.sin(ang) * 0.44;
      const ankleY = 0.52 - Math.cos(ang) * 0.44;
      return {
        head: v(0, 1.18, -0.30),
        neck: v(0, 1.04, -0.27),
        pelvis: v(0, 0.56, -0.14),
        shoulderL: v(-sw, 0.98, -0.24),
        shoulderR: v(sw, 0.98, -0.24),
        elbowL: v(-0.26, 0.72, -0.14),
        elbowR: v(0.26, 0.72, -0.14),
        handL: v(-0.24, 0.54, 0.05),
        handR: v(0.24, 0.54, 0.05),
        hipL: v(-hw, 0.55, -0.12),
        hipR: v(hw, 0.55, -0.12),
        kneeL: v(-0.14, 0.52, 0.24),
        kneeR: v(0.14, 0.52, 0.24),
        ankleL: v(-0.14, ankleY, ankleZ),
        ankleR: v(0.14, ankleY, ankleZ),
        footL: v(-0.14, ankleY + 0.06, ankleZ + 0.09),
        footR: v(0.14, ankleY + 0.06, ankleZ + 0.09),
        frontHint: v(0, 0.2, 0.98),
      };
    }

    case "leg_curl": {
      const ang = lerp(0.1, 1.75, t);
      const ankleZ = -0.38 - Math.cos(ang) * 0.44;
      const ankleY = 0.51 + Math.sin(ang) * 0.44;
      return {
        head: v(0, 0.62, 0.54),
        neck: v(0, 0.55, 0.40),
        pelvis: v(0, 0.54, -0.02),
        shoulderL: v(-sw, 0.54, 0.34),
        shoulderR: v(sw, 0.54, 0.34),
        elbowL: v(-0.24, 0.40, 0.42),
        elbowR: v(0.24, 0.40, 0.42),
        handL: v(-0.18, 0.32, 0.55),
        handR: v(0.18, 0.32, 0.55),
        hipL: v(-hw, 0.54, -0.02),
        hipR: v(hw, 0.54, -0.02),
        kneeL: v(-0.13, 0.51, -0.38),
        kneeR: v(0.13, 0.51, -0.38),
        ankleL: v(-0.13, ankleY, ankleZ),
        ankleR: v(0.13, ankleY, ankleZ),
        footL: v(-0.13, ankleY + 0.05, ankleZ - 0.08),
        footR: v(0.13, ankleY + 0.05, ankleZ - 0.08),
        frontHint: v(0, -1, 0),
      };
    }

    case "deadlift": {
      const barY = lerp(0.21, 0.78, t);
      const barZ = 0.14;
      const hipY = lerp(0.68, 0.92, t);
      const hipZ = lerp(-0.34, -0.02, t);
      const shY = lerp(0.90, 1.42, t);
      const shZ = lerp(0.10, 0.0, t);
      const sL = v(-sw, shY, shZ);
      const sR = v(sw, shY, shZ);
      const hL = v(-0.26, barY, barZ);
      const hR = v(0.26, barY, barZ);
      return {
        head: v(0, shY + 0.16, shZ + 0.12),
        neck: v(0, shY + 0.04, shZ + 0.03),
        pelvis: v(0, hipY, hipZ),
        shoulderL: sL,
        shoulderR: sR,
        elbowL: sL.clone().lerp(hL, 0.5),
        elbowR: sR.clone().lerp(hR, 0.5),
        handL: hL,
        handR: hR,
        hipL: v(-hw, hipY, hipZ),
        hipR: v(hw, hipY, hipZ),
        kneeL: v(-0.14, 0.48, lerp(0.11, 0.02, t)),
        kneeR: v(0.14, 0.48, lerp(0.11, 0.02, t)),
        ankleL: v(-0.14, 0.05, 0),
        ankleR: v(0.14, 0.05, 0),
        footL: v(-0.14, 0.03, 0.13),
        footR: v(0.14, 0.03, 0.13),
        frontHint: v(0, -0.35, 0.94),
        barCenter: v(0, barY, barZ),
      };
    }

    case "hip_thrust": {
      const hipY = lerp(0.16, 0.50, t);
      const barY = hipY + 0.07;
      return {
        head: v(0, 0.64, -0.36),
        neck: v(0, 0.55, -0.24),
        pelvis: v(0, hipY, 0.08),
        shoulderL: v(-sw, 0.50, -0.18),
        shoulderR: v(sw, 0.50, -0.18),
        elbowL: v(-0.26, 0.40, -0.05),
        elbowR: v(0.26, 0.40, -0.05),
        handL: v(-0.26, barY + 0.02, 0.08),
        handR: v(0.26, barY + 0.02, 0.08),
        hipL: v(-hw, hipY, 0.08),
        hipR: v(hw, hipY, 0.08),
        kneeL: v(-0.15, 0.47, 0.46),
        kneeR: v(0.15, 0.47, 0.46),
        ankleL: v(-0.15, 0.04, 0.48),
        ankleR: v(0.15, 0.04, 0.48),
        footL: v(-0.15, 0.03, 0.60),
        footR: v(0.15, 0.03, 0.60),
        frontHint: v(0, 1, 0),
        barCenter: v(0, barY, 0.08),
      };
    }

    case "ohp": {
      const barY = lerp(1.30, 1.88, t);
      const barZ = lerp(0.14, 0.02, t);
      return {
        head: v(0, 1.63, lerp(-0.04, 0.02, t)),
        neck: v(0, 1.48, 0),
        pelvis: v(0, 0.92, 0),
        shoulderL: v(-sw, 1.42, 0),
        shoulderR: v(sw, 1.42, 0),
        elbowL: v(-0.26, lerp(1.16, 1.62, t), lerp(0.16, 0.03, t)),
        elbowR: v(0.26, lerp(1.16, 1.62, t), lerp(0.16, 0.03, t)),
        handL: v(-0.27, barY, barZ),
        handR: v(0.27, barY, barZ),
        hipL: v(-hw, 0.92, 0),
        hipR: v(hw, 0.92, 0),
        kneeL: v(-0.13, 0.48, 0),
        kneeR: v(0.13, 0.48, 0),
        ankleL: v(-0.13, 0.05, 0),
        ankleR: v(0.13, 0.05, 0),
        footL: v(-0.13, 0.03, 0.13),
        footR: v(0.13, 0.03, 0.13),
        frontHint: v(0, 0, 1),
        barCenter: v(0, barY, barZ),
      };
    }

    case "row": {
      const barY = lerp(0.54, 0.85, t);
      const barZ = lerp(0.24, 0.14, t);
      return {
        head: v(0, 1.18, 0.38),
        neck: v(0, 1.09, 0.25),
        pelvis: v(0, 0.86, -0.20),
        shoulderL: v(-sw, 1.06, 0.20),
        shoulderR: v(sw, 1.06, 0.20),
        elbowL: v(-0.28, lerp(0.80, 1.14, t), lerp(0.22, 0.04, t)),
        elbowR: v(0.28, lerp(0.80, 1.14, t), lerp(0.22, 0.04, t)),
        handL: v(-0.26, barY, barZ),
        handR: v(0.26, barY, barZ),
        hipL: v(-hw, 0.86, -0.20),
        hipR: v(hw, 0.86, -0.20),
        kneeL: v(-0.14, 0.48, 0.06),
        kneeR: v(0.14, 0.48, 0.06),
        ankleL: v(-0.14, 0.05, 0),
        ankleR: v(0.14, 0.05, 0),
        footL: v(-0.14, 0.03, 0.13),
        footR: v(0.14, 0.03, 0.13),
        frontHint: v(0, -0.65, 0.76),
        barCenter: v(0, barY, barZ),
      };
    }

    case "pulldown": {
      const barY = lerp(1.88, 1.32, t);
      const barZ = lerp(0.06, 0.12, t);
      return {
        head: v(0, 1.24, -0.02),
        neck: v(0, 1.09, 0),
        pelvis: v(0, 0.54, 0),
        shoulderL: v(-sw, 1.04, 0),
        shoulderR: v(sw, 1.04, 0),
        elbowL: v(-0.34, lerp(1.44, 0.96, t), 0.04),
        elbowR: v(0.34, lerp(1.44, 0.96, t), 0.04),
        handL: v(-0.36, barY, barZ),
        handR: v(0.36, barY, barZ),
        hipL: v(-hw, 0.54, 0),
        hipR: v(hw, 0.54, 0),
        kneeL: v(-0.14, 0.50, 0.36),
        kneeR: v(0.14, 0.50, 0.36),
        ankleL: v(-0.14, 0.04, 0.38),
        ankleR: v(0.14, 0.04, 0.38),
        footL: v(-0.14, 0.03, 0.50),
        footR: v(0.14, 0.03, 0.50),
        frontHint: v(0, 0, 1),
        barCenter: v(0, barY, barZ),
      };
    }

    case "curl": {
      const ang = lerp(0.12, 2.25, t);
      const handY = 1.08 - Math.cos(ang) * 0.32;
      const handZ = 0.04 + Math.sin(ang) * 0.32;
      return {
        head: v(0, 1.63, 0.02),
        neck: v(0, 1.48, 0),
        pelvis: v(0, 0.92, 0),
        shoulderL: v(-sw, 1.42, 0),
        shoulderR: v(sw, 1.42, 0),
        elbowL: v(-0.22, 1.08, 0.03),
        elbowR: v(0.22, 1.08, 0.03),
        handL: v(-0.22, handY, handZ),
        handR: v(0.22, handY, handZ),
        hipL: v(-hw, 0.92, 0),
        hipR: v(hw, 0.92, 0),
        kneeL: v(-0.13, 0.48, 0),
        kneeR: v(0.13, 0.48, 0),
        ankleL: v(-0.13, 0.05, 0),
        ankleR: v(0.13, 0.05, 0),
        footL: v(-0.13, 0.03, 0.13),
        footR: v(0.13, 0.03, 0.13),
        frontHint: v(0, 0, 1),
        barCenter: v(0, handY, handZ),
      };
    }

    case "triceps": {
      const ang = lerp(1.55, 0.12, t);
      const handY = 1.08 - Math.cos(ang) * 0.32;
      const handZ = 0.06 + Math.sin(ang) * 0.32;
      return {
        head: v(0, 1.62, 0.04),
        neck: v(0, 1.48, 0.02),
        pelvis: v(0, 0.92, -0.02),
        shoulderL: v(-sw, 1.42, 0.02),
        shoulderR: v(sw, 1.42, 0.02),
        elbowL: v(-0.20, 1.08, 0.06),
        elbowR: v(0.20, 1.08, 0.06),
        handL: v(-0.14, handY, handZ),
        handR: v(0.14, handY, handZ),
        hipL: v(-hw, 0.92, -0.02),
        hipR: v(hw, 0.92, -0.02),
        kneeL: v(-0.13, 0.48, 0),
        kneeR: v(0.13, 0.48, 0),
        ankleL: v(-0.13, 0.05, 0),
        ankleR: v(0.13, 0.05, 0),
        footL: v(-0.13, 0.03, 0.13),
        footR: v(0.13, 0.03, 0.13),
        frontHint: v(0, 0, 1),
        barCenter: v(0, handY, handZ),
      };
    }

    case "raise": {
      const ang = lerp(0.18, 1.52, t);
      const handX = sw + Math.sin(ang) * 0.56;
      const handY = 1.42 - Math.cos(ang) * 0.56;
      return {
        head: v(0, 1.63, 0.02),
        neck: v(0, 1.48, 0),
        pelvis: v(0, 0.92, 0),
        shoulderL: v(-sw, 1.42, 0),
        shoulderR: v(sw, 1.42, 0),
        elbowL: v(-(sw + Math.sin(ang) * 0.28), 1.42 - Math.cos(ang) * 0.28, 0.03),
        elbowR: v(sw + Math.sin(ang) * 0.28, 1.42 - Math.cos(ang) * 0.28, 0.03),
        handL: v(-handX, handY, 0.06),
        handR: v(handX, handY, 0.06),
        hipL: v(-hw, 0.92, 0),
        hipR: v(hw, 0.92, 0),
        kneeL: v(-0.13, 0.48, 0),
        kneeR: v(0.13, 0.48, 0),
        ankleL: v(-0.13, 0.05, 0),
        ankleR: v(0.13, 0.05, 0),
        footL: v(-0.13, 0.03, 0.13),
        footR: v(0.13, 0.03, 0.13),
        frontHint: v(0, 0, 1),
      };
    }

    case "lunge": {
      const drop = t * 0.34;
      const hipY = 0.90 - drop;
      const shY = hipY + 0.50;
      return {
        head: v(0, shY + 0.20, 0.02),
        neck: v(0, shY + 0.05, 0),
        pelvis: v(0, hipY, 0),
        shoulderL: v(-sw, shY, 0),
        shoulderR: v(sw, shY, 0),
        elbowL: v(-0.24, shY - 0.28, 0),
        elbowR: v(0.24, shY - 0.28, 0),
        handL: v(-0.26, hipY - 0.14, 0.02),
        handR: v(0.26, hipY - 0.14, 0.02),
        hipL: v(-hw, hipY, 0),
        hipR: v(hw, hipY, 0),
        kneeL: v(-0.13, lerp(0.50, 0.45, t), 0.36),
        kneeR: v(0.13, lerp(0.46, 0.12, t), -0.18),
        ankleL: v(-0.13, 0.05, 0.38),
        ankleR: v(0.13, 0.05, -0.46),
        footL: v(-0.13, 0.03, 0.50),
        footR: v(0.13, 0.03, -0.34),
        frontHint: v(0, 0, 1),
      };
    }

    case "calf": {
      const lift = lerp(-0.04, 0.11, t);
      return {
        head: v(0, 1.65 + lift, 0.02),
        neck: v(0, 1.50 + lift, 0),
        pelvis: v(0, 0.94 + lift, 0),
        shoulderL: v(-sw, 1.44 + lift, 0),
        shoulderR: v(sw, 1.44 + lift, 0),
        elbowL: v(-0.24, 1.12 + lift, 0),
        elbowR: v(0.24, 1.12 + lift, 0),
        handL: v(-0.25, 0.78 + lift, 0.02),
        handR: v(0.25, 0.78 + lift, 0.02),
        hipL: v(-hw, 0.94 + lift, 0),
        hipR: v(hw, 0.94 + lift, 0),
        kneeL: v(-0.13, 0.50 + lift, 0),
        kneeR: v(0.13, 0.50 + lift, 0),
        ankleL: v(-0.13, 0.08 + lift, -0.02),
        ankleR: v(0.13, 0.08 + lift, -0.02),
        footL: v(-0.13, 0.04, 0.10),
        footR: v(0.13, 0.04, 0.10),
        frontHint: v(0, 0, 1),
      };
    }

    case "cardio":
    default: {
      const s = Math.sin(phase);
      const bounce = Math.abs(s) * 0.04;
      return {
        head: v(0, 1.63 + bounce, 0.04),
        neck: v(0, 1.48 + bounce, 0.02),
        pelvis: v(0, 0.92 + bounce, 0),
        shoulderL: v(-sw, 1.42 + bounce, 0),
        shoulderR: v(sw, 1.42 + bounce, 0),
        elbowL: v(-0.24, 1.14 + bounce, -s * 0.14),
        elbowR: v(0.24, 1.14 + bounce, s * 0.14),
        handL: v(-0.22, 1.24 + bounce, 0.18 - s * 0.16),
        handR: v(0.22, 1.24 + bounce, 0.18 + s * 0.16),
        hipL: v(-hw, 0.92 + bounce, 0),
        hipR: v(hw, 0.92 + bounce, 0),
        kneeL: v(-0.13, 0.48 + Math.max(0, s) * 0.22, s * 0.20),
        kneeR: v(0.13, 0.48 + Math.max(0, -s) * 0.22, -s * 0.20),
        ankleL: v(-0.13, 0.06 + Math.max(0, s) * 0.22, s * 0.14),
        ankleR: v(0.13, 0.06 + Math.max(0, -s) * 0.22, -s * 0.14),
        footL: v(-0.13, 0.04 + Math.max(0, s) * 0.22, 0.12 + s * 0.14),
        footR: v(0.13, 0.04 + Math.max(0, -s) * 0.22, 0.12 - s * 0.14),
        frontHint: v(0, 0, 1),
      };
    }
  }
}

const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _curDir = new THREE.Vector3();
const _wantDir = new THREE.Vector3();
const _deltaQ = new THREE.Quaternion();
const _parentWQ = new THREE.Quaternion();
const _boneWQ = new THREE.Quaternion();

function aimBone(
  bone: THREE.Bone | undefined,
  child: THREE.Bone | undefined,
  targetWorldPos: THREE.Vector3
) {
  if (!bone || !child || !bone.parent) return;
  bone.updateWorldMatrix(true, true);
  _posA.setFromMatrixPosition(bone.matrixWorld);
  _posB.setFromMatrixPosition(child.matrixWorld);
  _curDir.subVectors(_posB, _posA);
  _wantDir.subVectors(targetWorldPos, _posA);
  if (_curDir.lengthSq() < 1e-6 || _wantDir.lengthSq() < 1e-6) return;
  _curDir.normalize();
  _wantDir.normalize();

  _deltaQ.setFromUnitVectors(_curDir, _wantDir);
  bone.parent.getWorldQuaternion(_parentWQ);
  bone.getWorldQuaternion(_boneWQ);
  _boneWQ.premultiply(_deltaQ);
  bone.quaternion.copy(_parentWQ.invert().multiply(_boneWQ));
  bone.updateMatrixWorld(true);
}

export function Form3DCanvas({
  pattern,
  exerciseName,
  primaryMuscle = "Chest",
  secondaryMuscles = [],
  equipment = "Barbell",
}: {
  pattern: MovementPattern;
  exerciseName: string;
  primaryMuscle?: string;
  secondaryMuscles?: string[];
  equipment?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [preset, setPreset] = useState<CameraPreset>("threeQuarter");
  const [repPhaseLabel, setRepPhaseLabel] = useState("Eccentric");
  const [modelLoaded, setModelLoaded] = useState(false);

  const playingRef = useRef(playing);
  const slowMoRef = useRef(slowMo);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  playingRef.current = playing;
  slowMoRef.current = slowMo;

  const applyPreset = (next: CameraPreset) => {
    setPreset(next);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (next === "threeQuarter") {
      cam.position.set(1.95, 1.55, 2.35);
    } else if (next === "side") {
      cam.position.set(2.85, 1.15, 0.15);
    } else {
      cam.position.set(0.12, 1.35, 2.95);
    }
    ctrl.target.set(0, 0.78, 0);
    ctrl.update();
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setModelLoaded(false);

    const w = Math.max(320, host.clientWidth);
    const h = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme === "light" ? 0xe7dfd2 : 0x16181e);
    scene.fog = new THREE.Fog(theme === "light" ? 0xe7dfd2 : 0x16181e, 5.5, 11.5);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 30);
    camera.position.set(1.95, 1.55, 2.35);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.78, 0);
    controls.minDistance = 1.4;
    controls.maxDistance = 5.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();
    controlsRef.current = controls;

    // 3-Point Studio Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0x1f2430, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(2.8, 4.5, 3.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.25);
    rimLight.position.set(-2.6, 2.4, -2.8);
    scene.add(rimLight);

    const mats: StudioMaterials = createStudioMaterials(theme);
    const mFor = resolveMuscleMaterials(primaryMuscle, secondaryMuscles, mats);

    // Glossy Studio Floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: theme === "light" ? 0xd2c7b8 : 0x111318,
      roughness: 0.28,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6.5, 48), floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    scene.add(floor);

    const studioRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.18, 48),
      mats.accentMetal
    );
    studioRing.rotation.x = -Math.PI * 0.5;
    studioRing.position.y = 0.002;
    scene.add(studioRing);

    scene.add(buildStudioBackdrop(mats));

    // Glowing Form-Check Guide Lines (wrist-to-elbow & spinal alignment)
    const unitSeg = new THREE.CylinderGeometry(1, 1, 1, 16);
    const guideForearmL = makeMesh(unitSeg, mats.guideLine, false, false);
    const guideForearmR = makeMesh(unitSeg, mats.guideLine, false, false);
    const guideSpine = makeMesh(unitSeg, mats.guideLine, false, false);
    scene.add(guideForearmL, guideForearmR, guideSpine);

    // Load Rigged GLB Humanoid Mannequin
    let disposed = false;
    let athleteRoot: THREE.Group | null = null;
    const bones: Record<string, THREE.Bone> = {};
    const restPose: Record<string, { pos: THREE.Vector3; quat: THREE.Quaternion }> = {};
    const getBone = (shortName: string): THREE.Bone | undefined =>
      bones[shortName] ??
      bones[`mixamorig${shortName}`] ??
      bones[`mixamorig:${shortName}`];
    let modelScale = 1;

    const loader = new GLTFLoader();
    loader.load(
      "/models/athlete.glb",
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
            if (mesh.name === "Beta_Joints") {
              mesh.material = mats.primary;
            } else {
              mesh.material = mats.marble;
            }
          }
          if ((obj as THREE.Bone).isBone) {
            const b = obj as THREE.Bone;
            bones[b.name] = b;
            restPose[b.name] = {
              pos: b.position.clone(),
              quat: b.quaternion.clone(),
            };
          }
        });

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        modelScale = size.y > 0.1 ? 1.72 / size.y : 1;

        const wrapper = new THREE.Group();
        wrapper.scale.setScalar(modelScale);
        wrapper.add(root);
        scene.add(wrapper);
        athleteRoot = wrapper;
        setModelLoaded(true);
      },
      undefined,
      () => {
        // Silently keep apparatus & guide lines if GLB fails to load
      }
    );

    // Pattern-specific Apparatus
    const useDumbbells = equipment.toLowerCase().includes("dumbbell");
    let barbellGroup: THREE.Group | null = null;
    let dbL: THREE.Group | null = null;
    let dbR: THREE.Group | null = null;
    let wheelGroup: THREE.Group | null = null;

    if (pattern === "bench" || pattern === "fly") {
      scene.add(buildBenchGroup(mats, -0.58, 0.58, 0.44));
    } else if (pattern === "hip_thrust") {
      scene.add(buildBenchGroup(mats, -0.68, -0.18, 0.45));
    } else if (pattern === "leg_curl") {
      scene.add(buildBenchGroup(mats, -0.45, 0.55, 0.48));
    } else if (pattern === "leg_ext") {
      scene.add(buildBenchGroup(mats, -0.26, 0.24, 0.50));
    } else if (pattern === "pulldown") {
      scene.add(buildBenchGroup(mats, -0.22, 0.22, 0.46));
    } else if (pattern === "leg_raise") {
      const rig = new THREE.Group();
      for (const x of [-0.65, 0.65]) {
        const post = makeMesh(new THREE.CylinderGeometry(0.032, 0.032, 2.1, 14), mats.steel);
        post.position.set(x, 1.05, 0);
        rig.add(post);
      }
      const bar = makeMesh(new THREE.CylinderGeometry(0.022, 0.022, 1.38, 14), mats.steel);
      bar.rotation.z = Math.PI * 0.5;
      bar.position.set(0, 2.08, 0);
      rig.add(bar);
      scene.add(rig);
    } else if (pattern === "dip") {
      const rig = new THREE.Group();
      for (const x of [-0.28, 0.28]) {
        const post = makeMesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 14), mats.steel);
        post.position.set(x, 0.575, -0.32);
        rig.add(post);
        const rail = makeMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.65, 14), mats.steel);
        rail.rotation.x = Math.PI * 0.5;
        rail.position.set(x, 1.15, 0);
        rig.add(rail);
      }
      scene.add(rig);
    } else if (pattern === "ab_wheel") {
      wheelGroup = new THREE.Group();
      const tire = makeMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 24), mats.rubber);
      tire.rotation.z = Math.PI * 0.5;
      const rim = makeMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.054, 18), mats.accentMetal);
      rim.rotation.z = Math.PI * 0.5;
      const axle = makeMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 14), mats.steel);
      axle.rotation.z = Math.PI * 0.5;
      wheelGroup.add(tire, rim, axle);
      scene.add(wheelGroup);
    }

    if (
      pattern === "fly" ||
      pattern === "raise" ||
      pattern === "lunge" ||
      pattern === "calf" ||
      (useDumbbells && (pattern === "bench" || pattern === "ohp" || pattern === "row" || pattern === "curl"))
    ) {
      dbL = buildDumbbellGroup(mats);
      dbR = buildDumbbellGroup(mats);
      scene.add(dbL, dbR);
    } else if (
      pattern === "bench" ||
      pattern === "squat" ||
      pattern === "deadlift" ||
      pattern === "hip_thrust" ||
      pattern === "ohp" ||
      pattern === "row" ||
      pattern === "curl"
    ) {
      barbellGroup = buildBarbellGroup(
        mats,
        pattern === "deadlift" ? 0.21 : pattern === "curl" ? 0.12 : 0.175,
        pattern === "curl" ? 0.85 : 1.24
      );
      scene.add(barbellGroup);
    }

    let phase = 0;
    let rafId = 0;
    let lastTime = performance.now();
    let lastUi = 0;

    const rightDir = new THREE.Vector3();
    const spineDir = new THREE.Vector3();
    const fwdDir = new THREE.Vector3();
    const midSpine = new THREE.Vector3();
    const upperChest = new THREE.Vector3();
    const basisMat = new THREE.Matrix4();
    const torsoQuat = new THREE.Quaternion();
    const hipsPosWorld = new THREE.Vector3();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (playingRef.current) {
        const speed = slowMoRef.current ? 1.05 : 2.15;
        phase = (phase + dt * speed) % (Math.PI * 2);
      }

      const t = (1 - Math.cos(phase)) * 0.5;
      const p = computePose(pattern, t, phase);

      if (now - lastUi > 100) {
        lastUi = now;
        const slope = Math.sin(phase);
        if (slope > 0.22) setRepPhaseLabel("Lowering / Extending");
        else if (slope < -0.22) setRepPhaseLabel("Driving Up");
        else setRepPhaseLabel(t > 0.5 ? "Peak Contraction" : "Start / Reset");
      }

      // Compute anatomical basis vectors
      spineDir.subVectors(p.neck, p.pelvis).normalize();
      rightDir.subVectors(p.shoulderR, p.shoulderL).normalize();
      fwdDir.crossVectors(rightDir, spineDir).normalize();
      if (fwdDir.dot(p.frontHint) < 0) fwdDir.negate();
      rightDir.crossVectors(spineDir, fwdDir).normalize();
      basisMat.makeBasis(rightDir, spineDir, fwdDir);
      torsoQuat.setFromRotationMatrix(basisMat);

      midSpine.lerpVectors(p.pelvis, p.neck, 0.54);
      upperChest.lerpVectors(p.pelvis, p.neck, 0.78);

      // Pose the rigged GLB skeleton
      const hipsBone = getBone("Hips");
      if (athleteRoot && hipsBone) {
        for (const name of Object.keys(bones)) {
          const r = restPose[name];
          if (r) {
            bones[name].position.copy(r.pos);
            bones[name].quaternion.copy(r.quat);
          }
        }
        athleteRoot.position.set(0, 0, 0);
        athleteRoot.quaternion.copy(torsoQuat);
        athleteRoot.updateMatrixWorld(true);

        hipsPosWorld.setFromMatrixPosition(hipsBone.matrixWorld);
        athleteRoot.position.add(p.pelvis.clone().sub(hipsPosWorld));
        athleteRoot.updateMatrixWorld(true);

        // Spine & Head
        aimBone(getBone("Spine"), getBone("Neck"), p.neck);
        aimBone(getBone("Neck"), getBone("Head"), p.head);

        // Arms (model faces +Z: x < 0 is Right, x > 0 is Left)
        aimBone(getBone("RightArm"), getBone("RightForeArm"), p.elbowL);
        aimBone(getBone("RightForeArm"), getBone("RightHand"), p.handL);
        aimBone(getBone("LeftArm"), getBone("LeftForeArm"), p.elbowR);
        aimBone(getBone("LeftForeArm"), getBone("LeftHand"), p.handR);

        // Legs
        aimBone(getBone("RightUpLeg"), getBone("RightLeg"), p.kneeL);
        aimBone(getBone("RightLeg"), getBone("RightFoot"), p.ankleL);
        aimBone(getBone("RightFoot"), getBone("RightToeBase"), p.footL);
        aimBone(getBone("LeftUpLeg"), getBone("LeftLeg"), p.kneeR);
        aimBone(getBone("LeftLeg"), getBone("LeftFoot"), p.ankleR);
        aimBone(getBone("LeftFoot"), getBone("LeftToeBase"), p.footR);

        // Subtle finger grip curl when holding weights
        const grip = barbellGroup || dbL || wheelGroup ? 0.55 : 0.15;
        for (const side of ["Left", "Right"]) {
          for (const f of ["Index", "Middle", "Ring", "Pinky"]) {
            const b1 = getBone(`${side}Hand${f}1`);
            const b2 = getBone(`${side}Hand${f}2`);
            if (b1) b1.rotation.z = side === "Left" ? -grip : grip;
            if (b2) b2.rotation.z = side === "Left" ? -grip * 0.8 : grip * 0.8;
          }
        }
      }

      // Glowing Form-Check Alignment Guides
      placeBetween(guideForearmL, p.elbowL, p.handL, 0.006, 0.006, 1.0);
      placeBetween(guideForearmR, p.elbowR, p.handR, 0.006, 0.006, 1.0);
      const spA = p.pelvis.clone().addScaledVector(fwdDir, 0.105);
      const spB = p.neck.clone().addScaledVector(fwdDir, 0.105);
      placeBetween(guideSpine, spA, spB, 0.006, 0.006, 1.0);

      // Update Apparatus
      if (barbellGroup && p.barCenter) {
        barbellGroup.position.copy(p.barCenter);
      }
      if (dbL && dbR) {
        dbL.position.copy(p.handL);
        dbR.position.copy(p.handR);
        if (pattern === "fly" || pattern === "raise" || pattern === "lunge" || pattern === "calf") {
          dbL.rotation.y = Math.PI * 0.5;
          dbR.rotation.y = Math.PI * 0.5;
        } else {
          dbL.rotation.y = 0;
          dbR.rotation.y = 0;
        }
      }
      if (wheelGroup && p.wheelCenter) {
        wheelGroup.position.copy(p.wheelCenter);
        wheelGroup.rotation.x = p.wheelCenter.z * 6;
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nw = Math.max(300, Math.round(entry.contentRect.width));
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
    });
    ro.observe(host);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      unitSeg.dispose();
      floorMat.dispose();
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [pattern, primaryMuscle, secondaryMuscles, equipment, theme]);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
        <div
          ref={hostRef}
          aria-label={`3D posture visualization for ${exerciseName}`}
          className="h-[400px] w-full cursor-grab touch-none active:cursor-grabbing"
        />
        {!modelLoaded && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950/60 text-xs font-medium text-zinc-300">
            Loading 3D mannequin…
          </div>
        )}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg border border-red-500/40 bg-zinc-900/85 px-2.5 py-1 text-[11px] font-semibold text-red-300 backdrop-blur-sm">
            Primary: {primaryMuscle}
          </span>
          {secondaryMuscles.length > 0 && (
            <span className="rounded-lg border border-amber-500/35 bg-zinc-900/80 px-2.5 py-1 text-[11px] font-medium text-amber-300 backdrop-blur-sm">
              Secondary: {secondaryMuscles.join(", ")}
            </span>
          )}
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-zinc-700/70 bg-zinc-900/80 px-2.5 py-1 text-[11px] font-medium text-zinc-200 backdrop-blur-sm">
          Drag to orbit 360° · Scroll to zoom
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-zinc-700/70 bg-zinc-900/85 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 backdrop-blur-sm">
          {repPhaseLabel}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" /> Play
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSlowMo((s) => !s)}
            className={`px-3 py-1.5 text-xs ${
              slowMo ? "btn-primary" : "btn-secondary"
            }`}
          >
            0.5× Slow-mo
          </button>
          <button
            type="button"
            onClick={() => applyPreset("threeQuarter")}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/60 p-1">
          {(
            [
              ["threeQuarter", "3/4 View"],
              ["side", "Side"],
              ["front", "Front"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                preset === key
                  ? "bg-amber-400 text-zinc-950"
                  : "text-zinc-300 hover:text-zinc-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
