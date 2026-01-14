// Helper to normalize the renderer string
const normalizeRenderer = (renderer) => {
    if (!renderer) return 'unknown_renderer';
    let normalized = renderer
        .toLowerCase()
        .replace(/angle/g, '') // Remove ANGLE wrapper word only
        .replace(/google inc\./g, '') // Remove generic Google vendor
        .replace(/microsoft/g, '') // Remove "Microsoft" (common in wrappers)
        .replace(/direct3d\d*/g, '') // Remove Direct3D version
        .replace(/vs_\d_\d/g, '') // Remove shader versions
        .replace(/ps_\d_\d/g, '')
        .replace(/[\(\),]/g, ' ') // Replace punctuation with space
        .replace(/\s+/g, ' ') // Collapse whitespace
        .trim();

    return normalized || 'unknown_renderer';
};

const getCanvasFingerprint = () => {
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 200;
        canvas.height = 50;

        // Text with likely common font, but complex enough to trigger rendering differences
        ctx.textBaseline = "top";
        ctx.font = "14px 'Arial'";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#f60";
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = "#069";
        ctx.fillText("Browser Fingerprint 1.0", 2, 15);
        ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
        ctx.fillText("Browser Fingerprint 1.0", 4, 17);

        return canvas.toDataURL();
    } catch (e) {
        return null;
    }
};

const getScreenInfo = () => {
    return [
        window.screen.width,
        window.screen.height,
        window.screen.colorDepth,
        window.devicePixelRatio,
        navigator.hardwareConcurrency || 4, // CPU Cores
        Intl.DateTimeFormat().resolvedOptions().timeZone // Timezone
    ].join('|');
};

const generateGpuUUID = async () => {
    try {
        // --- GPU FINGERPRINT (Volatile across browsers) ---
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

        let gpuData = "no_webgl";
        let rawDataValues = "N/A";
        let normalizedGpu = "N/A";

        if (gl) {
            const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
            if (debugInfo) {
                const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
                const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);

                normalizedGpu = normalizeRenderer(renderer);
                const normalizedVendor = normalizeRenderer(vendor);

                gpuData = [normalizedVendor, normalizedGpu].join('|');

                rawDataValues = [
                    vendor,
                    renderer,
                    gl.getParameter(gl.VERSION),
                    gl.getParameter(gl.SHADING_LANGUAGE_VERSION)
                ].join('|');
            }
        }

        // --- STABLE FINGERPRINT (Pure Hardware/OS Info) ---
        // REMOVED Canvas Fingerprint: It varies too much between Hardware vs Software rendering.
        // We now rely ONLY on rigid OS/Hardware signals.
        const stableComponents = [
            window.screen.width,
            window.screen.height,
            window.screen.colorDepth,
            navigator.hardwareConcurrency || 'unknown',
            // navigator.deviceMemory is Chrome-only, removed to ensure Firefox match
            navigator.platform, // e.g. Win32
            navigator.language.split('-')[0], // e.g. "en" (ignoring region usually safe)
            Intl.DateTimeFormat().resolvedOptions().timeZone
        ];

        const stableData = stableComponents.join('||');

        // --- DEBUG LOGGING ---
        console.group('🛡️ Identity Generation Debug');

        console.groupCollapsed('1. Cross-Browser Stable ID Components');
        console.table({
            'Screen Width': stableComponents[0],
            'Screen Height': stableComponents[1],
            'Color Depth': stableComponents[2],
            'CPU Cores': stableComponents[3],
            'Platform': stableComponents[4],
            'Language': stableComponents[5],
            'Timezone': stableComponents[6]
        });
        console.log('🔗 Pre-Hash String:', stableData);
        console.groupEnd();

        console.groupCollapsed('2. GPU Volatile ID Components');
        console.log('Vendor (Raw):', gl ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_VENDOR_WEBGL) : 'N/A');
        console.log('Renderer (Raw):', gl ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) : 'N/A');
        console.log('⬇️ Normalization ⬇️');
        console.log('Normalized Data:', gpuData);
        console.groupEnd();

        // Hash functions with debug capabilities
        const hash = async (str, label = null) => {
            if (label) console.groupCollapsed(`🛠️ Hashing Process for: ${label}`);

            // Step 1: Input
            if (label) console.log('Step 1: Raw Input String', str);

            // Step 2: Encode to Buffer
            const encoder = new TextEncoder();
            const data = encoder.encode(str);
            const buffer = await crypto.subtle.digest('SHA-256', data);

            // Step 3: Convert to Array
            const hashArray = Array.from(new Uint8Array(buffer));
            if (label) console.log('Step 2: SHA-256 Buffer (First 16 bytes)', hashArray.slice(0, 16));

            // Step 4: Convert to Hex
            const hex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
            if (label) console.log('Step 3: Full Hex String', hex);

            // Step 5: Format as UUID
            const uuid = `${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20, 32)}`;
            if (label) console.log('Step 4: Formatted UUID', uuid);

            if (label) console.groupEnd();
            return uuid;
        };

        // We explicitly label the 'Stable ID' hash call to trigger the logs
        const gpuUuid = await hash(gpuData, 'Volatile GPU ID');
        const stableUuid = await hash(stableData, 'Stable Cross-Browser ID');

        console.log('✅ Final Stable ID:', stableUuid);
        console.log('⚠️ Final GPU ID:', gpuUuid);
        console.groupEnd();

        return {
            gpuUuid,
            stableUuid,
            rawData: rawDataValues,
            normalized: normalizedGpu
        };

    } catch (e) {
        console.error("UUID Gen Error:", e);
        return null;
    }
};