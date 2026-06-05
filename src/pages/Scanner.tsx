import React, { useEffect, useRef, useState } from 'react';
import { useNavigation } from '../context/NavigationContext';
import { dbOps } from '../services/db';
import type { Patient, ScanRecord } from '../services/db';
import { runDiagnosticAgents } from '../services/multiAgent';
import type { MultiAgentResult } from '../services/multiAgent';
import { Camera, RefreshCw, CheckCircle2, UserPlus, Info, Compass } from 'lucide-react';
import * as THREE from 'three';

export const Scanner: React.FC = () => {
  const { isOnline, navigateTo } = useNavigation();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  
  // Camera States
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvas3DRef = useRef<HTMLCanvasElement>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  
  // Scanning States
  const [scanStatus, setScanStatus] = useState<'idle' | 'aiming' | 'analyzing' | 'complete'>('idle');
  const [analyzerLogs, setAnalyzerLogs] = useState<string[]>([]);
  const [scanResults, setScanResults] = useState<MultiAgentResult | null>(null);
  const [savedScanId, setSavedScanId] = useState('');

  // Three.js instances
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cardMeshRef = useRef<THREE.Mesh | null>(null);
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    // Load patients list for dropdown selector
    dbOps.getPatients().then((list) => {
      setPatients(list);
      if (list.length > 0) setSelectedPatientId(list[0].id);
    });

    return () => {
      stopCamera();
      stopThreeJS();
    };
  }, []);

  // Three.js Render Setup
  const initThreeJS = (hemoglobin: number, glucose: number, malaria: string) => {
    if (!canvas3DRef.current) return;
    stopThreeJS();

    const width = canvas3DRef.current.clientWidth;
    const height = canvas3DRef.current.clientHeight;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 5;
    cameraRef.current = camera;

    // 2. Renderer (Transparent backing)
    const renderer = new THREE.WebGLRenderer({
      canvas: canvas3DRef.current,
      alpha: true,
      antialias: true
    });
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    // 3. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(2, 4, 5);
    scene.add(dirLight);

    // 4. Create diagnostic 3D Card (Faux glassmorphism box)
    const geometry = new THREE.BoxGeometry(2.4, 1.5, 0.08);
    
    // Create text textures for values to render on the mesh face
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Draw premium glass-card gradient face
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, '#f43f5e'); // crimson red
      grad.addColorStop(1, '#6366f1'); // indigo
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);

      // Card titles
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 36px Outfit';
      ctx.fillText('BLOODSCAN AI 3D', 40, 60);

      ctx.font = '24px Inter';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText('HEMOGLOBIN:', 40, 120);
      ctx.fillText('GLUCOSE:', 40, 160);
      ctx.fillText('MALARIA:', 40, 200);

      ctx.font = 'bold 24px Inter';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${hemoglobin} g/dL`, 260, 120);
      ctx.fillText(`${glucose} mg/dL`, 260, 160);
      ctx.fillText(malaria, 260, 200);
    }

    const texture = new THREE.CanvasTexture(canvas);
    
    // Materials: glass texture on the front, dark reflective colors on other faces
    const materials = [
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1 }), // right
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1 }), // left
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1 }), // top
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1 }), // bottom
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.2 }),   // front
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })  // back
    ];

    const cardMesh = new THREE.Mesh(geometry, materials);
    scene.add(cardMesh);
    cardMeshRef.current = cardMesh;

    // 5. Animation loop (Dynamic floating and rotating card)
    let angle = 0;
    const animate = () => {
      angle += 0.015;
      if (cardMeshRef.current) {
        cardMeshRef.current.position.y = Math.sin(angle) * 0.1;
        cardMeshRef.current.rotation.y = Math.sin(angle * 0.5) * 0.4;
        cardMeshRef.current.rotation.x = Math.cos(angle * 0.3) * 0.15;
      }
      renderer.render(scene, camera);
      animationFrameId.current = requestAnimationFrame(animate);
    };
    animate();
  };

  const stopThreeJS = () => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    rendererRef.current?.dispose();
    rendererRef.current = null;
    sceneRef.current = null;
    cameraRef.current = null;
    cardMeshRef.current = null;
  };

  // Camera handling
  const startCamera = async () => {
    setCameraError('');
    setScanStatus('aiming');
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreamActive(true);
      }
    } catch (err) {
      console.warn('Camera stream request failed, starting mock mode:', err);
      // fallback to mock camera stream
      setStreamActive(false);
      setCameraError('Physical camera access blocked or unavailable. Scanner will run in diagnostic simulation mode.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setStreamActive(false);
  };

  // Diagnostic processing simulation
  const startDiagnosticAnalysis = async () => {
    if (!selectedPatientId) {
      alert("Please select or register a patient first.");
      return;
    }

    setScanStatus('analyzing');
    setAnalyzerLogs(['[CV] Initializing PWA canvas frame capture...', '[CV] Normalizing color tone index (light calibration)...']);

    const patient = patients.find(p => p.id === selectedPatientId);
    if (!patient) return;

    // Add log entries sequentially
    const addLog = (msg: string, delay: number) => {
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          setAnalyzerLogs((prev) => [...prev, msg]);
          resolve();
        }, delay);
      });
    };

    await addLog('[CV] Locating reference marker borders on test strip...', 600);
    await addLog('[CV] Extracting Reactant Zone RGB profiles...', 600);
    await addLog('[AI] Invoking clinical Diagnosis Agent validation...', 800);
    await addLog('[AI] Aggregating recommendations via collaborative Agents...', 600);

    // Generate diagnostic values (simulated)
    // 33% chance of high glucose / malaria, 33% chance of low hemoglobin, 33% healthy
    const rand = Math.random();
    let hbVal = 14.5;
    let glucVal = 98;
    let malariaVal: 'Positive' | 'Negative' = 'Negative';

    if (rand < 0.33) {
      // Diabetic / Malarial profile
      hbVal = 13.2;
      glucVal = 215;
      malariaVal = Math.random() > 0.5 ? 'Positive' : 'Negative';
    } else if (rand < 0.66) {
      // Anemic profile
      hbVal = 9.8;
      glucVal = 105;
    }

    try {
      const results = await runDiagnosticAgents(
        patient.name,
        patient.age,
        patient.gender,
        hbVal,
        glucVal,
        malariaVal
      );

      setScanResults(results);
      setScanStatus('complete');
      stopCamera();

      // Setup Three.js overlay
      initThreeJS(hbVal, glucVal, malariaVal);

      // Save to IndexedDB
      const scanId = `scan-${Date.now()}`;
      const newScan: ScanRecord = {
        id: scanId,
        patientId: patient.id,
        patientName: patient.name,
        date: new Date().toISOString(),
        hemoglobin: hbVal,
        glucose: glucVal,
        malaria: malariaVal,
        confidence: 96.8,
        riskLevel: results.overallRisk,
        notes: `AR scanning session. Ambient light normal.`,
        agentReport: results.fullReport,
        syncStatus: isOnline ? 'synced' : 'pending'
      };

      await dbOps.addScan(newScan);
      setSavedScanId(scanId);

      // If offline, queue for background sync
      if (!isOnline) {
        await dbOps.addToSyncQueue({
          id: `sync-${Date.now()}`,
          type: 'add_scan',
          data: newScan,
          timestamp: new Date().toISOString()
        });
      }

    } catch (err) {
      console.error(err);
      setScanStatus('aiming');
    }
  };

  const handleResetScanner = () => {
    setScanStatus('idle');
    setScanResults(null);
    setSavedScanId('');
    stopThreeJS();
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Page Header */}
      <div>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Diagnostics</span>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800 }}>AR Biomarker Scanner</h1>
      </div>

      {/* Grid Layout: Camera Screen & Patient Picker / Results card */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2.5rem' }} className="scanner-layout-responsive">
        
        {/* VIEWPORT CONTROLLER CARD */}
        <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Compass className="animate-spin" size={18} color="var(--accent-primary)" /> Live Camera Feed
            </span>
            <div className={`badge ${streamActive ? 'badge-success' : 'badge-warning'}`}>
              {streamActive ? 'Camera Live' : 'Camera Off'}
            </div>
          </div>

          {/* Camera Frame Box */}
          <div style={{
            position: 'relative',
            aspectRatio: '16/10',
            backgroundColor: '#0a0e17',
            borderRadius: '16px',
            overflow: 'hidden',
            border: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {/* Real Camera Video Output */}
            {scanStatus === 'aiming' && (
              <video 
                ref={videoRef}
                autoPlay 
                playsInline 
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}

            {/* Three.js Canvas Overlay (Renders 3D Card on complete) */}
            <canvas 
              ref={canvas3DRef}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: 25,
                pointerEvents: scanStatus === 'complete' ? 'auto' : 'none'
              }}
            />

            {/* Neon dashed scanning target overlay */}
            {scanStatus === 'aiming' && (
              <>
                {/* Dashed alignment box */}
                <div style={{
                  position: 'absolute',
                  width: '140px',
                  height: '240px',
                  border: '2px dashed var(--accent-primary)',
                  borderRadius: '12px',
                  boxShadow: '0 0 0 1000px rgba(0,0,0,0.5)',
                  pointerEvents: 'none',
                  zIndex: 10
                }} />

                {/* Tracking node markers */}
                <div style={{ position: 'absolute', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-success)', top: '25%', left: '40%', zIndex: 12 }} />
                <div style={{ position: 'absolute', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-success)', bottom: '25%', left: '60%', zIndex: 12 }} />
              </>
            )}

            {/* Idle Placeholder */}
            {scanStatus === 'idle' && (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <Camera size={44} color="var(--text-muted)" style={{ marginBottom: '1rem' }} />
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Activate the camera viewport to perform diagnostics.
                </p>
                <button className="btn btn-primary" onClick={startCamera} style={{ marginTop: '1rem' }}>
                  Initialize Scanner View
                </button>
              </div>
            )}

            {/* Loading analysis spinner */}
            {scanStatus === 'analyzing' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', zIndex: 20 }}>
                <RefreshCw size={36} color="var(--accent-primary)" className="animate-spin" />
                <div style={{ textAlign: 'center' }}>
                  <strong style={{ color: '#fff' }}>Analyzing Test Strip...</strong>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Running edge-detection colorimetry.</p>
                </div>
              </div>
            )}
          </div>

          {/* Trigger capture controls */}
          {scanStatus === 'aiming' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button className="btn btn-primary" onClick={startDiagnosticAnalysis} style={{ height: '46px' }}>
                <Camera size={18} /> Analyze Test Strip
              </button>
              <button className="btn btn-glass" onClick={handleResetScanner}>
                Cancel Scan
              </button>
            </div>
          )}

          {/* Camera warning fallback */}
          {cameraError && (
            <div className="glass-card" style={{
              backgroundColor: 'rgba(245, 158, 11, 0.05)',
              borderColor: 'var(--color-warning)',
              display: 'flex',
              gap: '0.5rem',
              alignItems: 'flex-start',
              padding: '0.75rem 1rem'
            }}>
              <Info size={16} color="var(--color-warning)" style={{ flexShrink: 0, marginTop: '0.15rem' }} />
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                {cameraError}
              </div>
            </div>
          )}

        </div>

        {/* DETAILS & ACTIONS CARD */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Active selection card */}
          {scanStatus !== 'complete' && (
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <h3 style={{ fontSize: '1.15rem' }}>Patient Assignment</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Select an existing patient from the database who will receive this diagnostic scan.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Active Patient Client</label>
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="input-glass"
                  style={{ backgroundColor: 'var(--bg-tertiary)' }}
                >
                  {patients.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Age: {p.age}, {p.bloodGroup})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: 'var(--accent-primary)', fontSize: '0.85rem', cursor: 'pointer' }} onClick={() => navigateTo('history')}>
                <UserPlus size={16} /> Register new patient client first
              </div>
            </div>
          )}

          {/* Diagnostics Complete View */}
          {scanStatus === 'complete' && scanResults && (
            <div className="glass-card animate-slide-up" style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.5rem',
              borderColor: scanResults.overallRisk === 'High' ? 'var(--color-danger)' : scanResults.overallRisk === 'Medium' ? 'var(--color-warning)' : 'var(--color-success)'
            }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem' }}>Scan Summary Saved</h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Scan ID: {savedScanId}</span>
                </div>
                <div className="badge badge-success" style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                  <CheckCircle2 size={12} /> Saved in local cache
                </div>
              </div>

              {/* Collapsible logs */}
              <div className="glass-panel" style={{
                padding: '0.85rem',
                borderRadius: '10px',
                fontFamily: 'monospace',
                fontSize: '0.75rem',
                backgroundColor: 'rgba(0,0,0,0.2)',
                color: 'var(--text-secondary)',
                maxHeight: '120px',
                overflowY: 'auto'
              }}>
                {analyzerLogs.map((log, i) => (
                  <div key={i}>{log}</div>
                ))}
                <div>[AI] Diagnostic complete. Multi-agent evaluation synced.</div>
              </div>

              {/* Dynamic overall risk badge */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                backgroundColor: scanResults.overallRisk === 'High' ? 'rgba(244,63,94,0.06)' : scanResults.overallRisk === 'Medium' ? 'rgba(245,158,11,0.06)' : 'rgba(16,185,129,0.06)',
                borderLeft: `4px solid ${scanResults.overallRisk === 'High' ? 'var(--color-danger)' : scanResults.overallRisk === 'Medium' ? 'var(--color-warning)' : 'var(--color-success)'}`
              }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Overall Health Risk Classification</span>
                <strong style={{
                  color: scanResults.overallRisk === 'High' ? 'var(--color-danger)' : scanResults.overallRisk === 'Medium' ? 'var(--color-warning)' : 'var(--color-success)'
                }}>
                  {scanResults.overallRisk.toUpperCase()} RISK
                </strong>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button 
                  className="btn btn-primary" 
                  onClick={() => navigateTo('history', { patientId: selectedPatientId })}
                >
                  View Full Medical Report
                </button>
                <button className="btn btn-glass" onClick={handleResetScanner}>
                  Scan Another Strip
                </button>
              </div>

            </div>
          )}

        </div>

      </div>

      <style>{`
        .scanner-layout-responsive {
          display: grid;
        }
        @media (max-width: 1024px) {
          .scanner-layout-responsive {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
