import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';
import { toast } from 'react-toastify';
import { HiOutlineCamera, HiOutlineLockClosed, HiOutlineCheckCircle } from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';
import { registerFace, changePassword } from '../../services/api';

const Settings = () => {
  const { user } = useAuth();
  
  // Tab state
  const [activeTab, setActiveTab] = useState('faceid');

  // Face ID states
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [password, setPassword] = useState('');
  const [faceData, setFaceData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const webcamRef = useRef(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
        setModelsLoaded(true);
      } catch (error) {
        console.error('Failed to load models:', error);
        toast.error('Failed to load Face ID AI models');
      }
    };
    loadModels();
  }, []);

  const captureAndScanFace = async () => {
    if (!webcamRef.current) return;
    
    setScanning(true);
    try {
      const imageSrc = webcamRef.current.getScreenshot();
      
      // Create HTML image element from base64 string
      const img = new Image();
      img.src = imageSrc;
      
      await new Promise(resolve => {
        img.onload = resolve;
      });

      const detections = await faceapi
        .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detections) {
        toast.error('No face detected. Please ensure your face is clearly visible.');
        setScanning(false);
        return;
      }

      setFaceData({
        descriptor: Array.from(detections.descriptor),
        image: imageSrc
      });
      
      toast.success('Face scanned successfully!');
    } catch (error) {
      console.error('Scanning error:', error);
      toast.error('An error occurred while scanning face');
    } finally {
      setScanning(false);
    }
  };

  const handleRegisterFace = async (e) => {
    e.preventDefault();
    if (!faceData) {
      return toast.warning('Please scan your face first');
    }
    if (!password) {
      return toast.warning('Please enter your password to confirm');
    }

    setIsSubmitting(true);
    try {
      // Send array of descriptors (we capture one snapshot, so array of 1)
      await registerFace({
        descriptors: [faceData.descriptor],
        faceImage: faceData.image,
        password: password
      });
      
      toast.success('Face ID registered successfully!');
      setFaceData(null);
      setPassword('');
      // Optionally update user context here to reflect hasFaceData = true
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to register Face ID');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Profile / Password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      return toast.warning('New password must be at least 6 characters');
    }
    if (newPassword !== confirmPassword) {
      return toast.error('New passwords do not match');
    }
    setIsUpdatingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      toast.success('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update password');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-dark-400 text-sm mt-1">Manage your account and biometric security</p>
      </motion.div>

      <div className="flex gap-6 flex-col md:flex-row">
        {/* Settings Sidebar */}
        <div className="w-full md:w-64 flex-shrink-0">
          <div className="glass-card p-2 flex flex-col gap-1">
            <button
              onClick={() => setActiveTab('faceid')}
              className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'faceid' 
                  ? 'bg-primary-600/20 text-primary-400 border border-primary-500/20' 
                  : 'text-dark-300 hover:bg-dark-800 hover:text-white'
              }`}
            >
              Face ID Setup
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'profile' 
                  ? 'bg-primary-600/20 text-primary-400 border border-primary-500/20' 
                  : 'text-dark-300 hover:bg-dark-800 hover:text-white'
              }`}
            >
              Profile Details
            </button>
          </div>
        </div>

        {/* Settings Content */}
        <div className="flex-1">
          {activeTab === 'faceid' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card p-6"
            >
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-dark-800">
                <div className="w-10 h-10 rounded-lg bg-primary-600/20 flex items-center justify-center text-primary-400">
                  <HiOutlineCamera className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Biometric Authentication</h2>
                  <p className="text-sm text-dark-400">Register your face for passwordless login</p>
                </div>
              </div>

              {user?.hasFaceData && !faceData && (
                <div className="mb-6 p-4 rounded-lg bg-success-500/10 border border-success-500/20 flex items-start gap-3">
                  <HiOutlineCheckCircle className="w-5 h-5 text-success-500 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-success-500">Face ID is Active</h4>
                    <p className="text-xs text-dark-300 mt-1">
                      You already have a Face ID registered. You can scan again below to overwrite your existing face data.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Camera Section */}
                <div className="flex flex-col gap-4">
                  <div className="relative rounded-xl overflow-hidden bg-dark-900 border border-dark-800 aspect-video flex items-center justify-center">
                    {!modelsLoaded ? (
                      <div className="flex flex-col items-center text-dark-400 gap-2">
                        <div className="spinner w-8 h-8" />
                        <span className="text-sm font-medium">Loading AI Models...</span>
                      </div>
                    ) : (
                      <>
                        <Webcam
                          audio={false}
                          ref={webcamRef}
                          screenshotFormat="image/jpeg"
                          videoConstraints={{ facingMode: "user" }}
                          className="w-full h-full object-cover"
                          mirrored={true}
                        />
                        {scanning && (
                          <div className="absolute inset-0 face-scanner" />
                        )}
                        {faceData && (
                          <div className="absolute inset-0 bg-success-500/20 flex items-center justify-center backdrop-blur-sm">
                            <div className="flex flex-col items-center text-success-400 bg-dark-950/80 px-4 py-3 rounded-xl border border-success-500/30">
                              <HiOutlineCheckCircle className="w-8 h-8 mb-1" />
                              <span className="text-sm font-bold">Face Scanned</span>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <button 
                    type="button"
                    onClick={captureAndScanFace}
                    disabled={!modelsLoaded || scanning}
                    className="btn-secondary w-full justify-center py-3"
                  >
                    {scanning ? 'Scanning...' : faceData ? 'Rescan Face' : 'Scan My Face'}
                  </button>
                </div>

                {/* Form Section */}
                <form onSubmit={handleRegisterFace} className="flex flex-col justify-center">
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                      <HiOutlineLockClosed className="w-4 h-4 text-dark-400" />
                      Security Verification
                    </h3>
                    <p className="text-xs text-dark-400 mb-4">
                      Please enter your current account password to securely save or update your Face ID.
                    </p>
                    
                    <label className="form-label">Account Password</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="btn-primary w-full justify-center py-3"
                    disabled={!faceData || !password || isSubmitting}
                  >
                    {isSubmitting ? (
                      <><div className="spinner w-4 h-4" /> Saving...</>
                    ) : (
                      'Save Face ID'
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card p-6"
            >
              <div className="flex items-center gap-3 mb-6 pb-4 border-b border-dark-800">
                <div className="w-10 h-10 rounded-lg bg-primary-600/20 flex items-center justify-center text-primary-400">
                  <HiOutlineLockClosed className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Profile & Security Settings</h2>
                  <p className="text-sm text-dark-400">Manage your profile details and change password</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Profile Information */}
                <div>
                  <h3 className="text-sm font-semibold text-white mb-4">Account Information</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-dark-500 block mb-1">Full Name</label>
                      <div className="p-3 rounded-lg bg-dark-900 border border-dark-800 text-sm text-white">
                        {user?.name}
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-dark-500 block mb-1">Email Address</label>
                      <div className="p-3 rounded-lg bg-dark-900 border border-dark-800 text-sm text-white">
                        {user?.email}
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-dark-500 block mb-1">Account Role</label>
                      <div className="p-3 rounded-lg bg-dark-900 border border-dark-800 text-sm text-white capitalize">
                        {user?.role}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Change Password Form */}
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <h3 className="text-sm font-semibold text-white mb-4">Change Password</h3>
                  
                  <div>
                    <label className="form-label">Current Password</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">New Password</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">Confirm New Password</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Retype new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="btn-primary w-full justify-center py-3 mt-6"
                    disabled={isUpdatingPassword}
                  >
                    {isUpdatingPassword ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Updating...
                      </span>
                    ) : (
                      'Update Password'
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
