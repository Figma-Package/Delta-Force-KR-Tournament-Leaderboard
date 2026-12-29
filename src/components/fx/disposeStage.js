/** 장면이 쥔 GPU 자원을 모두 돌려주고 캔버스를 뗍니다. */
export function disposeStage(renderer, scene) {
  scene.traverse((object) => {
    object.geometry?.dispose()
    object.shadow?.dispose()
    if (!object.material) return
    for (const value of Object.values(object.material)) if (value?.isTexture) value.dispose()
    object.material.dispose()
  })
  renderer.dispose()
  // 브라우저는 동시에 여는 WebGL 문맥 수를 제한하므로 GC를 기다리지 않습니다.
  renderer.forceContextLoss()
  renderer.domElement.remove()
}
