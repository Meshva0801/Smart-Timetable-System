import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { loginUser, loginFace, getAllFaceData } from '../../services/api';
import { toast } from 'react-toastify';
import {
  HiOutlineMail,
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineArrowLeft,
  HiOutlineShieldCheck,
  HiOutlineUsers,
  HiOutlineAcademicCap
} from 'react-icons/hi';
import * as faceapi from 'face-api.js';

const FACE_API_MODELS_URL = '/models';

// Faster detection options — smaller input size = faster inference
const TINY_FACE_OPTIONS = new faceapi.TinyFaceDetectorOptions({
  inputSize: 224,      // Down from default 416 — much faster, still accurate for login
  scoreThreshold: 0.5
});

const LoginPage = ({ role, title, gradientFrom, gradientTo, iconBg }) => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [tab, setTab] = useState('password'); // 'password' | 'face'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Face auth state
  const [faceLoading, setFaceLoading] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceMessage, setFaceMessage] = useState('');
  const [autoScanning, setAutoScanning] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const autoScanTimerRef = useRef(null);
  const consecutiveDetections = useRef(0);
  const cooldownRef = useRef(false);
  const mountedRef = useRef(true);

  const dashboardPath = `/${role}/dashboard`;

  // Track component mount state
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
      clearAutoScan();
    };
  }, []);

  // Load face-api models when face tab is selected
  useEffect(() => {
    if (tab === 'face' && !modelsLoaded) {
      loadFaceModels();
    }
    if (tab !== 'face') {
      stopCamera();
      clearAutoScan();
    }
  }, [tab]);

  const clearAutoScan = () => {
    if (autoScanTimerRef.current) {
      clearInterval(autoScanTimerRef.current);
      autoScanTimerRef.current = null;
    }
    setAutoScanning(false);
    consecutiveDetections.current = 0;
  };

  const loadFaceModels = async () => {
    try {
      setFaceMessage('Loading face recognition models...');
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(FACE_API_MODELS_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(FACE_API_MODELS_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(FACE_API_MODELS_URL)
      ]);
      if (!mountedRef.current) return;
      setModelsLoaded(true);
      setFaceMessage('Models loaded. Starting camera...');
      startCamera();
    } catch (error) {
      console.error('Failed to load face models:', error);
      if (!mountedRef.current) return;
      setFaceMessage('Failed to load face recognition models. Please use password login.');
      toast.error('Face recognition not available');
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' }
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
        setFaceMessage('Position your face in the frame');
        // Start auto-scanning after a brief delay for camera warmup
        setTimeout(() => {
          if (mountedRef.current) startAutoScan();
        }, 1000);
      }
    } catch (error) {
      console.error('Camera error:', error);
      if (!mountedRef.current) return;
      setFaceMessage('Camera access denied. Please allow camera permissions.');
      toast.error('Camera access required for face login');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    clearAutoScan();
    setCameraActive(false);
  };

  // Auto-scanning loop — runs every 600ms to detect faces continuously
  const startAutoScan = () => {
    if (autoScanTimerRef.current) return; // Already running

    setAutoScanning(true);
    autoScanTimerRef.current = setInterval(async () => {
      if (!mountedRef.current || !videoRef.current || !modelsLoaded || faceLoading || cooldownRef.current) return;

      try {
        // Quick face detection only (no landmarks/descriptor yet — saves time)
        const detection = await faceapi.detectSingleFace(videoRef.current, TINY_FACE_OPTIONS);

        if (!mountedRef.current) return;

        if (detection) {
          consecutiveDetections.current += 1;
          setFaceDetected(true);
          setFaceMessage(`Face detected! Auto-verifying...`);

          // After 2 consecutive detections, trigger the full scan + login
          if (consecutiveDetections.current >= 2 && !cooldownRef.current) {
            consecutiveDetections.current = 0;
            handleFaceDetect();
          }
        } else {
          consecutiveDetections.current = 0;
          setFaceDetected(false);
          setFaceMessage('Position your face in the frame');
        }
      } catch (err) {
        // Silently ignore transient detection errors in auto-scan
        console.debug('Auto-scan detection error:', err);
      }
    }, 600);
  };

  // Full face detection + login attempt
  const handleFaceDetect = useCallback(async () => {
    if (!videoRef.current || !modelsLoaded || faceLoading || cooldownRef.current) return;

    setFaceLoading(true);
    setFaceMessage('Scanning face...');

    try {
      const detection = await faceapi
        .detectSingleFace(videoRef.current, TINY_FACE_OPTIONS)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!mountedRef.current) return;

      if (!detection) {
        setFaceDetected(false);
        setFaceMessage('No face detected. Please look directly at the camera.');
        setFaceLoading(false);
        return;
      }

      setFaceDetected(true);
      setFaceMessage('Face detected! Verifying...');

      // Send descriptor to server for matching
      const res = await loginFace({
        descriptor: Array.from(detection.descriptor),
        role
      });

      if (!mountedRef.current) return;

      if (res.data.success) {
        toast.success(`Welcome back, ${res.data.user.name}! (Confidence: ${(res.data.confidence * 100).toFixed(1)}%)`);
        stopCamera();
        login(res.data.token, res.data.user);
        navigate(dashboardPath);
      }
    } catch (error) {
      if (!mountedRef.current) return;
      const msg = error.response?.data?.message || 'Face not recognized';
      setFaceMessage(msg + ' — retrying...');
      toast.error(msg);

      // Cooldown: prevent hammering the API on failures
      cooldownRef.current = true;
      setTimeout(() => {
        cooldownRef.current = false;
        if (mountedRef.current) {
          setFaceMessage('Position your face in the frame');
        }
      }, 3000);
    } finally {
      if (mountedRef.current) {
        setFaceLoading(false);
      }
    }
  }, [modelsLoaded, faceLoading, role, login, navigate, dashboardPath]);

  // Password login
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.warning('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const res = await loginUser({ email, password, role });
      if (res.data.success) {
        toast.success(`Welcome back, ${res.data.user.name}!`);
        login(res.data.token, res.data.user);
        navigate(dashboardPath);
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Login failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-bg flex items-center justify-center px-4 py-12 min-h-screen">
      {/* Background orbs */}
      <div className="fixed top-10 right-10 w-64 h-64 rounded-full blur-3xl animate-float pointer-events-none"
        style={{ background: `${gradientFrom}15` }} />
      <div className="fixed bottom-10 left-10 w-80 h-80 rounded-full blur-3xl animate-float pointer-events-none"
        style={{ background: `${gradientTo}10`, animationDelay: '1.5s' }} />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Back Button */}
        <Link to="/" className="inline-flex items-center gap-2 text-dark-400 hover:text-dark-200 text-sm mb-6 transition-colors">
          <HiOutlineArrowLeft className="w-4 h-4" />
          Back to portals
        </Link>

        <div className="glass-card p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})` }}>
              <span className="text-white font-black text-xl flex items-center justify-center">
                {role === 'admin' ? <HiOutlineShieldCheck className="w-8 h-8" /> : role === 'faculty' ? <HiOutlineUsers className="w-8 h-8" /> : <HiOutlineAcademicCap className="w-8 h-8" />}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
            <p className="text-dark-400 text-sm mt-1">Sign in to continue</p>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 rounded-xl bg-dark-900/50 mb-6">
            <button
              onClick={() => { setTab('password'); stopCamera(); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                tab === 'password' ? 'bg-primary-600 text-white shadow-lg' : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              🔒 Password
            </button>
            <button
              onClick={() => setTab('face')}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                tab === 'face' ? 'bg-primary-600 text-white shadow-lg' : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              📸 Face ID
            </button>
          </div>

          <AnimatePresence mode="wait">
            {tab === 'password' ? (
              <motion.form
                key="password"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
                onSubmit={handlePasswordLogin}
                className="space-y-5"
              >
                <div>
                  <label className="form-label">{role === 'student' ? 'Email or Enrollment Number' : 'Email Address'}</label>
                  <div className="relative">
                    <HiOutlineMail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
                    <input
                      type={role === 'student' ? 'text' : 'email'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={role === 'student' ? 'Enter email or enrollment no.' : 'Enter your email'}
                      className="form-input !pl-11"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Password</label>
                  <div className="relative">
                    <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="form-input !pl-11 !pr-11"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-500 hover:text-dark-300"
                    >
                      {showPassword ? <HiOutlineEyeOff className="w-5 h-5" /> : <HiOutlineEye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full justify-center py-3"
                  style={{ background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})` }}
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Signing in...
                    </span>
                  ) : 'Sign In'}
                </button>

                {role === 'admin' && (
                  <p className="text-center text-dark-500 text-xs">
                    First time? <Link to="/admin/register" className="text-primary-400 hover:text-primary-300 underline">Register as admin</Link> with the first account creation.
                  </p>
                )}
                {role !== 'admin' && (
                  <p className="text-center text-dark-500 text-xs">
                    Contact your administrator for account access.
                  </p>
                )}
              </motion.form>
            ) : (
              <motion.div
                key="face"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {/* Camera View */}
                <div className="face-scanner aspect-[4/3] bg-dark-900 relative overflow-hidden rounded-2xl">
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover scale-x-[-1]"
                    onPlay={() => setFaceMessage('Position your face in the frame')}
                  />
                  <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

                  {/* Face detection overlay */}
                  {faceDetected && (
                    <div className="absolute inset-0 border-4 border-green-500/50 rounded-2xl pointer-events-none">
                      <div className="absolute top-2 left-2 bg-green-500/20 text-green-400 text-xs px-2 py-1 rounded-md font-medium">
                        ✓ Face Detected
                      </div>
                    </div>
                  )}

                  {/* Auto-scan indicator */}
                  {autoScanning && !faceLoading && (
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5 bg-dark-900/70 text-primary-400 text-xs px-2.5 py-1 rounded-md font-medium backdrop-blur-sm">
                      <span className="w-2 h-2 bg-primary-400 rounded-full animate-pulse" />
                      Auto-scanning
                    </div>
                  )}

                  {/* Verifying overlay */}
                  {faceLoading && (
                    <div className="absolute inset-0 bg-dark-900/40 flex items-center justify-center backdrop-blur-[2px]">
                      <div className="flex flex-col items-center gap-2">
                        <div className="spinner" style={{ width: '32px', height: '32px' }} />
                        <span className="text-white text-xs font-medium">Verifying identity...</span>
                      </div>
                    </div>
                  )}

                  {!cameraActive && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="spinner" />
                    </div>
                  )}
                </div>

                {/* Status message */}
                <p className="text-center text-dark-400 text-sm">{faceMessage}</p>

                {/* Manual scan button (fallback) */}
                <button
                  onClick={handleFaceDetect}
                  disabled={!cameraActive || !modelsLoaded || faceLoading}
                  className="btn-primary w-full justify-center py-3"
                  style={{ background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})` }}
                >
                  {faceLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Verifying...
                    </span>
                  ) : '🔍 Scan & Login'}
                </button>

                {autoScanning && (
                  <p className="text-center text-dark-500 text-xs">
                    Auto-detection is active — your face will be verified automatically
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
