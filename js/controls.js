export class OrbitControls {
    constructor(element, camera) {
        this.el = element;
        this.camera = camera;
        this.dragging = false;
        this.lastX = 0;
        this.lastY = 0;
        this.sensitivity = 0.005;
        this.zoomSpeed = 0.1;

        this.el.addEventListener('mousedown', e => this.onDown(e));
        this.el.addEventListener('mousemove', e => this.onMove(e));
        this.el.addEventListener('mouseup', () => this.dragging = false);
        this.el.addEventListener('mouseleave', () => this.dragging = false);
        this.el.addEventListener('wheel', e => this.onWheel(e), { passive: false });

        this.el.addEventListener('touchstart', e => this.onTouchStart(e), { passive: false });
        this.el.addEventListener('touchmove', e => this.onTouchMove(e), { passive: false });
        this.el.addEventListener('touchend', () => this.dragging = false);

        this._pinchDist = 0;
    }

    onDown(e) {
        this.dragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
    }

    onMove(e) {
        if (!this.dragging) return;
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.camera.orbitY += dx * this.sensitivity;
        this.camera.orbitX += dy * this.sensitivity;
        this.camera.orbitX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.camera.orbitX));
        this.lastX = e.clientX;
        this.lastY = e.clientY;
    }

    onWheel(e) {
        e.preventDefault();
        this.camera.distance *= 1 + Math.sign(e.deltaY) * this.zoomSpeed;
        this.camera.distance = Math.max(0.5, Math.min(20, this.camera.distance));
    }

    onTouchStart(e) {
        if (e.touches.length === 1) {
            this.dragging = true;
            this.lastX = e.touches[0].clientX;
            this.lastY = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            this._pinchDist = Math.sqrt(dx * dx + dy * dy);
        }
    }

    onTouchMove(e) {
        if (e.touches.length === 1 && this.dragging) {
            e.preventDefault();
            const dx = e.touches[0].clientX - this.lastX;
            const dy = e.touches[0].clientY - this.lastY;
            this.camera.orbitY += dx * this.sensitivity;
            this.camera.orbitX += dy * this.sensitivity;
            this.camera.orbitX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.camera.orbitX));
            this.lastX = e.touches[0].clientX;
            this.lastY = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const delta = this._pinchDist - dist;
            this.camera.distance *= 1 + delta * 0.005;
            this.camera.distance = Math.max(0.5, Math.min(20, this.camera.distance));
            this._pinchDist = dist;
        }
    }
}
