import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5001/api';
const TENANT_ID = 'default'; // demo tenant

export default function App({ socket }) {
    const [token, setToken] = useState(localStorage.getItem('token') || '');
    const [user, setUser] = useState(null);
    const [videos, setVideos] = useState([]);
    const [uploadStatus, setUploadStatus] = useState({});

    // Auth
    const login = async () => {
        try {
            const res = await axios.post(`${API_BASE}/auth/login`, {
                email: 'admin@test.com',
                password: 'password',
                tenantId: TENANT_ID
            });
            localStorage.setItem('token', res.data.token);
            setToken(res.data.token);
            setUser(res.data.user);
        } catch (err) {
            console.error("Login failed", err);
            alert("Login failed. Did you register first?");
        }
    };

    // Register demo user (run once)
    const register = async () => {
        try {
            await axios.post(`${API_BASE}/auth/register`, {
                email: 'admin@test.com',
                password: 'password',
                tenantId: TENANT_ID,
                role: 'admin'
            });
            login();
        } catch (err) {
            console.error("Registration failed", err);
            // If already exists, just try to login
            login();
        }
    };

    // Fetch videos
    useEffect(() => {
        if (!token) return;
        axios.get(`${API_BASE}/videos?tenantId=${TENANT_ID}`, {
            headers: { Authorization: `Bearer ${token}` }
        }).then(res => setVideos(res.data))
            .catch(err => console.error("Fetch videos failed", err));
    }, [token]);

    // Socket events
    useEffect(() => {
        if (!socket) return;

        socket.emit('join-tenant', TENANT_ID);
        socket.on('videoStatus', (data) => {
            setUploadStatus(prev => ({ ...prev, [data.videoId]: data }));
            // Refresh list
            if (token) {
                axios.get(`${API_BASE}/videos?tenantId=${TENANT_ID}`, {
                    headers: { Authorization: `Bearer ${token}` }
                }).then(res => setVideos(res.data));
            }
        });

        return () => {
            socket.off('videoStatus');
        };
    }, [token, socket]);

    // Upload
    const handleUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('video', file);

        try {
            await axios.post(`${API_BASE}/videos?tenantId=${TENANT_ID}`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
        } catch (err) {
            console.error("Upload failed", err);
        }
    };

    if (!token) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-black to-gray-800 text-white p-6">
                <div className="max-w-md w-full bg-white/10 backdrop-blur-xl p-8 rounded-3xl border border-white/20 shadow-2xl text-center">
                    <h1 className="text-4xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                        Video App
                    </h1>
                    <p className="text-gray-400 mb-8">Secure multi-tenant video management and analysis platform.</p>
                    <button
                        onClick={register}
                        className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-95 shadow-lg shadow-blue-500/25"
                    >
                        Register & Login (Demo Admin)
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-gray-100 font-sans">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-white/10">
                <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h1 className="text-xl font-bold tracking-tight">Video<span className="text-blue-500">App</span></h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="px-3 py-1 bg-white/5 rounded-full text-xs font-medium text-gray-400 border border-white/10">
                            Tenant: {TENANT_ID}
                        </span>
                        <button
                            onClick={() => { localStorage.removeItem('token'); setToken(''); }}
                            className="text-sm text-gray-400 hover:text-white transition-colors"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-10">
                {/* Upload Section */}
                <section className="mb-12">
                    <div className="relative group">
                        <input
                            type="file"
                            accept="video/*"
                            onChange={handleUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="border-2 border-dashed border-white/10 group-hover:border-blue-500/50 bg-white/5 rounded-3xl p-12 text-center transition-all duration-300">
                            <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                                <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold mb-1">Upload New Video</h3>
                            <p className="text-gray-500 text-sm">Drag and drop or click to browse (MP4, MOV, AVI)</p>
                        </div>
                    </div>
                </section>

                {/* Video Grid */}
                <section>
                    <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
                        Your Library
                        <span className="text-sm font-normal text-gray-500 bg-white/5 px-2 py-0.5 rounded-md">{videos.length}</span>
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {videos.map(v => (
                            <div key={v._id} className="group bg-white/5 rounded-3xl border border-white/10 overflow-hidden hover:border-white/20 transition-all duration-300 hover:shadow-2xl hover:shadow-black">
                                {/* Video Preview / Player */}
                                <div className="aspect-video bg-black relative flex items-center justify-center overflow-hidden">
                                    {v.status === 'approved' ? (
                                        <video
                                            src={`http://localhost:5001/stream/${v._id}?tenantId=${TENANT_ID}&token=${token}`}
                                            controls
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="text-center p-6">
                                            <div className="animate-pulse mb-3">
                                                {v.status === 'processing' ? (
                                                    <svg className="w-12 h-12 text-blue-500 mx-auto animate-spin" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                ) : v.status === 'blocked' ? (
                                                    <svg className="w-12 h-12 text-red-500 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                                    </svg>
                                                ) : (
                                                    <svg className="w-12 h-12 text-gray-600 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                                    </svg>
                                                )}
                                            </div>
                                            <p className="text-sm font-medium text-gray-400 capitalize">{v.status}...</p>
                                        </div>
                                    )}
                                </div>

                                {/* Info */}
                                <div className="p-6">
                                    <div className="flex justify-between items-start mb-4">
                                        <h3 className="font-semibold text-lg truncate flex-1 mr-2" title={v.originalName}>
                                            {v.originalName}
                                        </h3>
                                        <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${v.status === 'approved' ? 'bg-green-500/10 text-green-500' :
                                            v.status === 'blocked' ? 'bg-red-500/10 text-red-500' :
                                                'bg-blue-500/10 text-blue-500'
                                            }`}>
                                            {v.status}
                                        </span>
                                    </div>

                                    {/* Analysis Result */}
                                    {(uploadStatus[v._id]?.analysis || v.analysisResult) && (
                                        <div className="mt-4 pt-4 border-t border-white/5">
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">AI Insights</p>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div className="bg-white/5 p-2 rounded-lg">
                                                    <p className="text-[10px] text-gray-500">Sensitivity</p>
                                                    <p className="text-sm font-medium">{(uploadStatus[v._id]?.analysis || v.analysisResult).confidence * 100}%</p>
                                                </div>
                                                <div className="bg-white/5 p-2 rounded-lg">
                                                    <p className="text-[10px] text-gray-500">Content</p>
                                                    <p className="text-sm font-medium">{(uploadStatus[v._id]?.analysis || v.analysisResult).sensitiveContent ? 'Flagged' : 'Safe'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
}
