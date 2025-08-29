// src/pipelines/CRTShader.js

const FRAGMENT_SHADER = `
precision mediump float;

uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uTime;

varying vec2 v_tex_coord;

// --- 您可以在这里调整效果参数 ---
const float curvature = 0.08; // 屏幕弯曲度 (0.0 = 无弯曲)
const float scanline_intensity = 0.25; // 扫描线强度
const float vignette_intensity = 0.7; // 边缘变暗强度
const float noise_intensity = 0.06; // 噪点强度
const float flicker_intensity = 0.015; // 屏幕闪烁强度
// --------------------------------

// 随机函数，用于生成噪点
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
    vec2 uv = v_tex_coord;

    // 1. 桶形失真 (屏幕弯曲)
    vec2 centered_uv = uv - 0.5;
    float r2 = dot(centered_uv, centered_uv);
    uv = 0.5 + centered_uv * (1.0 - r2 * curvature);

    // 如果uv在弯曲后超出范围，则显示为黑色
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    vec4 color = texture2D(uMainSampler, uv);

    // 2. 扫描线
    float scanline = sin(uv.y * uResolution.y * 0.8) * scanline_intensity;
    color.rgb -= scanline;

    // 3. Vignette (边缘变暗)
    float vignette = (1.0 - length(centered_uv * 1.2)) * vignette_intensity;
    color.rgb = mix(color.rgb, color.rgb * (1.0 - vignette_intensity), 1.0 - smoothstep(0.0, 1.0, length(centered_uv * 1.4)));

    // 4. 噪点
    float noise = (random(uv + uTime) - 0.5) * noise_intensity;
    color.rgb += noise;

    // 5. 闪烁
    float flicker = (sin(uTime * 10.0) * 0.5 + 0.5) * flicker_intensity;
    color.rgb -= flicker;

    gl_FragColor = vec4(clamp(color.rgb, 0.0, 1.0), color.a);
}
`;

export default FRAGMENT_SHADER;
