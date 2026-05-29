export class OBJLoader {
    static parse(text) {
        const positions = [];
        const normals = [];
        const texcoords = [];
        const vertexData = [[], [], []];
        const indexMap = new Map();
        const indices = [];
        let vertexCount = 0;

        const lines = text.split('\n');
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;

            const parts = trimmed.split(/\s+/);
            const keyword = parts[0];

            if (keyword === 'v') {
                positions.push(parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3]));
            } else if (keyword === 'vn') {
                normals.push(parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3]));
            } else if (keyword === 'vt') {
                texcoords.push(parseFloat(parts[1]), parseFloat(parts[2] || 0));
            } else if (keyword === 'f') {
                const faceVerts = [];
                for (let i = 1; i < parts.length; i++) {
                    const key = parts[i];
                    if (indexMap.has(key)) {
                        faceVerts.push(indexMap.get(key));
                    } else {
                        const ptn = key.split('/');
                        const pi = (parseInt(ptn[0]) - 1) * 3;
                        vertexData[0].push(positions[pi], positions[pi + 1], positions[pi + 2]);

                        if (ptn[1] && ptn[1] !== '') {
                            const ti = (parseInt(ptn[1]) - 1) * 2;
                            vertexData[1].push(texcoords[ti], texcoords[ti + 1]);
                        } else {
                            vertexData[1].push(0, 0);
                        }

                        if (ptn[2]) {
                            const ni = (parseInt(ptn[2]) - 1) * 3;
                            vertexData[2].push(normals[ni], normals[ni + 1], normals[ni + 2]);
                        } else {
                            vertexData[2].push(0, 0, 0);
                        }

                        indexMap.set(key, vertexCount);
                        faceVerts.push(vertexCount);
                        vertexCount++;
                    }
                }
                for (let i = 1; i < faceVerts.length - 1; i++) {
                    indices.push(faceVerts[0], faceVerts[i], faceVerts[i + 1]);
                }
            }
        }

        if (normals.length === 0) {
            this.computeNormals(vertexData[0], vertexData[2], indices);
        }

        return {
            positions: new Float32Array(vertexData[0]),
            texcoords: new Float32Array(vertexData[1]),
            normals: new Float32Array(vertexData[2]),
            indices: new Uint32Array(indices),
            vertexCount: indices.length
        };
    }

    static computeNormals(positions, normals, indices) {
        const norms = new Array(positions.length).fill(0);
        for (let i = 0; i < indices.length; i += 3) {
            const i0 = indices[i] * 3, i1 = indices[i + 1] * 3, i2 = indices[i + 2] * 3;
            const ax = positions[i1] - positions[i0], ay = positions[i1 + 1] - positions[i0 + 1], az = positions[i1 + 2] - positions[i0 + 2];
            const bx = positions[i2] - positions[i0], by = positions[i2 + 1] - positions[i0 + 1], bz = positions[i2 + 2] - positions[i0 + 2];
            const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
            for (const idx of [i0, i1, i2]) {
                norms[idx] += nx; norms[idx + 1] += ny; norms[idx + 2] += nz;
            }
        }
        for (let i = 0; i < norms.length; i += 3) {
            const len = Math.sqrt(norms[i] ** 2 + norms[i + 1] ** 2 + norms[i + 2] ** 2) || 1;
            normals[i] = norms[i] / len;
            normals[i + 1] = norms[i + 1] / len;
            normals[i + 2] = norms[i + 2] / len;
        }
    }

    static computeBounds(positions) {
        let minX = Infinity, minY = Infinity, minZ = Infinity;
        let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
        for (let i = 0; i < positions.length; i += 3) {
            minX = Math.min(minX, positions[i]);
            minY = Math.min(minY, positions[i + 1]);
            minZ = Math.min(minZ, positions[i + 2]);
            maxX = Math.max(maxX, positions[i]);
            maxY = Math.max(maxY, positions[i + 1]);
            maxZ = Math.max(maxZ, positions[i + 2]);
        }
        const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
        const size = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
        return { center: [cx, cy, cz], size };
    }
}
