import React, { useState, useEffect, useRef } from 'react';
import { 
  Smartphone, 
  Copy, 
  Check, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  RefreshCw, 
  ShieldCheck, 
  ArrowRight,
  ExternalLink,
  Wifi,
  WifiOff,
  Eye,
  QrCode
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL 
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '') 
  : (window.location.hostname === 'localhost' ? 'http://localhost:3000' : '');

const VO_API_BASE_URL = import.meta.env.VITE_VO_API_BASE_URL
  ? import.meta.env.VITE_VO_API_BASE_URL.replace(/\/+$/, '')
  : (window.location.hostname === 'localhost' ? 'http://localhost:3002' : API_BASE_URL);

const COUNTRY_CODES = [
  { code: '92', name: 'Pakistan (+92)', flag: '🇵🇰' },
  { code: '93', name: 'Afghanistan (+93)', flag: '🇦🇫' },
  { code: '91', name: 'India (+91)', flag: '🇮🇳' },
  { code: '1', name: 'United States (+1)', flag: '🇺🇸' },
  { code: '44', name: 'United Kingdom (+44)', flag: '🇬🇧' },
  { code: '234', name: 'Nigeria (+234)', flag: '🇳🇬' },
  { code: '263', name: 'Zimbabwe (+263)', flag: '🇿🇼' },
  { code: '233', name: 'Ghana (+233)', flag: '🇬🇭' },
  { code: '254', name: 'Kenya (+254)', flag: '🇰🇪' },
  { code: '256', name: 'Uganda (+256)', flag: '🇺🇬' },
  { code: '255', name: 'Tanzania (+255)', flag: '🇹🇿' },
  { code: '27', name: 'South Africa (+27)', flag: '🇿🇦' },
  { code: '237', name: 'Cameroon (+237)', flag: '🇨🇲' },
  { code: '221', name: 'Senegal (+221)', flag: '🇸🇳' },
  { code: '251', name: 'Ethiopia (+251)', flag: '🇪🇹' },
  { code: '252', name: 'Somalia (+252)', flag: '🇸🇴' },
  { code: '260', name: 'Zambia (+260)', flag: '🇿🇲' },
  { code: '265', name: 'Malawi (+265)', flag: '🇲🇼' },
  { code: '250', name: 'Rwanda (+250)', flag: '🇷🇼' },
  { code: '231', name: 'Liberia (+231)', flag: '🇱🇷' },
  { code: '232', name: 'Sierra Leone (+232)', flag: '🇸🇱' },
  { code: '220', name: 'Gambia (+220)', flag: '🇬🇲' },
  { code: '267', name: 'Botswana (+267)', flag: '🇧🇼' },
  { code: '258', name: 'Mozambique (+258)', flag: '🇲🇿' },
  { code: '243', name: 'DR Congo (+243)', flag: '🇨🇩' },
  { code: '225', name: "Ivory Coast (+225)", flag: '🇨🇮' },
  { code: '971', name: 'UAE (+971)', flag: '🇦🇪' },
  { code: '966', name: 'Saudi Arabia (+966)', flag: '🇸🇦' },
  { code: '62', name: 'Indonesia (+62)', flag: '🇮🇩' },
  { code: '880', name: 'Bangladesh (+880)', flag: '🇧🇩' },
  { code: '55', name: 'Brazil (+55)', flag: '🇧🇷' },
  { code: '509', name: 'Haiti (+509)', flag: '🇭🇹' },
  { code: '49', name: 'Germany (+49)', flag: '🇩🇪' },
  { code: '33', name: 'France (+33)', flag: '🇫🇷' },
  { code: '39', name: 'Italy (+39)', flag: '🇮🇹' },
  { code: '34', name: 'Spain (+34)', flag: '🇪🇸' },
  { code: '90', name: 'Turkey (+90)', flag: '🇹🇷' },
  { code: '20', name: 'Egypt (+20)', flag: '🇪🇬' },
  { code: '60', name: 'Malaysia (+60)', flag: '🇲🇾' },
  { code: '63', name: 'Philippines (+63)', flag: '🇵🇭' },
  { code: 'custom', name: 'Other / Custom (+)', flag: '🌐' }
];

export default function App() {
  // Bot Tab: 'normal' (8-Digit Pair Code) | 'viewonce' (Only ViewOnce Bot via QR)
  const [activeTab, setActiveTab] = useState('normal');

  const [countryCode, setCountryCode] = useState('92');
  const [customCountryCode, setCustomCountryCode] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [fullPhone, setFullPhone] = useState('');
  
  // Status states: 'READY' | 'REQUESTING' | 'WAITING_WHATSAPP' | 'WAITING_QR' | 'CONNECTING' | 'CONNECTED' | 'EXPIRED' | 'FAILED'
  const [status, setStatus] = useState('READY');
  const [pairingCode, setPairingCode] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState(null);
  const [requestId, setRequestId] = useState(null);
  const [token, setToken] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [copied, setCopied] = useState(false);
  const [expiresIn, setExpiresIn] = useState(120); // 2 mins in seconds

  // Backend Health State
  const [backendHealth, setBackendHealth] = useState({ online: false, checking: true });

  const pollIntervalRef = useRef(null);
  const timerRef = useRef(null);

  // Check Backend Health on mount, tab change & periodically
  useEffect(() => {
    async function checkHealth() {
      const healthUrl = activeTab === 'viewonce'
        ? `${VO_API_BASE_URL}/api/vo/health`
        : `${API_BASE_URL}/api/health`;
      try {
        const res = await fetch(healthUrl, { method: 'GET' });
        if (res.ok) {
          const data = await res.json();
          setBackendHealth({ online: true, checking: false, activeSessions: data.activeSessions });
        } else {
          setBackendHealth({ online: false, checking: false });
        }
      } catch (_) {
        setBackendHealth({ online: false, checking: false });
      }
    }

    setBackendHealth({ online: false, checking: true });
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, [activeTab]);

  // Countdown timer when pairing code or QR is active
  useEffect(() => {
    if ((status === 'WAITING_WHATSAPP' || status === 'WAITING_QR') && expiresIn > 0) {
      timerRef.current = setInterval(() => {
        setExpiresIn(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setStatus('EXPIRED');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(timerRef.current);
  }, [status, expiresIn]);

  // Polling backend for connection status
  useEffect(() => {
    if ((status === 'WAITING_WHATSAPP' || status === 'WAITING_QR' || status === 'CONNECTING') && requestId) {
      const statusUrl = activeTab === 'viewonce'
        ? `${VO_API_BASE_URL}/api/vo/pairing/status/${requestId}`
        : `${API_BASE_URL}/api/pairing/status/${requestId}`;

      pollIntervalRef.current = setInterval(async () => {
        try {
          const headers = token ? { 'X-Pairing-Token': token } : {};
          const res = await fetch(statusUrl, { headers });
          if (!res.ok) {
            if (res.status === 404) {
              setStatus('EXPIRED');
              clearInterval(pollIntervalRef.current);
            }
            return;
          }

          const data = await res.json();
          if (data.pairingCode) {
            setPairingCode(data.pairingCode);
          }
          if (data.status === 'WAITING_WHATSAPP' && status !== 'WAITING_WHATSAPP') {
            setStatus('WAITING_WHATSAPP');
          }
          if (data.qrImageUrl) {
            setQrImageUrl(data.qrImageUrl);
          }
          if (data.status === 'WAITING_QR' && status !== 'WAITING_QR') {
            setStatus('WAITING_QR');
          }
          if (data.status === 'CONNECTED') {
            setStatus('CONNECTED');
            clearInterval(pollIntervalRef.current);
            clearInterval(timerRef.current);
          } else if (data.status === 'EXPIRED') {
            setStatus('EXPIRED');
            clearInterval(pollIntervalRef.current);
          } else if (data.status === 'FAILED') {
            setStatus('FAILED');
            setErrorMsg(data.message || 'WhatsApp rejected the connection request.');
            clearInterval(pollIntervalRef.current);
          }
        } catch (err) {
          // Keep polling silently on temporary network glitches
        }
      }, 2500);
    }

    return () => clearInterval(pollIntervalRef.current);
  }, [status, requestId, token, activeTab]);

  const handleGenerateCode = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    const activeCode = countryCode === 'custom' 
      ? customCountryCode.replace(/[^0-9]/g, '') 
      : countryCode;

    if (!activeCode) {
      setErrorMsg('Please enter a valid country code (e.g. 93, 92, 1).');
      return;
    }

    const cleanInput = phoneNumber.replace(/[^0-9]/g, '').replace(/^0+/, '');
    if (!cleanInput || cleanInput.length < 5) {
      setErrorMsg('Please enter a valid phone number.');
      return;
    }

    const combined = `${activeCode}${cleanInput}`;
    setFullPhone(combined);
    setStatus('REQUESTING');
    setPairingCode(null);
    setQrImageUrl(null);

    const requestUrl = activeTab === 'viewonce'
      ? `${VO_API_BASE_URL}/api/vo/pairing/request`
      : `${API_BASE_URL}/api/pairing/request`;

    try {
      const res = await fetch(requestUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: combined })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setStatus('FAILED');
        setErrorMsg(data.error || 'Failed to request pairing. Please try again.');
        return;
      }

      if (data.alreadyConnected) {
        setStatus('CONNECTED');
        return;
      }

      setRequestId(data.requestId);
      setToken(data.token);
      setExpiresIn(data.expiresInSeconds || 120);

      if (activeTab === 'viewonce' && data.qrImageUrl && !data.pairingCode) {
        setQrImageUrl(data.qrImageUrl || null);
        setStatus('WAITING_QR');
      } else {
        setPairingCode(data.pairingCode || null);
        setStatus(data.pairingCode ? 'WAITING_WHATSAPP' : 'CONNECTING');
      }
    } catch (err) {
      setStatus('FAILED');
      setErrorMsg('Could not reach backend service. Please check your network or server URL.');
    }
  };

  const copyToClipboard = () => {
    if (!pairingCode) return;
    navigator.clipboard.writeText(pairingCode.replace(/-/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const resetForm = () => {
    setStatus('READY');
    setPairingCode(null);
    setQrImageUrl(null);
    setRequestId(null);
    setToken(null);
    setErrorMsg(null);
    setExpiresIn(120);
    clearInterval(pollIntervalRef.current);
    clearInterval(timerRef.current);
  };

  const switchTab = (tab) => {
    if (tab === activeTab) return;
    resetForm();
    setActiveTab(tab);
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#fafafa] text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-bold text-sm">
              Z
            </div>
            <div>
              <span className="font-semibold tracking-tight text-slate-900 text-base">ZOXER BOT</span>
              <span className="text-xs text-slate-500 block leading-none">Session Gateway</span>
            </div>
          </div>

          {/* Backend Service Health Indicator */}
          <div className="flex items-center space-x-2 text-xs font-medium px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50">
            {backendHealth.checking ? (
              <>
                <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin" />
                <span className="text-slate-500">Connecting...</span>
              </>
            ) : backendHealth.online ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-slate-700">Service Online</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-slate-600">Service Unavailable</span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-10 flex flex-col justify-center">
        {/* Bot Mode Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-xl mb-5 border border-slate-200">
          <button
            type="button"
            onClick={() => switchTab('normal')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center space-x-2 transition-all ${
              activeTab === 'normal'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Normal Bot</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('viewonce')}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center space-x-2 transition-all ${
              activeTab === 'viewonce'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-4 h-4 text-emerald-600" />
            <span>Only ViewOnce Bot</span>
          </button>
        </div>

        {/* Step: CONNECTED */}
        {status === 'CONNECTED' ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-sm text-center">
            <div className="w-14 h-14 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-5 text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-2">
              {activeTab === 'viewonce' ? 'ViewOnce Bot Connected!' : 'WhatsApp Connected!'}
            </h1>
            <p className="text-sm text-slate-600 mb-6 max-w-sm mx-auto">
              Your {activeTab === 'viewonce' ? 'Only ViewOnce Bot ' : ''}session for <span className="font-mono font-semibold text-slate-900">+{fullPhone}</span> is now active and isolated.
            </p>

            {activeTab === 'viewonce' ? (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-left mb-6 space-y-2">
                <div className="flex items-center text-xs text-slate-700 font-medium">
                  <Check className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                  <span><strong className="font-mono">.ping</strong> — Test bot response</span>
                </div>
                <div className="flex items-center text-xs text-slate-700 font-medium">
                  <Check className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                  <span><strong className="font-mono">.menu</strong> — Show ViewOnce Bot commands</span>
                </div>
                <div className="flex items-center text-xs text-slate-700 font-medium">
                  <Check className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                  <span><strong className="font-mono">.vv</strong> — Reveal View-Once media in chat</span>
                </div>
                <div className="flex items-center text-xs text-slate-700 font-medium">
                  <Check className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                  <span><strong>❤️ / .heart</strong> — Secretly send View-Once to your private You chat</span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-left mb-6 space-y-2">
                <div className="flex items-center text-xs text-slate-700 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                  Session security keys stored persistently
                </div>
                <div className="flex items-center text-xs text-slate-700 font-medium">
                  <Check className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                  Autofollow verified for official channel
                </div>
                <div className="flex items-center text-xs text-slate-700 font-medium">
                  <Check className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                  Newsletter automated reaction engine active
                </div>
              </div>
            )}

            <button
              onClick={resetForm}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
            >
              Connect Another Number
            </button>
          </div>
        ) : activeTab === 'viewonce' && (status === 'WAITING_QR' || (status === 'CONNECTING' && requestId)) ? (
          /* Step: DISPLAY QR CODE FOR VIEWONCE BOT */
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
            <div className="text-center mb-6">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                Only ViewOnce Bot (Android 13 QR)
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Scan QR on Normal WhatsApp
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                For number: <span className="font-mono font-medium text-slate-800">+{fullPhone}</span>
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 text-center mb-6">
              {qrImageUrl ? (
                <div className="inline-block bg-white p-3 rounded-xl border border-slate-200 shadow-sm mb-3">
                  <img
                    src={qrImageUrl}
                    alt="ViewOnce Bot WhatsApp QR Code"
                    className="w-56 h-56 mx-auto"
                  />
                </div>
              ) : (
                <div className="w-56 h-56 mx-auto flex flex-col items-center justify-center text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin mb-2" />
                  <span className="text-xs">Generating QR Code...</span>
                </div>
              )}
              <div className="text-xs text-slate-400">
                Expires in: <strong className="font-mono text-slate-600">{formatTimer(expiresIn)}</strong>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                How to link ViewOnce Bot:
              </h3>
              <ol className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">1</span>
                  <span>Open <strong>Normal WhatsApp</strong> (do not use WhatsApp Business).</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">2</span>
                  <span>Tap <strong>Settings</strong> or <strong>Three Dots ⋮</strong> &gt; <strong>Linked Devices</strong>.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">3</span>
                  <span>Tap <strong>Link a Device</strong> and scan the QR code above.</span>
                </li>
              </ol>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-center justify-between text-xs mb-4">
              <div className="flex items-center space-x-2 text-slate-700">
                <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                <span>Waiting for QR scan confirmation...</span>
              </div>
              <span className="text-slate-400 font-mono text-[11px]">Polling auto-active</span>
            </div>

            <button
              onClick={resetForm}
              className="w-full py-2 text-center text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              Cancel / Try another number
            </button>
          </div>
        ) : status === 'WAITING_WHATSAPP' && pairingCode ? (
          /* Step: DISPLAY PAIRING CODE & INSTRUCTIONS */
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
            <div className="text-center mb-6">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                Pairing Code Generated
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Enter Code on WhatsApp
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                For number: <span className="font-mono font-medium text-slate-800">+{fullPhone}</span>
              </p>
            </div>

            {/* Code Display Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 text-center mb-6 relative">
              <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 mb-2">
                Your 8-Digit Pairing Code
              </div>
              <div className="font-mono text-3xl sm:text-4xl font-bold tracking-wider text-slate-900 mb-3 select-all">
                {pairingCode}
              </div>

              <div className="flex items-center justify-center space-x-3">
                <button
                  onClick={copyToClipboard}
                  className="inline-flex items-center px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 rounded-md text-xs font-medium transition shadow-sm"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 mr-1.5" />
                      Copied to Clipboard
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                      Copy Code
                    </>
                  )}
                </button>
                <span className="text-xs text-slate-400">
                  Expires in: <strong className="font-mono text-slate-600">{formatTimer(expiresIn)}</strong>
                </span>
              </div>
            </div>

            {/* Instructions */}
            <div className="border-t border-slate-100 pt-5 mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                How to link on your phone:
              </h3>
              <ol className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Open <strong>WhatsApp</strong> on your mobile phone.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">
                    2
                  </span>
                  <span>Tap <strong>Settings</strong> (iOS) or <strong>Three Dots ⋮</strong> (Android) &gt; <strong>Linked Devices</strong>.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Tap <strong>Link a Device</strong>.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">
                    4
                  </span>
                  <span>At the bottom, tap <strong>"Link with phone number instead"</strong>.</span>
                </li>
                <li className="flex items-start">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] mr-2.5 flex-shrink-0 mt-0.5">
                    5
                  </span>
                  <span>Enter the 8-digit code: <strong className="font-mono text-slate-900">{pairingCode}</strong></span>
                </li>
              </ol>
            </div>

            {/* Live Waiting Status Footer */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex items-center justify-between text-xs mb-4">
              <div className="flex items-center space-x-2 text-slate-700">
                <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />
                <span>Waiting for WhatsApp confirmation...</span>
              </div>
              <span className="text-slate-400 font-mono text-[11px]">Polling auto-active</span>
            </div>

            <button
              onClick={resetForm}
              className="w-full py-2 text-center text-xs font-medium text-slate-500 hover:text-slate-800 transition"
            >
              Cancel / Try another number
            </button>
          </div>
        ) : (
          /* Step: ENTER PHONE NUMBER */
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {activeTab === 'viewonce' ? 'Only ViewOnce Bot' : 'Connect Your WhatsApp'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {activeTab === 'viewonce'
                  ? 'Dedicated View-Once recovery bot (.ping, .menu, .vv, ❤️).'
                  : 'Link your WhatsApp account to get started with Zoxer Bot.'}
              </p>
            </div>

            {activeTab === 'viewonce' && (
              <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start space-x-2.5 text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>8-Digit Pairing Code Supported:</strong> ViewOnce Bot works on both <strong>Normal WhatsApp & WhatsApp Business</strong> using a simple <strong>8-Digit Pair Code</strong> (automatically switches to Android 13 after pairing for ViewOnce recovery).
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2.5 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {status === 'EXPIRED' && (
              <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start space-x-2.5 text-xs text-amber-800">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>Pairing code expired. Please generate a new code.</span>
              </div>
            )}

            <form onSubmit={handleGenerateCode} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <div className="flex rounded-lg border border-slate-200 focus-within:border-slate-400 focus-within:ring-1 focus-within:ring-slate-400 transition bg-white shadow-sm overflow-hidden">
                  {/* Country Selector */}
                  <div className="flex-shrink-0 border-r border-slate-200 bg-slate-50">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="h-10 px-2 sm:px-3 bg-transparent text-xs font-medium text-slate-700 focus:outline-none cursor-pointer max-w-[130px] sm:max-w-[165px]"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {c.code === 'custom' ? c.name : `+${c.code} (${c.name.split(' (')[0]})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Manual/Custom Country Code Input (Visible when "Other / Custom" selected) */}
                  {countryCode === 'custom' && (
                    <div className="flex-shrink-0 flex items-center border-r border-slate-200 bg-slate-100/70 px-2">
                      <span className="text-xs font-semibold text-slate-500 mr-1">+</span>
                      <input
                        type="tel"
                        required
                        placeholder="Code"
                        value={customCountryCode}
                        onChange={(e) => setCustomCountryCode(e.target.value.replace(/[^0-9]/g, ''))}
                        disabled={status === 'REQUESTING'}
                        className="w-14 sm:w-16 h-10 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                        title="Enter numeric country code e.g. 93, 44, 1"
                      />
                    </div>
                  )}

                  {/* Number Input */}
                  <input
                    type="tel"
                    required
                    placeholder="3001234567"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    disabled={status === 'REQUESTING'}
                    className="flex-1 h-10 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  {countryCode === 'custom' 
                    ? 'Enter country code (e.g. 93 for Afghanistan) then phone number without leading 0.' 
                    : 'Enter digits without spaces or leading zero (e.g. 3232391033).'}
                </p>
              </div>

              <button
                type="submit"
                disabled={status === 'REQUESTING' || !phoneNumber || (countryCode === 'custom' && !customCountryCode)}
                className="w-full h-10 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-medium rounded-lg transition-colors shadow-sm flex items-center justify-center space-x-2"
              >
                {status === 'REQUESTING' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Requesting Pairing Code...</span>
                  </>
                ) : (
                  <>
                    <span>Generate Pairing Code</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center space-x-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              <span>Official WhatsApp Multi-Device Pairing Protocol</span>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Zoxer Bot • Professional WhatsApp Automation</span>
          <span className="font-mono text-[11px]">Powered by Baileys Multi-Session</span>
        </div>
      </footer>
    </div>
  );
}
