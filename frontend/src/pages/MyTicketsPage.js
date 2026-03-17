import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { 
    Calendar, MapPin, ArrowLeft, Ticket, QrCode, 
    Smartphone, Download, CheckCircle, Clock
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function MyTicketsPage() {
    const navigate = useNavigate();
    const { getAuthHeader, isAuthenticated } = useAuth();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login?redirect=/my-tickets');
            return;
        }
        fetchTickets();
    }, [isAuthenticated]);

    const fetchTickets = async () => {
        try {
            const response = await axios.get(
                `${API_URL}/api/tickets/my-tickets`,
                { headers: getAuthHeader() }
            );
            setTickets(response.data);
        } catch (error) {
            console.error('Failed to fetch tickets:', error);
            toast.error('Failed to load tickets');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { 
            weekday: 'short',
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <Layout>
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 md:py-12">
                <div className="mb-8">
                    <h1 className="font-display text-3xl md:text-4xl font-bold text-white">
                        My Tickets
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        View and manage your event tickets
                    </p>
                </div>

                {loading ? (
                    <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                            <Skeleton key={i} className="h-48 rounded-2xl" />
                        ))}
                    </div>
                ) : tickets.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                            <Ticket className="w-10 h-10 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-semibold text-white">No tickets yet</h3>
                        <p className="text-muted-foreground mt-2 mb-6">
                            Book your first event to see your tickets here
                        </p>
                        <Button
                            onClick={() => navigate('/events')}
                            className="bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full"
                            data-testid="tickets-browse-events"
                        >
                            Browse Events
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {tickets.map((ticket, index) => (
                            <TicketCard key={ticket.id} ticket={ticket} index={index} />
                        ))}
                    </div>
                )}
            </div>
        </Layout>
    );
}

const TicketCard = ({ ticket, index }) => {
    const navigate = useNavigate();
    const { getAuthHeader } = useAuth();
    const [showQR, setShowQR] = useState(false);
    const [walletLoading, setWalletLoading] = useState(false);

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { 
            weekday: 'short',
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleAppleWallet = async () => {
        setWalletLoading(true);
        try {
            const response = await axios.get(
                `${API_URL}/api/wallet/apple/${ticket.ticket_uuid}`,
                { 
                    headers: getAuthHeader(),
                    responseType: 'blob'
                }
            );
            
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `ticket-${ticket.ticket_uuid.slice(0, 8)}.pkpass`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success('Wallet pass downloaded!');
        } catch (error) {
            toast.error('Failed to download wallet pass');
        } finally {
            setWalletLoading(false);
        }
    };

    const handleGoogleWallet = async () => {
        setWalletLoading(true);
        try {
            const response = await axios.get(
                `${API_URL}/api/wallet/google/${ticket.ticket_uuid}`,
                { headers: getAuthHeader() }
            );
            
            // In production, this would redirect to actual Google Wallet
            toast.info('Google Wallet integration is in mock mode. In production, this would open Google Wallet.');
        } catch (error) {
            toast.error('Failed to generate Google Wallet pass');
        } finally {
            setWalletLoading(false);
        }
    };

    const qrData = JSON.stringify({ ticket_uuid: ticket.ticket_uuid, event_id: ticket.event_id });

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
            className="rounded-2xl bg-card border border-white/5 overflow-hidden"
            data-testid={`ticket-card-${ticket.ticket_uuid}`}
        >
            <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex-1">
                        {/* Status Badge */}
                        <div className="flex items-center gap-2 mb-3">
                            {ticket.checked_in ? (
                                <Badge className="bg-emerald-500/20 text-emerald-400 border-0">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Checked In
                                </Badge>
                            ) : (
                                <Badge className="bg-amber-500/20 text-amber-400 border-0">
                                    <Clock className="w-3 h-3 mr-1" />
                                    Valid
                                </Badge>
                            )}
                            <Badge variant="outline" className="border-white/10 text-muted-foreground">
                                #{ticket.ticket_uuid.slice(0, 8).toUpperCase()}
                            </Badge>
                        </div>

                        <h3 className="font-display text-xl font-semibold text-white">
                            {ticket.event_title}
                        </h3>

                        <div className="flex flex-col gap-2 mt-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-emerald-400" />
                                <span>{formatDate(ticket.event_date)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-emerald-400" />
                                <span>{ticket.event_location}</span>
                            </div>
                        </div>
                    </div>

                    {/* QR Code Preview */}
                    <div 
                        className="w-24 h-24 bg-white rounded-xl p-2 cursor-pointer hover:scale-105 transition-transform"
                        onClick={() => setShowQR(!showQR)}
                    >
                        <QRCodeSVG 
                            value={qrData}
                            size={80}
                            level="M"
                        />
                    </div>
                </div>

                {/* Expanded QR + Wallet Buttons */}
                {showQR && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-6 pt-6 border-t border-white/5"
                    >
                        <div className="flex flex-col md:flex-row items-center gap-6">
                            {/* Large QR Code */}
                            <div className="bg-white rounded-2xl p-4">
                                <QRCodeSVG 
                                    value={qrData}
                                    size={200}
                                    level="H"
                                />
                            </div>

                            {/* Wallet Buttons */}
                            <div className="flex-1 space-y-4">
                                <p className="text-muted-foreground text-sm">
                                    Add this ticket to your digital wallet for easy access at the event.
                                </p>
                                <div className="flex flex-col gap-3">
                                    <Button
                                        onClick={handleAppleWallet}
                                        disabled={walletLoading}
                                        variant="outline"
                                        className="w-full justify-start gap-3 h-12"
                                        data-testid="ticket-apple-wallet"
                                    >
                                        <Smartphone className="w-5 h-5" />
                                        Add to Apple Wallet
                                        <Download className="w-4 h-4 ml-auto" />
                                    </Button>
                                    <Button
                                        onClick={handleGoogleWallet}
                                        disabled={walletLoading}
                                        variant="outline"
                                        className="w-full justify-start gap-3 h-12"
                                        data-testid="ticket-google-wallet"
                                    >
                                        <QrCode className="w-5 h-5" />
                                        Add to Google Wallet
                                        <Download className="w-4 h-4 ml-auto" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-muted/30 border-t border-white/5 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                    Booked {new Date(ticket.created_at).toLocaleDateString()}
                </span>
                <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowQR(!showQR)}
                    className="text-emerald-400"
                    data-testid="ticket-toggle-qr"
                >
                    <QrCode className="w-4 h-4 mr-2" />
                    {showQR ? 'Hide QR Code' : 'Show QR Code'}
                </Button>
            </div>
        </motion.div>
    );
};
