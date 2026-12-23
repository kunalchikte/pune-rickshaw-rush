// The road is a straight line in the maths. This shader patch bends the picture,
// so the city curves and dips without making the driving code complicated.
import * as THREE from 'three';
export const bendU = { value: new THREE.Vector2() };
export function bend(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBend = bendU;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      mvPosition.xy += uBend * mvPosition.z * mvPosition.z;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return mat;
}
