import React, { useState, useRef, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Text, Float } from '@react-three/drei';
import * as THREE from 'three';

// ==========================================
// 1. LIVE CONCERT VIDEO WALL VISUALIZER ENGINE
// ==========================================
function useConcertVisualizerTexture() {
  const canvasRef = useRef(null);
  const textureRef = useRef(null);

  if (!canvasRef.current && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    canvasRef.current = canvas;
    textureRef.current = new THREE.CanvasTexture(canvas);
    textureRef.current.wrapS = THREE.RepeatWrapping;
    textureRef.current.wrapT = THREE.ClampToEdgeWrapping;
  }

  useFrame(({ clock }) => {
    if (!canvasRef.current || !textureRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const t = clock.getElapsedTime();

    // 1. Deep Space Concert Background
    const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bgGrad.addColorStop(0, '#0a051b');
    bgGrad.addColorStop(0.5, '#1e0836');
    bgGrad.addColorStop(1, '#050a1e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Dynamic Audio Reactive Equalizer Bars
    const totalBars = 36;
    const barW = canvas.width / totalBars;
    for (let i = 0; i < totalBars; i++) {
      const h = Math.abs(Math.sin(t * 3.5 + i * 0.35)) * 240 + Math.cos(t * 2 + i * 0.6) * 60 + 50;
      const barGrad = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - h);
      barGrad.addColorStop(0, '#00f0ff');
      barGrad.addColorStop(0.5, '#f59e0b');
      barGrad.addColorStop(1, '#ec4899');
      ctx.fillStyle = barGrad;
      ctx.fillRect(i * barW + 4, canvas.height - h, barW - 8, h);
    }

    // 3. Central Pulsing Holographic Star & Waves
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 - 40;
    const pulseR = 80 + Math.sin(t * 4) * 25;

    // Glowing Circles
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(cx, cy, pulseR * (r * 0.7), 0, Math.PI * 2);
      ctx.strokeStyle = r % 2 === 0 ? 'rgba(2, 132, 199, 0.4)' : 'rgba(245, 158, 11, 0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Rotating Sun Rays (Dong Son Heritage Touch)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.4);
    for (let i = 0; i < 14; i++) {
      const angle = (i * Math.PI * 2) / 14;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * (pulseR + 60), Math.sin(angle) * (pulseR + 60));
      ctx.strokeStyle = 'rgba(255, 235, 150, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();

    // 4. International Concert Banner Typography
    ctx.font = '900 52px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 24;
    ctx.fillText('★ LUMINA WORLD TOUR 2026 ★', cx, cy + 120);

    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#f59e0b';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 12;
    ctx.fillText('MEGA ARENA CONCERT EXPERIENCE', cx, cy + 160);

    textureRef.current.needsUpdate = true;
  });

  return textureRef.current;
}

// ==========================================
// 2. ARCHITECTURAL SPACE TRUSS & VOLUMETRIC CONCERT LIGHTING RIG
// ==========================================
function ArchitecturalLightingAndLasers() {
  const moversGroupRef = useRef();
  const laserRigRef = useRef();
  const spotCenterRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Synchronized Moving Heads Sweep
    if (moversGroupRef.current) {
      moversGroupRef.current.children.forEach((mover, idx) => {
        const offset = idx * 0.4;
        mover.rotation.z = Math.sin(t * 1.6 + offset) * 0.35;
        mover.rotation.x = Math.cos(t * 1.1 + offset) * 0.25;
      });
    }

    // Dual Cross-Arena Lasers
    if (laserRigRef.current) {
      laserRigRef.current.children[0].rotation.y = Math.sin(t * 2.2) * 0.4;
      laserRigRef.current.children[1].rotation.y = -Math.sin(t * 2.2) * 0.4;
    }

    // Central Stage Followspot Intensity
    if (spotCenterRef.current) {
      spotCenterRef.current.intensity = 240 + Math.sin(t * 4) * 60;
    }
  });

  // 8 Moving Head Beam Fixtures
  const movingHeadPositions = [
    [-18, 17, -12], [-18, 17, -7], [-18, 17, -2], [-18, 17, 3],
    [-18, 17, 8], [-18, 17, 13], [-14, 15, -10], [-14, 15, 10]
  ];

  const beamColors = ['#00f0ff', '#f59e0b', '#ec4899', '#3b82f6', '#a855f7', '#10b981', '#00f0ff', '#f59e0b'];

  return (
    <group position={[0, 0, 0]}>
      {/* ═══ GIÀN KHUNG TRUSS VÒM KHÔNG GIAN (ARCH TRUSS CANOPY) ═══ */}
      <group position={[-20, 0, 0]}>
        {/* Main Arch Curved Truss Ribs */}
        {[-14, 0, 14].map((z, idx) => (
          <group key={idx} position={[0, 0, z]}>
            {/* Left Truss Tower Column */}
            <mesh position={[0, 9, -2]}>
              <boxGeometry args={[1.4, 18, 1.4]} />
              <meshStandardMaterial color="#334155" metalness={0.92} roughness={0.2} wireframe />
            </mesh>
            {/* Right Truss Tower Column */}
            <mesh position={[0, 9, 2]}>
              <boxGeometry args={[1.4, 18, 1.4]} />
              <meshStandardMaterial color="#334155" metalness={0.92} roughness={0.2} wireframe />
            </mesh>
          </group>
        ))}

        {/* Overhead Horizontal Main Rig Grid */}
        <mesh position={[2, 17.5, 0]}>
          <boxGeometry args={[12, 1.2, 34]} />
          <meshStandardMaterial color="#1e293b" metalness={0.95} roughness={0.15} wireframe />
        </mesh>
      </group>

      {/* ═══ VOLUMETRIC MOVING HEAD BEAMS ═══ */}
      <group ref={moversGroupRef}>
        {movingHeadPositions.map((pos, idx) => (
          <group key={idx} position={pos}>
            {/* Fixture Body Head */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.4, 0.4, 0.6, 16]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} />
            </mesh>
            {/* Volumetric Light Cone */}
            <mesh position={[0, -14, 0]} rotation={[0, 0, 0]}>
              <cylinderGeometry args={[0.15, 3.2, 28, 16]} />
              <meshBasicMaterial 
                color={beamColors[idx % beamColors.length]} 
                transparent 
                opacity={0.22} 
                side={THREE.DoubleSide} 
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ═══ DUAL HIGH-POWER SWEEPING ARENA LASERS ═══ */}
      <group ref={laserRigRef} position={[-20, 18, 0]}>
        {/* Left Green/Cyan Laser Fan */}
        <group position={[0, 0, 15]}>
          {[-0.3, -0.15, 0, 0.15, 0.3].map((rot, i) => (
            <mesh key={i} rotation={[0.4, rot, 0]}>
              <cylinderGeometry args={[0.03, 0.05, 60, 8]} />
              <meshBasicMaterial color="#00ffcc" transparent opacity={0.65} />
            </mesh>
          ))}
        </group>

        {/* Right Gold/Magenta Laser Fan */}
        <group position={[0, 0, -15]}>
          {[-0.3, -0.15, 0, 0.15, 0.3].map((rot, i) => (
            <mesh key={i} rotation={[0.4, rot, 0]}>
              <cylinderGeometry args={[0.03, 0.05, 60, 8]} />
              <meshBasicMaterial color="#ff007f" transparent opacity={0.65} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Center Stage High-Intensity Followspot */}
      <spotLight
        ref={spotCenterRef}
        position={[-16, 20, 0]}
        target-position={[-21, 2, 0]}
        angle={0.7}
        penumbra={0.6}
        intensity={280}
        color="#ffe599"
        distance={60}
      />

      {/* Arena Ambient & Atmospheric Lights */}
      <ambientLight intensity={0.45} />
      <directionalLight position={[15, 35, 20]} intensity={0.65} color="#f8fafc" />
      <pointLight position={[-15, 14, 0]} intensity={120} color="#f59e0b" distance={38} />
      <pointLight position={[5, 14, 0]} intensity={90} color="var(--daylight)" distance={38} />
    </group>
  );
}

// ==========================================
// 3. MEGA CONCERT 3D STAGE WITH CURVED LED WALL & THRUST CATWALK
// ==========================================
function MegaStage3D() {
  const visualizerTexture = useConcertVisualizerTexture();
  const cryoJetsRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (cryoJetsRef.current) {
      cryoJetsRef.current.children.forEach((jet, idx) => {
        const burst = Math.sin(t * 3 + idx * 0.8) > 0.4 ? 1 : 0.15;
        jet.scale.y = burst;
        jet.material.opacity = burst * 0.45;
      });
    }
  });

  return (
    <group position={[-21, 0, 0]}>
      {/* ═══ SÀN SÂN KHẤU CHÍNH ĐA TẦNG (MAIN MULTI-TIER DECK) ═══ */}
      {/* Sàn đáy hình bán nguyệt / vát cạnh */}
      <mesh position={[-2, 0.7, 0]}>
        <boxGeometry args={[11, 1.4, 28]} />
        <meshStandardMaterial 
          color="#0b0817" 
          roughness={0.12} 
          metalness={0.92} 
          emissive="#1e1038" 
          emissiveIntensity={0.35} 
        />
      </mesh>

      {/* Mặt sàn gương đen phản chiếu ánh sáng (Obsidian Gloss Top Floor) */}
      <mesh position={[-2, 1.42, 0]}>
        <boxGeometry args={[10.6, 0.08, 27.6]} />
        <meshStandardMaterial 
          color="#050508" 
          roughness={0.06} 
          metalness={0.96} 
        />
      </mesh>

      {/* Viền LED Neon chạy quanh mép sàn chính */}
      <mesh position={[3.32, 1.46, 0]}>
        <boxGeometry args={[0.12, 0.08, 27.8]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>
      <mesh position={[3.32, 0.12, 0]}>
        <boxGeometry args={[0.12, 0.08, 27.8]} />
        <meshBasicMaterial color="var(--daylight)" />
      </mesh>

      {/* ═══ ĐƯỜNG BĂNG CATWALK / THRUST STAGE VƯƠN GIỮA KHÁN ĐÀI ═══ */}
      {/* Cầu diễn chữ T vươn từ X=3 đến X=13 (về phía khán giả) */}
      <mesh position={[7.5, 1.15, 0]}>
        <boxGeometry args={[11, 1.1, 4.8]} />
        <meshStandardMaterial 
          color="#0b0817" 
          roughness={0.12} 
          metalness={0.92} 
          emissive="#2e1065" 
          emissiveIntensity={0.4} 
        />
      </mesh>

      {/* Mặt sàn Catwalk gương đen */}
      <mesh position={[7.5, 1.72, 0]}>
        <boxGeometry args={[10.8, 0.06, 4.6]} />
        <meshStandardMaterial color="#040407" roughness={0.05} metalness={0.96} />
      </mesh>

      {/* Viền Neon LED Catwalk hai bên mép */}
      <mesh position={[7.5, 1.74, 2.32]}>
        <boxGeometry args={[10.8, 0.06, 0.08]} />
        <meshBasicMaterial color="var(--daylight)" />
      </mesh>
      <mesh position={[7.5, 1.74, -2.32]}>
        <boxGeometry args={[10.8, 0.06, 0.08]} />
        <meshBasicMaterial color="var(--daylight)" />
      </mesh>

      {/* Sân khấu vệ tinh B-Stage hình tròn ở đầu Catwalk */}
      <mesh position={[13.5, 1.15, 0]}>
        <cylinderGeometry args={[3.8, 3.8, 1.1, 32]} />
        <meshStandardMaterial color="#0b0817" roughness={0.12} metalness={0.92} emissive="#f59e0b" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[13.5, 1.72, 0]}>
        <cylinderGeometry args={[3.6, 3.6, 0.06, 32]} />
        <meshStandardMaterial color="#040407" roughness={0.05} metalness={0.96} />
      </mesh>
      <mesh position={[13.5, 1.74, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.55, 3.65, 32]} />
        <meshBasicMaterial color="#f59e0b" side={THREE.DoubleSide} />
      </mesh>

      {/* ═══ BỤC NGHỆ SĨ & DJ SYNTH CONSOLE TRUNG TÂM ═══ */}
      <group position={[-2.5, 1.44, 0]}>
        {/* Elevated DJ Performance Pod */}
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[3.2, 0.8, 6.4]} />
          <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Glowing DJ Riser Contour */}
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[3.25, 0.04, 6.45]} />
          <meshBasicMaterial color="#a855f7" />
        </mesh>

        {/* DJ Mixer Console & Synthesizer Deck */}
        <mesh position={[0.2, 1.25, 0]}>
          <boxGeometry args={[1.1, 0.5, 3.6]} />
          <meshStandardMaterial color="#09090b" roughness={0.4} />
        </mesh>
        {/* Illuminated Neon Touch Screens on Deck */}
        <mesh position={[0.22, 1.52, -0.8]} rotation={[-0.3, 0, 0]}>
          <planeGeometry args={[0.8, 0.5]} />
          <meshBasicMaterial color="var(--daylight)" />
        </mesh>
        <mesh position={[0.22, 1.52, 0.8]} rotation={[0.3, 0, 0]}>
          <planeGeometry args={[0.8, 0.5]} />
          <meshBasicMaterial color="#ec4899" />
        </mesh>

        {/* Dual Floor Wedge Monitors */}
        {[-1.8, 1.8].map((z, i) => (
          <mesh key={i} position={[1.4, 0.25, z]} rotation={[0, 0, 0.45]}>
            <boxGeometry args={[0.6, 0.4, 0.8]} />
            <meshStandardMaterial color="#27272a" roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* ═══ MÀN HÌNH LED KHỔNG LỒ UỐN CONG (CURVED MAIN LED WALL) ═══ */}
      <group position={[-6.8, 8.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        {/* Khung đỡ kim loại màn hình LED */}
        <mesh position={[0, 0, -0.4]}>
          <boxGeometry args={[26, 13, 0.6]} />
          <meshStandardMaterial color="#030712" metalness={0.95} roughness={0.2} />
        </mesh>

        {/* Màn hình LED chính hiển thị visualizer động 4K */}
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[25.2, 12.2]} />
          <meshStandardMaterial 
            map={visualizerTexture} 
            emissiveMap={visualizerTexture}
            emissive="#ffffff"
            emissiveIntensity={1.05}
            roughness={0.1}
          />
        </mesh>
      </group>

      {/* ═══ HAI MÀN HÌNH CÁNH IMAG DỌC CHUẨN CONCERT QUỐC TẾ ═══ */}
      {/* Cánh Trái (South IMAG Screen) */}
      <group position={[-4.5, 7.5, 17.5]} rotation={[0, Math.PI / 2.3, 0]}>
        <mesh position={[0, 0, -0.25]}>
          <boxGeometry args={[5.4, 9.6, 0.4]} />
          <meshStandardMaterial color="#020617" metalness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[5.0, 9.2]} />
          <meshStandardMaterial 
            map={visualizerTexture} 
            emissiveMap={visualizerTexture}
            emissive="#38bdf8"
            emissiveIntensity={0.85}
          />
        </mesh>
        {/* Viền phát quang IMAG */}
        <mesh position={[0, 4.7, 0]}>
          <boxGeometry args={[5.2, 0.1, 0.1]} />
          <meshBasicMaterial color="var(--daylight)" />
        </mesh>
      </group>

      {/* Cánh Phải (North IMAG Screen) */}
      <group position={[-4.5, 7.5, -17.5]} rotation={[0, Math.PI / 1.7, 0]}>
        <mesh position={[0, 0, -0.25]}>
          <boxGeometry args={[5.4, 9.6, 0.4]} />
          <meshStandardMaterial color="#020617" metalness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[5.0, 9.2]} />
          <meshStandardMaterial 
            map={visualizerTexture} 
            emissiveMap={visualizerTexture}
            emissive="#ec4899"
            emissiveIntensity={0.85}
          />
        </mesh>
        {/* Viền phát quang IMAG */}
        <mesh position={[0, 4.7, 0]}>
          <boxGeometry args={[5.2, 0.1, 0.1]} />
          <meshBasicMaterial color="#ec4899" />
        </mesh>
      </group>

      {/* ═══ DÀN LOA LINE-ARRAY CHUYÊN NGHIỆP 4 CỤM (L-ACOUSTICS STYLE) ═══ */}
      {[-14, -8, 8, 14].map((z, idx) => (
        <group key={idx} position={[-1, 9.5, z]} rotation={[0, 0, -0.15]}>
          {/* Cụm 6 loa cong */}
          {[0, 1, 2, 3, 4, 5].map((speakerIdx) => (
            <group key={speakerIdx} position={[speakerIdx * 0.1, -speakerIdx * 0.75, 0]} rotation={[0, 0, -speakerIdx * 0.05]}>
              <mesh>
                <boxGeometry args={[1.5, 0.65, 1.8]} />
                <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.3} />
              </mesh>
              {/* Màng loa lưới âm thanh */}
              <mesh position={[0.78, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[1.6, 0.55]} />
                <meshStandardMaterial color="#3f3f46" metalness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* ═══ DÀN PHÁO KHÓI CO2 VÀ PHÁO SÁNG LẠNH (CRYO JETS & COLD SPARKS) ═══ */}
      <group ref={cryoJetsRef} position={[3.3, 1.5, 0]}>
        {[-10, -6, -2, 2, 6, 10].map((z, i) => (
          <mesh key={i} position={[0, 2.5, z]}>
            <cylinderGeometry args={[0.1, 0.8, 5, 12]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#00f0ff' : '#ec4899'} transparent opacity={0.35} />
          </mesh>
        ))}
      </group>

      {/* Emitter Jet Nozzles */}
      {[-10, -6, -2, 2, 6, 10].map((z, i) => (
        <mesh key={i} position={[3.3, 1.5, z]}>
          <cylinderGeometry args={[0.16, 0.22, 0.4, 12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// ==========================================
// 4. CENTER FLOOR FACILITIES (FOH, SKY LOUNGE, PRESIDENTIAL SUITE, CHECK-IN)
// ==========================================
function CenterFacilities3D() {
  return (
    <group position={[-5, 0, 0]}>
      {/* ═══ FOH CONTROL BOX ═══ */}
      <group position={[-4, 0.4, -4.5]}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[9.5, 0.8, 4.8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.7} emissive="#0284c7" emissiveIntensity={0.25} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[9.6, 0.04, 4.9]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <Text position={[0, 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.75} color="#e0f2fe" anchorX="center" anchorY="middle">
          FOH CONTROL
        </Text>
      </group>

      {/* ═══ SKY LOUNGE ═══ */}
      <group position={[-5.5, 0.4, 4.5]}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[6.5, 0.8, 4.8]} />
          <meshStandardMaterial color="#3b0764" roughness={0.2} metalness={0.8} emissive="#a855f7" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[6.6, 0.04, 4.9]} />
          <meshBasicMaterial color="#c084fc" />
        </mesh>
        <Text position={[0, 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.6} color="#fae8ff" anchorX="center" anchorY="middle">
          SKY LOUNGE
        </Text>
      </group>

      {/* ═══ PRESIDENTIAL SUITE ═══ */}
      <group position={[1.8, 0.4, 4.5]}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[7.8, 0.8, 4.8]} />
          <meshStandardMaterial color="#451a03" roughness={0.2} metalness={0.8} emissive="#f59e0b" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[7.9, 0.04, 4.9]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
        <Text position={[0, 0.9, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.55} color="#fef3c7" anchorX="center" anchorY="middle">
          PRESIDENTIAL SUITE
        </Text>
      </group>

      {/* ═══ LỐI VÀO SÂN KHẤU ═══ */}
      <group position={[6.5, 0.4, 0]}>
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[0.9, 0.8, 14.5]} />
          <meshStandardMaterial color="#991b1b" emissive="#ef4444" emissiveIntensity={0.85} />
        </mesh>
        <Text position={[0, 0.85, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} fontSize={0.55} color="#ffffff" anchorX="center" anchorY="middle">
          LỐI VÀO SÂN KHẤU
        </Text>
      </group>

      {/* ═══ KHU VỰC F&B VÀ NHÀ TÀI TRỢ ═══ */}
      <group position={[-2, 0.6, -25]}>
        <mesh>
          <boxGeometry args={[38, 1.2, 3.2]} />
          <meshStandardMaterial color="#0369a1" roughness={0.4} emissive="#0284c7" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[38.2, 0.04, 3.3]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <Text position={[0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.85} color="#ffffff" anchorX="center" anchorY="middle">
          KHU VỰC F&B VÀ NHÀ TÀI TRỢ
        </Text>
      </group>

      {/* Gates Indicating Labels */}
      <Text position={[-14, 0.6, -21.5]} fontSize={0.65} color="#38bdf8" anchorX="center" anchorY="middle">▼ CỬA B1</Text>
      <Text position={[8, 0.6, -21.5]} fontSize={0.65} color="#38bdf8" anchorX="center" anchorY="middle">▼ CỬA B2</Text>
      <Text position={[-14, 0.6, 21.5]} fontSize={0.65} color="#38bdf8" anchorX="center" anchorY="middle">▲ CỬA A1</Text>
      <Text position={[8, 0.6, 21.5]} fontSize={0.65} color="#38bdf8" anchorX="center" anchorY="middle">CỬA A2 ▲</Text>

      {/* South Banner: CHECK-IN KHU A */}
      <group position={[-2, 0.6, 25]}>
        <mesh>
          <boxGeometry args={[32, 0.8, 2.8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} emissive="#0284c7" emissiveIntensity={0.2} />
        </mesh>
        <Text position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.75} color="#38bdf8" anchorX="center" anchorY="middle">
          🎫 KHU VỰC CHECK-IN KHU A
        </Text>
      </group>

      {/* East Area: CHECK-IN KHU B WITH SCANNERS */}
      <group position={[19, 0.6, 0]}>
        <mesh>
          <boxGeometry args={[5, 1, 19]} />
          <meshStandardMaterial color="#0284c7" roughness={0.3} emissive="#0369a1" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[5.1, 0.04, 19.1]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <Text position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} fontSize={0.7} color="#ffffff" anchorX="center" anchorY="middle">
          KHU VỰC CHECK-IN KHU B (MÁY QUÉT)
        </Text>
      </group>

      {/* Parking 🅿️ */}
      <group position={[19, 0.6, 25]}>
        <mesh>
          <boxGeometry args={[4, 0.8, 2.8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <Text position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} fontSize={1.1} color="#60a5fa" anchorX="center" anchorY="middle">
          🅿️
        </Text>
      </group>
    </group>
  );
}

// ==========================================
// 4. DETAILED 3D SEAT MESH WITH ARMRESTS & NEON HIGHLIGHTS
// ==========================================
function DetailedSeat3D({ seat, zone, isSelected, toggleSeat, hoveredSeatId, setHoveredSeatId }) {
  const isHovered = hoveredSeatId === seat.id;
  const isAvail = seat.status === 'available';
  const isHeld = seat.status === 'held';
  const isBooked = seat.status === 'booked';

  let color = zone.zoneColor || '#3b82f6';
  let emissive = zone.zoneColor || '#3b82f6';
  let emissiveIntensity = 0.25;
  let opacity = 1;
  let transparent = false;

  if (isSelected) {
    color = '#00ffff';
    emissive = '#00ffff';
    emissiveIntensity = 1.0;
  } else if (isHeld) {
    color = '#f59e0b';
    emissive = '#f59e0b';
    emissiveIntensity = 0.45;
  } else if (isBooked) {
    color = '#1e293b';
    emissive = '#0f172a';
    emissiveIntensity = 0;
    opacity = 0.35;
    transparent = true;
  } else if (isHovered) {
    emissiveIntensity = 0.8;
  }

  const handlePointerOver = (e) => {
    e.stopPropagation();
    setHoveredSeatId(seat.id);
    if (isAvail) document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e) => {
    e.stopPropagation();
    setHoveredSeatId(null);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e) => {
    e.stopPropagation();
    if (isAvail) {
      toggleSeat(seat);
    }
  };

  return (
    <group position={seat.position3D} scale={isSelected ? 1.35 : isHovered ? 1.22 : 1}>
      {/* Main Seat Cushion */}
      <mesh position={[0, 0.14, 0]} onClick={handleClick} onPointerOver={handlePointerOver} onPointerOut={handlePointerOut}>
        <boxGeometry args={[0.62, 0.16, 0.62]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} roughness={0.2} metalness={0.5} opacity={opacity} transparent={transparent} />
      </mesh>

      {/* Backrest */}
      <mesh position={[0, 0.42, seat.isSideB ? 0.25 : -0.25]} onClick={handleClick} onPointerOver={handlePointerOver} onPointerOut={handlePointerOut}>
        <boxGeometry args={[0.62, 0.48, 0.12]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} roughness={0.2} metalness={0.5} opacity={opacity} transparent={transparent} />
      </mesh>

      {/* Left & Right Armrests */}
      <mesh position={[-0.34, 0.22, 0]}>
        <boxGeometry args={[0.08, 0.2, 0.55]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>
      <mesh position={[0.34, 0.22, 0]}>
        <boxGeometry args={[0.08, 0.2, 0.55]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>

      {/* Selected Beacon Ring Light */}
      {isSelected && (
        <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.55, 32]} />
          <meshBasicMaterial color="#00ffff" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Hover Interactive Tooltip */}
      {isHovered && (
        <Html position={[0, 1.0, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(5, 5, 18, 0.95)',
              border: `1.5px solid ${isSelected ? '#00ffff' : zone.zoneColor}`,
              boxShadow: `0 0 20px ${zone.zoneColor}80`,
              color: '#fff',
              padding: '6px 14px',
              borderRadius: '8px',
              whiteSpace: 'nowrap',
              fontFamily: 'Outfit, sans-serif',
              fontSize: '12px',
              textAlign: 'center',
              backdropFilter: 'blur(10px)',
            }}
          >
            <div style={{ fontWeight: 800, color: zone.zoneColor, fontSize: '13px' }}>
              {seat.blockLabel ? `${seat.blockLabel} — Hàng ${seat.row} Ghế ${seat.number}` : seat.label}
            </div>
            <div style={{ color: '#aaa', fontSize: '11px', marginTop: '2px' }}>
              {zone.name} — {zone.price?.toLocaleString()}đ
            </div>
            <div style={{ marginTop: '4px', fontSize: '10px', fontWeight: 700 }}>
              {isSelected ? (
                <span style={{ color: '#00ffff' }}>✓ Đang chọn</span>
              ) : isAvail ? (
                <span style={{ color: '#10b981' }}>🟢 Nhấn để chọn</span>
              ) : isHeld ? (
                <span style={{ color: '#f59e0b' }}>🟡 Đang giữ</span>
              ) : (
                <span style={{ color: '#ef4444' }}>🔴 Đã bán</span>
              )}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

// ==========================================
// 5. STADIUM SEATING STANDS (SIDE A & SIDE B 2D-MATCHING)
// ==========================================
function StadiumSeatingStands({ zones = [], selectedSeats = [], toggleSeat, hoveredSeatId, setHoveredSeatId }) {
  const layoutData = useMemo(() => {
    if (!zones || zones.length === 0) return { seats: [], blockOutlines: [] };

    const seatsList = [];
    const blockOutlines = [];

    zones.forEach((zone, zIdx) => {
      const seats = zone.seats || [];
      if (seats.length === 0) return;

      const isFanzone = zone.name?.toUpperCase().includes('FANZONE') || zIdx === 0;
      const isVIP = zone.name?.toUpperCase().includes('VIP') || zIdx === 2;

      // Z & Y offsets matching 2D Stadium Map layout exactly:
      // FANZONE: Z = ± 8.5 (Floor next to stage)
      // GA (GA1..GA5): Z = ± 14.5 (Middle Stadium Tier)
      // VIP (VIP1..VIP3): Z = ± 20.5 (Upper Tier)

      let zSideA = 8.5;
      let zSideB = -8.5;
      let yBase = 0.5;
      let tierStepY = 0.38;
      let tierStepZ = 1.15;

      if (isVIP) {
        zSideA = 20.2;
        zSideB = -20.2;
        yBase = 4.5;
      } else if (!isFanzone) {
        zSideA = 14.2;
        zSideB = -14.2;
        yBase = 1.8;
      }

      const rows = {};
      seats.forEach((s) => {
        if (!rows[s.row]) rows[s.row] = [];
        rows[s.row].push(s);
      });

      const sortedRows = Object.keys(rows).sort();

      sortedRows.forEach((rowKey, rIdx) => {
        const rowSeats = rows[rowKey].sort((a, b) => a.number - b.number);
        const midPoint = Math.ceil(rowSeats.length / 2);

        const seatsA = rowSeats.slice(0, midPoint); // Side A (South)
        const seatsB = rowSeats.slice(midPoint);    // Side B (North)

        // Side A Seats Position Calculation
        seatsA.forEach((seat, sIdx) => {
          const xPos = (sIdx - (seatsA.length - 1) / 2) * 0.88 - 2;
          const yPos = yBase + rIdx * tierStepY;
          const zPos = zSideA + rIdx * tierStepZ;

          let blockLabel = isFanzone ? 'FANZONE A' : isVIP ? `VIP${(sIdx % 3) + 1}-A` : `GA${(sIdx % 5) + 1}-A`;

          seatsList.push({ ...seat, zone, isSideB: false, blockLabel, position3D: [xPos, yPos, zPos] });
        });

        // Side B Seats Position Calculation
        seatsB.forEach((seat, sIdx) => {
          const xPos = (sIdx - (seatsB.length - 1) / 2) * 0.88 - 2;
          const yPos = yBase + rIdx * tierStepY;
          const zPos = zSideB - rIdx * tierStepZ;

          let blockLabel = isFanzone ? 'FANZONE B' : isVIP ? `VIP${(sIdx % 3) + 1}-B` : `GA${(sIdx % 5) + 1}-B`;

          seatsList.push({ ...seat, zone, isSideB: true, blockLabel, position3D: [xPos, yPos, zPos] });
        });
      });

      // Block Outlines & Floating Banners
      blockOutlines.push({
        id: `block-a-${zone.id}`,
        title: `${zone.name.toUpperCase()} A`,
        color: zone.zoneColor,
        pos: [-2, yBase + sortedRows.length * tierStepY + 1.2, zSideA + sortedRows.length * tierStepZ * 0.5],
        size: [32, 0.4, sortedRows.length * tierStepZ + 1],
      });

      blockOutlines.push({
        id: `block-b-${zone.id}`,
        title: `${zone.name.toUpperCase()} B`,
        color: zone.zoneColor,
        pos: [-2, yBase + sortedRows.length * tierStepY + 1.2, zSideB - sortedRows.length * tierStepZ * 0.5],
        size: [32, 0.4, sortedRows.length * tierStepZ + 1],
      });
    });

    return { seats: seatsList, blockOutlines };
  }, [zones]);

  return (
    <group>
      {/* Stadium Incline Concrete Bowls Side A & Side B */}
      <mesh position={[-2, 2.6, 14.8]} rotation={[-0.28, 0, 0]}>
        <boxGeometry args={[34, 0.4, 19]} />
        <meshStandardMaterial color="#0f172a" roughness={0.7} />
      </mesh>
      <mesh position={[-2, 2.6, -14.8]} rotation={[0.28, 0, 0]}>
        <boxGeometry args={[34, 0.4, 19]} />
        <meshStandardMaterial color="#0f172a" roughness={0.7} />
      </mesh>

      {/* Block Titles Floating Banners */}
      {layoutData.blockOutlines.map((blk) => (
        <Float key={blk.id} speed={1.2} rotationIntensity={0.02} floatIntensity={0.12}>
          <group position={blk.pos}>
            <Text fontSize={0.85} color={blk.color} anchorX="center" anchorY="middle">
              {blk.title}
            </Text>
          </group>
        </Float>
      ))}

      {/* Render 3D Seats */}
      {layoutData.seats.map((seat) => (
        <DetailedSeat3D
          key={seat.id}
          seat={seat}
          zone={seat.zone}
          isSelected={selectedSeats.some((s) => s.id === seat.id)}
          toggleSeat={toggleSeat}
          hoveredSeatId={hoveredSeatId}
          setHoveredSeatId={setHoveredSeatId}
        />
      ))}
    </group>
  );
}

// ==========================================
// CAMERA VIEW PRESETS CONTROLLER
// ==========================================
function CameraPresetsController({ cameraPreset, setCameraPreset, controlsRef }) {
  const handlePreset = (preset) => {
    setCameraPreset(preset);
    if (!controlsRef.current) return;

    if (preset === 'OVERVIEW') {
      controlsRef.current.object.position.set(0, 34, 44);
      controlsRef.current.target.set(-2, 1, 0);
    } else if (preset === 'STAGE') {
      // 🎬 Góc trực diện sân khấu điện ảnh (Cinematic Front View)
      controlsRef.current.object.position.set(-6, 5.5, 0);
      controlsRef.current.target.set(-22, 5.2, 0);
    } else if (preset === 'ARTIST') {
      // 🎸 Góc nhìn từ nghệ sĩ trên sân khấu nhìn ra biển khán giả (Artist POV)
      controlsRef.current.object.position.set(-20.5, 3.2, 0);
      controlsRef.current.target.set([8, 3.8, 0]);
    } else if (preset === 'FANZONE') {
      // 🎟️ Góc nhìn khán giả sát Catwalk Fanzone
      controlsRef.current.object.position.set(-4, 4.2, 9.5);
      controlsRef.current.target.set(-16, 4, 0);
    } else if (preset === 'VIP') {
      // 👑 Góc khán đài VIP trên cao
      controlsRef.current.object.position.set(-2, 15, 26);
      controlsRef.current.target.set(-18, 5, 0);
    }
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: '16px',
        right: '20px',
        display: 'flex',
        gap: '8px',
        background: 'rgba(5, 5, 18, 0.88)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(245, 158, 11, 0.35)',
        borderRadius: '14px',
        padding: '6px 10px',
        zIndex: 10,
        boxShadow: '0 8px 24px rgba(0,0,0,0.6)'
      }}
    >
      {[
        { key: 'OVERVIEW', label: '🌐 Toàn Cảnh 360°' },
        { key: 'STAGE', label: '🎬 Trực Diện Sân Khấu' },
        { key: 'ARTIST', label: '🎸 Góc Nghệ Sĩ (POV)' },
        { key: 'FANZONE', label: '🎟️ Fanzone Catwalk' },
        { key: 'VIP', label: '👑 Khán Đài VIP' },
      ].map((btn) => (
        <button
          key={btn.key}
          onClick={() => handlePreset(btn.key)}
          style={{
            background: cameraPreset === btn.key ? 'linear-gradient(135deg, #F59E0B, #DC2626)' : 'transparent',
            color: cameraPreset === btn.key ? '#fff' : 'var(--text-body)',
            border: cameraPreset === btn.key ? 'none' : '1px solid rgba(255,255,255,0.12)',
            borderRadius: '10px',
            padding: '7px 14px',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-body)',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: cameraPreset === btn.key ? '0 2px 10px rgba(245, 158, 11, 0.4)' : 'none'
          }}
        >
          {btn.label}
        </button>
      ))}
    </div>
  );
}

// ==========================================
// MAIN SEAT MAP 3D CANVAS EXPORT
// ==========================================
export default function SeatMap3D({ zones = [], selectedSeats = [], activeZoneId, onSelectZone, toggleSeat }) {
  const [hoveredSeatId, setHoveredSeatId] = useState(null);
  const [cameraPreset, setCameraPreset] = useState('STAGE');
  const controlsRef = useRef();

  return (
    <div
      style={{
        width: '100%',
        height: '720px',
        borderRadius: '28px',
        overflow: 'hidden',
        position: 'relative',
        background: 'radial-gradient(circle at 50% 30%, #0c081e 0%, #030308 100%)',
        border: '1px solid rgba(245, 158, 11, 0.25)',
        boxShadow: '0 25px 65px rgba(0, 0, 0, 0.8), 0 0 30px var(--spotlight-soft)',
      }}
    >
      {/* Quick Camera Angle Presets */}
      <CameraPresetsController cameraPreset={cameraPreset} setCameraPreset={setCameraPreset} controlsRef={controlsRef} />

      {/* 3D Canvas */}
      <Canvas camera={{ position: [-6, 6, 0], fov: 48 }} gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }} style={{ width: '100%', height: '100%' }}>
        <Suspense fallback={null}>
          <color attach="background" args={['#030308']} />
          <fog attach="fog" args={['#030308', 35, 110]} />

          {/* Architectural Curved Space Truss & Volumetric Moving Lights */}
          <ArchitecturalLightingAndLasers />

          {/* Stadium Ground Base with Reflective Surface */}
          <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[130, 110]} />
            <meshStandardMaterial color="#05050b" roughness={0.7} metalness={0.4} />
          </mesh>

          {/* International Mega Concert Stage with Curved LED Wall & Catwalk */}
          <MegaStage3D />

          {/* Center Floor Facilities (FOH, Sky Lounge, Presidential Suite, Gates, Parking) */}
          <CenterFacilities3D />

          {/* Tiered Seating Stands (Side A & Side B matching 2D map 1:1) */}
          <StadiumSeatingStands
            zones={zones}
            selectedSeats={selectedSeats}
            toggleSeat={toggleSeat}
            hoveredSeatId={hoveredSeatId}
            setHoveredSeatId={setHoveredSeatId}
          />

          {/* 360° Orbit Camera Controls */}
          <OrbitControls
            ref={controlsRef}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            target={[-22, 5.2, 0]}
            minDistance={4}
            maxDistance={80}
            maxPolarAngle={Math.PI / 2.02}
            minPolarAngle={0.02}
          />
        </Suspense>
      </Canvas>

      {/* Overlay Navigation Hint */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '20px',
          background: 'rgba(5, 5, 18, 0.85)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '14px',
          padding: '10px 18px',
          color: '#fff',
          fontFamily: 'Outfit, sans-serif',
          fontSize: '0.8rem',
          display: 'flex',
          gap: '18px',
          alignItems: 'center',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '1.1rem' }}>🖱️</span>
          <span><b>Xoay 360°:</b> Nhấn giữ chuột trái</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '1.1rem' }}>🔍</span>
          <span><b>Phóng to/Thu nhỏ:</b> Con lăn</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '1.1rem' }}>✋</span>
          <span><b>Di chuyển:</b> Chuột phải</span>
        </div>
      </div>

      {/* Bottom Status Legend */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(5, 5, 18, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '100px',
          padding: '8px 24px',
          display: 'flex',
          gap: '22px',
          alignItems: 'center',
        }}
      >
        {[
          { color: '#10b981', label: 'Ghế Trống' },
          { color: '#00ffff', label: 'Đang chọn' },
          { color: '#f59e0b', label: 'Đang giữ' },
          { color: '#1e293b', label: 'Đã bán' },
        ].map((item) => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '3px',
                background: item.color,
                boxShadow: item.color === '#00ffff' ? '0 0 10px #00ffff' : 'none',
                border: item.color === '#1e293b' ? '1px solid rgba(255,255,255,0.2)' : 'none',
              }}
            />
            <span style={{ fontSize: '0.78rem', color: '#ccc', fontFamily: 'Outfit, sans-serif', fontWeight: 600 }}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
