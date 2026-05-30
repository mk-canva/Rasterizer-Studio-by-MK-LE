import * as Shaders from './shaders.js';
import { Mat4 } from './math3d.js';

export class GLRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
        if (!this.gl) throw new Error('WebGL2 not supported');
        this.programs = {};
        this.textures = {};
        this.framebuffers = {};
        this.quadVAO = null;
        this.modelVAO = null;
        this.modelData = null;
        this.sourceTexture = null;
        this.blueNoiseTexture = null;
        this.fontAtlasTexture = null;
        this.gradientMapTexture = null;
        this.init();
    }

    init() {
        const gl = this.gl;
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0, 0, 0, 1);

        this.programs.passthrough = this.createProgram(Shaders.VERTEX_QUAD, Shaders.FRAG_PASSTHROUGH);
        this.programs.lit3d = this.createProgram(Shaders.VERTEX_3D, Shaders.FRAG_3D_LIT);
        this.programs.ascii = this.createProgram(Shaders.VERTEX_QUAD, Shaders.FRAG_ASCII);
        this.programs.dither = this.createProgram(Shaders.VERTEX_QUAD, Shaders.FRAG_ORDERED_DITHER);
        this.programs.halftone = this.createProgram(Shaders.VERTEX_QUAD, Shaders.FRAG_HALFTONE);
        this.programs.cmyk = this.createProgram(Shaders.VERTEX_QUAD, Shaders.FRAG_CMYK_HALFTONE);
        this.programs.blueNoise = this.createProgram(Shaders.VERTEX_QUAD, Shaders.FRAG_BLUE_NOISE);

        this.createQuadVAO();
        this.createFBO('scene', this.canvas.width, this.canvas.height);
        this.generateBlueNoise();
        this.generateFontAtlas();
    }

    createProgram(vSrc, fSrc) {
        const gl = this.gl;
        const vs = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vs, vSrc);
        gl.compileShader(vs);
        if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
            console.error('VS:', gl.getShaderInfoLog(vs));
        }
        const fs = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fs, fSrc);
        gl.compileShader(fs);
        if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
            console.error('FS:', gl.getShaderInfoLog(fs));
        }
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            console.error('Link:', gl.getProgramInfoLog(prog));
        }
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        return prog;
    }

    createQuadVAO() {
        const gl = this.gl;
        const data = new Float32Array([
            -1, -1, 0, 0,  1, -1, 1, 0,  -1, 1, 0, 1,
            -1, 1, 0, 1,   1, -1, 1, 0,   1, 1, 1, 1
        ]);
        this.quadVAO = gl.createVertexArray();
        gl.bindVertexArray(this.quadVAO);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
        gl.bindVertexArray(null);
    }

    createModelVAO(meshData) {
        const gl = this.gl;
        if (this.modelVAO) gl.deleteVertexArray(this.modelVAO);

        this.modelVAO = gl.createVertexArray();
        gl.bindVertexArray(this.modelVAO);

        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, meshData.positions, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

        const normBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
        gl.bufferData(gl.ARRAY_BUFFER, meshData.normals, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

        const tcBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, tcBuf);
        gl.bufferData(gl.ARRAY_BUFFER, meshData.texcoords, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

        const idxBuf = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, meshData.indices, gl.STATIC_DRAW);

        gl.bindVertexArray(null);
        this.modelData = meshData;
    }

    createFBO(name, w, h) {
        const gl = this.gl;
        if (this.framebuffers[name]) {
            gl.deleteFramebuffer(this.framebuffers[name].fbo);
            gl.deleteTexture(this.framebuffers[name].texture);
            gl.deleteRenderbuffer(this.framebuffers[name].depthBuffer);
        }
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);

        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

        const depthBuffer = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuffer);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuffer);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        this.framebuffers[name] = { fbo, texture: tex, depthBuffer, width: w, height: h };
    }

    resize(w, h) {
        this.canvas.width = w;
        this.canvas.height = h;
        this.gl.viewport(0, 0, w, h);
        this.createFBO('scene', w, h);
    }

    uploadTexture(source) {
        const gl = this.gl;
        if (this.sourceTexture) gl.deleteTexture(this.sourceTexture);
        this.sourceTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.sourceTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }

    updateVideoTexture(videoEl) {
        const gl = this.gl;
        if (!this.sourceTexture) {
            this.sourceTexture = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, this.sourceTexture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        gl.bindTexture(gl.TEXTURE_2D, this.sourceTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoEl);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    }

    render3DToFBO(camera, light, objectColor, animation) {
        const gl = this.gl;
        const fbo = this.framebuffers.scene;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fbo);
        gl.viewport(0, 0, fbo.width, fbo.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);

        const prog = this.programs.lit3d;
        gl.useProgram(prog);

        let model = Mat4.create();
        if (animation) {
            model = Mat4.rotateY(model, animation.rotY || 0);
            model = Mat4.rotateX(model, animation.rotX || 0);
            model = Mat4.rotateZ(model, animation.rotZ || 0);
            model = Mat4.translate(model, [animation.tx || 0, animation.ty || 0, animation.tz || 0]);
        }
        model = Mat4.rotateY(model, camera.orbitY);
        model = Mat4.rotateX(model, camera.orbitX);

        const aspect = fbo.width / fbo.height;
        const proj = Mat4.perspective(camera.fov * Math.PI / 180, aspect, 0.1, 100);
        const view = Mat4.lookAt([0, 0, camera.distance], [0, 0, 0], [0, 1, 0]);
        const normMat = Mat4.normalMatrix(model);

        this.setUniform(prog, 'u_model', '4fv', model);
        this.setUniform(prog, 'u_view', '4fv', view);
        this.setUniform(prog, 'u_projection', '4fv', proj);
        this.setUniform(prog, 'u_normalMatrix', '3fv', normMat);
        this.setUniform(prog, 'u_lightDir', '3f', light.direction);
        this.setUniform(prog, 'u_lightColor', '3f', light.color);
        this.setUniform(prog, 'u_ambientStrength', '1f', light.ambient);
        this.setUniform(prog, 'u_objectColor', '3f', objectColor);
        this.setUniform(prog, 'u_cameraPos', '3f', [0, 0, camera.distance]);
        this.setUniform(prog, 'u_specularStrength', '1f', light.specular);
        this.setUniform(prog, 'u_shininess', '1f', light.shininess);

        gl.bindVertexArray(this.modelVAO);
        gl.drawElements(gl.TRIANGLES, this.modelData.vertexCount, gl.UNSIGNED_INT, 0);
        gl.bindVertexArray(null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    renderEffect(algorithm, params) {
        const gl = this.gl;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);

        const texSource = params._useFBO ? this.framebuffers.scene.texture : this.sourceTexture;
        if (!texSource) return;

        let prog;
        switch (algorithm) {
            case 'ascii': prog = this.programs.ascii; break;
            case 'dither': prog = this.programs.dither; break;
            case 'halftone': prog = this.programs.halftone; break;
            case 'cmyk': prog = this.programs.cmyk; break;
            case 'blueNoise': prog = this.programs.blueNoise; break;
            default: prog = this.programs.passthrough;
        }

        gl.useProgram(prog);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texSource);
        this.setUniform(prog, 'u_texture', '1i', 0);
        this.setUniform(prog, 'u_resolution', '2f', [this.canvas.width, this.canvas.height]);

        if (algorithm === 'ascii') {
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.fontAtlasTexture);
            this.setUniform(prog, 'u_fontAtlas', '1i', 1);
            this.setUniform(prog, 'u_cellSize', '1f', params.cellSize || 8);
            this.setUniform(prog, 'u_charSet', '1i', params.charSet || 0);
            this.setUniform(prog, 'u_numRows', '1i', this.charSets ? this.charSets.length : 10);
            this.setUniform(prog, 'u_maxChars', '1i', this.maxChars || 17);
            this.setUniform(prog, 'u_colorMode', '1i', params.colorMode || 0);
            this.setUniform(prog, 'u_fgColor', '3f', params.fgColor || [1, 1, 1]);
            this.setUniform(prog, 'u_bgColor', '3f', params.bgColor || [0, 0, 0]);
            this.setUniform(prog, 'u_invert', '1i', params.invert || 0);
            this.setUniform(prog, 'u_customChars', '1i', this.charSets ? this.charSets[9].length : 10);
            this.setUniform(prog, 'u_brightness', '1f', params.brightness ?? 1.0);
            this.setUniform(prog, 'u_contrast', '1f', params.contrast ?? 1.0);
            this.setUniform(prog, 'u_saturation', '1f', params.saturation ?? 1.0);
            this.setUniform(prog, 'u_colorLimiter', '1f', params.colorLimiter ?? 0.0);
        } else if (algorithm === 'dither') {
            this.setUniform(prog, 'u_matrixSize', '1i', params.matrixSize ?? 6);
            this.setUniform(prog, 'u_colorLevels', '1f', params.colorLevels || 1);
            this.setUniform(prog, 'u_colorMode', '1i', params.colorMode || 0);
            this.setUniform(prog, 'u_color1', '3f', params.color1 || [0, 0, 0]);
            this.setUniform(prog, 'u_color2', '3f', params.color2 || [1, 1, 1]);
            this.setUniform(prog, 'u_scale', '1f', params.scale || 1.0);
            this.setUniform(prog, 'u_contrast', '1f', params.contrast ?? 1.0);
            this.setUniform(prog, 'u_saturation', '1f', params.saturation ?? 1.0);
            this.setUniform(prog, 'u_brightness', '1f', params.brightness ?? 1.0);
            this.setUniform(prog, 'u_smoothing', '1f', params.smoothing ?? 0.0);
            this.setUniform(prog, 'u_noiseBlend', '1f', params.noiseBlend ?? 0.0);
        } else if (algorithm === 'halftone') {
            this.setUniform(prog, 'u_dotSize', '1f', params.dotSize || 8);
            this.setUniform(prog, 'u_angle', '1f', params.angle || 0.785);
            this.setUniform(prog, 'u_shape', '1i', params.shape || 0);
            this.setUniform(prog, 'u_colorMode', '1i', params.colorMode || 0);
            this.setUniform(prog, 'u_dotColor', '3f', params.dotColor || [0, 0, 0]);
            this.setUniform(prog, 'u_bgColor', '3f', params.bgColor || [1, 1, 1]);
            this.setUniform(prog, 'u_contrast', '1f', params.contrast ?? 1.0);
            this.setUniform(prog, 'u_saturation', '1f', params.saturation ?? 1.0);
            this.setUniform(prog, 'u_brightness', '1f', params.brightness ?? 1.0);
            this.setUniform(prog, 'u_grain', '1f', params.grain ?? 0.0);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.blueNoiseTexture);
            this.setUniform(prog, 'u_blueNoise', '1i', 1);
            this.setUniform(prog, 'u_noiseSize', '2f', [64, 64]);
        } else if (algorithm === 'cmyk') {
            this.setUniform(prog, 'u_dotSize', '1f', params.dotSize || 6);
            this.setUniform(prog, 'u_dotGrain', '1f', params.dotGrain ?? 0.0);
            this.setUniform(prog, 'u_cAngle', '1f', params.cAngle || 0.262);
            this.setUniform(prog, 'u_mAngle', '1f', params.mAngle || 1.309);
            this.setUniform(prog, 'u_yAngle', '1f', params.yAngle || 1.571);
            this.setUniform(prog, 'u_kAngle', '1f', params.kAngle || 0.785);
            this.setUniform(prog, 'u_contrast', '1f', params.contrast ?? 1.0);
            this.setUniform(prog, 'u_saturation', '1f', params.saturation ?? 1.0);
            this.setUniform(prog, 'u_brightness', '1f', params.brightness ?? 1.0);
            this.setUniform(prog, 'u_grain', '1f', params.grain ?? 0.0);
            this.setUniform(prog, 'u_dotGain', '1f', params.dotGain || 0.0);
            this.setUniform(prog, 'u_outputSaturation', '1f', params.outputSaturation ?? 1.0);
            this.setUniform(prog, 'u_outputBrightness', '1f', params.outputBrightness ?? 1.0);
            this.setUniform(prog, 'u_showChannels', '1i', params.showChannels || 0);
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.blueNoiseTexture);
            this.setUniform(prog, 'u_blueNoise', '1i', 1);
            this.setUniform(prog, 'u_noiseSize', '2f', [64, 64]);
        } else if (algorithm === 'blueNoise') {
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.blueNoiseTexture);
            this.setUniform(prog, 'u_blueNoise', '1i', 1);
            this.setUniform(prog, 'u_noiseSize', '2f', [64, 64]);
            this.setUniform(prog, 'u_threshold', '1f', params.threshold || 0.5);
            this.setUniform(prog, 'u_scale', '1f', params.scale || 1.0);
            this.setUniform(prog, 'u_colorMode', '1i', params.colorMode || 0);
            this.setUniform(prog, 'u_color1', '3f', params.color1 || [0, 0, 0]);
            this.setUniform(prog, 'u_color2', '3f', params.color2 || [1, 1, 1]);
            this.setUniform(prog, 'u_colorLevels', '1f', params.colorLevels || 2);
        }

        // Zoom and pan uniforms — apply to all algorithms
        this.setUniform(prog, 'u_zoom', '1f', params.zoom ?? 1.0);
        this.setUniform(prog, 'u_panOffset', '2f', params.panOffset ?? [0, 0]);

        if (this.gradientMapTexture && params.useGradientMap) {
            const texUnit = (algorithm === 'ascii' || algorithm === 'blueNoise' || algorithm === 'halftone' || algorithm === 'cmyk') ? 2 : 1;
            gl.activeTexture(gl.TEXTURE0 + texUnit);
            gl.bindTexture(gl.TEXTURE_2D, this.gradientMapTexture);
            this.setUniform(prog, 'u_gradientMap', '1i', texUnit);
            this.setUniform(prog, 'u_useGradientMap', '1i', 1);
        } else {
            this.setUniform(prog, 'u_useGradientMap', '1i', 0);
        }

        gl.bindVertexArray(this.quadVAO);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.bindVertexArray(null);
    }

    setUniform(prog, name, type, value) {
        const gl = this.gl;
        const loc = gl.getUniformLocation(prog, name);
        if (!loc) return;
        switch (type) {
            case '1i': gl.uniform1i(loc, value); break;
            case '1f': gl.uniform1f(loc, value); break;
            case '2f': gl.uniform2f(loc, value[0], value[1]); break;
            case '3f': gl.uniform3f(loc, value[0], value[1], value[2]); break;
            case '4fv': gl.uniformMatrix4fv(loc, false, value); break;
            case '3fv': gl.uniformMatrix3fv(loc, false, value); break;
        }
    }

    createGradientMapTexture(stops) {
        const gl = this.gl;
        const width = 256;
        const data = new Uint8Array(width * 4);
        for (let i = 0; i < width; i++) {
            const t = i / (width - 1);
            let lo = 0, hi = stops.length - 1;
            for (let j = 0; j < stops.length - 1; j++) {
                if (t >= stops[j][0] && t <= stops[j + 1][0]) { lo = j; hi = j + 1; break; }
            }
            const range = stops[hi][0] - stops[lo][0] || 1;
            const f = (t - stops[lo][0]) / range;
            data[i * 4] = Math.round(stops[lo][1][0] + (stops[hi][1][0] - stops[lo][1][0]) * f);
            data[i * 4 + 1] = Math.round(stops[lo][1][1] + (stops[hi][1][1] - stops[lo][1][1]) * f);
            data[i * 4 + 2] = Math.round(stops[lo][1][2] + (stops[hi][1][2] - stops[lo][1][2]) * f);
            data[i * 4 + 3] = 255;
        }
        if (this.gradientMapTexture) gl.deleteTexture(this.gradientMapTexture);
        this.gradientMapTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.gradientMapTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    generateBlueNoise() {
        const gl = this.gl;
        const size = 64;
        const data = new Uint8Array(size * size * 4);

        // Fast blue-noise approximation using layered hashing
        // Produces a well-distributed threshold texture without heavy computation
        const fract = v => v - Math.floor(v);
        const hash = (x, y) => fract(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453);

        // Multi-octave hash for blue-noise-like distribution
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                // Interleaved gradient noise (Jorge Jimenez, 2014)
                let v = fract(52.9829189 * fract(0.06711056 * x + 0.00583715 * y));
                // Layer with offset hash to break patterns
                const h = hash(x + 0.5, y + 0.5);
                v = fract(v + h * 0.5);
                const b = Math.floor(v * 255);
                const i = (y * size + x) * 4;
                data[i] = data[i + 1] = data[i + 2] = b;
                data[i + 3] = 255;
            }
        }

        this.blueNoiseTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.blueNoiseTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    }

    generateFontAtlas() {
        const gl = this.gl;
        this.charSets = [
            ' .:-=+*#%@',          // 0: Standard (10)
            ' .:;!|I1%@',          // 1: Minimal (10)
            ' .,:;+*?S#&@MWXB',   // 2: Extended (16)
            ' ░▒▓█',              // 3: Blocks (5)
            '0123456789',          // 4: Digits (10)
            ' .+*X#%&@W',         // 5: Dense (10)
            ' ·•●■▣◆♦',          // 6: Shading (8)
            ' ⠁⠃⠇⠏⠟⠿⣿',        // 7: Braille (8)
            ' ○◔◑◕●',            // 8: Geometric (6)
            this._customChars || ' .:-=+*#%@',  // 9: Custom (persists across rebuilds)
        ];

        // Font styles — each renders differently in the atlas
        if (!this.fontStyles) {
            this.fontStyles = [
                { name: 'System Mono',      css: '$$SIZEpx monospace' },
                { name: 'Courier',          css: '$$SIZEpx "Courier New", Courier, monospace' },
                { name: 'Press Start 2P',   css: '$$SIZEpx "Press Start 2P", monospace' },
                { name: 'VT323',            css: '$$SIZEpx "VT323", monospace' },
                { name: 'Silkscreen',       css: '$$SIZEpx "Silkscreen", monospace' },
                { name: 'Share Tech Mono',  css: '$$SIZEpx "Share Tech Mono", monospace' },
                { name: 'IBM Plex Mono',    css: '$$SIZEpx "IBM Plex Mono", monospace' },
                { name: 'Fira Mono',        css: '$$SIZEpx "Fira Mono", monospace' },
                { name: 'Source Code Pro',  css: '$$SIZEpx "Source Code Pro", monospace' },
                { name: 'JetBrains Mono',   css: '$$SIZEpx "JetBrains Mono", monospace' },
                { name: 'Space Mono',       css: '$$SIZEpx "Space Mono", monospace' },
                { name: 'Roboto Mono',      css: '$$SIZEpx "Roboto Mono", monospace' },
                { name: 'Ubuntu Mono',      css: '$$SIZEpx "Ubuntu Mono", monospace' },
                { name: 'IBM Plex Bold',    css: 'bold $$SIZEpx "IBM Plex Mono", monospace' },
                { name: 'Fira Mono Bold',   css: 'bold $$SIZEpx "Fira Mono", monospace' },
                { name: 'Courier Bold',     css: 'bold $$SIZEpx "Courier New", Courier, monospace' },
            ];
            this.currentFontStyle = 0;
        }

        // Atlas grid: fixed cell width so characters fill their cells properly.
        // maxChars = widest char set (16 for Extended). Shader uses u_maxChars.
        this.maxChars = 17;
        const cellW = 40, cellH = 56;
        const numRows = this.charSets.length;
        const atlasW = this.maxChars * cellW;
        const atlasH = cellH * numRows;

        const cv = document.createElement('canvas');
        cv.width = atlasW; cv.height = atlasH;
        const ctx = cv.getContext('2d', { willReadFrequently: true });
        ctx.imageSmoothingEnabled = false;

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, atlasW, atlasH);

        // Pick the font CSS based on current style
        const style = this.fontStyles[this.currentFontStyle];
        const fontSize = Math.round(cellH * 0.78);
        const fontCSS = style.css.replace(/\$\$SIZE/g, fontSize);

        // Render each row — characters placed in fixed-width cells
        this.charSets.forEach((set, row) => {
            ctx.font = fontCSS;
            ctx.fillStyle = '#fff';
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';
            for (let i = 0; i < set.length; i++) {
                ctx.fillText(set[i], i * cellW + cellW / 2, row * cellH + cellH / 2);
            }
        });

        // Threshold to binary — removes all anti-aliasing, crisp 1-bit chars
        const imgData = ctx.getImageData(0, 0, atlasW, atlasH);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
            const on = d[i] > 100 ? 255 : 0;
            d[i] = on; d[i + 1] = on; d[i + 2] = on; d[i + 3] = 255;
        }
        ctx.putImageData(imgData, 0, 0);

        // Upload — NO flip (shader handles Y orientation directly)
        if (!this.fontAtlasTexture) {
            this.fontAtlasTexture = gl.createTexture();
        }
        gl.bindTexture(gl.TEXTURE_2D, this.fontAtlasTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    setFontStyle(index) {
        this.currentFontStyle = index;
        this.generateFontAtlas();
    }

    updateCustomCharSet(chars) {
        if (!chars || chars.length < 2) return;
        this._customChars = chars;
        this.charSets[9] = chars;
        this.generateFontAtlas();
    }

    readPixels() {
        const gl = this.gl;
        const w = this.canvas.width, h = this.canvas.height;
        const pixels = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return { pixels, width: w, height: h };
    }
}
