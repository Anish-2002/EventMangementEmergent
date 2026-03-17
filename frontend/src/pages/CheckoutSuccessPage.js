import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, XCircle, Loader2, Ticket, ArrowRight, Home } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function CheckoutSuccessPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { getAuthHeader, isAuthenticated } = useAuth();
    const [status, setStatus] = useState('loading'); // loading, success, error
    const [paymentInfo, setPaymentInfo] = useState(null);
    const sessionId = searchParams.get('session_id');

    useEffect(() => {
        if (sessionId && isAuthenticated) {
            pollPaymentStatus();
        } else if (!sessionId) {
            setStatus('error');
        }
    }, [sessionId, isAuthenticated]);

    const pollPaymentStatus = async (attempts = 0) => {
        const maxAttempts = 10;
        const pollInterval = 2000;

        if (attempts >= maxAttempts) {
            setStatus('error');
            return;
        }

        try {
            const response = await axios.get(
                `${API_URL}/api/tickets/checkout-status/${sessionId}`,
                { headers: getAuthHeader() }
            );

            if (response.data.payment_status === 'paid') {
                setStatus('success');
                setPaymentInfo(response.data);
                return;
            } else if (response.data.status === 'expired') {
                setStatus('error');
                return;
            }

            // Continue polling
            setTimeout(() => pollPaymentStatus(attempts + 1), pollInterval);
        } catch (error) {
            console.error('Error checking payment status:', error);
            if (attempts < maxAttempts - 1) {
                setTimeout(() => pollPaymentStatus(attempts + 1), pollInterval);
            } else {
                setStatus('error');
            }
        }
    };

    return (
        <Layout>
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-md w-full text-center"
                >
                    {status === 'loading' && (
                        <>
                            <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6">
                                <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
                            </div>
                            <h1 className="font-display text-2xl font-bold text-white mb-2">
                                Processing Payment...
                            </h1>
                            <p className="text-muted-foreground">
                                Please wait while we confirm your booking
                            </p>
                        </>
                    )}

                    {status === 'success' && (
                        <>
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', duration: 0.5 }}
                                className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-6 glow-emerald"
                            >
                                <CheckCircle className="w-10 h-10 text-black" />
                            </motion.div>
                            <h1 className="font-display text-3xl font-bold text-white mb-2">
                                Booking Confirmed!
                            </h1>
                            <p className="text-muted-foreground mb-8">
                                Your ticket has been sent to your email. You can also view it in your tickets.
                            </p>

                            {paymentInfo && (
                                <div className="p-4 rounded-xl bg-card border border-white/5 mb-8">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground">Amount paid</span>
                                        <span className="text-white font-semibold">
                                            ${(paymentInfo.amount_total / 100).toFixed(2)} {paymentInfo.currency?.toUpperCase()}
                                        </span>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col gap-3">
                                <Button
                                    onClick={() => navigate('/my-tickets')}
                                    className="w-full h-12 bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full glow-emerald"
                                    data-testid="success-view-tickets"
                                >
                                    <Ticket className="w-4 h-4 mr-2" />
                                    View My Tickets
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => navigate('/events')}
                                    className="w-full h-12 rounded-full"
                                    data-testid="success-browse-more"
                                >
                                    Browse More Events
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </Button>
                            </div>
                        </>
                    )}

                    {status === 'error' && (
                        <>
                            <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
                                <XCircle className="w-10 h-10 text-red-400" />
                            </div>
                            <h1 className="font-display text-2xl font-bold text-white mb-2">
                                Something Went Wrong
                            </h1>
                            <p className="text-muted-foreground mb-8">
                                We couldn't confirm your payment. If you were charged, please contact support.
                            </p>
                            <div className="flex flex-col gap-3">
                                <Button
                                    onClick={() => navigate('/events')}
                                    className="w-full h-12 bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full"
                                    data-testid="error-back-events"
                                >
                                    <Home className="w-4 h-4 mr-2" />
                                    Back to Events
                                </Button>
                            </div>
                        </>
                    )}
                </motion.div>
            </div>
        </Layout>
    );
}
