import cake1 from "./assets/cake1.png";
import cake2 from "./assets/cake2.png";
import cake3 from "./assets/cake3.png";
import cake100 from "./assets/100.png";
import cake80 from "./assets/80.png";
import cake60 from "./assets/60.png";
import cake40 from "./assets/40.png";
import cake20 from "./assets/20.png";
import birthdayText from "./assets/birthdaytext.png";
import "./App.css";
import Confetti from "./Confetti";
import { useEffect, useRef, useState, useCallback } from "react";
import birthdaySong from "./assets/bdayaudo.mp3";

// Simple cake animator component
function CakeAnimator({ frames, onClick }) {
  const [currentFrame, setCurrentFrame] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFrame((prev) => (prev + 1) % frames.length);
    }, 333); // ~3 fps
    return () => clearInterval(interval);
  }, [frames.length]);
  
  return (
    <img
      src={frames[currentFrame]}
      alt="Birthday Cake"
      className="cake"
      onClick={onClick}
      draggable={false}
      style={{
        imageRendering: 'pixelated',
        width: '400px',
        height: '400px',
        cursor: 'pointer'
      }}
    />
  );
}

export default function App() {
  const audioRef = useRef(null);
  const [staticFrame, setStaticFrame] = useState(null);
  const hasBlownOut = useRef(false);

  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const gainNodeRef = useRef(null);
  const rafRef = useRef(null);

  const stopMicMonitoring = useCallback((resetAnimation = true) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
        if (gainNodeRef.current) {
          try { gainNodeRef.current.disconnect(); } catch (e) {}
          gainNodeRef.current = null;
        }
      } catch (e) {}
      analyserRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch (e) {}
      audioCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (resetAnimation) {
      setStaticFrame(null);
    }
  }, []);

  useEffect(() => {
    // Auto-play audio aggressively
    const playAudio = async () => {
      if (!audioRef.current) return;
      try {
        audioRef.current.muted = false;
        audioRef.current.volume = 1.0;
        await audioRef.current.play();
      } catch (err) {
        console.log("Initial autoplay blocked, will try on any interaction:", err);
        // Set up one-time listeners for any user interaction
        const playOnInteraction = async () => {
          try {
            await audioRef.current.play();
          } catch (e) {
            console.log("Play failed:", e);
          }
          document.removeEventListener('click', playOnInteraction);
          document.removeEventListener('keydown', playOnInteraction);
          document.removeEventListener('touchstart', playOnInteraction);
          document.removeEventListener('mousemove', playOnInteraction);
        };
        document.addEventListener('click', playOnInteraction);
        document.addEventListener('keydown', playOnInteraction);
        document.addEventListener('touchstart', playOnInteraction);
        document.addEventListener('mousemove', playOnInteraction, { once: true });
      }
    };
    
    setTimeout(playAudio, 100);
  }, []);

  const pickStaticFrame = useCallback((rms) => {
    if (rms < 0.02) return null;
    if (rms >= 0.30) return cake20; // Increased - need to blow harder
    if (rms >= 0.22) return cake40;
    if (rms >= 0.15) return cake60;
    if (rms >= 0.08) return cake80;
    return cake100;
  }, []);

  const startMicMonitoring = useCallback(async () => {
    if (micStreamRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;

  const source = audioCtx.createMediaStreamSource(stream);
  const gainNode = audioCtx.createGain();
  const sensitivity = 3.0;
  gainNode.gain.value = sensitivity;
  gainNodeRef.current = gainNode;

  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 2048;
  analyserRef.current = analyser;
  source.connect(gainNode);
  gainNode.connect(analyser);

      const data = new Float32Array(analyser.fftSize);

      const loop = () => {
        analyser.getFloatTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = data[i];
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);

        console.log('Microphone RMS level:', rms.toFixed(4)); // Debug output
        
        // Once blown out, stop updating the frame
        if (hasBlownOut.current) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
        
        const chosen = pickStaticFrame(rms);
        setStaticFrame((prev) => {
          if (prev === chosen) return prev;
          return chosen;
        });
        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      console.warn("Microphone access denied or failed:", err);
      // Still show the cake animation even if mic access is denied
      setStaticFrame(null);
    }
  }, [pickStaticFrame]);

  useEffect(() => {
    startMicMonitoring();
    return () => {
      stopMicMonitoring();
    };
  }, [startMicMonitoring, stopMicMonitoring]);

  const handleCakeClick = async () => {
    const audio = audioRef.current;
    audio.play();
  };

  const [celebrating, setCelebrating] = useState(false);
  const [showMatthew, setShowMatthew] = useState(false);
  let matthewSrc = null;
  try {
    matthewSrc = require("./assets/matthew.jpg");
  } catch (e) {
    matthewSrc = null;
  }
  
  useEffect(() => {
    if (staticFrame === cake20 && !hasBlownOut.current) {
      hasBlownOut.current = true;
      stopMicMonitoring(false);
      setCelebrating(true);
    }
  }, [staticFrame, stopMicMonitoring]);

  return (
    <div className="App">
      <audio ref={audioRef} src={birthdaySong} loop preload="auto" />
      <img 
        src={birthdayText} 
        alt="Happy Birthday" 
        className="birthdayText" 
        draggable={false}
        style={{
          imageRendering: 'pixelated',
          width: 'auto',
          height: 'auto',
          maxWidth: '90vw',
          maxHeight: '30vh',
          display: 'block'
        }}
      />
      <div className="cakeLoop">
        {staticFrame ? (
          <img
            src={staticFrame}
            alt="Birthday Cake"
            className="cake"
            onClick={handleCakeClick}
            role="button"
            tabIndex={0}
            draggable={false}
            style={{
              imageRendering: 'pixelated',
              width: '400px',
              height: '400px',
              cursor: 'pointer'
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") handleCakeClick();
            }}
          />
        ) : (
          <CakeAnimator
            frames={[cake1, cake2, cake3]}
            onClick={handleCakeClick}
          />
        )}
      </div>
      {celebrating && (
        <Confetti
          pieces={48}
          duration={8000}
          onDone={() => {
            setCelebrating(false);
            setTimeout(() => setShowMatthew(true), 250);
          }}
        />
      )}

      {showMatthew && (
        <div
          className="matthew-overlay"
          onClick={() => setShowMatthew(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setShowMatthew(false);
          }}
          role="dialog"
          tabIndex={-1}
        >
          <div className="matthew-card">
            {matthewSrc ? (
              <img src={matthewSrc} alt="Matthew" />
            ) : (
              <div style={{ color: "white", padding: 24, fontSize: 20 }}>
                Matthew
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
