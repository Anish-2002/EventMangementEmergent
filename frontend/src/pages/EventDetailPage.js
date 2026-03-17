import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { 
    Calendar, MapPin, Users, Ticket, ArrowLeft, Clock, User, 
    Loader2, TrendingUp, Heart, Share2, Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function EventDetailPage() {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated, getAuthHeader, user } = useAuth();
    const [event, setEvent] = useState(null);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [isInterested, setIsInterested] = useState(false);
    const [interestLoading, setInterestLoading] = useState(false);

    useEffect(() => {
        fetchEvent();
        fetchStats();
        if (isAuthenticated) {
            checkInterest();
        }
    }, [eventId, isAuthenticated]);

    const fetchEvent = async () => {
        try {
            const response = await axios.get(`${API_URL}/api/events/${eventId}`);
            setEvent(response.data);
        } catch (error) {
            console.error('Failed to fetch event:', error);
            toast.error('Event not found');
            navigate('/events');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await axios.get(`${API_URL}/api/events/${eventId}/stats`);
            setStats(response.data);
        } catch (error) {
            console.error('Failed to fetch stats:', error);
        }
    };

    const checkInterest = async () => {
        try {
            const response = await axios.get(
                `${API_URL}/api/events/${eventId}/interest/check`,
                { headers: getAuthHeader() }
            );
            setIsInterested(response.data.interested);
        } catch (error) {
            console.error('Failed to check interest:', error);
        }
    };

    const toggleInterest = async () => {
        if (!isAuthenticated) {
            navigate(`/login?redirect=/events/${eventId}`);
            return;
        }

        setInterestLoading(true);
        try {
            if (isInterested) {
                await axios.delete(
                    `${API_URL}/api/events/${eventId}/interest`,
                    { headers: getAuthHeader() }
                );
                setIsInterested(false);
                toast.success('Removed from interested');
            } else {
                await axios.post(
                    `${API_URL}/api/events/${eventId}/interest`,
                    {},
                    { headers: getAuthHeader() }
                );
                setIsInterested(true);
                toast.success('Marked as interested! You\'ll receive updates about this event.');
            }
            fetchStats();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to update interest');
        } finally {
            setInterestLoading(false);
        }
    };

    const handleBooking = async () => {
        if (!isAuthenticated) {
            navigate(`/login?redirect=/events/${eventId}`);
            return;
        }

        setBookingLoading(true);
        try {
            const response = await axios.post(
                `${API_URL}/api/tickets/create-checkout-session`,
                {
                    event_id: eventId,
                    origin_url: window.location.origin
                },
                { headers: getAuthHeader() }
            );
            
            window.location.href = response.data.url;
        } catch (error) {
            const message = error.response?.data?.detail || 'Failed to start checkout';
            toast.error(message);
        } finally {
            setBookingLoading(false);
        }
    };

    const handleShare = async () => {
        const url = window.location.href;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: event.title,
                    text: event.description,
                    url: url
                });
            } catch (error) {
                console.log('Share cancelled');
            }
        } else {
            await navigator.clipboard.writeText(url);
            toast.success('Link copied to clipboard!');
        }
    };

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return {
            full: date.toLocaleDateString('en-US', { 
                weekday: 'long',
                month: 'long', 
                day: 'numeric',
                year: 'numeric'
            }),
            time: date.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            })
        };
    };

    if (loading) {
        return (
            <Layout>
                <div className="max-w-4xl mx-auto px-4 py-12">
                    <Skeleton className="h-8 w-32 mb-8" />
                    <Skeleton className="aspect-[16/9] rounded-2xl mb-8" />
                    <Skeleton className="h-12 w-2/3 mb-4" />
                    <Skeleton className="h-6 w-1/3 mb-8" />
                    <Skeleton className="h-32 w-full" />
                </div>
            </Layout>
        );
    }

    if (!event) return null;

    const dateInfo = formatDate(event.date);
    const ticketsLeft = event.capacity - event.tickets_sold;
    const isSoldOut = ticketsLeft <= 0;
    const isLowStock = ticketsLeft > 0 && ticketsLeft <= 10;
    const isOwner = user?.id === event.creator_id;
    const isCancelled = event.status === 'cancelled';

    return (
        <Layout>
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 md:py-12">
                {/* Back Button */}
                <Button
                    variant="ghost"
                    onClick={() => navigate('/events')}
                    className="mb-6 -ml-2"
                    data-testid="event-back-btn"
                >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Events
                </Button>

                {/* Cancelled Banner */}
                {isCancelled && (
                    <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
                        <p className="font-semibold">This event has been cancelled</p>
                        <p className="text-sm mt-1">All ticket holders have been automatically refunded.</p>
                    </div>
                )}

                {/* Hero Image */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative aspect-[16/9] rounded-2xl overflow-hidden mb-8"
                >
                    <img 
                        src={event.image_url?.startsWith('/api') 
                            ? `${API_URL}${event.image_url}` 
                            : event.image_url || 'https://images.unsplash.com/photo-1709731191876-899e32264420?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80'}
                        alt={event.title}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    
                    {/* Price Badge */}
                    <div className="absolute top-6 right-6">
                        <Badge className="bg-amber-500 text-black font-bold text-xl px-4 py-2">
                            ${event.price}
                        </Badge>
                    </div>

                    {/* Share & Interest buttons on image */}
                    <div className="absolute top-6 left-6 flex gap-2">
                        <Button
                            size="sm"
                            variant="secondary"
                            onClick={handleShare}
                            className="bg-black/50 hover:bg-black/70 backdrop-blur-sm"
                            data-testid="event-share-btn"
                        >
                            <Share2 className="w-4 h-4" />
                        </Button>
                    </div>
                </motion.div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                        >
                            {/* Status Badges */}
                            <div className="flex flex-wrap gap-2 mb-4">
                                <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
                                    {event.location_type === 'virtual' ? 'Virtual Event' : 'In Person'}
                                </Badge>
                                {isCancelled && (
                                    <Badge variant="destructive">Cancelled</Badge>
                                )}
                                {isSoldOut && !isCancelled && (
                                    <Badge variant="destructive">Sold Out</Badge>
                                )}
                                {isLowStock && !isSoldOut && !isCancelled && (
                                    <Badge className="bg-orange-500 text-white">Only {ticketsLeft} left!</Badge>
                                )}
                                {stats?.interested_count > 0 && (
                                    <Badge variant="outline" className="border-pink-500/50 text-pink-400">
                                        <Heart className="w-3 h-3 mr-1 fill-current" />
                                        {stats.interested_count} interested
                                    </Badge>
                                )}
                            </div>

                            <h1 className="font-display text-3xl md:text-4xl font-bold text-white">
                                {event.title}
                            </h1>

                            <div className="flex items-center gap-2 mt-4 text-muted-foreground">
                                <User className="w-4 h-4" />
                                <span>Hosted by <span className="text-white">{event.creator_name}</span></span>
                            </div>

                            {/* Event Details */}
                            <div className="mt-8 space-y-4">
                                <div className="flex items-start gap-4 p-4 rounded-xl bg-card border border-white/5">
                                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                                        <Calendar className="w-5 h-5 text-emerald-400" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-white">{dateInfo.full}</p>
                                        <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                            <Clock className="w-4 h-4" />
                                            {dateInfo.time}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-4 p-4 rounded-xl bg-card border border-white/5">
                                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                                        <MapPin className="w-5 h-5 text-emerald-400" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-white">
                                            {event.location_type === 'virtual' ? 'Online Event' : event.location}
                                        </p>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            {event.location_type === 'virtual' 
                                                ? 'Link will be shared after booking'
                                                : 'View on map'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Description */}
                            <div className="mt-8">
                                <h2 className="font-display text-xl font-semibold text-white mb-4">About this event</h2>
                                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                                    {event.description}
                                </p>
                            </div>
                        </motion.div>
                    </div>

                    {/* Sidebar */}
                    <div className="lg:col-span-1">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="sticky top-24"
                        >
                            {/* Booking Card */}
                            <div className="rounded-2xl bg-card border border-white/5 p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <span className="text-3xl font-bold text-white">${event.price}</span>
                                    <span className="text-sm text-muted-foreground">per ticket</span>
                                </div>

                                {/* Capacity */}
                                <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-muted/50">
                                    <Users className="w-5 h-5 text-emerald-400" />
                                    <div>
                                        <p className="text-sm text-white font-medium">
                                            {ticketsLeft > 0 ? `${ticketsLeft} tickets left` : 'Sold out'}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {event.tickets_sold} / {event.capacity} sold
                                        </p>
                                    </div>
                                </div>

                                {/* Social Proof */}
                                <AnimatePresence>
                                    {stats && stats.recent_bookings > 0 && !isCancelled && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20"
                                        >
                                            <div className="flex items-center gap-2 text-amber-400">
                                                <TrendingUp className="w-4 h-4" />
                                                <span className="text-sm font-medium">
                                                    {stats.recent_bookings} people booked in the last 24 hours
                                                </span>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Interest Button */}
                                {!isOwner && !isCancelled && (
                                    <Button
                                        variant="outline"
                                        onClick={toggleInterest}
                                        disabled={interestLoading}
                                        className={`w-full mb-3 ${isInterested ? 'border-pink-500/50 text-pink-400 bg-pink-500/10' : ''}`}
                                        data-testid="event-interest-btn"
                                    >
                                        {interestLoading ? (
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        ) : (
                                            <Heart className={`w-4 h-4 mr-2 ${isInterested ? 'fill-current' : ''}`} />
                                        )}
                                        {isInterested ? 'Interested' : 'Mark as Interested'}
                                    </Button>
                                )}

                                {/* Book Button */}
                                {isOwner ? (
                                    <Button
                                        className="w-full h-12 rounded-full"
                                        variant="outline"
                                        onClick={() => navigate('/dashboard')}
                                        data-testid="event-manage-btn"
                                    >
                                        Manage Event
                                    </Button>
                                ) : isCancelled ? (
                                    <Button
                                        disabled
                                        className="w-full h-12 rounded-full"
                                    >
                                        Event Cancelled
                                    </Button>
                                ) : (
                                    <Button
                                        onClick={handleBooking}
                                        disabled={isSoldOut || bookingLoading}
                                        className="w-full h-12 bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full glow-emerald"
                                        data-testid="event-book-btn"
                                    >
                                        {bookingLoading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                Processing...
                                            </>
                                        ) : isSoldOut ? (
                                            'Sold Out'
                                        ) : (
                                            <>
                                                <Ticket className="w-4 h-4 mr-2" />
                                                Book Now
                                            </>
                                        )}
                                    </Button>
                                )}

                                {!isAuthenticated && !isSoldOut && !isCancelled && (
                                    <p className="text-xs text-center text-muted-foreground mt-3">
                                        You'll need to sign in to complete your booking
                                    </p>
                                )}

                                {isInterested && !isCancelled && (
                                    <p className="text-xs text-center text-muted-foreground mt-3 flex items-center justify-center gap-1">
                                        <Bell className="w-3 h-3" />
                                        You'll receive updates about this event
                                    </p>
                                )}
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
