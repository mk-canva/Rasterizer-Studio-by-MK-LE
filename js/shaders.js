export const VERTEX_QUAD = `#version 300 es
precision highp float;
layout(location=0) in vec2 a_position;
layout(location=1) in vec2 a_texcoord;
out vec2 v_uv;
void main(){
    gl_Position = vec4(a_position, 0.0, 1.0);
    v_uv = a_texcoord;
}`;

export const VERTEX_3D = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_position;
layout(location=1) in vec3 a_normal;
layout(location=2) in vec2 a_texcoord;

uniform mat4 u_model;
uniform mat4 u_view;
uniform mat4 u_projection;
uniform mat3 u_normalMatrix;

out vec3 v_normal;
out vec3 v_fragPos;
out vec2 v_uv;

void main(){
    vec4 worldPos = u_model * vec4(a_position, 1.0);
    v_fragPos = worldPos.xyz;
    v_normal = normalize(u_normalMatrix * a_normal);
    v_uv = a_texcoord;
    gl_Position = u_projection * u_view * worldPos;
}`;

export const FRAG_3D_LIT = `#version 300 es
precision highp float;
in vec3 v_normal;
in vec3 v_fragPos;
in vec2 v_uv;

uniform vec3 u_lightDir;
uniform vec3 u_lightColor;
uniform float u_ambientStrength;
uniform vec3 u_objectColor;
uniform vec3 u_cameraPos;
uniform float u_specularStrength;
uniform float u_shininess;

out vec4 fragColor;

void main(){
    vec3 norm = normalize(v_normal);
    vec3 lightDir = normalize(u_lightDir);

    vec3 ambient = u_ambientStrength * u_lightColor;

    float diff = max(dot(norm, lightDir), 0.0);
    vec3 diffuse = diff * u_lightColor;

    vec3 viewDir = normalize(u_cameraPos - v_fragPos);
    vec3 reflectDir = reflect(-lightDir, norm);
    float spec = pow(max(dot(viewDir, reflectDir), 0.0), u_shininess);
    vec3 specular = u_specularStrength * spec * u_lightColor;

    vec3 result = (ambient + diffuse + specular) * u_objectColor;
    fragColor = vec4(result, 1.0);
}`;

export const FRAG_PASSTHROUGH = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_texture;
out vec4 fragColor;
void main(){
    fragColor = texture(u_texture, v_uv);
}`;

export const FRAG_ASCII = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_texture;
uniform sampler2D u_fontAtlas;
uniform vec2 u_resolution;
uniform float u_cellSize;
uniform int u_charSet;
uniform int u_numRows;
uniform int u_colorMode;
uniform vec3 u_fgColor;
uniform vec3 u_bgColor;
uniform int u_invert;
uniform int u_customChars;
uniform int u_maxChars;
uniform float u_brightness;
uniform float u_contrast;
uniform float u_saturation;
uniform float u_colorLimiter;
uniform sampler2D u_gradientMap;
uniform int u_useGradientMap;
uniform float u_zoom;
uniform vec2 u_panOffset;
out vec4 fragColor;

float getCharFromAtlas(int charIndex, vec2 cellUV, int totalChars, int row, int numRows){
    // Atlas has maxChars columns per row — use that for UV math
    float charWidth = 1.0 / float(u_maxChars);
    float x = charWidth * float(charIndex) + cellUV.x * charWidth;
    float rowH = 1.0 / float(numRows);
    float y = rowH * float(row) + (1.0 - cellUV.y) * rowH;
    return texture(u_fontAtlas, vec2(x, y)).r;
}

vec3 adjustColor(vec3 c, float bright, float cont, float sat){
    c *= bright;
    c = clamp((c - 0.5) * cont + 0.5, 0.0, 1.0);
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(lum), c, sat);
    return clamp(c, 0.0, 1.0);
}

// Posterize to N levels (0 = off/unlimited)
vec3 posterize(vec3 c, float levels){
    if(levels < 1.0) return c;
    return floor(c * levels + 0.5) / levels;
}

void main(){
    vec2 zoomedUV = (v_uv - 0.5) / u_zoom + 0.5 + u_panOffset;
    if(zoomedUV.x < 0.0 || zoomedUV.x > 1.0 || zoomedUV.y < 0.0 || zoomedUV.y > 1.0){
        fragColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
    }
    vec2 cellSizePx = vec2(u_cellSize);
    vec2 cell = floor(zoomedUV * u_resolution / cellSizePx);
    vec2 cellUV = fract(zoomedUV * u_resolution / cellSizePx);

    vec2 sampleUV = (cell + 0.5) * cellSizePx / u_resolution;
    vec4 srcColor = texture(u_texture, sampleUV);

    // Apply brightness / contrast / saturation to source
    vec3 adjusted = adjustColor(srcColor.rgb, u_brightness, u_contrast, u_saturation);

    float lum = dot(adjusted, vec3(0.299, 0.587, 0.114));
    if(u_invert == 1) lum = 1.0 - lum;

    int numChars;
    if(u_charSet == 0) numChars = 10;
    else if(u_charSet == 1) numChars = 10;
    else if(u_charSet == 2) numChars = 16;
    else if(u_charSet == 3) numChars = 5;
    else if(u_charSet == 4) numChars = 10;
    else if(u_charSet == 5) numChars = 10;
    else if(u_charSet == 6) numChars = 8;
    else if(u_charSet == 7) numChars = 8;
    else if(u_charSet == 8) numChars = 6;
    else if(u_charSet == 9) numChars = u_customChars;
    else numChars = 10;

    int charIndex = int(floor(lum * float(numChars - 1) + 0.5));
    charIndex = clamp(charIndex, 0, numChars - 1);

    float charVal = getCharFromAtlas(charIndex, cellUV, numChars, u_charSet, u_numRows);

    vec3 fg = u_fgColor;
    vec3 bg = u_bgColor;

    if(u_colorMode == 1){
        // Source Color: character rendered in the source pixel's color
        fg = adjusted;
    } else if(u_colorMode == 2){
        // Tinted: source color for foreground, dim source for background
        fg = adjusted;
        bg = adjusted * 0.15;
    } else if(u_colorMode == 3){
        // Original Colors: source image shows through the gaps,
        // character pixels are rendered in fgColor (user-chosen ink).
        // Light areas → space char → all source color.
        // Dark areas → dense char → fgColor dominates.
        vec3 cellColor = adjusted;
        if(u_colorLimiter >= 1.0) cellColor = posterize(cellColor, u_colorLimiter);
        vec3 color = mix(cellColor, u_fgColor, charVal);
        if(u_useGradientMap == 1){
            float gLum = dot(color, vec3(0.299, 0.587, 0.114));
            color = texture(u_gradientMap, vec2(gLum, 0.5)).rgb;
        }
        fragColor = vec4(color, 1.0);
        return;
    }

    if(u_useGradientMap == 1){
        fg = texture(u_gradientMap, vec2(lum, 0.5)).rgb;
    }

    vec3 color = mix(bg, fg, charVal);

    // Apply color limiter (posterization)
    if(u_colorLimiter >= 1.0) color = posterize(color, u_colorLimiter);

    fragColor = vec4(color, 1.0);
}`;

export const FRAG_ORDERED_DITHER = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform int u_matrixSize;
uniform float u_colorLevels;
uniform int u_colorMode;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_scale;
uniform float u_contrast;
uniform float u_saturation;
uniform float u_brightness;
uniform float u_smoothing;
uniform float u_noiseBlend;
uniform sampler2D u_gradientMap;
uniform int u_useGradientMap;
uniform float u_zoom;
uniform vec2 u_panOffset;
out vec4 fragColor;

const int B2[4] = int[4](0,2,3,1);
const int B4[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
const int B8[64] = int[64](
    0,32,8,40,2,34,10,42,
    48,16,56,24,50,18,58,26,
    12,44,4,36,14,46,6,38,
    60,28,52,20,62,30,54,22,
    3,35,11,43,1,33,9,41,
    51,19,59,27,49,17,57,25,
    15,47,7,39,13,45,5,37,
    63,31,55,23,61,29,53,21
);

// Recursive Bayer for 16x16
int bayer16(ivec2 p){
    ivec2 q = p % 16;
    int val = 0;
    for(int bit = 3; bit >= 0; bit--){
        int s = 1 << bit;
        int bx = (q.x / s) & 1;
        int by = (q.y / s) & 1;
        val = val * 4 + (bx ^ by) * 2 + by;
    }
    return val;
}

float getPatternValue(ivec2 pos, int pattern){
    // Wrap to positive to avoid GLSL negative-modulo issues when panning
    ivec2 p = abs(pos);
    if(pattern == 0){
        return 0.0;
    } else if(pattern == 1){
        int v = (p.x + p.y) % 4;
        return float(v) / 4.0;
    } else if(pattern == 2){
        int v = (p.x + p.y) % 2;
        return float(v);
    } else if(pattern == 3){
        int v = ((p.x % 3 == 0) || (p.y % 3 == 0)) ? 1 : 0;
        return float(v);
    } else if(pattern == 4){
        int idx = B2[(p.y % 2) * 2 + (p.x % 2)];
        return float(idx) / 4.0;
    } else if(pattern == 5){
        int idx = B4[(p.y % 4) * 4 + (p.x % 4)];
        return float(idx) / 16.0;
    } else if(pattern == 6){
        int idx = B8[(p.y % 8) * 8 + (p.x % 8)];
        return float(idx) / 64.0;
    } else {
        int idx = bayer16(p);
        return float(idx) / 256.0;
    }
}

// Per-block stochastic hash — unique per block position, no tiling
float blockHash(vec2 p){
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// Second independent hash for multi-scale jitter
float blockHash2(vec2 p){
    return fract(sin(dot(p, vec2(63.7264, 10.873))) * 23421.6312);
}

vec3 adjustColor(vec3 color, float sat, float bright, float cont){
    color *= bright;
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    color = mix(vec3(lum), color, sat);
    color = clamp((color - 0.5) * cont + 0.5, 0.0, 1.0);
    return color;
}

// Proper ordered-dither posterization:
// For each channel, figure out which two quantization levels the value sits
// between, then use the Bayer threshold to decide: round up or round down.
// levels = number of quantization steps (1 = binary, 256 = near-smooth)
vec3 posterize(vec3 color, float levels, float threshold){
    vec3 scaled = color * levels;
    vec3 base = floor(scaled);
    vec3 frac = scaled - base;
    // If the fractional part exceeds the Bayer threshold, round up
    vec3 val = (base + step(vec3(threshold), frac)) / levels;
    return clamp(val, 0.0, 1.0);
}

float posterizeMono(float lum, float levels, float threshold){
    float scaled = lum * levels;
    float base = floor(scaled);
    float frac = scaled - base;
    float val = (base + step(threshold, frac)) / levels;
    return clamp(val, 0.0, 1.0);
}

// Compute a dither threshold in [0, 1] range with:
// 1) Bilinear interpolation of Bayer values across blocks
// 2) Frequency compensation at large scales
// 3) Multi-scale ordered dithering (detail + structure)
// 4) Stochastic noise blend for organic feel
float computeThreshold(vec2 fPos, vec2 blockPos){
    // --- Nearest-neighbor Bayer (original crisp behavior) ---
    float nearest = getPatternValue(ivec2(blockPos), u_matrixSize);

    // --- Bilinear interpolation across neighboring blocks ---
    // Smooths the harsh cell boundaries at large scales
    vec2 f = fract(fPos);
    ivec2 p00 = ivec2(floor(fPos));
    float t00 = getPatternValue(p00, u_matrixSize);
    float t10 = getPatternValue(p00 + ivec2(1, 0), u_matrixSize);
    float t01 = getPatternValue(p00 + ivec2(0, 1), u_matrixSize);
    float t11 = getPatternValue(p00 + ivec2(1, 1), u_matrixSize);
    float bilinear = mix(mix(t00, t10, f.x), mix(t01, t11, f.x), f.y);

    // Blend between nearest and bilinear based on smoothing control
    float bayerBase = mix(nearest, bilinear, u_smoothing);

    // --- Multi-scale blending ---
    // Sample Bayer at half frequency for tonal structure, blend subtly
    // This adds complexity that breaks up the repetitive single-scale pattern
    ivec2 halfPos = ivec2(floor(fPos * 0.5));
    float halfScale = getPatternValue(halfPos, u_matrixSize);
    bayerBase = mix(bayerBase, halfScale * 0.6 + bayerBase * 0.4, u_smoothing * 0.35);

    // --- Frequency compensation ---
    // As scale grows, the Bayer pattern dominates visually.
    // Compress threshold toward 0.5 (neutral) so image detail isn't overwhelmed.
    float freqComp = 1.0 / sqrt(max(u_scale, 1.0));
    float amplitude = mix(1.0, freqComp, u_smoothing);
    bayerBase = 0.5 + (bayerBase - 0.5) * amplitude;

    // --- Stochastic noise blend ---
    // Ordered dithering is geometric; blue-noise-style randomness is organic.
    // Blending the two breaks up grid artifacts at large scales.
    float noise = blockHash(blockPos + 0.5);
    float threshold = mix(bayerBase, noise, u_noiseBlend);

    return clamp(threshold, 0.0, 1.0);
}

void main(){
    vec2 zoomedUV = (v_uv - 0.5) / u_zoom + 0.5 + u_panOffset;
    if(zoomedUV.x < 0.0 || zoomedUV.x > 1.0 || zoomedUV.y < 0.0 || zoomedUV.y > 1.0){
        fragColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
    }

    // Pixelate: snap UV to the center of each pixel block
    // Every pixel in a block samples the same color = chunky pixel look
    vec2 blockSize = u_scale / u_resolution;
    vec2 fPos = zoomedUV / blockSize;
    vec2 blockPos = floor(fPos);
    vec2 snappedUV = (blockPos + 0.5) * blockSize;

    vec4 src = texture(u_texture, snappedUV);
    vec3 adj = adjustColor(src.rgb, u_saturation, u_brightness, u_contrast);
    float lum = dot(adj, vec3(0.299, 0.587, 0.114));

    // Compute adaptive Bayer threshold (0–1 range)
    float threshold = computeThreshold(fPos, blockPos);

    float levels = u_colorLevels;

    // Posterize + dither: the threshold decides at each pixel whether
    // to round up or down between quantization levels.
    // levels=1 → binary (2 output values), levels=256 → near-smooth
    vec3 result;
    if(u_colorMode == 0){
        // Black & White
        float val = posterizeMono(lum, levels, threshold);
        result = vec3(val);
    } else if(u_colorMode == 1){
        // Full Color
        result = posterize(adj, levels, threshold);
    } else if(u_colorMode == 2){
        // Two Tone
        float val = posterizeMono(lum, levels, threshold);
        result = mix(u_color1, u_color2, val);
    } else {
        // Original Colors
        result = posterize(adj, levels, threshold);
    }

    if(u_useGradientMap == 1){
        float finalLum = dot(result, vec3(0.299, 0.587, 0.114));
        result = texture(u_gradientMap, vec2(finalLum, 0.5)).rgb;
    }

    fragColor = vec4(result, 1.0);
}`;

export const FRAG_HALFTONE = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_dotSize;
uniform float u_angle;
uniform int u_shape;
uniform int u_colorMode;
uniform vec3 u_dotColor;
uniform vec3 u_bgColor;
uniform float u_contrast;
uniform float u_saturation;
uniform float u_brightness;
uniform float u_grain;
uniform sampler2D u_blueNoise;
uniform vec2 u_noiseSize;
uniform sampler2D u_gradientMap;
uniform int u_useGradientMap;
uniform float u_zoom;
uniform vec2 u_panOffset;
out vec4 fragColor;

vec3 adjustHSV(vec3 color, float sat, float bright){
    float lum = dot(color, vec3(0.299, 0.587, 0.114));
    vec3 grey = vec3(lum);
    vec3 result = mix(grey, color, sat);
    result *= bright;
    return clamp(result, 0.0, 1.0);
}

mat2 rotate2d(float a){
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
}

float halftonePattern(vec2 uv, float ink, int shape){
    // ink = darkness amount (0=white, 1=black). Radius scaled to 0.71 so
    // dots can fully cover cell corners and merge with neighbours.
    if(shape == 0){
        float d = length(uv - 0.5);
        float radius = sqrt(ink) * 0.71;
        return step(d, radius);
    } else if(shape == 1){
        vec2 d = abs(uv - 0.5);
        float halfSize = ink * 0.71;
        return step(max(d.x, d.y), halfSize);
    } else if(shape == 2){
        vec2 d = abs(uv - 0.5);
        float halfSize = ink * 0.71;
        return step(d.x + d.y, halfSize * 1.414);
    } else {
        float d = length(uv - 0.5);
        float radius = sqrt(ink) * 0.71;
        return smoothstep(radius + 0.02, radius - 0.02, d);
    }
}

void main(){
    // Apply zoom and pan to UV
    vec2 zoomedUV = (v_uv - 0.5) / u_zoom + 0.5 + u_panOffset;
    if(zoomedUV.x < 0.0 || zoomedUV.x > 1.0 || zoomedUV.y < 0.0 || zoomedUV.y > 1.0){
        fragColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
    }
    float dotSpacing = u_dotSize;
    vec2 pixelCoord = zoomedUV * u_resolution;
    vec2 rotated = rotate2d(u_angle) * pixelCoord;
    vec2 cell = floor(rotated / dotSpacing);
    vec2 cellUV = fract(rotated / dotSpacing);

    vec2 sampleUV = (cell + 0.5) * dotSpacing;
    sampleUV = (inverse(rotate2d(u_angle)) * sampleUV) / u_resolution;
    sampleUV = clamp(sampleUV, 0.0, 1.0);

    vec4 src = texture(u_texture, sampleUV);
    vec3 adjusted = adjustHSV(src.rgb, u_saturation, u_brightness);
    float lum = dot(adjusted, vec3(0.299, 0.587, 0.114));
    // Convert to ink (darkness), apply contrast via power curve
    // Higher contrast shrinks dots, revealing original image
    float ink = 1.0 - lum;
    ink = clamp(pow(ink, u_contrast), 0.0, 1.0);

    // Fine film grain — per-pixel hash, no tiling
    float noise = fract(sin(dot(pixelCoord, vec2(12.9898, 78.233))) * 43758.5453);

    float pattern;
    if(u_grain > 0.01){
        // Blend geometric halftone with noise dithering
        float geom = halftonePattern(cellUV, ink, u_shape);
        float noiseDither = step(noise, ink);
        pattern = mix(geom, noiseDither, u_grain);
    } else {
        pattern = halftonePattern(cellUV, ink, u_shape);
    }

    vec3 fg = u_dotColor;
    vec3 bg = u_bgColor;

    if(u_colorMode == 1){
        fg = adjusted;
        bg = adjusted * 0.08;
    } else if(u_colorMode == 2){
        // Original Colors: full source color modulated by pattern
        vec3 origResult = adjusted * (0.2 + 0.8 * pattern);
        if(u_useGradientMap == 1){
            float gLum = dot(origResult, vec3(0.299, 0.587, 0.114));
            origResult = texture(u_gradientMap, vec2(gLum, 0.5)).rgb;
        }
        fragColor = vec4(origResult, 1.0);
        return;
    }

    vec3 result = mix(bg, fg, pattern);

    if(u_useGradientMap == 1){
        float finalLum = dot(result, vec3(0.299, 0.587, 0.114));
        result = texture(u_gradientMap, vec2(finalLum, 0.5)).rgb;
    }

    fragColor = vec4(result, 1.0);
}`;

export const FRAG_CMYK_HALFTONE = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_dotSize;
uniform float u_dotGrain;
uniform float u_cAngle;
uniform float u_mAngle;
uniform float u_yAngle;
uniform float u_kAngle;
uniform float u_contrast;
uniform float u_saturation;
uniform float u_brightness;
uniform float u_grain;
uniform float u_dotGain;
uniform float u_outputSaturation;
uniform float u_outputBrightness;
uniform int u_showChannels;
uniform sampler2D u_blueNoise;
uniform vec2 u_noiseSize;
uniform sampler2D u_gradientMap;
uniform int u_useGradientMap;
uniform float u_zoom;
uniform vec2 u_panOffset;
out vec4 fragColor;

mat2 rotate2d(float a){
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
}

// Per-cell hash — returns 0..1 from grid position
float cellHash(vec2 cell, float seed){
    return fract(sin(dot(cell + seed, vec2(127.1, 311.7))) * 43758.5453);
}

// High-freq pixel noise
float pixNoise(vec2 p, float seed){
    return fract(sin(dot(p + seed, vec2(12.9898, 78.233))) * 43758.5453);
}

float halftone(vec2 uv, float angle, float value){
    vec2 rotated = rotate2d(angle) * uv;
    vec2 cell = floor(rotated / u_dotSize);
    vec2 cellUV = fract(rotated / u_dotSize);

    // Per-cell random for subtle variation
    float h1 = cellHash(cell, 0.0);

    // Clean circular distance
    float dist = length(cellUV - 0.5);

    // Subtle size variation per cell
    float sizeVar = 1.0 + (h1 - 0.5) * 0.06;
    float radius = sqrt(clamp(value, 0.0, 1.0)) * 0.71 * sizeVar;

    if(u_dotGrain > 0.001 && radius > 0.02){
        // Spray paint mode — stochastic scattered pixels at edges
        // Spray width scales with dot radius so tiny dots don't spray
        float sprayWidth = radius * (0.15 + u_dotGrain * 0.5);

        // Probability of ink: 1.0 at center, falls off past radius
        float edgeDist = dist - radius;
        float coreEnd = -sprayWidth * 0.3;
        float prob = smoothstep(sprayWidth, coreEnd, edgeDist);

        // Multi-frequency noise for organic scatter
        float n1 = pixNoise(rotated * 3.0, h1);
        float n2 = pixNoise(rotated * 7.0, h1 + 1.7);
        float n3 = pixNoise(rotated * 13.0, h1 + 4.3);
        float scatter = n1 * 0.4 + n2 * 0.35 + n3 * 0.25;

        // Binary threshold: pixel is ink or paper
        float inkDot = step(scatter, prob);

        return inkDot;
    } else {
        // Clean mode — sharp circles
        float softness = 0.015 + radius * 0.015;
        return smoothstep(radius + softness, radius - softness * 0.3, dist);
    }
}

// Film grain — emulates fine silver halide grain clusters
// Multiple octaves at different scales create organic, soft grain
// that feels photographic rather than digital
float filmGrainOctave(vec2 coord, float seed){
    return fract(sin(dot(coord + seed, vec2(12.9898, 78.233))) * 43758.5453);
}

float filmGrain(vec2 coord, float seed){
    // Fine grain — high frequency detail
    float fine = filmGrainOctave(coord, seed);
    // Medium grain — clustered feel, like actual film grain clumps
    float med = filmGrainOctave(coord * 0.5 + 17.3, seed + 3.7);
    // Coarse — very soft underlying variation
    float coarse = filmGrainOctave(coord * 0.2 + 41.1, seed + 7.1);

    // Blend: mostly fine detail, shaped by medium clusters,
    // with subtle coarse variation for organic feel
    // This creates grain that clumps naturally like silver halide
    float grain = fine * 0.45 + med * 0.35 + coarse * 0.20;

    // Soften the distribution — push toward center, reduce extremes
    // This avoids harsh black/white speckles
    grain = grain * grain * (3.0 - 2.0 * grain); // smoothstep-like S-curve
    return grain - 0.5;
}

void main(){
    // Apply zoom and pan to UV
    vec2 zoomedUV = (v_uv - 0.5) / u_zoom + 0.5 + u_panOffset;

    // Discard pixels outside artwork bounds when zoomed out
    if(zoomedUV.x < 0.0 || zoomedUV.x > 1.0 || zoomedUV.y < 0.0 || zoomedUV.y > 1.0){
        fragColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
    }

    vec4 src = texture(u_texture, zoomedUV);
    // Apply brightness and saturation to source
    vec3 rgb = src.rgb * u_brightness;
    float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
    rgb = mix(vec3(luma), rgb, u_saturation);
    rgb = clamp(rgb, 0.0, 1.0);

    // Convert to CMY
    float c_val = 1.0 - rgb.r;
    float m_val = 1.0 - rgb.g;
    float y_val = 1.0 - rgb.b;

    // K — only appears in dark shadow tones
    // Suppress on highlights/midtones, activate in shadows
    float kRaw = min(min(c_val, m_val), y_val);
    float srcSat = 1.0 - (kRaw / max(max(c_val, max(m_val, y_val)), 0.001));
    float srcLuma = dot(rgb, vec3(0.299, 0.587, 0.114));
    float shadowMask = smoothstep(0.45, 0.15, srcLuma);
    float k = kRaw * (1.0 - srcSat * 0.85) * shadowMask;

    // Apply contrast — higher values shrink dots, revealing original image
    // pow(ink, contrast): contrast=1 normal, >1 dots shrink, <1 dots grow
    c_val = clamp(pow(c_val, u_contrast), 0.0, 1.0);
    m_val = clamp(pow(m_val, u_contrast), 0.0, 1.0);
    y_val = clamp(pow(y_val, u_contrast), 0.0, 1.0);
    k = clamp(pow(k, u_contrast), 0.0, 1.0);

    vec2 pixelCoord = zoomedUV * u_resolution;

    float cDot = halftone(pixelCoord, u_cAngle, c_val);
    float mDot = halftone(pixelCoord, u_mAngle, m_val);
    float yDot = halftone(pixelCoord, u_yAngle, y_val);
    float kDot = halftone(pixelCoord, u_kAngle, k);

    // Build result: start from white, subtract each channel's dot
    vec3 result = vec3(1.0);

    if(u_showChannels == 0 || u_showChannels == 1)
        result.r -= cDot;
    if(u_showChannels == 0 || u_showChannels == 2)
        result.g -= mDot;
    if(u_showChannels == 0 || u_showChannels == 3)
        result.b -= yDot;
    if(u_showChannels == 0 || u_showChannels == 4)
        result *= 1.0 - kDot * 0.85;

    result = clamp(result, 0.0, 1.0);

    if(u_useGradientMap == 1){
        float lum = dot(result, vec3(0.299, 0.587, 0.114));
        result = texture(u_gradientMap, vec2(lum, 0.5)).rgb;
    }

    // Output color saturation — subtle faded print look
    float fadeAmt = 1.0 - u_outputSaturation;

    // 1. Desaturate toward luminance
    float outLuma = dot(result, vec3(0.299, 0.587, 0.114));
    result = mix(vec3(outLuma), result, u_outputSaturation);

    // 2. Gentle black lift — shadows go slightly gray, not crushed
    float blackLift = fadeAmt * 0.06;
    result = result * (1.0 - blackLift) + blackLift;

    // 3. Subtle highlight push
    float highlightPush = fadeAmt * 0.04;
    result = result + (1.0 - result) * highlightPush;

    // Output brightness — adjusts final composited image brightness
    result *= u_outputBrightness;

    result = clamp(result, 0.0, 1.0);

    // Film grain — photographic silver halide emulation
    // Luminance-biased, zone-aware, integrates with image texture
    if(u_grain > 0.001){
        // Primary grain — luminance channel (monochrome, like real film)
        float grainL = filmGrain(pixelCoord, 0.0);
        // Very subtle chroma grain — much weaker, prevents sterile look
        float grainCr = filmGrain(pixelCoord, 5.19);
        float grainCb = filmGrain(pixelCoord, 9.43);

        // Zone mask — grain everywhere, slightly stronger in mid-tones
        float lumR = dot(result, vec3(0.299, 0.587, 0.114));
        float midBoost = 1.0 - pow(2.0 * lumR - 1.0, 2.0) * 0.25;
        float zoneMask = midBoost;

        // Luminance grain — the primary texture
        float grainStrength = u_grain * 0.25 * zoneMask;
        result += vec3(grainL) * grainStrength;

        // Chroma grain — very subtle color shift (10% of luminance grain)
        // Mimics slight dye coupler variation in color film
        float chromaStrength = grainStrength * 0.1;
        result.r += grainCr * chromaStrength;
        result.b += grainCb * chromaStrength;

        result = clamp(result, 0.0, 1.0);
    }

    fragColor = vec4(result, 1.0);
}`;

export const FRAG_BLUE_NOISE = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_texture;
uniform sampler2D u_blueNoise;
uniform vec2 u_resolution;
uniform vec2 u_noiseSize;
uniform float u_threshold;
uniform float u_scale;
uniform int u_colorMode;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_colorLevels;
uniform sampler2D u_gradientMap;
uniform int u_useGradientMap;
uniform float u_zoom;
uniform vec2 u_panOffset;
out vec4 fragColor;

void main(){
    vec2 zoomedUV = (v_uv - 0.5) / u_zoom + 0.5 + u_panOffset;
    if(zoomedUV.x < 0.0 || zoomedUV.x > 1.0 || zoomedUV.y < 0.0 || zoomedUV.y > 1.0){
        fragColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
    }
    vec4 src = texture(u_texture, zoomedUV);
    float lum = dot(src.rgb, vec3(0.299, 0.587, 0.114));

    vec2 noiseUV = fract(zoomedUV * u_resolution / (u_noiseSize * u_scale));
    float noise = texture(u_blueNoise, noiseUV).r;

    vec3 result;
    if(u_colorMode == 0){
        float dithered = step(noise, lum + u_threshold - 0.5);
        result = vec3(dithered);
    } else if(u_colorMode == 1){
        vec3 noiseVec = vec3(
            texture(u_blueNoise, noiseUV).r,
            texture(u_blueNoise, noiseUV + vec2(0.333, 0.0)).r,
            texture(u_blueNoise, noiseUV + vec2(0.666, 0.0)).r
        );
        result = floor(src.rgb * u_colorLevels + noiseVec - 0.5) / u_colorLevels;
        result = clamp(result, 0.0, 1.0);
    } else if(u_colorMode == 2){
        float dithered = step(noise, lum + u_threshold - 0.5);
        result = mix(u_color1, u_color2, dithered);
    } else {
        // Original Colors: noise pattern modulates brightness of source
        float pattern = step(noise, lum + u_threshold - 0.5);
        result = src.rgb * (0.35 + 0.65 * pattern);
    }

    if(u_useGradientMap == 1){
        float finalLum = dot(result, vec3(0.299, 0.587, 0.114));
        result = texture(u_gradientMap, vec2(finalLum, 0.5)).rgb;
    }

    fragColor = vec4(result, 1.0);
}`;
