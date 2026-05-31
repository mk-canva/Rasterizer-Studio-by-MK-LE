export const PRESETS = {
    ascii: [
        {
            name: "Original Colors",
            params: { cellSize: 12, charSet: 0, colorMode: 3, fgColor: [1.0, 1.0, 1.0], bgColor: [1.0, 1.0, 1.0], invert: 0, brightness: 1.2, contrast: 1.0, saturation: 2.99, colorLimiter: 15 }
        },
        {
            name: "Classic Terminal",
            params: { cellSize: 8, charSet: 0, colorMode: 0, fgColor: [0.0, 1.0, 0.0], bgColor: [0.0, 0.05, 0.0], invert: 0, brightness: 1.0, contrast: 1.0, saturation: 1.0, colorLimiter: 0 }
        },
        {
            name: "Typewriter",
            params: { cellSize: 10, charSet: 1, colorMode: 0, fgColor: [0.15, 0.1, 0.05], bgColor: [0.95, 0.92, 0.84], invert: 0, brightness: 1.0, contrast: 1.2, saturation: 0.5, colorLimiter: 0 }
        },
        {
            name: "Matrix Rain",
            params: { cellSize: 6, charSet: 2, colorMode: 0, fgColor: [0.0, 0.8, 0.2], bgColor: [0.0, 0.0, 0.0], invert: 1, brightness: 1.0, contrast: 1.0, saturation: 1.0, colorLimiter: 0 }
        },
        {
            name: "Color ASCII",
            params: { cellSize: 8, charSet: 0, colorMode: 1, fgColor: [1.0, 1.0, 1.0], bgColor: [0.0, 0.0, 0.0], invert: 0, brightness: 1.0, contrast: 1.0, saturation: 1.0, colorLimiter: 0 }
        },
        {
            name: "Amber Monitor",
            params: { cellSize: 7, charSet: 0, colorMode: 0, fgColor: [1.0, 0.75, 0.0], bgColor: [0.1, 0.05, 0.0], invert: 0, brightness: 1.0, contrast: 1.0, saturation: 1.0, colorLimiter: 0 }
        },
        {
            name: "Blueprint",
            params: { cellSize: 6, charSet: 1, colorMode: 2, fgColor: [0.9, 0.95, 1.0], bgColor: [0.05, 0.1, 0.3], invert: 0, brightness: 1.0, contrast: 1.0, saturation: 1.0, colorLimiter: 0 }
        },
        {
            name: "High Contrast",
            params: { cellSize: 10, charSet: 0, colorMode: 0, fgColor: [1.0, 1.0, 1.0], bgColor: [0.0, 0.0, 0.0], invert: 0, brightness: 1.3, contrast: 2.0, saturation: 1.0, colorLimiter: 0 }
        },
        {
            name: "Posterized Color",
            params: { cellSize: 16, charSet: 2, colorMode: 3, fgColor: [1.0, 1.0, 1.0], bgColor: [1.0, 1.0, 1.0], invert: 0, brightness: 1.1, contrast: 1.0, saturation: 1.2, colorLimiter: 8 }
        },
        {
            name: "Large Blocks",
            params: { cellSize: 32, charSet: 3, colorMode: 3, fgColor: [1.0, 1.0, 1.0], bgColor: [1.0, 1.0, 1.0], invert: 0, brightness: 1.0, contrast: 1.0, saturation: 1.0, colorLimiter: 6 }
        }
    ],
    dither: [
        {
            name: "1-Bit Classic",
            params: { matrixSize: 6, colorLevels: 1, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], scale: 1.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "Retro 4-Color",
            params: { matrixSize: 5, colorLevels: 3, colorMode: 1, color1: [0, 0, 0], color2: [1, 1, 1], scale: 2.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "Game Boy",
            params: { matrixSize: 5, colorLevels: 3, colorMode: 2, color1: [0.06, 0.22, 0.06], color2: [0.6, 0.74, 0.06], scale: 2.0, contrast: 1.2, brightness: 1.0, saturation: 0.8, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "Newspaper",
            params: { matrixSize: 6, colorLevels: 1, colorMode: 0, color1: [0.1, 0.08, 0.05], color2: [0.95, 0.93, 0.88], scale: 1.0, contrast: 1.3, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "Pixel Art",
            params: { matrixSize: 0, colorLevels: 4, colorMode: 1, color1: [0, 0, 0], color2: [1, 1, 1], scale: 3.0, contrast: 1.2, brightness: 1.0, saturation: 1.2, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "Smooth Large",
            params: { matrixSize: 6, colorLevels: 4, colorMode: 1, color1: [0, 0, 0], color2: [1, 1, 1], scale: 8.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.7, noiseBlend: 0.0 }
        },
        {
            name: "Organic Dither",
            params: { matrixSize: 6, colorLevels: 1, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], scale: 3.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.3, noiseBlend: 0.5 }
        },
        {
            name: "Stochastic B&W",
            params: { matrixSize: 6, colorLevels: 1, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], scale: 2.0, contrast: 1.1, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 1.0 }
        },
        {
            name: "Checker B&W",
            params: { matrixSize: 2, colorLevels: 1, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], scale: 2.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "Diagonal Lines",
            params: { matrixSize: 1, colorLevels: 1, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], scale: 2.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "16x16 Fine",
            params: { matrixSize: 7, colorLevels: 1, colorMode: 1, color1: [0, 0, 0], color2: [1, 1, 1], scale: 1.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 0.0 }
        },
        {
            name: "CGA Palette",
            params: { matrixSize: 4, colorLevels: 3, colorMode: 1, color1: [0, 0, 0], color2: [1, 1, 1], scale: 3.0, contrast: 1.0, brightness: 1.0, saturation: 1.0, smoothing: 0.0, noiseBlend: 0.0 }
        }
    ],
    halftone: [
        {
            name: "Classic Dots",
            params: { dotSize: 8, angle: 0.785, shape: 0, colorMode: 0, dotColor: [0, 0, 0], bgColor: [1, 1, 1], contrast: 1.2, saturation: 1.0, brightness: 1.0 }
        },
        {
            name: "Pop Art",
            params: { dotSize: 12, angle: 0.52, shape: 0, colorMode: 1, dotColor: [0, 0, 0], bgColor: [1, 1, 1], contrast: 1.5, saturation: 1.0, brightness: 1.0 }
        },
        {
            name: "Square Grid",
            params: { dotSize: 6, angle: 0.0, shape: 1, colorMode: 0, dotColor: [0.1, 0.1, 0.1], bgColor: [0.95, 0.95, 0.95], contrast: 1.0, saturation: 1.0, brightness: 1.0 }
        },
        {
            name: "Diamond Pattern",
            params: { dotSize: 10, angle: 0.0, shape: 2, colorMode: 0, dotColor: [0.0, 0.0, 0.3], bgColor: [0.9, 0.9, 1.0], contrast: 1.1, saturation: 1.0, brightness: 1.0 }
        },
        {
            name: "Fine Print",
            params: { dotSize: 4, angle: 0.262, shape: 3, colorMode: 0, dotColor: [0.05, 0.05, 0.05], bgColor: [1, 0.98, 0.95], contrast: 1.3, saturation: 1.0, brightness: 1.0 }
        },
        {
            name: "Comic Book",
            params: { dotSize: 15, angle: 0.785, shape: 0, colorMode: 1, dotColor: [0, 0, 0], bgColor: [1, 1, 0.9], contrast: 1.8, saturation: 1.2, brightness: 1.0 }
        },
        {
            name: "Vivid Colors",
            params: { dotSize: 6, angle: 0.785, shape: 3, colorMode: 2, dotColor: [0, 0, 0], bgColor: [1, 1, 1], contrast: 1.4, saturation: 1.5, brightness: 1.1, grain: 0 }
        },
        {
            name: "Grainy",
            params: { dotSize: 8, angle: 0.785, shape: 0, colorMode: 2, dotColor: [0, 0, 0], bgColor: [1, 1, 1], contrast: 1.3, saturation: 1.4, brightness: 1.1, grain: 0.7 }
        },
        {
            name: "Full Noise",
            params: { dotSize: 8, angle: 0.0, shape: 0, colorMode: 2, dotColor: [0, 0, 0], bgColor: [1, 1, 1], contrast: 1.5, saturation: 1.5, brightness: 1.1, grain: 1.0 }
        }
    ],
    cmyk: [
        {
            name: "MK Look 1",
            params: { dotSize: 11, dotGrain: 1.0, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 3.15, saturation: 1.7, brightness: 1.5, grain: 1.0, outputSaturation: 0.8, outputBrightness: 1.25, showChannels: 0 }
        },
        {
            name: "MK Look 2",
            params: { dotSize: 2, dotGrain: 1.0, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 0.7, saturation: 1.15, brightness: 1.2, grain: 1.0, outputSaturation: 0.55, outputBrightness: 3.0, showChannels: 0 }
        },
        {
            name: "Vivid Print",
            params: { dotSize: 6, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 1.3, saturation: 1.5, brightness: 1.1, dotGain: 0.0, showChannels: 0 }
        },
        {
            name: "Vintage Print",
            params: { dotSize: 10, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 0.85, saturation: 0.8, brightness: 1.0, dotGain: 0.1, showChannels: 0 }
        },
        {
            name: "Overprint",
            params: { dotSize: 8, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 1.2, saturation: 1.0, brightness: 1.0, dotGain: 0.15, showChannels: 0 }
        },
        {
            name: "Large Rosette",
            params: { dotSize: 16, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 1.0, saturation: 1.0, brightness: 1.0, dotGain: 0.05, showChannels: 0 }
        },
        {
            name: "Neon Pop",
            params: { dotSize: 8, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 1.5, saturation: 2.0, brightness: 1.2, dotGain: 0.0, showChannels: 0 }
        },
        {
            name: "Newsprint",
            params: { dotSize: 5, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 1.1, saturation: 1.0, brightness: 1.0, dotGain: 0.08, grain: 0.0, showChannels: 0 }
        },
        {
            name: "Grainy CMYK",
            params: { dotSize: 6, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 1.3, saturation: 1.4, brightness: 1.1, dotGain: 0.0, grain: 0.7, showChannels: 0 }
        },
        {
            name: "Noise Rough",
            params: { dotSize: 8, cAngle: 0.262, mAngle: 1.309, yAngle: 1.571, kAngle: 0.785, contrast: 1.4, saturation: 1.5, brightness: 1.2, dotGain: 0.0, grain: 1.0, showChannels: 0 }
        }
    ],
    blueNoise: [
        {
            name: "Smooth Dither",
            params: { threshold: 0.5, scale: 1.0, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], colorLevels: 2 }
        },
        {
            name: "High Contrast",
            params: { threshold: 0.6, scale: 1.0, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], colorLevels: 2 }
        },
        {
            name: "Color Dither",
            params: { threshold: 0.5, scale: 1.0, colorMode: 1, color1: [0, 0, 0], color2: [1, 1, 1], colorLevels: 4 }
        },
        {
            name: "Warm Tones",
            params: { threshold: 0.5, scale: 1.5, colorMode: 2, color1: [0.15, 0.05, 0.0], color2: [1.0, 0.85, 0.6], colorLevels: 2 }
        },
        {
            name: "Cool Tones",
            params: { threshold: 0.45, scale: 1.5, colorMode: 2, color1: [0.0, 0.05, 0.2], color2: [0.7, 0.85, 1.0], colorLevels: 2 }
        },
        {
            name: "Zoomed Pattern",
            params: { threshold: 0.5, scale: 3.0, colorMode: 0, color1: [0, 0, 0], color2: [1, 1, 1], colorLevels: 2 }
        }
    ]
};

export const GRADIENT_MAPS = {
    "None": null,
    "Sunset": [[0, [10, 0, 30]], [0.3, [180, 30, 60]], [0.6, [255, 140, 50]], [1, [255, 240, 180]]],
    "Ocean": [[0, [0, 10, 40]], [0.3, [0, 60, 120]], [0.7, [30, 170, 200]], [1, [200, 240, 255]]],
    "Fire": [[0, [0, 0, 0]], [0.2, [120, 0, 0]], [0.5, [255, 80, 0]], [0.8, [255, 200, 0]], [1, [255, 255, 200]]],
    "Neon": [[0, [0, 0, 0]], [0.25, [100, 0, 200]], [0.5, [0, 200, 200]], [0.75, [0, 255, 100]], [1, [255, 255, 255]]],
    "Sepia": [[0, [30, 20, 10]], [0.5, [160, 120, 80]], [1, [240, 220, 190]]],
    "Infrared": [[0, [0, 0, 50]], [0.3, [50, 0, 150]], [0.6, [200, 0, 100]], [1, [255, 255, 0]]],
    "Cyberpunk": [[0, [5, 0, 20]], [0.3, [80, 0, 120]], [0.6, [255, 0, 100]], [1, [0, 255, 255]]],
    "Forest": [[0, [5, 15, 5]], [0.3, [20, 80, 20]], [0.7, [80, 180, 50]], [1, [200, 240, 180]]],
    "Vintage": [[0, [40, 30, 25]], [0.4, [140, 100, 70]], [0.7, [200, 170, 130]], [1, [235, 220, 200]]],
    "Bubblegum": [[0, [30, 0, 40]], [0.3, [200, 50, 120]], [0.6, [255, 130, 180]], [1, [255, 220, 240]]],
    "Midnight": [[0, [5, 5, 20]], [0.3, [20, 20, 80]], [0.6, [60, 50, 140]], [1, [180, 170, 255]]],
    "Peach Fuzz": [[0, [50, 25, 20]], [0.3, [180, 100, 80]], [0.6, [255, 180, 150]], [1, [255, 235, 220]]],
    "Mango Tango": [[0, [40, 10, 0]], [0.25, [200, 60, 0]], [0.5, [255, 150, 30]], [0.75, [255, 210, 80]], [1, [255, 250, 200]]],
    "Lavender Haze": [[0, [15, 5, 30]], [0.3, [90, 40, 140]], [0.6, [170, 120, 210]], [1, [230, 210, 255]]],
    "Duotone Blue": [[0, [10, 10, 40]], [0.5, [30, 80, 180]], [1, [200, 230, 255]]],
    "Duotone Pink": [[0, [40, 5, 25]], [0.5, [220, 50, 120]], [1, [255, 220, 240]]],
    "Emerald": [[0, [0, 15, 10]], [0.3, [0, 80, 50]], [0.6, [30, 180, 100]], [1, [180, 255, 200]]],
    "Candy": [[0, [20, 0, 40]], [0.25, [180, 30, 120]], [0.5, [255, 100, 80]], [0.75, [255, 200, 60]], [1, [255, 255, 200]]],
    "Ice": [[0, [10, 15, 30]], [0.3, [40, 80, 160]], [0.6, [140, 200, 230]], [1, [240, 250, 255]]],
    "Terracotta": [[0, [30, 15, 10]], [0.3, [140, 60, 30]], [0.6, [210, 130, 80]], [1, [245, 220, 190]]],
    "Moody": [[0, [5, 5, 10]], [0.3, [40, 30, 60]], [0.6, [100, 70, 90]], [1, [200, 180, 190]]]
};
