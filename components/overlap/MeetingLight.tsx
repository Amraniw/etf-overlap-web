"use client";

import { useEffect, useRef, useState } from "react";

interface MeetingLightProps {
  // How far the two discs have moved together, 0 (apart) to 1 (fully merged).
  meet: number;
  // Selector for the element the discs are centred on.
  anchor: string;
  // Selector for the heading above it; the bright crossing always clears it.
  heading: string;
}

const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

// Two dark discs, each lit along its edge: cobalt on the left, plum on the
// right. Where the edges cross, the light turns warm, and the area inside both
// discs - the overlap itself - carries a faint glow. Distances are measured in
// canvas heights. A little noise hides banding in the dark blues.
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float centerY;
uniform float radius;
uniform float gap;
uniform float arrive;

float hash(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }

float wave(float x) {
  float i = floor(x);
  float f = x - i;
  return mix(hash1(i), hash1(i + 1.0), f * f * (3.0 - 2.0 * f));
}

// Light on one disc: a fine bright edge, a haze outside it, and a short
// falloff inside. x = edge, y = haze, z = inner.
vec3 disc(float d) {
  float outside = max(d, 0.0);
  float inside = max(-d, 0.0);
  return vec3(
    exp(-abs(d) * 260.0) + 0.45 * exp(-abs(d) * 60.0),
    step(0.0, d) * (0.55 * exp(-outside * 7.0) + 0.45 * exp(-outside * 20.0)),
    step(0.0, -d) * (0.35 * exp(-inside * 9.0) + 0.5 * exp(-inside * 34.0))
  );
}

void main() {
  vec2 q = vec2(gl_FragCoord.x - 0.5 * size.x, size.y - gl_FragCoord.y) / size.y;

  vec2 cA = vec2(-gap, centerY);
  vec2 cB = vec2(gap, centerY);
  float dA = length(q - cA) - radius;
  float dB = length(q - cB) - radius;
  float rise = sqrt(max(radius * radius - gap * gap, 0.0001));
  vec2 top = vec2(0.0, centerY - rise);
  vec2 low = vec2(0.0, centerY + rise);
  float nearTop = length(q - top);
  float nearLow = length(q - low);

  // Light travels slowly along each edge and gathers where they cross.
  float angleA = atan(q.y - cA.y, q.x - cA.x);
  float angleB = atan(q.y - cB.y, q.x - cB.x);
  float flowA = 0.92 + 0.26 * sin(angleA * 2.0 - time * 0.34) + 0.16 * sin(angleA * 5.0 + time * 0.21);
  float flowB = 0.92 + 0.26 * sin(angleB * 2.0 + time * 0.3 + 2.0) + 0.16 * sin(angleB * 5.0 - time * 0.24);
  float gather = 0.3 + 1.1 * exp(-nearTop * 2.2) + 0.5 * exp(-nearLow * 3.0);

  vec3 a = disc(dA) * flowA * gather;
  vec3 b = disc(dB) * flowB * gather;
  // An edge dims where it passes behind the other disc's body.
  float hideA = mix(1.0, 0.5, smoothstep(0.0, -0.05, dB));
  float hideB = mix(1.0, 0.5, smoothstep(0.0, -0.05, dA));

  vec3 cobalt = vec3(0.045, 0.24, 0.9);
  vec3 plum = vec3(0.4, 0.21, 0.46);
  vec3 warm = vec3(1.0, 0.66, 0.5);

  vec3 light = mix(vec3(0.006, 0.014, 0.05), vec3(0.01, 0.026, 0.085), smoothstep(0.0, 1.0, q.y));
  light += cobalt * (a.x * 0.95 * hideA + a.y * 0.5 + a.z * 0.5);
  light += plum * (b.x * 0.95 * hideB + b.y * 0.42 + b.z * 0.5);

  // The overlap.
  float both = smoothstep(0.004, -0.03, dA) * smoothstep(0.004, -0.03, dB);
  light += both * (vec3(0.018, 0.026, 0.075) + warm * (0.24 * exp(-nearTop * 9.0) + 0.08 * exp(-nearLow * 9.0)));

  // The crossing, with a soft drifting haze above it.
  float flicker = 0.92 + 0.08 * sin(time * 0.6);
  float spark = exp(-nearTop * 34.0) * 1.5 + exp(-nearTop * 11.0) * 0.28;
  float sparkLow = exp(-nearLow * 40.0) * 0.7;
  light += warm * (spark * flicker + sparkLow);
  float turn = atan(q.x, max(top.y - q.y, 0.0001));
  float veil = 0.25 + 0.75 * wave(turn * 1.7 + time * 0.13 + 3.0);
  light += mix(warm, vec3(0.45, 0.5, 1.0), 0.75) * veil * 0.17
    * smoothstep(0.0, 0.12, top.y - q.y) * exp(-nearTop * 3.2);

  light *= mix(0.45, 1.12, arrive);

  vec3 color = pow(1.0 - exp(-1.15 * light), vec3(1.0 / 1.45));
  color += (hash(gl_FragCoord.xy) - 0.5) / 130.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

const ARRIVE_SECONDS = 2.4;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

export default function MeetingLight({ meet, anchor, heading }: MeetingLightProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef(meet);
  const pausedRef = useRef(false);
  const redrawRef = useRef<() => void>(() => {});
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    targetRef.current = meet;
    pausedRef.current = paused;
    redrawRef.current();
  }, [meet, paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const target = document.querySelector(anchor);
    const title = document.querySelector(heading);
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false });
    if (!canvas || !target || !title || !gl) return;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uSize = uniform("size");
    const uTime = uniform("time");
    const uCenterY = uniform("centerY");
    const uRadius = uniform("radius");
    const uGap = uniform("gap");
    const uArrive = uniform("arrive");

    const stillMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = targetRef.current;
    let time = 0;
    let last = 0;
    let visible = true;
    let frame = 0;

    const draw = (now: number) => {
      frame = 0;
      const still = stillMotion.matches;
      const running = !still && !pausedRef.current;
      // Long gaps (a hidden tab) must not make the light jump.
      const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = running ? now : 0;
      if (running) time += step;

      const goal = targetRef.current;
      current = running ? current + (goal - current) * (1 - Math.exp(-step * 2.2)) : goal;

      // The discs stay centred on the form, so they travel with the page. On
      // the opening screen only their upper edges show, like two horizons;
      // scrolling pulls back until both whole discs frame the form.
      const box = canvas.getBoundingClientRect();
      const form = target.getBoundingClientRect();
      const height = Math.max(1, box.height);
      const aspect = box.width / height;
      const centerY = (form.top + form.height / 2 - box.top) / height;
      const startY = centerY + window.scrollY / height + Math.min(0, box.top) / height;
      const pulled = still ? 0 : smooth(clamp01((startY - centerY) / Math.max(0.1, startY - 0.5)));
      const arrive = still || pausedRef.current
        ? 1
        : 1 - Math.pow(1 - clamp01(time / ARRIVE_SECONDS), 4);

      const horizon = mix(0.77, 0.64, smooth(clamp01((aspect - 0.6) / 0.8)));
      const nearRadius = startY - horizon;
      const nearGap = Math.min(0.3 * aspect, nearRadius * 0.62) * mix(1.5, 1, arrive);
      const farRise = (form.top + form.height / 2 - title.getBoundingClientRect().top) / height + 0.085;
      const spread = mix(0.72, 0.1, current);
      const farRadius = farRise / Math.sqrt(1 - spread * spread);
      const farGap = farRadius * spread;

      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform1f(uCenterY, centerY + (1 - arrive) * 0.1);
      gl.uniform1f(uRadius, mix(nearRadius, farRadius, pulled));
      gl.uniform1f(uGap, mix(nearGap, farGap, pulled));
      gl.uniform1f(uArrive, arrive);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (running) schedule();
    };
    const schedule = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    };
    redrawRef.current = schedule;

    const resize = new ResizeObserver(() => {
      const box = canvas.getBoundingClientRect();
      const density = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(box.width * density));
      canvas.height = Math.max(1, Math.round(box.height * density));
      gl.viewport(0, 0, canvas.width, canvas.height);
      schedule();
    });
    resize.observe(canvas);
    const inView = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      schedule();
    });
    inView.observe(canvas);
    window.addEventListener("scroll", schedule, { passive: true });
    stillMotion.addEventListener("change", schedule);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      inView.disconnect();
      window.removeEventListener("scroll", schedule);
      stillMotion.removeEventListener("change", schedule);
      redrawRef.current = () => {};
    };
  }, [anchor, heading]);

  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-night">
        <div className="light-field sticky top-0 h-svh">
          <canvas ref={canvasRef} className="h-full w-full" />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play background motion" : "Pause background motion"}
        className="absolute right-4 top-[calc(100svh-4rem)] z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-night/60 text-white transition-colors duration-200 hover:bg-night motion-reduce:hidden sm:right-9 sm:top-[calc(100svh-5rem)]"
      >
        <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">
          {paused ? (
            <path d="M5 3.2v9.6c0 .5.5.8.9.5l7.2-4.8a.6.6 0 0 0 0-1L5.9 2.7c-.4-.3-.9 0-.9.5Z" />
          ) : (
            <path d="M4.5 3h2v10h-2zM9.5 3h2v10h-2z" />
          )}
        </svg>
      </button>
    </>
  );
}
