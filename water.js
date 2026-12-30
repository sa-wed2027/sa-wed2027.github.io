// Render only the band containing water. The still painting remains underneath
// for reduced motion, unavailable WebGL, and the ?water=off comparison.
(() => {
  if (new URLSearchParams(location.search).get('water') === 'off') return;
  const sea = document.querySelector('.sea');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;left:0;top:54%;width:100%;height:36%;pointer-events:none';
  sea.parentElement.after(canvas);

  const vertex = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      gl_Position = vec4(position, 0., 1.);
      uv = vec2(.5 + .5 * position.x, .72 - .18 * position.y);
    }`;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D painting;
    uniform float time;
    uniform bool portrait;
    void main() {
      float x = uv.x, y = uv.y;
      // Feather around the headlands, sailboat, and rocks in each painting.
      float left = portrait
        ? .38 - .29*smoothstep(.54,.61,y) + .36*smoothstep(.65,.89,y)
        : .40 - .25*smoothstep(.54,.67,y) + .35*smoothstep(.67,.90,y);
      float right = portrait
        ? .715 + .25*smoothstep(.55,.61,y) - .16*smoothstep(.81,.90,y)
        : .69 + .23*smoothstep(.54,.68,y) - .28*smoothstep(.68,.90,y);
      float mask = smoothstep(0.,.04,min(x-left,right-x))
                 * smoothstep(.548,.563,y) * (1.-smoothstep(.76,.895,y));
      mask *= smoothstep(.026,.045,length((uv-vec2(.627,.555))*vec2(1.,1.15)));
      if (mask <= 0.) { gl_FragColor = vec4(0.); return; }

      // Shorter, finer wavelets in the distance. Two crossing swells keep
      // the highlights from sliding together as a single sheet.
      float depth = y-.54;
      float u = (x-.405)*(portrait ? .38 : 1.);
      float v = log(1.+depth*6.);
      float swell = sin(27.*u + 21.*v - time*1.04);
      float a = sin(61.*v + u*16. - time*1.8 + swell);
      float b = sin(133.*v - u*37. - time*2.35 + 1.4*sin(u*39.+time*.54));
      float ripple = sin(228.*v + 67.*u + 2.*a - time*3.1);
      vec2 offset = vec2((.55*swell+a+.5*b)*(portrait ? .0019 : .00085),
                         (.55*a+.65*b+.35*ripple)*(portrait ? .00064 : .00115));
      vec3 color = texture2D(painting, uv + offset*(.68+depth*3.6)).rgb;
      float path = 1.-smoothstep(.01,.055+depth*.31,abs(x-.405+.016*swell));
      float glint = smoothstep(.28,.92,.48*b+.32*ripple+.2*swell);
      color = mix(color, vec3(1.,.94,.76), path * glint * .55);
      color *= 1. + (.023+.068*path)*(b+.5*ripple);
      float alpha = mask * (.82 + .10*path);
      gl_FragColor = vec4(color * alpha, alpha);
    }`;

  let gl, program, clock, frame, lastTime = 0, visible = false;
  function init() {
    gl = canvas.getContext('webgl', { antialias:false, depth:false, premultipliedAlpha:true });
    if (!gl) return false;
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    clock = gl.getUniformLocation(program, 'time');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return true;
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - lastTime < 32) return;
    lastTime = now;
    gl.uniform1f(clock, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !motion.matches && program && !gl.isContextLost())
      frame = requestAnimationFrame(draw);
  }
  function load() {
    canvas.style.visibility = 'hidden';
    cancelAnimationFrame(frame);
    if (motion.matches || !sea.complete || !sea.naturalWidth) return;
    if (!program && !init()) { program = null; return; }
    canvas.width = sea.naturalWidth;
    canvas.height = Math.round(sea.naturalHeight * .36);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1i(gl.getUniformLocation(program, 'portrait'), sea.naturalHeight > sea.naturalWidth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sea);
    canvas.style.visibility = '';
    sync();
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); sync(); });
  canvas.addEventListener('webglcontextrestored', () => { program = null; load(); });
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', load);
  sea.addEventListener('load', load);
  if (sea.complete) load();
})();
