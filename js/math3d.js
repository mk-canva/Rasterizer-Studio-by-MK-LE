export const Mat4 = {
    create() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },

    perspective(fov, aspect, near, far) {
        const f = 1.0 / Math.tan(fov / 2), nf = 1 / (near - far);
        const m = new Float32Array(16);
        m[0] = f / aspect; m[5] = f; m[10] = (far + near) * nf; m[11] = -1;
        m[14] = 2 * far * near * nf;
        return m;
    },

    lookAt(eye, center, up) {
        const m = new Float32Array(16);
        let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
        let len = 1 / (Math.sqrt(zx * zx + zy * zy + zz * zz) || 1);
        zx *= len; zy *= len; zz *= len;
        let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
        len = 1 / (Math.sqrt(xx * xx + xy * xy + xz * xz) || 1);
        xx *= len; xy *= len; xz *= len;
        const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
        m[0] = xx; m[1] = yx; m[2] = zx;
        m[4] = xy; m[5] = yy; m[6] = zy;
        m[8] = xz; m[9] = yz; m[10] = zz;
        m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
        m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
        m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
        m[15] = 1;
        return m;
    },

    multiply(a, b) {
        const m = new Float32Array(16);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            m[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
        }
        return m;
    },

    rotateX(m, angle) {
        const s = Math.sin(angle), c = Math.cos(angle);
        const r = Mat4.create();
        r[5] = c; r[6] = s; r[9] = -s; r[10] = c;
        return Mat4.multiply(m, r);
    },

    rotateY(m, angle) {
        const s = Math.sin(angle), c = Math.cos(angle);
        const r = Mat4.create();
        r[0] = c; r[2] = -s; r[8] = s; r[10] = c;
        return Mat4.multiply(m, r);
    },

    rotateZ(m, angle) {
        const s = Math.sin(angle), c = Math.cos(angle);
        const r = Mat4.create();
        r[0] = c; r[1] = s; r[4] = -s; r[5] = c;
        return Mat4.multiply(m, r);
    },

    translate(m, v) {
        const t = Mat4.create();
        t[12] = v[0]; t[13] = v[1]; t[14] = v[2];
        return Mat4.multiply(m, t);
    },

    scale(m, v) {
        const s = Mat4.create();
        s[0] = v[0]; s[5] = v[1]; s[10] = v[2];
        return Mat4.multiply(m, s);
    },

    normalMatrix(m) {
        const n = new Float32Array(9);
        const a00 = m[0], a01 = m[1], a02 = m[2],
              a10 = m[4], a11 = m[5], a12 = m[6],
              a20 = m[8], a21 = m[9], a22 = m[10];
        const det = a00 * (a11 * a22 - a12 * a21) - a01 * (a10 * a22 - a12 * a20) + a02 * (a10 * a21 - a11 * a20);
        const id = 1.0 / det;
        n[0] = (a11 * a22 - a21 * a12) * id;
        n[1] = (a20 * a12 - a10 * a22) * id;
        n[2] = (a10 * a21 - a20 * a11) * id;
        n[3] = (a21 * a02 - a01 * a22) * id;
        n[4] = (a00 * a22 - a20 * a02) * id;
        n[5] = (a20 * a01 - a00 * a21) * id;
        n[6] = (a01 * a12 - a11 * a02) * id;
        n[7] = (a10 * a02 - a00 * a12) * id;
        n[8] = (a00 * a11 - a10 * a01) * id;
        return n;
    }
};
