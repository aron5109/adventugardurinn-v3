// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

const mapRotationDegrees = 170;
const rotationRadians = mapRotationDegrees * Math.PI / 180;
const rotationCos = Math.cos(rotationRadians), rotationSin = Math.sin(rotationRadians);
const cameraTiltDegrees = 40;
const groundPitch = Math.sin(cameraTiltDegrees * Math.PI / 180);
// Preserve the sprite proportions chosen during the camera trials.
const spriteElevation = 1 - (cameraTiltDegrees - 38) * .01;
