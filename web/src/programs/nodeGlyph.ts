import { NodeProgram } from "sigma/rendering";
import type { NodeDisplayData, RenderParams } from "sigma/types";
import { floatColor } from "sigma/utils";
import type { ProgramInfo } from "sigma/rendering";

// One node program for every glyph: a triangle big enough to hold the glow,
// and a fragment shader that draws a shape SDF plus a soft halo.
// Node attributes read here: `shape` (see style.ts) and `glow` (0..1).

const GLOW_SPAN = 3.2; // drawn area radius, in node radii

const VERTEX = /* glsl */ `
attribute vec4 a_id;
attribute vec4 a_color;
attribute vec2 a_position;
attribute float a_size;
attribute float a_shape;
attribute float a_glow;
attribute float a_angle;

uniform mat3 u_matrix;
uniform float u_sizeRatio;
uniform float u_correctionRatio;

varying vec4 v_color;
varying vec2 v_p;
varying float v_aa;
varying float v_shape;
varying float v_glow;

const float bias = 255.0 / 254.0;

void main() {
  float radius = a_size * u_correctionRatio / u_sizeRatio * 2.0;
  vec2 diff = radius * ${GLOW_SPAN.toFixed(1)} * 2.0 * vec2(cos(a_angle), sin(a_angle));
  gl_Position = vec4((u_matrix * vec3(a_position + diff, 1)).xy, 0, 1);

  v_p = diff / radius;           // position in node radii
  v_aa = u_correctionRatio * 2.0 / radius;
  v_shape = a_shape;
  v_glow = a_glow;

  #ifdef PICKING_MODE
  v_color = a_id;
  #else
  v_color = a_color;
  #endif
  v_color.a *= bias;
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;

varying vec4 v_color;
varying vec2 v_p;
varying float v_aa;
varying float v_shape;
varying float v_glow;

float sdHexagon(vec2 p, float r) {
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  p = abs(p);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}

float sdTriangle(vec2 p, float r) {
  const float k = 1.732050808;
  p.y += r * 0.25;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

float shapeDist(vec2 p) {
  if (v_shape < 0.5) return length(p) - 1.0;                         // circle
  if (v_shape < 1.5) {                                               // rounded square
    vec2 q = abs(p) - vec2(0.7);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.15;
  }
  if (v_shape < 2.5) return (abs(p.x) + abs(p.y) - 1.2) * 0.7071;   // diamond
  if (v_shape < 3.5) return sdHexagon(p, 0.9);                        // hexagon
  if (v_shape < 4.5) return sdTriangle(p, 1.05);                      // triangle
  return abs(length(p) - 0.85) - 0.17;                                // ring
}

void main(void) {
  float d = shapeDist(v_p);

  #ifdef PICKING_MODE
  // Pick on the glyph's disc, not the halo; rings pick on their full disc.
  if (length(v_p) > 1.1) discard;
  gl_FragColor = v_color;
  #else
  float fill = 1.0 - smoothstep(0.0, v_aa, d);
  float halo = v_glow * 0.8 * exp(-max(d, 0.0) * 1.5) * (1.0 - smoothstep(${(GLOW_SPAN - 0.6).toFixed(1)}, ${GLOW_SPAN.toFixed(1)}, length(v_p)));
  float a = max(fill, halo) * v_color.a;
  gl_FragColor = vec4(v_color.rgb * a, a);
  #endif
}
`;

const UNIFORMS = ["u_sizeRatio", "u_correctionRatio", "u_matrix"] as const;
type Uniform = (typeof UNIFORMS)[number];

export class NodeGlyphProgram extends NodeProgram<Uniform> {
  getDefinition() {
    const { FLOAT, UNSIGNED_BYTE, TRIANGLES } = WebGLRenderingContext;
    return {
      VERTICES: 3,
      VERTEX_SHADER_SOURCE: VERTEX,
      FRAGMENT_SHADER_SOURCE: FRAGMENT,
      METHOD: TRIANGLES,
      UNIFORMS: [...UNIFORMS],
      ATTRIBUTES: [
        { name: "a_position", size: 2, type: FLOAT },
        { name: "a_size", size: 1, type: FLOAT },
        { name: "a_color", size: 4, type: UNSIGNED_BYTE, normalized: true },
        { name: "a_id", size: 4, type: UNSIGNED_BYTE, normalized: true },
        { name: "a_shape", size: 1, type: FLOAT },
        { name: "a_glow", size: 1, type: FLOAT },
      ],
      CONSTANT_ATTRIBUTES: [{ name: "a_angle", size: 1, type: FLOAT }],
      CONSTANT_DATA: [[0], [(2 * Math.PI) / 3], [(4 * Math.PI) / 3]],
    };
  }

  processVisibleItem(nodeIndex: number, startIndex: number, data: NodeDisplayData) {
    const extra = data as NodeDisplayData & { shape?: number; glow?: number };
    const array = this.array;
    array[startIndex++] = data.x;
    array[startIndex++] = data.y;
    array[startIndex++] = data.size;
    array[startIndex++] = floatColor(data.color);
    array[startIndex++] = nodeIndex;
    array[startIndex++] = extra.shape ?? 0;
    array[startIndex++] = extra.glow ?? 0;
  }

  setUniforms(params: RenderParams, { gl, uniformLocations }: ProgramInfo<Uniform>) {
    gl.uniform1f(uniformLocations.u_correctionRatio, params.correctionRatio);
    gl.uniform1f(uniformLocations.u_sizeRatio, params.sizeRatio);
    gl.uniformMatrix3fv(uniformLocations.u_matrix, false, params.matrix);
  }
}
