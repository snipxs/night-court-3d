export const vertexShaderSource = `
    attribute vec3 a_Position;
    attribute vec3 a_Normal;
    attribute vec2 a_TexCoord;

    uniform mat4 u_Model;
    uniform mat4 u_ViewProjection;
    varying vec3 v_Position;
    varying vec3 v_Normal;
    varying vec2 v_TexCoord;

    void main() {
        vec4 world = u_Model * vec4(a_Position, 1.0);
        gl_Position = u_ViewProjection * world;
        v_Position = world.xyz;
        v_Normal = (u_Model * vec4(a_Normal, 0.0)).xyz;
        v_TexCoord = a_TexCoord;
    }
`;

export const fragmentShaderSource = `
    precision mediump float;

    uniform sampler2D u_Texture;
    uniform vec3 u_Eye;
    uniform vec3 u_Tint;
    uniform float u_Lighting;
    uniform float u_Opacity;
    varying vec3 v_Position;
    varying vec3 v_Normal;
    varying vec2 v_TexCoord;

    void main() {
        vec4 surface = texture2D(u_Texture, v_TexCoord);
        vec3 normal = normalize(v_Normal);
        vec3 light = normalize(vec3(-0.4, 0.9, 0.45));
        vec3 eye = normalize(u_Eye - v_Position);
        float diffuse = max(dot(normal, light), 0.0);
        float edge = pow(1.0 - max(dot(normal, eye), 0.0), 2.0);
        float gloss = pow(max(dot(normal, normalize(eye + light)), 0.0), 25.0);
        vec2 courtOffset = vec2(v_Position.x / 17.0, (v_Position.z + 16.0) / 30.0);
        float wash = 1.0 - min(dot(courtOffset, courtOffset), 1.0);
        vec3 shaded = surface.rgb * u_Tint
            * (vec3(0.45, 0.39, 0.57) + diffuse * vec3(0.51, 0.42, 0.36) + wash * 0.18)
            + vec3(1.0, 0.71, 0.52) * gloss * 0.14
            + vec3(0.36, 0.23, 0.61) * edge * 0.22;
        gl_FragColor = vec4(mix(surface.rgb * u_Tint, shaded, u_Lighting), surface.a * u_Opacity);
    }
`;
