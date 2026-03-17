import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { Calendar, MapPin, Users, Search, Ticket } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function EventsPage() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        try {
            const response = await axios.get(`${API_URL}/api/events`);
            setEvents(response.data);
        } catch (error) {
            console.error('Failed to fetch events:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredEvents = events.filter(event => 
        event.title.toLowerCase().includes(search.toLowerCase()) ||
        event.description.toLowerCase().includes(search.toLowerCase()) ||
        event.location.toLowerCase().includes(search.toLowerCase())
    );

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
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                {/* Header */}
                <div className="mb-12">
                    <h1 className="font-display text-4xl md:text-5xl font-bold text-white">
                        Discover Events
                    </h1>
                    <p className="text-muted-foreground mt-4 text-lg">
                        Find your next unforgettable experience
                    </p>

                    {/* Search */}
                    <div className="mt-8 relative max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Search events..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-12 h-12 bg-card border-border rounded-full"
                            data-testid="events-search"
                        />
                    </div>
                </div>

                {/* Events Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="rounded-2xl bg-card border border-white/5 overflow-hidden">
                                <Skeleton className="aspect-[16/10]" />
                                <div className="p-6 space-y-3">
                                    <Skeleton className="h-6 w-3/4" />
                                    <Skeleton className="h-4 w-1/2" />
                                    <Skeleton className="h-4 w-2/3" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredEvents.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                            <Calendar className="w-10 h-10 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-semibold text-white">No events found</h3>
                        <p className="text-muted-foreground mt-2">
                            {search ? 'Try a different search term' : 'Check back soon for upcoming events'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredEvents.map((event, index) => (
                            <EventCard key={event.id} event={event} index={index} />
                        ))}
                    </div>
                )}
            </div>
        </Layout>
    );
}

export const EventCard = ({ event, index = 0 }) => {
    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { 
            weekday: 'short',
            month: 'short', 
            day: 'numeric'
        });
    };

    const ticketsLeft = event.capacity - event.tickets_sold;
    const isSoldOut = ticketsLeft <= 0;
    const isLowStock = ticketsLeft > 0 && ticketsLeft <= 10;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: index * 0.05 }}
        >
            <Link 
                to={`/events/${event.id}`}
                className="group block rounded-2xl bg-card border border-white/5 hover:border-emerald-500/50 overflow-hidden transition-all duration-300"
                data-testid={`event-card-${event.id}`}
            >
                {/* Image */}
                <div className="relative aspect-[16/10] overflow-hidden">
                    <img 
                        src={event.image_url || 'https://images.unsplash.com/photo-1709731191876-899e32264420?crop=entropy&cs=srgb&fm=jpg&w=600&q=80'}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    
                    {/* Price Badge */}
                    <div className="absolute top-4 right-4">
                        <Badge className="bg-amber-500 text-black font-semibold px-3 py-1">
                            ${event.price}
                        </Badge>
                    </div>

                    {/* Status Badge */}
                    {isSoldOut && (
                        <div className="absolute top-4 left-4">
                            <Badge variant="destructive" className="px-3 py-1">
                                Sold Out
                            </Badge>
                        </div>
                    )}
                    {isLowStock && !isSoldOut && (
                        <div className="absolute top-4 left-4">
                            <Badge className="bg-orange-500/90 text-white px-3 py-1">
                                {ticketsLeft} left!
                            </Badge>
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="p-6">
                    <h3 className="font-display text-xl font-semibold text-white group-hover:text-emerald-400 transition-colors line-clamp-1">
                        {event.title}
                    </h3>
                    
                    <p className="text-muted-foreground text-sm mt-2 line-clamp-2">
                        {event.description}
                    </p>

                    <div className="flex flex-col gap-2 mt-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-emerald-400" />
                            <span>{formatDate(event.date)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-emerald-400" />
                            <span className="truncate">{event.location}</span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Users className="w-4 h-4" />
                            <span>{event.tickets_sold} / {event.capacity}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                            by {event.creator_name}
                        </span>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
};
