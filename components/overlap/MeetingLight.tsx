"use client";

import { useEffect, useRef, useState } from "react";

interface MeetingLightProps {
  // How far the two discs have moved together, 0 (apart) to 1 (fully merged).
  meet: number;
  // Selector for the element the discs are centred on.
  anchor: string;
  // Selector for the heading above it; the bright crossing always clears it.
  heading: string;
  // True when the page starts at the form, with no opening screen above it.
  startFramed?: boolean;
}

const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

// Two dark discs, each lit along its edge: cobalt on the left, plum on the
// right. Where the edges cross, the light turns warm, and the area inside both
// discs - the overlap itself - carries a faint glow. Distances are measured in
// screen heights. A little noise hides banding in the dark blues.
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float unit;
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
  vec2 q = vec2(gl_FragCoord.x - 0.5 * size.x, size.y - gl_FragCoord.y) / unit;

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

// Phones: the light is soft, so it can be drawn small and stretched, and its
// slow drift does not need every frame.
const PHONE_DENSITY = 0.5;
const PHONE_FRAME_MS = 30;
// Nothing is drawn while a phone is scrolling; motion resumes this long after.
const PHONE_REST_MS = 140;
const MIN_DENSITY = 0.35;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

// How long the drawn light takes to fade in over the static one.
const FADE_MS = 600;

// Hands the drawing program to the graphics card. Asking whether it worked
// would freeze the page until it is done, so that waits until it is.
function build(gl: WebGLRenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!program || !shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  if (program) gl.linkProgram(program);
  return program;
}

function whenIdle(callback: () => void): () => void {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(callback, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  // Safari.
  const id = globalThis.setTimeout(callback, 200);
  return () => globalThis.clearTimeout(id);
}

export default function MeetingLight({ meet, anchor, heading, startFramed = false }: MeetingLightProps) {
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
    if (!canvas || !target || !title) return;

    // The page becomes usable first; the static light stands in until then.
    let stop = () => {};
    let timer = 0;
    const cancelIdle = whenIdle(() => {
      const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
      const program = gl && build(gl);
      if (!gl || !program) return;
      const progress = gl.getExtension("KHR_parallel_shader_compile");
      const startWhenReady = () => {
        if (progress && !gl.getProgramParameter(program, progress.COMPLETION_STATUS_KHR)) {
          timer = window.setTimeout(startWhenReady, 30);
        } else if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          stop = run(gl, program, canvas, target, title);
        }
      };
      startWhenReady();
    });
    return () => {
      cancelIdle();
      window.clearTimeout(timer);
      stop();
    };

    function run(
      gl: WebGLRenderingContext,
      program: WebGLProgram,
      canvas: HTMLCanvasElement,
      target: Element,
      title: Element
    ) {
      gl.useProgram(program);

      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, "p");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      const uniform = (name: string) => gl.getUniformLocation(program, name);
      const uSize = uniform("size");
      const uUnit = uniform("unit");
      const uTime = uniform("time");
      const uCenterY = uniform("centerY");
      const uRadius = uniform("radius");
      const uGap = uniform("gap");
      const uArrive = uniform("arrive");

      const stillMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      const stage = canvas.parentElement as HTMLElement;
      const wrapper = stage.parentElement as HTMLElement;
      const section = target.closest("section") as HTMLElement;

      let current = targetRef.current;
      let time = 0;
      let last = 0;
      let visible = true;
      let frame = 0;
      let scrolling = false;
      let restTimer = 0;
      let framed = -1;

      // Page measurements are cached so that scrolling never forces a layout.
      let pinned = true;
      let density = 1;
      let limit = Infinity;
      let wrapperTop = 0;
      let travel = 0;
      let width = 1;
      let height = 1;
      let unit = 1;
      let formY = 0;
      let titleY = 0;

      const measure = () => {
        const scroll = window.scrollY;
        const outer = wrapper.getBoundingClientRect();
        const form = target.getBoundingClientRect();
        // On desktop the canvas is pinned to the screen. On phones it covers
        // both screens and scrolls with the page, so it can never trail behind.
        pinned = getComputedStyle(stage).position === "sticky";
        width = Math.max(1, stage.clientWidth);
        height = Math.max(1, stage.clientHeight);
        unit = pinned ? height : startFramed ? window.innerHeight : Math.max(1, section.offsetTop);
        wrapperTop = outer.top + scroll;
        travel = pinned ? Math.max(0, outer.height - height) : 0;
        formY = form.top + form.height / 2 - outer.top;
        titleY = title.getBoundingClientRect().top - outer.top;

        density = Math.min(
          limit,
          pinned ? Math.min(window.devicePixelRatio || 1, 1.5) : PHONE_DENSITY
        );
        const w = Math.max(1, Math.round(width * density));
        const h = Math.max(1, Math.round(height * density));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
      };

      const render = () => {
        const still = stillMotion.matches;
        const scroll = Math.max(0, window.scrollY - wrapperTop);

        // The discs stay centred on the form, so they travel with the page. On
        // the opening screen only their upper edges show, like two horizons;
        // scrolling pulls back until both whole discs frame the form.
        const aspect = width / unit;
        const startY = formY / unit;
        const centerY = startY - Math.min(scroll, travel) / unit;
        const pulled = startFramed
          ? 1
          : still
          ? 0
          : pinned
            ? smooth(clamp01(scroll / unit / Math.max(0.1, startY - 0.5)))
            : framed;
        const arrive = still || pausedRef.current
          ? 1
          : 1 - Math.pow(1 - clamp01(time / ARRIVE_SECONDS), 4);

        const horizon = mix(0.77, 0.64, smooth(clamp01((aspect - 0.6) / 0.8)));
        const nearRadius = startY - horizon;
        const nearGap = Math.min(0.3 * aspect, nearRadius * 0.62) * mix(1.5, 1, arrive);
        const farRise = (formY - titleY) / unit + 0.085;
        const spread = mix(0.72, 0.1, current);
        const farRadius = farRise / Math.sqrt(1 - spread * spread);
        const farGap = farRadius * spread;

        gl.uniform2f(uSize, canvas.width, canvas.height);
        gl.uniform1f(uUnit, unit * density);
        gl.uniform1f(uTime, time);
        gl.uniform1f(uCenterY, centerY + (1 - arrive) * 0.1);
        gl.uniform1f(uRadius, mix(nearRadius, farRadius, pulled));
        gl.uniform1f(uGap, mix(nearGap, farGap, pulled));
        gl.uniform1f(uArrive, arrive);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      // If a device misses frames, draw fewer pixels. Some screens simply run at
      // a low rate, so if that does not help, go back to full quality and stop.
      const SAMPLE = 40;
      let previous = 0;
      let frames = 0;
      let elapsed = 0;
      let slowBefore = 0;
      let limitBefore = Infinity;
      let watching = true;
      const watchSpeed = (now: number) => {
        const interval = previous ? now - previous : 0;
        previous = now;
        if (!watching || interval <= 0 || interval > 250) return;
        frames += 1;
        elapsed += interval;
        if (frames < SAMPLE) return;
        const average = elapsed / frames;
        frames = 0;
        elapsed = 0;
        if (slowBefore && average > slowBefore * 0.85) {
          limit = limitBefore;
          watching = false;
          measure();
        } else if (average > 24 && density > MIN_DENSITY) {
          slowBefore = average;
          limitBefore = limit;
          limit = Math.max(MIN_DENSITY, density * 0.6);
          measure();
        } else {
          slowBefore = 0;
        }
      };

      // On phones the view pulls back after the page comes to rest: 0 on the
      // opening screen, 1 on the form.
      const followScreen = (step: number) => {
        const goal = window.scrollY - wrapperTop > unit * 0.4 ? 1 : 0;
        framed = framed < 0 ? goal : framed + (goal - framed) * (1 - Math.exp(-step * 5));
      };

      const tick = (now: number) => {
        frame = 0;
        if (scrolling) return;
        const running = !stillMotion.matches && !pausedRef.current;
        if (running) watchSpeed(now);
        else previous = 0;

        const due = pinned || now - last >= PHONE_FRAME_MS;
        if (!running || due) {
          // Long gaps (a hidden tab) must not make the light jump.
          const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
          last = running ? now : 0;
          if (running) time += step;
          const goal = targetRef.current;
          current = running ? current + (goal - current) * (1 - Math.exp(-step * 2.2)) : goal;
          followScreen(running ? step : Infinity);
          render();
        }
        if (running) schedule();
      };
      const schedule = () => {
        if (!frame && visible && !scrolling) frame = requestAnimationFrame(tick);
      };
      redrawRef.current = schedule;
      const onScroll = () => {
        if (pinned) return schedule();
        scrolling = true;
        window.clearTimeout(restTimer);
        restTimer = window.setTimeout(() => {
          scrolling = false;
          last = 0;
          previous = 0;
          schedule();
        }, PHONE_REST_MS);
      };

      // Resizing clears the canvas, so redraw before the browser paints.
      const resize = new ResizeObserver(() => {
        measure();
        if (framed < 0) followScreen(0);
        render();
        schedule();
      });
      canvas.style.opacity = "1";
      // Once covered, the static light need not be painted too.
      const covered = window.setTimeout(() => {
        stage.style.background = "none";
      }, FADE_MS);
      resize.observe(wrapper);
      resize.observe(stage);
      // Error messages change this box and move the form.
      if (section.lastElementChild) resize.observe(section.lastElementChild);
      const inView = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        last = 0;
        previous = 0;
        schedule();
      });
      inView.observe(canvas);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("touchmove", onScroll, { passive: true });
      stillMotion.addEventListener("change", schedule);

      return () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        inView.disconnect();
        window.clearTimeout(restTimer);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("touchmove", onScroll);
        stillMotion.removeEventListener("change", schedule);
        window.clearTimeout(covered);
        stage.style.background = "";
        canvas.style.opacity = "";
        redrawRef.current = () => {};
      };
    }
  }, [anchor, heading, startFramed]);

  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-night">
        <div className="light-field h-full md:pointer-fine:sticky md:pointer-fine:top-0 md:pointer-fine:h-svh">
          <canvas
            ref={canvasRef}
            className="block h-full w-full opacity-0 transition-opacity ease-out motion-reduce:transition-none"
            style={{ transitionDuration: `${FADE_MS}ms` }}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play background motion" : "Pause background motion"}
        className={`absolute right-4 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-night/60 text-white transition-colors duration-200 hover:bg-night motion-reduce:hidden sm:right-9 ${
          startFramed ? "bottom-32" : "top-[calc(100svh-4rem)] sm:top-[calc(100svh-5rem)]"
        }`}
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
