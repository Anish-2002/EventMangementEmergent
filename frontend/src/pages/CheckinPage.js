import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { useAuth } from '../context/AuthContext';
import { 
    ArrowLeft, Camera, CameraOff, CheckCircle, XCircle, 
    User, Ticket, RefreshCw, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function CheckinPage() {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const { user, getAuthHeader, isAuthenticated } = useAuth();
    const [event, setEvent] = useState(null);
    const [tickets, setTickets] = useState([]);
    const [stats, setStats] = useState({ total: 0, checked_in: 0, pending: 0 });
    const [loading, setLoading] = useState(true);
    const [scanning, setScanning] = useState(false);
    const [scanResult, setScanResult] = useState(null);
    const scannerRef = useRef(null);
    const html5QrCodeRef = useRef(null);

    useEffect(() => {
        if (!isAuthenticated || user?.role !== 'organizer') {
            navigate('/login');
            return;
        }
        fetchEventData();
    }, [isAuthenticated, user, eventId]);

    useEffect(() => {
        return () => {
            if (html5QrCodeRef.current) {
                html5QrCodeRef.current.stop().catch(console.error);
            }
        };
    }, []);

    const fetchEventData = async () => {
        try {
            const response = await axios.get(
                `${API_URL}/api/checkin/event/${eventId}/tickets`,
                { headers: getAuthHeader() }
            );
            setEvent(response.data.event);
            setTickets(response.data.tickets);
            setStats(response.data.stats);
        } catch (error) {
            console.error('Failed to fetch event data:', error);
            if (error.response?.status === 403) {
                toast.error('You are not authorized to check in for this event');
                navigate('/dashboard');
            }
        } finally {
            setLoading(false);
        }
    };

    const startScanner = async () => {
        try {
            const { Html5Qrcode } = await import('html5-qrcode');
            
            if (!scannerRef.current) return;
            
            const html5QrCode = new Html5Qrcode('qr-reader');
            html5QrCodeRef.current = html5QrCode;

            await html5QrCode.start(
                { facingMode: 'environment' },
                {
                    fps: 10,
                    qrbox: { width: 250, height: 250 },
                    aspectRatio: 1
                },
                onScanSuccess,
                onScanFailure
            );
            
            setScanning(true);
        } catch (error) {
            console.error('Failed to start scanner:', error);
            toast.error('Failed to access camera. Please allow camera permissions.');
        }
    };

    const stopScanner = async () => {
        if (html5QrCodeRef.current) {
            try {
                await html5QrCodeRef.current.stop();
                html5QrCodeRef.current = null;
                setScanning(false);
            } catch (error) {
                console.error('Failed to stop scanner:', error);
            }
        }
    };

    const onScanSuccess = async (decodedText) => {
        try {
            const data = JSON.parse(decodedText);
            if (data.ticket_uuid) {
                await handleCheckin(data.ticket_uuid);
            }
        } catch (error) {
            console.error('Invalid QR code:', error);
            setScanResult({ success: false, message: 'Invalid QR code format' });
        }
    };

    const onScanFailure = (error) => {
        // Silent failure for continuous scanning
    };

    const handleCheckin = async (ticketUuid) => {
        // Pause scanner briefly
        if (html5QrCodeRef.current) {
            await html5QrCodeRef.current.pause();
        }

        try {
            const response = await axios.post(
                `${API_URL}/api/checkin/${ticketUuid}`,
                {},
                { headers: getAuthHeader() }
            );
            
            setScanResult({
                success: true,
                message: response.data.message,
                ticket: response.data.ticket
            });
            
            toast.success(`Checked in: ${response.data.ticket.user_name}`);
            
            // Refresh data
            fetchEventData();
            
        } catch (error) {
            const message = error.response?.data?.detail || 'Check-in failed';
            setScanResult({ success: false, message });
            toast.error(message);
        }

        // Resume scanner after delay
        setTimeout(() => {
            if (html5QrCodeRef.current) {
                html5QrCodeRef.current.resume();
            }
            setScanResult(null);
        }, 3000);
    };

    if (loading) {
        return (
            <Layout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
                </div>
            </Layout>
        );
    }

    if (!event) return null;

    const progressPercent = stats.total > 0 ? (stats.checked_in / stats.total) * 100 : 0;

    return (
        <Layout>
            <div className="max-w-2xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex items-center gap-4 mb-8">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate('/dashboard')}
                        data-testid="checkin-back-btn"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="font-display text-2xl font-bold text-white">Check-in</h1>
                        <p className="text-muted-foreground">{event.title}</p>
                    </div>
                </div>

                {/* Stats */}
                <div className="p-6 rounded-2xl bg-card border border-white/5 mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Ticket className="w-5 h-5 text-emerald-400" />
                            <span className="text-white font-medium">Attendance</span>
                        </div>
                        <span className="text-lg font-bold text-white">
                            {stats.checked_in} / {stats.total}
                        </span>
                    </div>
                    <Progress value={progressPercent} className="h-2" />
                    <div className="flex justify-between mt-2 text-sm text-muted-foreground">
                        <span>{stats.pending} pending</span>
                        <span>{progressPercent.toFixed(0)}% checked in</span>
                    </div>
                </div>

                {/* Scanner */}
                <div className="rounded-2xl bg-card border border-white/5 overflow-hidden mb-6">
                    <div className="p-4 border-b border-white/5 flex items-center justify-between">
                        <span className="font-medium text-white">QR Scanner</span>
                        <Button
                            variant={scanning ? 'destructive' : 'default'}
                            size="sm"
                            onClick={scanning ? stopScanner : startScanner}
                            className={!scanning ? 'bg-emerald-500 hover:bg-emerald-600 text-black' : ''}
                            data-testid="checkin-scanner-toggle"
                        >
                            {scanning ? (
                                <>
                                    <CameraOff className="w-4 h-4 mr-2" />
                                    Stop
                                </>
                            ) : (
                                <>
                                    <Camera className="w-4 h-4 mr-2" />
                                    Start Scanner
                                </>
                            )}
                        </Button>
                    </div>

                    <div className="relative aspect-square bg-black">
                        <div 
                            id="qr-reader" 
                            ref={scannerRef}
                            className="w-full h-full"
                        />
                        
                        {!scanning && (
                            <div className="absolute inset-0 flex items-center justify-center bg-muted/50">
                                <div className="text-center">
                                    <Camera className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                                    <p className="text-muted-foreground">Click "Start Scanner" to begin</p>
                                </div>
                            </div>
                        )}

                        {/* Scan Result Overlay */}
                        <AnimatePresence>
                            {scanResult && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className={`absolute inset-0 flex items-center justify-center ${
                                        scanResult.success ? 'bg-emerald-500/90' : 'bg-red-500/90'
                                    }`}
                                >
                                    <div className="text-center text-white p-6">
                                        {scanResult.success ? (
                                            <>
                                                <CheckCircle className="w-16 h-16 mx-auto mb-4" />
                                                <h3 className="text-2xl font-bold mb-2">Checked In!</h3>
                                                {scanResult.ticket && (
                                                    <p className="text-lg">{scanResult.ticket.user_name}</p>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <XCircle className="w-16 h-16 mx-auto mb-4" />
                                                <h3 className="text-2xl font-bold mb-2">Failed</h3>
                                                <p>{scanResult.message}</p>
                                            </>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Recent Check-ins */}
                <div className="rounded-2xl bg-card border border-white/5">
                    <div className="p-4 border-b border-white/5 flex items-center justify-between">
                        <span className="font-medium text-white">Attendee List</span>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={fetchEventData}
                            data-testid="checkin-refresh-btn"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </Button>
                    </div>
                    <div className="max-h-[300px] overflow-y-auto">
                        {tickets.length === 0 ? (
                            <div className="p-8 text-center text-muted-foreground">
                                No tickets sold yet
                            </div>
                        ) : (
                            <div className="divide-y divide-white/5">
                                {tickets.map((ticket) => (
                                    <div 
                                        key={ticket.id}
                                        className="p-4 flex items-center justify-between"
                                        data-testid={`attendee-${ticket.ticket_uuid}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                                                <User className="w-5 h-5 text-muted-foreground" />
                                            </div>
                                            <div>
                                                <p className="text-white font-medium">{ticket.user_name}</p>
                                                <p className="text-xs text-muted-foreground">{ticket.user_email}</p>
                                            </div>
                                        </div>
                                        <Badge 
                                            variant={ticket.checked_in ? 'default' : 'outline'}
                                            className={ticket.checked_in ? 'bg-emerald-500/20 text-emerald-400 border-0' : ''}
                                        >
                                            {ticket.checked_in ? 'Checked In' : 'Pending'}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
}
