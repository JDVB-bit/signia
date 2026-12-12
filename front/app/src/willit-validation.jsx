import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import './willit-validation.css'

const ORIGINAL = '/.staging/models/willit-hand.glb'
const CORRECTED = '/.staging/models/willit-hand-threejs.glb'
const nativeConsoleError = console.error.bind(console)

export default function App() {
  const canvasRef = useRef(null)
  const runtime = useRef(null)
  const [modelInfo, setModelInfo] = useState(null)
  const [status, setStatus] = useState('Inicializando WebGL…')
  const [errors, setErrors] = useState([])
  const [fps, setFps] = useState(0)
  const [renderTimeMs, setRenderTimeMs] = useState(null)
  const [drawCalls, setDrawCalls] = useState(0)
  const [bend, setBend] = useState(0)
  const [asset, setAsset] = useState('original')
  const [animationPlaying, setAnimationPlaying] = useState(false)
  const [correctedAvailable, setCorrectedAvailable] = useState(false)

  const logError = useCallback((message) => {
    const entry = `${new Date().toLocaleTimeString()} ${String(message)}`
    setErrors((items) => [...items.slice(-39), entry])
    nativeConsoleError('[Willit validation]', message)
  }, [])

  useEffect(() => {
    const onError = (event) => logError(event.message || event.reason || 'Error no identificado')
    const originalError = console.error
    const originalWarn = console.warn
    const captureConsole = (level, original) => (...args) => {
      const message = args.map((item) => item instanceof Error ? item.stack || item.message : String(item)).join(' ')
      setErrors((items) => [...items.slice(-39), `${new Date().toLocaleTimeString()} console.${level}: ${message}`])
      original(...args)
    }
    console.error = captureConsole('error', originalError)
    console.warn = captureConsole('warn', originalWarn)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onError)

    const host = canvasRef.current
    let disposed = false
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#d7d2c9')
    scene.fog = new THREE.Fog('#d7d2c9', 7, 18)

    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 50)
    camera.position.set(0, 0.15, 4.8)

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.0
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFShadowMap
      host.appendChild(renderer.domElement)
      renderer.domElement.setAttribute('aria-label', 'Vista interactiva del modelo 3D local Willit')
    } catch (error) {
      setStatus(`WebGL no disponible: ${error.message}`)
      logError(error.stack || error.message)
      return () => {
        window.removeEventListener('error', onError)
        window.removeEventListener('unhandledrejection', onError)
      }
    }

    scene.add(new THREE.HemisphereLight('#fff5e6', '#5e5148', 2.15))
    const key = new THREE.DirectionalLight('#fff0dc', 3.1)
    key.position.set(-3, 4, 4)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    scene.add(key)
    const fill = new THREE.DirectionalLight('#d9e3ef', 1.25)
    fill.position.set(3, 1, -3)
    scene.add(fill)
    const rim = new THREE.DirectionalLight('#df986b', 1.5)
    rim.position.set(2, 3, 2)
    scene.add(rim)

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ color: '#392d27', opacity: 0.16 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -1.13
    floor.receiveShadow = true
    scene.add(floor)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.075
    controls.minDistance = 1.5
    controls.maxDistance = 7
    controls.target.set(0, 0, 0)

    let previousFrameTime = performance.now()
    let raf = 0
    let frames = 0
    let renderTimeTotal = 0
    let renderTimeFrames = 0
    let fpsStart = performance.now()
    const resize = () => {
      const width = Math.max(1, host.clientWidth)
      const height = Math.max(1, host.clientHeight)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const now = performance.now()
      const delta = Math.min((now - previousFrameTime) / 1000, 0.05)
      previousFrameTime = now
      controls.update()
      runtime.current?.mixer?.update(delta)
      const renderStarted = performance.now()
      renderer.render(scene, camera)
      renderTimeTotal += performance.now() - renderStarted
      renderTimeFrames += 1
      frames += 1
      if (now - fpsStart >= 3000) {
        setFps(Math.round((frames * 1000) / (now - fpsStart)))
        setRenderTimeMs(Number((renderTimeTotal / Math.max(renderTimeFrames, 1)).toFixed(2)))
        setDrawCalls(renderer.info.render.calls)
        frames = 0
        renderTimeTotal = 0
        renderTimeFrames = 0
        fpsStart = now
      }
    }
    tick()

    const loadModel = async (source) => {
      const modelUrl = source === 'original' ? ORIGINAL : CORRECTED
      const label = source === 'original' ? 'GLB original' : 'Copia corregida'
      setStatus(`Descargando ${label}…`)
      setModelInfo(null)
      setAnimationPlaying(false)
      setBend(0)
      if (runtime.current) {
        scene.remove(runtime.current.root)
        runtime.current.mixer?.stopAllAction()
        runtime.current.gltf?.scene.traverse((object) => {
          if (object.isMesh) {
            object.geometry.dispose()
            for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
              for (const value of Object.values(material)) if (value?.isTexture) value.dispose()
              material.dispose()
            }
          }
        })
        runtime.current = null
      }
      const started = performance.now()
      let bytes
      try {
        const response = await fetch(modelUrl, { cache: 'no-store' })
        if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText} al obtener ${modelUrl}`)
        const declaredBytes = Number(response.headers.get('content-length')) || null
        bytes = await response.arrayBuffer()
        const downloadedAt = performance.now()
        const loader = new GLTFLoader()
        const gltf = await loader.parseAsync(bytes, `${location.origin}/.staging/models/`)
        const parsedAt = performance.now()
        if (disposed) return

        const root = gltf.scene
        const box = new THREE.Box3().setFromObject(root)
        const size = box.getSize(new THREE.Vector3())
        const center = box.getCenter(new THREE.Vector3())
        const visualRoot = new THREE.Group()
        visualRoot.add(root)
        root.position.sub(center)
        const desiredHeight = 2.05
        visualRoot.scale.setScalar(desiredHeight / Math.max(size.x, size.y, size.z))
        scene.add(visualRoot)
        visualRoot.traverse((object) => {
          if (object.isMesh || object.isSkinnedMesh) {
            object.castShadow = true
            object.receiveShadow = true
          }
        })

        const meshes = []
        const materials = new Set()
        const textures = new Set()
        let vertices = 0
        let triangles = 0
        let morphTargets = 0
        root.traverse((object) => {
          if (!object.isMesh && !object.isSkinnedMesh) return
          meshes.push(object)
          const geometry = object.geometry
          vertices += geometry.attributes.position?.count || 0
          triangles += geometry.index ? geometry.index.count / 3 : (geometry.attributes.position?.count || 0) / 3
          morphTargets += Object.values(geometry.morphAttributes).reduce((sum, attrs) => sum + attrs.length, 0)
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            materials.add(material)
            for (const value of Object.values(material)) if (value?.isTexture) textures.add(value)
          }
        })
        const skinMeshes = meshes.filter((mesh) => mesh.isSkinnedMesh)
        const bones = new Set(skinMeshes.flatMap((mesh) => mesh.skeleton.bones))
        const indexBone = [...bones].find((bone) => /RightHandIndex1|index_01/i.test(bone.name))
        let indexSample = null
        if (indexBone) {
          for (const mesh of skinMeshes) {
            const jointIndex = mesh.skeleton.bones.indexOf(indexBone)
            const skinIndex = mesh.geometry.attributes.skinIndex
            const skinWeight = mesh.geometry.attributes.skinWeight
            if (jointIndex < 0 || !skinIndex || !skinWeight) continue
            for (let vertex = 0; vertex < skinIndex.count; vertex += 1) {
              let weight = 0
              for (let influence = 0; influence < skinIndex.itemSize; influence += 1) {
                if (skinIndex.getComponent(vertex, influence) === jointIndex) weight += skinWeight.getComponent(vertex, influence)
              }
              if (weight > 0.05) { indexSample = { mesh, vertex }; break }
            }
            if (indexSample) break
          }
        }
        const mixer = gltf.animations.length ? new THREE.AnimationMixer(root) : null
        const debugRendererInfo = renderer.getContext().getExtension('WEBGL_debug_renderer_info')
        runtime.current = {
          ...runtime.current,
          root: visualRoot,
          gltf,
          mixer,
          action: null,
          meshes,
          skinMeshes,
          bones: [...bones],
          indexBone,
          indexSample,
          originalIndexQuaternion: indexBone?.quaternion.clone() || null,
          rigResult: null,
          animationResult: null,
          info: { source, label, url: modelUrl },
        }

        const info = {
          label,
          bytes: bytes.byteLength,
          declaredBytes,
          downloadMs: Math.round(downloadedAt - started),
          parseMs: Math.round(parsedAt - downloadedAt),
          totalLoadMs: Math.round(parsedAt - started),
          meshes: meshes.length,
          skinnedMeshes: skinMeshes.length,
          vertices: Math.round(vertices),
          triangles: Math.round(triangles),
          materials: [...materials].map((material) => ({
            name: material.name || '(sin nombre)',
            type: material.type,
            map: Boolean(material.map),
            normalMap: Boolean(material.normalMap),
            roughnessMap: Boolean(material.roughnessMap),
            metalnessMap: Boolean(material.metalnessMap),
          })),
          materialCount: materials.size,
          textureCount: textures.size,
          textures: [...textures].map((texture) => ({
            name: texture.name || texture.image?.src?.split('/').pop() || '(embebida)',
            width: texture.image?.width || texture.source?.data?.width || null,
            height: texture.image?.height || texture.source?.data?.height || null,
            format: texture.format,
            colorSpace: texture.colorSpace,
          })),
          bones: [...bones].map((bone) => ({ name: bone.name, parent: bone.parent?.name || null })),
          indexBone: indexBone?.name || null,
          indexSampleAvailable: Boolean(indexSample),
          animationClips: gltf.animations.map((clip) => ({
            name: clip.name,
            duration: Number(clip.duration.toFixed(3)),
            tracks: clip.tracks.length,
            morphTracks: clip.tracks.filter((track) => /morphTargetInfluences/.test(track.name)).map((track) => track.name),
            boneTracks: clip.tracks.filter((track) => [...bones].some((bone) => track.name.includes(bone.name))).length,
            trackNames: clip.tracks.map((track) => track.name),
          })),
          morphTargets,
          renderer: renderer.capabilities.isWebGL2 ? 'WebGL 2' : 'WebGL 1',
          gpuRenderer: debugRendererInfo ? renderer.getContext().getParameter(debugRendererInfo.UNMASKED_RENDERER_WEBGL) : 'no divulgado',
        }
        setModelInfo(info)
        setStatus(`${label} cargado y renderizado con GLTFLoader.`)
        window.__willitValidation = {
          info,
          bend: (degrees) => { bendIndex(degrees); return runtime.current?.rigResult || null },
          testAnimation: () => testAnimation(),
        }
        console.info('[Willit validation] loaded', info)
      } catch (error) {
        if (disposed) return
        setStatus(`${label}: fallo de carga — ${error.message}`)
        logError(`${label} ${error.stack || error.message}`)
      }
    }

    runtime.current = { scene, camera, renderer, controls, loadModel, root: null }
    setStatus('WebGL listo; cargando el GLB original…')
    loadModel('original')

    fetch(CORRECTED, { method: 'HEAD', cache: 'no-store' })
      .then((response) => setCorrectedAvailable(response.ok))
      .catch(() => setCorrectedAvailable(false))

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      observer.disconnect()
      controls.dispose()
      renderer.dispose()
      host.replaceChildren()
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onError)
      console.error = originalError
      console.warn = originalWarn
    }
  }, [logError])

  const load = (which) => {
    setAsset(which)
    runtime.current?.loadModel(which)
  }

  const resetCamera = () => {
    const state = runtime.current
    if (!state) return
    state.camera.position.set(0, 0.15, 4.8)
    state.controls.target.set(0, 0, 0)
    state.controls.update()
  }

  const bendIndex = (value) => {
    const state = runtime.current
    const bone = state?.indexBone
    if (!bone || !state.originalIndexQuaternion) return
    const degrees = Number(value)
    const sample = state.indexSample
    let before = null
    if (sample) {
      bone.quaternion.copy(state.originalIndexQuaternion)
      state.root.updateMatrixWorld(true)
      for (const mesh of state.skinMeshes) mesh.skeleton.update()
      before = sample.mesh.localToWorld(sample.mesh.getVertexPosition(sample.vertex, new THREE.Vector3()).clone())
    }
    bone.quaternion.copy(state.originalIndexQuaternion)
    bone.rotateX(THREE.MathUtils.degToRad(degrees))
    state.root.updateMatrixWorld(true)
    for (const mesh of state.skinMeshes) mesh.skeleton.update()
    const after = sample ? sample.mesh.localToWorld(sample.mesh.getVertexPosition(sample.vertex, new THREE.Vector3()).clone()) : null
    const displacement = before && after ? before.distanceTo(after) : 0
    state.rigResult = { degrees, displacement, deformed: displacement > 1e-6 }
    setModelInfo((previous) => previous ? { ...previous, rigDeformation: state.rigResult } : previous)
    setBend(degrees)
  }

  const testAnimation = () => {
    const state = runtime.current
    if (!state?.mixer || !state.gltf.animations.length) return null
    const sample = state.indexSample
    const boneStates = state.bones.map((bone) => ({ bone, position: bone.position.clone(), quaternion: bone.quaternion.clone(), scale: bone.scale.clone() }))
    state.mixer.stopAllAction()
    boneStates.forEach(({ bone, position, quaternion, scale }) => { bone.position.copy(position); bone.quaternion.copy(quaternion); bone.scale.copy(scale) })
    state.root.updateMatrixWorld(true)
    for (const mesh of state.skinMeshes) mesh.skeleton.update()
    const before = sample ? sample.mesh.localToWorld(sample.mesh.getVertexPosition(sample.vertex, new THREE.Vector3()).clone()) : null
    const action = state.mixer.clipAction(state.gltf.animations[0])
    action.reset().play()
    state.mixer.update(Math.min(1.25, state.gltf.animations[0].duration / 2))
    state.root.updateMatrixWorld(true)
    for (const mesh of state.skinMeshes) mesh.skeleton.update()
    const after = sample ? sample.mesh.localToWorld(sample.mesh.getVertexPosition(sample.vertex, new THREE.Vector3()).clone()) : null
    const displacement = before && after ? before.distanceTo(after) : 0
    state.animationResult = { clip: state.gltf.animations[0].name, sampleDisplacement: displacement, deformed: displacement > 1e-6 }
    action.stop()
    boneStates.forEach(({ bone, position, quaternion, scale }) => { bone.position.copy(position); bone.quaternion.copy(quaternion); bone.scale.copy(scale) })
    state.mixer.stopAllAction()
    state.root.updateMatrixWorld(true)
    for (const mesh of state.skinMeshes) mesh.skeleton.update()
    setModelInfo((previous) => previous ? { ...previous, animationTest: state.animationResult } : previous)
    return state.animationResult
  }

  const toggleAnimation = () => {
    const state = runtime.current
    if (!state?.mixer || !state.gltf.animations.length) return
    if (animationPlaying) {
      state.mixer.stopAllAction()
      state.action = null
      setAnimationPlaying(false)
    } else {
      try {
        state.action = state.mixer.clipAction(state.gltf.animations[0])
        state.action.reset().play()
        setAnimationPlaying(true)
      } catch (error) {
        logError(`Playback de animación ${error.stack || error.message}`)
      }
    }
  }

  return (
    <main className="validation-page">
      <header className="validation-heading">
        <p className="eyebrow">SIGNIA · LABORATORIO LOCAL</p>
        <h1>Validación del modelo de mano Willit</h1>
        <p>Prueba aislada con React, Three.js {THREE.REVISION} y GLTFLoader. No forma parte de Inicio.</p>
      </header>

      <section className="validation-grid">
        <div className="viewer-column">
          <div className="viewer" ref={canvasRef}>
            <div className="viewer-hint">Arrastra para orbitar · rueda o pellizco para acercar</div>
            <div className="viewer-status" role="status" aria-live="polite">{status}</div>
          </div>
          <div className="controls" aria-label="Controles del modelo">
            <button type="button" onClick={() => load('original')} aria-pressed={asset === 'original'}>GLB original</button>
            <button type="button" onClick={() => load('corrected')} disabled={!correctedAvailable} aria-pressed={asset === 'corrected'}>
              Copia corregida {correctedAvailable ? '' : '(no creada)'}
            </button>
            <button type="button" onClick={toggleAnimation} disabled={!modelInfo?.animationClips.length}>
              {animationPlaying ? 'Detener clip' : 'Reproducir clip'}
            </button>
            <button type="button" onClick={testAnimation} disabled={!modelInfo?.animationClips.length}>Medir deformación del clip</button>
            <label className="bend-control">
              Flexión índice: {bend}°
              <input type="range" min="0" max="55" step="1" value={bend} disabled={!modelInfo?.indexBone} onChange={(event) => bendIndex(event.target.value)} />
            </label>
            <button type="button" onClick={resetCamera}>Recentrar vista</button>
          </div>
        </div>

        <aside className="diagnostics">
          <section>
            <h2>Estado y rendimiento</h2>
            <dl>
              <dt>FPS observado</dt><dd>{fps || 'midiendo…'}</dd>
              <dt>Render medio</dt><dd>{renderTimeMs === null ? 'midiendo…' : `${renderTimeMs} ms`}</dd>
              <dt>Draw calls</dt><dd>{drawCalls || '—'}</dd>
              <dt>Recurso activo</dt><dd>{modelInfo?.label || '—'}</dd>
              <dt>Peso servido</dt><dd>{modelInfo ? `${(modelInfo.bytes / 1024 / 1024).toFixed(2)} MiB` : '—'}</dd>
              <dt>Descarga / parseo</dt><dd>{modelInfo ? `${modelInfo.downloadMs} / ${modelInfo.parseMs} ms` : '—'}</dd>
              <dt>Renderer</dt><dd>{modelInfo?.renderer || '—'}</dd>
              <dt>GPU reportada</dt><dd>{modelInfo?.gpuRenderer || '—'}</dd>
            </dl>
          </section>
          <section>
            <h2>Geometría y rig</h2>
            <dl>
              <dt>Mallas / skinned</dt><dd>{modelInfo ? `${modelInfo.meshes} / ${modelInfo.skinnedMeshes}` : '—'}</dd>
              <dt>Vértices / triángulos</dt><dd>{modelInfo ? `${modelInfo.vertices.toLocaleString()} / ${modelInfo.triangles.toLocaleString()}` : '—'}</dd>
              <dt>Huesos únicos</dt><dd>{modelInfo ? modelInfo.bones.length : '—'}</dd>
              <dt>Hueso índice</dt><dd>{modelInfo?.indexBone || '—'}</dd>
              <dt>Morph targets</dt><dd>{modelInfo ? modelInfo.morphTargets : '—'}</dd>
              <dt>Flexión medida</dt><dd>{modelInfo?.rigDeformation ? `${modelInfo.rigDeformation.deformed ? 'deformó' : 'sin cambio'} · ${(modelInfo.rigDeformation.displacement * 1000).toFixed(2)} mm` : 'pendiente'}</dd>
              <dt>Clip medido</dt><dd>{modelInfo?.animationTest ? `${modelInfo.animationTest.deformed ? 'deformó' : 'sin cambio'} · ${(modelInfo.animationTest.sampleDisplacement * 1000).toFixed(2)} mm` : 'pendiente'}</dd>
            </dl>
          </section>
          <section>
            <h2>Materiales, texturas y clips</h2>
            {modelInfo ? (
              <>
                <p>{modelInfo.materialCount} materiales · {modelInfo.textureCount} texturas únicas</p>
                <ul className="detail-list">
                  {modelInfo.materials.map((material, index) => (
                    <li key={`${material.name}-${index}`}>
                      <strong>{material.name}</strong> · {material.type} · base {material.map ? 'sí' : 'no'} · normal {material.normalMap ? 'sí' : 'no'}
                    </li>
                  ))}
                  {modelInfo.textures.map((texture, index) => (
                    <li key={`${texture.name}-${index}`}>{texture.name}: {texture.width || '?'}×{texture.height || '?'}, colorSpace {texture.colorSpace || 'linear'}</li>
                  ))}
                  {modelInfo.animationClips.map((clip) => (
                    <li key={clip.name}>
                      {clip.name}: {clip.duration}s, {clip.tracks} tracks ({clip.boneTracks} hueso, {clip.morphTracks.length} morph)
                      <details><summary>Nombres de tracks ({clip.trackNames.length})</summary><ul>{clip.trackNames.map((name) => <li key={name}>{name}</li>)}</ul></details>
                    </li>
                  ))}
                </ul>
              </>
            ) : <p>Se mostrarán resultados cuando GLTFLoader termine.</p>}
          </section>
          <section className="error-panel">
            <h2>Errores y consola capturada ({errors.length})</h2>
            {errors.length ? <pre>{errors.join('\n')}</pre> : <p>Sin errores capturados.</p>}
          </section>
        </aside>
      </section>
      <p className="disclaimer">Los tiempos y FPS se miden en este navegador y equipo. No representan una medición de todos los móviles.</p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
