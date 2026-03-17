import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '../components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '../components/ui/alert-dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '../components/ui/select';
import { useAuth } from '../context/AuthContext';
import { 
    Plus, Calendar, Users, DollarSign, ScanLine, 
    Megaphone, Loader2, Ticket, MapPin, Upload, X,
    AlertTriangle, Send, Image as ImageIcon
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function DashboardPage() {
    const navigate = useNavigate();
    const { user, getAuthHeader, isAuthenticated } = useAuth();
    const [events, setEvents] = useState([]);
    const [followers, setFollowers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [announceDialogOpen, setAnnounceDialogOpen] = useState(false);
    const [postDialogOpen, setPostDialogOpen] = useState(false);
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/for-organizers');
            return;
        }
        if (user?.role !== 'organizer') {
            navigate('/events');
            toast.error('Only organizers can access the dashboard');
            return;
        }
        fetchData();
    }, [isAuthenticated, user]);

    const fetchData = async () => {
        try {
            const [eventsRes, followersRes] = await Promise.all([
                axios.get(`${API_URL}/api/events?creator_id=${user.id}`, { headers: getAuthHeader() }),
                axios.get(`${API_URL}/api/followers`, { headers: getAuthHeader() })
            ]);
            setEvents(eventsRes.data);
            setFollowers(followersRes.data.followers || []);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const activeEvents = events.filter(e => e.status !== 'cancelled');
    const totalTicketsSold = activeEvents.reduce((acc, e) => acc + e.tickets_sold, 0);
    const totalRevenue = activeEvents.reduce((acc, e) => acc + (e.tickets_sold * e.price), 0);

    return (
        <Layout>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="font-display text-3xl md:text-4xl font-bold text-white">
                            Organizer Dashboard
                        </h1>
                        <p className="text-muted-foreground mt-2">
                            Manage your events and engage with your audience
                        </p>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                        <Button
                            variant="outline"
                            onClick={() => setAnnounceDialogOpen(true)}
                            disabled={followers.length === 0 || activeEvents.length === 0}
                            data-testid="dashboard-announce-btn"
                        >
                            <Megaphone className="w-4 h-4 mr-2" />
                            Announce
                        </Button>
                        <Button
                            onClick={() => setCreateDialogOpen(true)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-black font-medium"
                            data-testid="dashboard-create-event-btn"
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Create Event
                        </Button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <StatCard 
                        icon={<Calendar className="w-5 h-5" />}
                        label="Active Events"
                        value={activeEvents.length}
                        color="emerald"
                    />
                    <StatCard 
                        icon={<Ticket className="w-5 h-5" />}
                        label="Tickets Sold"
                        value={totalTicketsSold}
                        color="amber"
                    />
                    <StatCard 
                        icon={<DollarSign className="w-5 h-5" />}
                        label="Total Revenue"
                        value={`$${totalRevenue.toFixed(2)}`}
                        color="emerald"
                    />
                    <StatCard 
                        icon={<Users className="w-5 h-5" />}
                        label="Followers"
                        value={followers.length}
                        color="amber"
                    />
                </div>

                {/* Events List */}
                <div className="mb-8">
                    <h2 className="font-display text-xl font-semibold text-white mb-4">Your Events</h2>
                    {loading ? (
                        <div className="space-y-4">
                            {[...Array(3)].map((_, i) => (
                                <Skeleton key={i} className="h-32 rounded-xl" />
                            ))}
                        </div>
                    ) : events.length === 0 ? (
                        <div className="text-center py-12 rounded-xl bg-card border border-white/5">
                            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-white">No events yet</h3>
                            <p className="text-muted-foreground mt-2">Create your first event to get started</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {events.map((event, index) => (
                                <EventRow 
                                    key={event.id} 
                                    event={event} 
                                    index={index}
                                    onCheckin={() => navigate(`/checkin/${event.id}`)}
                                    onPost={() => {
                                        setSelectedEvent(event);
                                        setPostDialogOpen(true);
                                    }}
                                    onCancel={() => {
                                        setSelectedEvent(event);
                                        setCancelDialogOpen(true);
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Dialogs */}
                <CreateEventDialog 
                    open={createDialogOpen} 
                    onOpenChange={setCreateDialogOpen}
                    onSuccess={() => {
                        fetchData();
                        setCreateDialogOpen(false);
                    }}
                />

                <AnnounceDialog
                    open={announceDialogOpen}
                    onOpenChange={setAnnounceDialogOpen}
                    events={activeEvents}
                    followersCount={followers.length}
                />

                <PostDialog
                    open={postDialogOpen}
                    onOpenChange={setPostDialogOpen}
                    event={selectedEvent}
                />

                <CancelEventDialog
                    open={cancelDialogOpen}
                    onOpenChange={setCancelDialogOpen}
                    event={selectedEvent}
                    onSuccess={() => {
                        fetchData();
                        setCancelDialogOpen(false);
                    }}
                />
            </div>
        </Layout>
    );
}

const StatCard = ({ icon, label, value, color }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 md:p-6 rounded-xl bg-card border border-white/5"
    >
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${
            color === 'emerald' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
        }`}>
            {icon}
        </div>
        <p className="text-xl md:text-2xl font-bold text-white">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
    </motion.div>
);

const EventRow = ({ event, index, onCheckin, onPost, onCancel }) => {
    const navigate = useNavigate();
    const isCancelled = event.status === 'cancelled';

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 md:p-6 rounded-xl bg-card border transition-colors ${
                isCancelled ? 'border-red-500/20 opacity-60' : 'border-white/5 hover:border-emerald-500/30'
            }`}
            data-testid={`dashboard-event-${event.id}`}
        >
            <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                    <img 
                        src={event.image_url?.startsWith('/api') 
                            ? `${API_URL}${event.image_url}` 
                            : event.image_url || 'https://images.unsplash.com/photo-1709731191876-899e32264420?w=100'}
                        alt={event.title}
                        className="w-full h-full object-cover"
                    />
                </div>
                <div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-white">{event.title}</h3>
                        {isCancelled && (
                            <Badge variant="destructive" className="text-xs">Cancelled</Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(event.date)}
                        </span>
                        <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {event.location.slice(0, 20)}...
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-4 flex-wrap">
                <div className="text-right">
                    <p className="text-sm text-muted-foreground">Tickets</p>
                    <p className="font-semibold text-white">{event.tickets_sold} / {event.capacity}</p>
                </div>
                <div className="text-right">
                    <p className="text-sm text-muted-foreground">Revenue</p>
                    <p className="font-semibold text-amber-400">${(event.tickets_sold * event.price).toFixed(2)}</p>
                </div>
                {!isCancelled && (
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onPost}
                            data-testid={`post-btn-${event.id}`}
                        >
                            <Send className="w-4 h-4" />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onCheckin}
                            data-testid={`checkin-btn-${event.id}`}
                        >
                            <ScanLine className="w-4 h-4 mr-2" />
                            Check-in
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onCancel}
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            data-testid={`cancel-btn-${event.id}`}
                        >
                            <X className="w-4 h-4" />
                        </Button>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

const CreateEventDialog = ({ open, onOpenChange, onSuccess }) => {
    const { getAuthHeader } = useAuth();
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef(null);
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        date: '',
        location: '',
        location_type: 'physical',
        capacity: 100,
        price: 25,
        image_url: ''
    });
    const [previewImage, setPreviewImage] = useState('');

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Preview
        const reader = new FileReader();
        reader.onload = (e) => setPreviewImage(e.target?.result);
        reader.readAsDataURL(file);

        // Upload
        setUploading(true);
        try {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);
            
            const response = await axios.post(
                `${API_URL}/api/upload/image`,
                formDataUpload,
                { 
                    headers: { 
                        ...getAuthHeader(),
                        'Content-Type': 'multipart/form-data'
                    }
                }
            );
            setFormData(prev => ({ ...prev, image_url: response.data.url }));
            toast.success('Image uploaded!');
        } catch (error) {
            toast.error('Failed to upload image');
            setPreviewImage('');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await axios.post(
                `${API_URL}/api/events`,
                formData,
                { headers: getAuthHeader() }
            );
            toast.success('Event created successfully!');
            onSuccess();
            setFormData({
                title: '',
                description: '',
                date: '',
                location: '',
                location_type: 'physical',
                capacity: 100,
                price: 25,
                image_url: ''
            });
            setPreviewImage('');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to create event');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg bg-card border-border max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="font-display text-xl">Create New Event</DialogTitle>
                    <DialogDescription>Fill in the details for your new event</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Image Upload */}
                    <div className="space-y-2">
                        <Label>Event Image</Label>
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className="relative aspect-video rounded-lg border-2 border-dashed border-border hover:border-emerald-500/50 transition-colors cursor-pointer overflow-hidden bg-muted/30"
                        >
                            {previewImage ? (
                                <img src={previewImage} alt="Preview" className="w-full h-full object-cover" />
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    {uploading ? (
                                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                                    ) : (
                                        <>
                                            <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                                            <p className="text-sm text-muted-foreground">Click to upload image</p>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                            data-testid="create-event-image"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="title">Event Title</Label>
                        <Input
                            id="title"
                            value={formData.title}
                            onChange={(e) => setFormData({...formData, title: e.target.value})}
                            placeholder="e.g., Summer Music Festival"
                            className="bg-background"
                            required
                            data-testid="create-event-title"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({...formData, description: e.target.value})}
                            placeholder="Describe your event..."
                            className="bg-background min-h-[100px]"
                            required
                            data-testid="create-event-description"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="date">Date & Time</Label>
                            <Input
                                id="date"
                                type="datetime-local"
                                value={formData.date}
                                onChange={(e) => setFormData({...formData, date: e.target.value})}
                                className="bg-background"
                                required
                                data-testid="create-event-date"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="location_type">Event Type</Label>
                            <Select 
                                value={formData.location_type}
                                onValueChange={(value) => setFormData({...formData, location_type: value})}
                            >
                                <SelectTrigger className="bg-background" data-testid="create-event-type">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="physical">In Person</SelectItem>
                                    <SelectItem value="virtual">Virtual</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="location">
                            {formData.location_type === 'virtual' ? 'Meeting Link' : 'Location'}
                        </Label>
                        <Input
                            id="location"
                            value={formData.location}
                            onChange={(e) => setFormData({...formData, location: e.target.value})}
                            placeholder={formData.location_type === 'virtual' ? 'https://zoom.us/...' : '123 Main St, City'}
                            className="bg-background"
                            required
                            data-testid="create-event-location"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="capacity">Capacity</Label>
                            <Input
                                id="capacity"
                                type="number"
                                min="1"
                                value={formData.capacity}
                                onChange={(e) => setFormData({...formData, capacity: parseInt(e.target.value)})}
                                className="bg-background"
                                required
                                data-testid="create-event-capacity"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="price">Price ($)</Label>
                            <Input
                                id="price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.price}
                                onChange={(e) => setFormData({...formData, price: parseFloat(e.target.value)})}
                                className="bg-background"
                                required
                                data-testid="create-event-price"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={loading || uploading}
                            className="bg-emerald-500 hover:bg-emerald-600 text-black"
                            data-testid="create-event-submit"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Event'
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

const AnnounceDialog = ({ open, onOpenChange, events, followersCount }) => {
    const { getAuthHeader } = useAuth();
    const [loading, setLoading] = useState(false);
    const [selectedEventId, setSelectedEventId] = useState('');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedEventId) {
            toast.error('Please select an event');
            return;
        }
        setLoading(true);
        try {
            const response = await axios.post(
                `${API_URL}/api/announce`,
                { event_id: selectedEventId, subject, message },
                { headers: getAuthHeader() }
            );
            toast.success(`Announcement sent to ${response.data.sent_count} followers!`);
            onOpenChange(false);
            setSelectedEventId('');
            setSubject('');
            setMessage('');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to send announcement');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="font-display text-xl">Announce New Event</DialogTitle>
                    <DialogDescription>
                        Send an email to your {followersCount} followers about your event
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Select Event</Label>
                        <Select value={selectedEventId} onValueChange={setSelectedEventId}>
                            <SelectTrigger className="bg-background" data-testid="announce-event-select">
                                <SelectValue placeholder="Choose an event" />
                            </SelectTrigger>
                            <SelectContent>
                                {events.map(event => (
                                    <SelectItem key={event.id} value={event.id}>
                                        {event.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="subject">Email Subject</Label>
                        <Input
                            id="subject"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder="e.g., You're invited to our new event!"
                            className="bg-background"
                            required
                            data-testid="announce-subject"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="message">Message</Label>
                        <Textarea
                            id="message"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Write a personal message to your followers..."
                            className="bg-background min-h-[100px]"
                            required
                            data-testid="announce-message"
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={loading || !selectedEventId}
                            className="bg-amber-500 hover:bg-amber-600 text-black"
                            data-testid="announce-submit"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    <Megaphone className="w-4 h-4 mr-2" />
                                    Send
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

const PostDialog = ({ open, onOpenChange, event }) => {
    const { getAuthHeader } = useAuth();
    const [loading, setLoading] = useState(false);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [sendToInterested, setSendToInterested] = useState(true);
    const [sendToTicketHolders, setSendToTicketHolders] = useState(true);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!event) return;
        
        setLoading(true);
        try {
            const response = await axios.post(
                `${API_URL}/api/events/${event.id}/post`,
                {
                    event_id: event.id,
                    title,
                    content,
                    send_to_interested: sendToInterested,
                    send_to_ticket_holders: sendToTicketHolders
                },
                { headers: getAuthHeader() }
            );
            toast.success(`Update sent to ${response.data.sent_count} people!`);
            onOpenChange(false);
            setTitle('');
            setContent('');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to send update');
        } finally {
            setLoading(false);
        }
    };

    if (!event) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="font-display text-xl">Post Event Update</DialogTitle>
                    <DialogDescription>
                        Send an update to people following "{event.title}"
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="post-title">Title</Label>
                        <Input
                            id="post-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Important update about the venue"
                            className="bg-background"
                            required
                            data-testid="post-title"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="post-content">Message</Label>
                        <Textarea
                            id="post-content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Write your update here..."
                            className="bg-background min-h-[120px]"
                            required
                            data-testid="post-content"
                        />
                    </div>

                    <div className="space-y-3">
                        <Label>Send to:</Label>
                        <div className="flex flex-col gap-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={sendToTicketHolders}
                                    onChange={(e) => setSendToTicketHolders(e.target.checked)}
                                    className="rounded"
                                />
                                <span className="text-sm text-white">Ticket holders</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={sendToInterested}
                                    onChange={(e) => setSendToInterested(e.target.checked)}
                                    className="rounded"
                                />
                                <span className="text-sm text-white">Interested users</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={loading || (!sendToTicketHolders && !sendToInterested)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-black"
                            data-testid="post-submit"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    <Send className="w-4 h-4 mr-2" />
                                    Send Update
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

const CancelEventDialog = ({ open, onOpenChange, event, onSuccess }) => {
    const { getAuthHeader } = useAuth();
    const [loading, setLoading] = useState(false);
    const [reason, setReason] = useState('');

    const handleCancel = async () => {
        if (!event || !reason.trim()) {
            toast.error('Please provide a reason for cancellation');
            return;
        }
        
        setLoading(true);
        try {
            const response = await axios.post(
                `${API_URL}/api/events/${event.id}/cancel`,
                { reason },
                { headers: getAuthHeader() }
            );
            toast.success(`Event cancelled. ${response.data.refunds_successful} refunds processed.`);
            onSuccess();
            setReason('');
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Failed to cancel event');
        } finally {
            setLoading(false);
        }
    };

    if (!event) return null;

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className="bg-card border-border">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-red-400">
                        <AlertTriangle className="w-5 h-5" />
                        Cancel Event
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to cancel "{event.title}"? This action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                
                <div className="my-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                    <p className="text-sm text-red-400 font-medium mb-2">What happens when you cancel:</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• All {event.tickets_sold} ticket holders will be automatically refunded</li>
                        <li>• Refunds will appear in 5-10 business days</li>
                        <li>• All interested users will be notified</li>
                        <li>• The event will be marked as cancelled</li>
                    </ul>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="cancel-reason" className="text-white">Reason for cancellation *</Label>
                    <Textarea
                        id="cancel-reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Please explain why you're cancelling this event..."
                        className="bg-background min-h-[80px]"
                        required
                        data-testid="cancel-reason"
                    />
                </div>

                <AlertDialogFooter className="mt-4">
                    <AlertDialogCancel>Keep Event</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleCancel}
                        disabled={loading || !reason.trim()}
                        className="bg-red-500 hover:bg-red-600 text-white"
                        data-testid="cancel-confirm"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Cancelling...
                            </>
                        ) : (
                            'Cancel Event & Refund All'
                        )}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
