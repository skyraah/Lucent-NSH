// 线性径向衰减 + 物理像素 Jimenez IGN 抖动着色器：
// 在浮点阶段先乘以 strength 再叠加 ±0.5/255 量化抖动，圆外严格输出全透明避免方形噪点。
export const DITHERED_RADIAL_WGSL = `
struct Uniforms {
    color: vec4f,
    strength: f32,
};

fn shade(uv: vec2f) -> vec4f {
    let d = distance(uv, vec2f(0.5, 0.5)) * 2.0;
    let f = clamp(1.0 - d, 0.0, 1.0);
    let a = uniforms.color.a * uniforms.strength * f;
    if (a <= 0.0001) {
        return vec4f(0.0, 0.0, 0.0, 0.0);
    }
    let px = floor(uv * nsh.size * nsh.scale);
    let n = fract(52.9829189 * fract(dot(px, vec2f(0.06711056, 0.00583715)))) - 0.5;
    let da = clamp(a + n / 255.0, 0.0, 1.0);
    return vec4f(uniforms.color.rgb, da);
}
`;

// 玻璃抖动底色膜着色器：叠在原生 backdropFilter 之上，
// 在物理像素坐标施加 ±1/255 零均值 Jimenez IGN 抖动跨过 8-bit 量化死区，
// 打散深色 90% 高不透明玻璃透出背景时因红绿通道错位舍入产生的偏粉色带。
// 这里不读取 nsh.time，静态画面只会光栅化一次并缓存为纹理。
export const DITHERED_GLASS_TINT_WGSL = `
struct Uniforms {
    tint: vec4f,
    fade: f32,
};

fn shade(uv: vec2f) -> vec4f {
    let a = uniforms.tint.a * clamp(uniforms.fade, 0.0, 1.0);
    if (a <= 0.0001) {
        return vec4f(0.0, 0.0, 0.0, 0.0);
    }
    let px = floor(uv * nsh.size * nsh.scale);
    let u = fract(52.9829189 * fract(dot(px, vec2f(0.06711056, 0.00583715))));
    let jitter = (u * 2.0 - 1.0) * clamp(uniforms.fade, 0.0, 1.0) / 255.0;
    let rgb = clamp(uniforms.tint.rgb + vec3f(jitter), vec3f(0.0), vec3f(1.0));
    return vec4f(rgb, a);
}
`;
