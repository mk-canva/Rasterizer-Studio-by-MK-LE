import { GLRenderer } from './gl-renderer.js';
import { OBJLoader } from './obj-loader.js';
import { OrbitControls } from './controls.js';
import { PRESETS, GRADIENT_MAPS } from './presets.js';

class RasterizerApp {
    constructor() {
        this.canvas = document.getElementById('mainCanvas');
        this.renderer = new GLRenderer(this.canvas);
        this.controls = null;

        this.sourceType = null; // 'image' | 'video' | 'model'
        this.videoElement = null;
        this.sourceWidth = 0;
        this.sourceHeight = 0;
        this.algorithm = 'cmyk';
        this.params = {};
        this.paramHistory = [];
        this.paramHistoryIndex = -1;
        this.maxHistory = 50;
        this.animating = false;
        this.animationId = null;
        this.recording = false;
        this.mediaRecorder = null;
        this.recordedChunks = [];

        this.camera = { orbitX: 0, orbitY: 0, distance: 3, fov: 45 };
        this.light = {
            direction: [0.5, 0.8, 1.0],
            color: [1, 1, 1],
            ambient: 0.2,
            specular: 0.5,
            shininess: 32
        };
        this.objectColor = [0.7, 0.7, 0.8];
        this.animation = { rotX: 0, rotY: 0, rotZ: 0, tx: 0, ty: 0, tz: 0, autoRotate: false, speed: 1.0 };
        this.gradientMap = 'None';
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;

        this.initUI();
        this.loadDefaultPreset();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // Undo/Redo keyboard shortcut
        window.addEventListener('keydown', (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                this.undo();
            } else if ((e.metaKey || e.ctrlKey) && e.key === 'z' && e.shiftKey) {
                e.preventDefault();
                this.redo();
            } else if ((e.metaKey || e.ctrlKey) && e.key === 'y') {
                e.preventDefault();
                this.redo();
            }
        });

        // Load default test image
        this.loadDefaultImage();

        // Regenerate font atlas once web fonts finish loading
        document.fonts.ready.then(() => {
            this.renderer.generateFontAtlas();
            this.render();
        });
    }

    loadDefaultImage() {
        const img = new Image();
        img.onload = () => {
            this.sourceType = 'image';
            this.sourceWidth = img.naturalWidth;
            this.sourceHeight = img.naturalHeight;
            this.resizeCanvas();
            this.renderer.uploadTexture(img);
            document.getElementById('sourceInfo').textContent = `Image: PXLFX Test Image.jpg`;
            this.render();
        };
        img.src = 'PXLFX Test Image.jpg';
    }

    clampPan() {
        if (this.zoom <= 1) {
            // When zoomed out, no panning needed
            this.panX = 0;
            this.panY = 0;
        } else {
            // Limit panning so the image edge can't go past the center of the viewport
            const maxPan = (1 - 1 / this.zoom) * 0.5;
            this.panX = Math.max(-maxPan, Math.min(maxPan, this.panX));
            this.panY = Math.max(-maxPan, Math.min(maxPan, this.panY));
        }
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        const containerW = container.clientWidth;
        const containerH = container.clientHeight;

        let w, h;
        if (this.sourceWidth > 0 && this.sourceHeight > 0 && this.sourceType !== 'model') {
            // Lock to source aspect ratio, fit within container
            const srcAspect = this.sourceWidth / this.sourceHeight;
            const containerAspect = containerW / containerH;
            if (srcAspect > containerAspect) {
                w = containerW;
                h = Math.round(containerW / srcAspect);
            } else {
                h = containerH;
                w = Math.round(containerH * srcAspect);
            }
            // Center the canvas
            this.canvas.style.position = 'absolute';
            this.canvas.style.left = Math.round((containerW - w) / 2) + 'px';
            this.canvas.style.top = Math.round((containerH - h) / 2) + 'px';
            this.canvas.style.width = w + 'px';
            this.canvas.style.height = h + 'px';
        } else {
            w = containerW;
            h = containerH;
            this.canvas.style.position = '';
            this.canvas.style.left = '';
            this.canvas.style.top = '';
            this.canvas.style.width = '100%';
            this.canvas.style.height = '100%';
        }

        this.renderer.resize(w, h);
        this.render();
    }

    initUI() {
        const fileInput = document.getElementById('fileInput');
        fileInput.addEventListener('change', e => this.handleFile(e));

        const dropZone = document.getElementById('dropZone');
        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
        dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
        dropZone.addEventListener('drop', e => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            if (e.dataTransfer.files.length) this.loadFile(e.dataTransfer.files[0]);
        });

        // Allow drag & drop on the canvas area too
        const canvasArea = this.canvas.parentElement;
        canvasArea.addEventListener('dragover', e => {
            e.preventDefault();
            canvasArea.classList.add('dragover');
        });
        canvasArea.addEventListener('dragleave', () => {
            canvasArea.classList.remove('dragover');
        });
        canvasArea.addEventListener('drop', e => {
            e.preventDefault();
            canvasArea.classList.remove('dragover');
            if (e.dataTransfer.files.length) this.loadFile(e.dataTransfer.files[0]);
        });

        document.querySelectorAll('[data-algo]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-algo]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.algorithm = btn.dataset.algo;
                this.showAlgorithmPanel(this.algorithm);
                this.loadDefaultPreset();
                this.render();
            });
        });

        document.getElementById('exportPng').addEventListener('click', () => this.exportPNG());
        document.getElementById('exportRes').addEventListener('change', () => {});

        document.getElementById('startRecord').addEventListener('click', () => this.startRecording());
        document.getElementById('stopRecord').addEventListener('click', () => this.stopRecording());

        document.getElementById('presetSelect').addEventListener('change', e => this.applyPreset(e.target.value));
        document.getElementById('savePreset').addEventListener('click', () => this.savePresetJSON());
        document.getElementById('loadPresetFile').addEventListener('change', e => this.loadPresetJSON(e));

        document.getElementById('gradientMap').addEventListener('change', e => {
            this.gradientMap = e.target.value;
            const stops = GRADIENT_MAPS[this.gradientMap];
            if (stops) {
                this.renderer.createGradientMapTexture(stops);
                this.params.useGradientMap = true;
            } else {
                this.params.useGradientMap = false;
            }
            this.render();
        });

        this.initZoomControls();
        this.initAccordions();
        this.initDitherColorToggle();
        this.initCustomChars();
        this.initFontStyleSelect();
        this.populateGradientMaps();
        this.showAlgorithmPanel('cmyk');
        this.initLightControls();
        this.initAnimationControls();

        this.controls = new OrbitControls(this.canvas, this.camera);
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.sourceType === 'model' && this.controls.dragging) {
                this.render();
            } else if (this._viewDragging) {
                // Click-drag: move image with cursor, high sensitivity
                const sensitivity = 3.0;
                const dx = (e.clientX - this._dragStart.x) / this.canvas.clientWidth * sensitivity;
                const dy = (e.clientY - this._dragStart.y) / this.canvas.clientHeight * sensitivity;
                this.panX = this._dragStartPan.x - dx / this.zoom;
                this.panY = this._dragStartPan.y - dy / this.zoom;
                this.clampPan();
                this.render();
            }
        });
        this.canvas.addEventListener('mousedown', (e) => {
            if (this.sourceType !== 'model') {
                this._viewDragging = true;
                this._dragStart = { x: e.clientX, y: e.clientY };
                this._dragStartPan = { x: this.panX, y: this.panY };
                this.canvas.style.cursor = 'grabbing';
            }
        });
        window.addEventListener('mouseup', () => {
            if (this._viewDragging) {
                this._viewDragging = false;
                this.canvas.style.cursor = this.zoom > 1 ? 'grab' : '';
            }
        });
        this.canvas.addEventListener('wheel', (e) => {
            if (this.sourceType === 'model') {
                this.render();
                return;
            }
            e.preventDefault();

            if (e.ctrlKey) {
                // Pinch-to-zoom on trackpad — fast response
                const strength = Math.abs(e.deltaY) * 0.01;
                const delta = e.deltaY > 0 ? 1 / (1 + strength) : 1 + strength;
                this.zoom = Math.max(0.1, Math.min(50, this.zoom * delta));
                this.clampPan();
                this.syncZoomUI();
            } else {
                // Two-finger drag on trackpad = pan only (never zoom)
                this.panX += e.deltaX / (this.canvas.clientWidth * this.zoom);
                this.panY += e.deltaY / (this.canvas.clientHeight * this.zoom);
                this.clampPan();
            }

            this.canvas.style.cursor = this.zoom > 1 ? 'grab' : '';
            this.render();
        }, { passive: false });
    }

    populateGradientMaps() {
        const sel = document.getElementById('gradientMap');
        sel.innerHTML = '';
        for (const name of Object.keys(GRADIENT_MAPS)) {
            const opt = document.createElement('option');
            opt.value = name; opt.textContent = name;
            sel.appendChild(opt);
        }
    }

    handleFile(e) {
        if (e.target.files.length) this.loadFile(e.target.files[0]);
    }

    loadFile(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        if (ext === 'obj') {
            this.loadOBJ(file);
        } else if (['mp4', 'mov', 'webm'].includes(ext)) {
            this.loadVideo(file);
        } else if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'tiff', 'svg'].includes(ext)) {
            this.loadImage(file);
        } else {
            alert('Unsupported file format');
        }
    }

    loadImage(file) {
        this.stopVideoPlayback();
        this.sourceType = 'image';
        this.updateSourceUI();
        const img = new Image();
        img.onload = () => {
            this.sourceWidth = img.naturalWidth;
            this.sourceHeight = img.naturalHeight;
            this.resizeCanvas();
            this.renderer.uploadTexture(img);
            URL.revokeObjectURL(img.src);
            this.render();
        };
        img.src = URL.createObjectURL(file);
        document.getElementById('sourceInfo').textContent = `Image: ${file.name}`;
    }

    loadVideo(file) {
        this.stopVideoPlayback();
        this.sourceType = 'video';
        this.updateSourceUI();
        const video = document.createElement('video');
        video.src = URL.createObjectURL(file);
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        this.videoElement = video;

        video.addEventListener('loadeddata', () => {
            this.sourceWidth = video.videoWidth;
            this.sourceHeight = video.videoHeight;
            this.resizeCanvas();
            video.play();
            this.startVideoLoop();
        });

        document.getElementById('sourceInfo').textContent = `Video: ${file.name}`;
    }

    loadOBJ(file) {
        this.stopVideoPlayback();
        this.sourceType = 'model';
        this.updateSourceUI();
        const reader = new FileReader();
        reader.onload = e => {
            const meshData = OBJLoader.parse(e.target.result);
            const bounds = OBJLoader.computeBounds(meshData.positions);
            const s = 2.0 / bounds.size;
            for (let i = 0; i < meshData.positions.length; i += 3) {
                meshData.positions[i] = (meshData.positions[i] - bounds.center[0]) * s;
                meshData.positions[i + 1] = (meshData.positions[i + 1] - bounds.center[1]) * s;
                meshData.positions[i + 2] = (meshData.positions[i + 2] - bounds.center[2]) * s;
            }
            this.renderer.createModelVAO(meshData);
            this.camera.orbitX = 0;
            this.camera.orbitY = 0;
            this.camera.distance = 3;
            this.render();
        };
        reader.readAsText(file);
        document.getElementById('sourceInfo').textContent = `3D Model: ${file.name}`;
    }

    updateSourceUI() {
        const modelPanel = document.getElementById('modelControls');
        const videoPanel = document.getElementById('videoControls');
        modelPanel.style.display = this.sourceType === 'model' ? 'block' : 'none';
        videoPanel.style.display = (this.sourceType === 'video' || this.sourceType === 'model') ? 'block' : 'none';
    }

    startVideoLoop() {
        const loop = () => {
            if (!this.videoElement || this.videoElement.paused) return;
            this.renderer.updateVideoTexture(this.videoElement);
            this.render();
            this.animationId = requestAnimationFrame(loop);
        };
        loop();
    }

    stopVideoPlayback() {
        if (this.videoElement) {
            this.videoElement.pause();
            this.videoElement.src = '';
            this.videoElement = null;
        }
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    render() {
        const zoomParams = { zoom: this.zoom, panOffset: [this.panX, -this.panY] };
        if (this.sourceType === 'model' && this.renderer.modelVAO) {
            this.renderer.render3DToFBO(this.camera, this.light, this.objectColor, this.animation);
            this.renderer.renderEffect(this.algorithm, { ...this.params, ...zoomParams, _useFBO: true });
        } else {
            this.renderer.renderEffect(this.algorithm, { ...this.params, ...zoomParams, _useFBO: false });
        }
    }

    showAlgorithmPanel(algo) {
        document.querySelectorAll('.algo-panel').forEach(p => p.style.display = 'none');
        const panel = document.getElementById(`panel-${algo}`);
        if (panel) panel.style.display = 'block';
        this.populatePresets(algo);
        this.bindParamControls(algo);
    }

    populatePresets(algo) {
        const sel = document.getElementById('presetSelect');
        sel.innerHTML = '<option value="">-- Select Preset --</option>';
        const key = algo === 'blueNoise' ? 'blueNoise' : algo;
        const presets = PRESETS[key] || [];
        presets.forEach((p, i) => {
            const opt = document.createElement('option');
            opt.value = i;
            opt.textContent = p.name;
            sel.appendChild(opt);
        });
    }

    applyPreset(index) {
        if (index === '') return;
        const key = this.algorithm === 'blueNoise' ? 'blueNoise' : this.algorithm;
        const preset = PRESETS[key]?.[parseInt(index)];
        if (!preset) return;
        this.params = { ...this.params, ...preset.params };
        this.syncUIFromParams(this.algorithm);
        this.saveParamState();
        this.render();
    }

    loadDefaultPreset() {
        const key = this.algorithm === 'blueNoise' ? 'blueNoise' : this.algorithm;
        const preset = PRESETS[key]?.[0];
        if (preset) {
            this.params = { ...preset.params, useGradientMap: this.params.useGradientMap || false };
            this.syncUIFromParams(this.algorithm);
            this.saveParamState();
        }
    }

    bindParamControls(algo) {
        const panel = document.getElementById(`panel-${algo}`);
        if (!panel) return;
        panel.querySelectorAll('[data-param]').forEach(el => {
            const param = el.dataset.param;
            const handler = () => {
                let val;
                if (el.type === 'checkbox') val = el.checked ? 1 : 0;
                else if (el.type === 'color') val = this.hexToRGB(el.value);
                else if (el.type === 'range' || el.type === 'number') val = parseFloat(el.value);
                else val = parseInt(el.value);

                if (el.type === 'color') {
                    this.params[param] = val;
                } else {
                    this.params[param] = val;
                }

                const display = el.parentElement.querySelector('.val-display');
                if (display && el.type === 'range') display.textContent = el.value;
                this.render();
            };
            el.addEventListener('input', handler);
            // Save undo state on change (mouse release / final value)
            el.addEventListener('change', () => this.saveParamState());
        });
    }

    saveParamState() {
        // Trim any redo history beyond current index
        this.paramHistory = this.paramHistory.slice(0, this.paramHistoryIndex + 1);
        // Save a deep copy of current params
        this.paramHistory.push(JSON.parse(JSON.stringify(this.params)));
        if (this.paramHistory.length > this.maxHistory) {
            this.paramHistory.shift();
        }
        this.paramHistoryIndex = this.paramHistory.length - 1;
    }

    undo() {
        if (this.paramHistoryIndex <= 0) return;
        this.paramHistoryIndex--;
        this.params = JSON.parse(JSON.stringify(this.paramHistory[this.paramHistoryIndex]));
        this.syncUIFromParams(this.algorithm);
        this.render();
    }

    redo() {
        if (this.paramHistoryIndex >= this.paramHistory.length - 1) return;
        this.paramHistoryIndex++;
        this.params = JSON.parse(JSON.stringify(this.paramHistory[this.paramHistoryIndex]));
        this.syncUIFromParams(this.algorithm);
        this.render();
    }

    syncUIFromParams(algo) {
        const panel = document.getElementById(`panel-${algo}`);
        if (!panel) return;
        panel.querySelectorAll('[data-param]').forEach(el => {
            const param = el.dataset.param;
            const val = this.params[param];
            if (val === undefined) return;

            if (el.type === 'checkbox') {
                el.checked = val === 1;
            } else if (el.type === 'color') {
                el.value = this.rgbToHex(val);
            } else if (el.type === 'range' || el.type === 'number') {
                el.value = val;
                const display = el.parentElement.querySelector('.val-display');
                if (display) display.textContent = val;
            } else {
                el.value = val;
            }
        });
    }

    initLightControls() {
        const bindLight = (id, path) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', () => {
                const val = parseFloat(el.value);
                const display = el.parentElement.querySelector('.val-display');
                if (display) display.textContent = val.toFixed(2);
                if (Array.isArray(path)) {
                    this.light[path[0]][path[1]] = val;
                } else {
                    this.light[path] = val;
                }
                this.render();
            });
        };
        bindLight('lightDirX', ['direction', 0]);
        bindLight('lightDirY', ['direction', 1]);
        bindLight('lightDirZ', ['direction', 2]);
        bindLight('lightAmbient', 'ambient');
        bindLight('lightSpecular', 'specular');
        bindLight('lightShininess', 'shininess');

        const colorEl = document.getElementById('lightColor');
        if (colorEl) {
            colorEl.addEventListener('input', () => {
                this.light.color = this.hexToRGB(colorEl.value);
                this.render();
            });
        }
        const objColorEl = document.getElementById('objectColor');
        if (objColorEl) {
            objColorEl.addEventListener('input', () => {
                this.objectColor = this.hexToRGB(objColorEl.value);
                this.render();
            });
        }
    }

    initAnimationControls() {
        const autoRotateEl = document.getElementById('autoRotate');
        const speedEl = document.getElementById('animSpeed');
        if (autoRotateEl) {
            autoRotateEl.addEventListener('change', () => {
                this.animation.autoRotate = autoRotateEl.checked;
                if (this.animation.autoRotate) this.startModelAnimation();
            });
        }
        if (speedEl) {
            speedEl.addEventListener('input', () => {
                this.animation.speed = parseFloat(speedEl.value);
                const display = speedEl.parentElement.querySelector('.val-display');
                if (display) display.textContent = speedEl.value;
            });
        }
        ['animRotX', 'animRotY', 'animRotZ'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('change', () => {
                const axis = id.replace('animRot', '').toLowerCase();
                this.animation[`enableRot${axis.toUpperCase()}`] = el.checked;
            });
        });
    }

    initZoomControls() {
        const zoomSlider = document.getElementById('zoomSlider');
        const zoomDisplay = document.getElementById('zoomDisplay');
        const resetBtn = document.getElementById('resetZoom');

        zoomSlider.addEventListener('input', () => {
            this.zoom = parseFloat(zoomSlider.value);
            zoomDisplay.textContent = this.zoom.toFixed(1) + 'x';
            this.canvas.style.cursor = this.zoom > 1 ? 'grab' : '';
            this.render();
        });
        resetBtn.addEventListener('click', () => {
            this.zoom = 1.0;
            this.panX = 0;
            this.panY = 0;
            this.syncZoomUI();
            this.canvas.style.cursor = '';
            this.render();
        });
    }

    syncZoomUI() {
        const zoomSlider = document.getElementById('zoomSlider');
        const zoomDisplay = document.getElementById('zoomDisplay');
        if (zoomSlider) zoomSlider.value = this.zoom;
        if (zoomDisplay) zoomDisplay.textContent = this.zoom.toFixed(1) + 'x';
    }

    initAccordions() {
        const toggle = document.getElementById('cmykAnglesToggle');
        const body = document.getElementById('cmykAnglesBody');
        if (toggle && body) {
            toggle.addEventListener('click', () => {
                const open = body.style.display !== 'none';
                body.style.display = open ? 'none' : 'block';
                toggle.classList.toggle('open', !open);
            });
        }
    }

    initDitherColorToggle() {
        const modeSelect = document.getElementById('ditherColorMode');
        if (!modeSelect) return;
        const updateVisibility = () => {
            const isTwoTone = modeSelect.value === '2';
            document.querySelectorAll('.dither-two-tone').forEach(el => {
                el.style.display = isTwoTone ? 'flex' : 'none';
            });
        };
        modeSelect.addEventListener('change', updateVisibility);
        modeSelect.addEventListener('input', updateVisibility);
        updateVisibility();
    }

    initCustomChars() {
        const charSetSelect = document.querySelector('#panel-ascii [data-param="charSet"]');
        const customRow = document.getElementById('customCharsRow');
        const customInput = document.getElementById('customChars');
        if (!charSetSelect || !customRow || !customInput) return;

        charSetSelect.addEventListener('change', () => {
            customRow.style.display = charSetSelect.value === '9' ? 'flex' : 'none';
        });

        let debounce;
        customInput.addEventListener('input', () => {
            clearTimeout(debounce);
            debounce = setTimeout(() => {
                const chars = customInput.value;
                if (chars.length >= 2) {
                    // Pad to ensure space is first for lightest value
                    const set = chars.startsWith(' ') ? chars : ' ' + chars;
                    this.renderer.updateCustomCharSet(set);
                    // Update shader numChars for set 9
                    this.params.charSet = 9;
                    this.render();
                }
            }, 300);
        });
    }

    initFontStyleSelect() {
        const select = document.getElementById('fontStyleSelect');
        if (!select) return;
        select.addEventListener('change', () => {
            this.renderer.setFontStyle(parseInt(select.value));
            this.render();
        });
    }

    startModelAnimation() {
        if (this._modelAnimId) cancelAnimationFrame(this._modelAnimId);
        const tick = () => {
            if (!this.animation.autoRotate || this.sourceType !== 'model') return;
            const s = this.animation.speed * 0.02;
            if (document.getElementById('animRotX')?.checked) this.animation.rotX += s;
            if (document.getElementById('animRotY')?.checked) this.animation.rotY += s;
            if (document.getElementById('animRotZ')?.checked) this.animation.rotZ += s;
            this.render();
            this._modelAnimId = requestAnimationFrame(tick);
        };
        tick();
    }

    exportPNG() {
        const resSelect = document.getElementById('exportRes');
        const multiplier = parseFloat(resSelect.value) || 1;
        const origW = this.canvas.width, origH = this.canvas.height;
        const w = Math.round(origW * multiplier), h = Math.round(origH * multiplier);

        this.renderer.resize(w, h);
        this.render();

        this.canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `rasterized_${w}x${h}.png`;
            a.click();
            URL.revokeObjectURL(url);
            this.renderer.resize(origW, origH);
            this.render();
        }, 'image/png');
    }

    startRecording() {
        const format = document.getElementById('recordFormat').value;
        const mimeType = format === 'mp4' ? 'video/webm;codecs=vp9' : 'video/webm;codecs=vp8';

        const stream = this.canvas.captureStream(30);
        this.mediaRecorder = new MediaRecorder(stream, { mimeType });
        this.recordedChunks = [];

        this.mediaRecorder.ondataavailable = e => {
            if (e.data.size > 0) this.recordedChunks.push(e.data);
        };

        this.mediaRecorder.onstop = () => {
            const blob = new Blob(this.recordedChunks, { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `rasterized_video.${format === 'mp4' ? 'webm' : format}`;
            a.click();
            URL.revokeObjectURL(url);
        };

        this.mediaRecorder.start(100);
        this.recording = true;
        document.getElementById('startRecord').disabled = true;
        document.getElementById('stopRecord').disabled = false;
        document.getElementById('recordingIndicator').style.display = 'inline-flex';

        if (this.sourceType === 'model' && !this.animation.autoRotate) {
            this.animation.autoRotate = true;
            document.getElementById('autoRotate').checked = true;
            document.getElementById('animRotY').checked = true;
            this.startModelAnimation();
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.recording) {
            this.mediaRecorder.stop();
            this.recording = false;
            document.getElementById('startRecord').disabled = false;
            document.getElementById('stopRecord').disabled = true;
            document.getElementById('recordingIndicator').style.display = 'none';
        }
    }

    savePresetJSON() {
        const preset = {
            algorithm: this.algorithm,
            params: { ...this.params },
            gradientMap: this.gradientMap,
            name: prompt('Preset name:', 'My Preset') || 'Custom Preset'
        };
        delete preset.params.useGradientMap;
        delete preset.params._useFBO;

        const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${preset.name.replace(/\s+/g, '_')}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    loadPresetJSON(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            try {
                const preset = JSON.parse(ev.target.result);
                if (preset.algorithm) {
                    this.algorithm = preset.algorithm;
                    document.querySelectorAll('[data-algo]').forEach(b => {
                        b.classList.toggle('active', b.dataset.algo === this.algorithm);
                    });
                    this.showAlgorithmPanel(this.algorithm);
                }
                if (preset.params) {
                    this.params = { ...this.params, ...preset.params };
                    this.syncUIFromParams(this.algorithm);
                }
                if (preset.gradientMap && GRADIENT_MAPS[preset.gradientMap]) {
                    this.gradientMap = preset.gradientMap;
                    document.getElementById('gradientMap').value = this.gradientMap;
                    const stops = GRADIENT_MAPS[this.gradientMap];
                    if (stops) {
                        this.renderer.createGradientMapTexture(stops);
                        this.params.useGradientMap = true;
                    }
                }
                this.render();
            } catch (err) {
                alert('Invalid preset file');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    }

    hexToRGB(hex) {
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        return [r, g, b];
    }

    rgbToHex(rgb) {
        const r = Math.round(rgb[0] * 255).toString(16).padStart(2, '0');
        const g = Math.round(rgb[1] * 255).toString(16).padStart(2, '0');
        const b = Math.round(rgb[2] * 255).toString(16).padStart(2, '0');
        return `#${r}${g}${b}`;
    }
}

window.addEventListener('DOMContentLoaded', () => {
    try {
        window.app = new RasterizerApp();
    } catch (e) {
        console.error('Init failed:', e);
        document.body.innerHTML = `<div style="color:red;padding:40px;font-family:monospace"><h2>Init Error</h2><pre>${e.message}\n${e.stack}</pre></div>`;
    }
});
